const targetRate = 16000;
const filterZeroCrossings = 6;
const filterCutoff = .95;

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

class StreamResampler {
  constructor(inRate, outRate) {
    const divisor = gcd(inRate, outRate);
    this.inRate = inRate;
    this.outRate = outRate;
    this.up = outRate / divisor;
    this.down = inRate / divisor;
    this.scale = Math.min(1, outRate / inRate) * filterCutoff;
    this.halfWidth = Math.ceil(filterZeroCrossings / this.scale);
    this.kernels = this.up <= 640 ? new Array(this.up) : null;
    this.buffer = new Float32Array(2048);
    this.base = 0;
    this.length = 0;
    this.outIndex = 0;
  }

  kernel(phase) {
    if (this.kernels && this.kernels[phase]) return this.kernels[phase];
    const fraction = ((phase * this.down) % this.up) / this.up;
    const start = Math.ceil(fraction - this.halfWidth);
    const end = Math.floor(fraction + this.halfWidth);
    const weights = new Float32Array(end - start + 1);
    let total = 0;
    for (let index = 0; index < weights.length; index++) {
      const distance = (fraction - (start + index)) * this.scale;
      const ratio = distance / filterZeroCrossings;
      if (Math.abs(ratio) >= 1) continue;
      const sinc = distance === 0 ? 1 : Math.sin(Math.PI * distance) / (Math.PI * distance);
      const weight = sinc * .5 * (1 + Math.cos(Math.PI * ratio));
      weights[index] = weight;
      total += weight;
    }
    for (let index = 0; index < weights.length; index++) weights[index] /= total;
    const entry = {start, end, weights};
    if (this.kernels) this.kernels[phase] = entry;
    return entry;
  }

  push(chunk) {
    if (!chunk.length) return new Float32Array(0);
    const needed = this.length + chunk.length;
    if (needed > this.buffer.length) {
      let capacity = this.buffer.length;
      while (capacity < needed) capacity *= 2;
      const grown = new Float32Array(capacity);
      grown.set(this.buffer.subarray(0, this.length));
      this.buffer = grown;
    }
    this.buffer.set(chunk, this.length);
    this.length = needed;
    return this.drain(false);
  }

  flush() {
    return this.drain(true);
  }

  drain(final) {
    const totalIn = this.base + this.length;
    let targetOut;
    if (final) {
      targetOut = Math.floor((totalIn * this.outRate) / this.inRate);
    } else {
      const maxCenter = totalIn - 1 - this.halfWidth;
      targetOut = maxCenter < 0 ? 0 : Math.floor(((maxCenter + 1) * this.up - 1) / this.down) + 1;
    }
    const count = targetOut - this.outIndex;
    if (count <= 0) {
      if (final) {
        this.base = totalIn;
        this.length = 0;
      }
      return new Float32Array(0);
    }
    const output = new Float32Array(count);
    for (let index = 0; index < count; index++) {
      const outIndex = this.outIndex + index;
      const center = Math.floor((outIndex * this.down) / this.up);
      const {start, end, weights} = this.kernel(outIndex % this.up);
      const first = center + start;
      let sum = 0;
      if (first >= this.base && center + end < totalIn) {
        const offset = first - this.base;
        for (let tap = 0; tap < weights.length; tap++) sum += this.buffer[offset + tap] * weights[tap];
      } else {
        const from = Math.max(0, this.base - first);
        const to = Math.min(weights.length, totalIn - first);
        for (let tap = from; tap < to; tap++) sum += this.buffer[first + tap - this.base] * weights[tap];
      }
      output[index] = sum;
    }
    this.outIndex = targetOut;
    if (final) {
      this.base = totalIn;
      this.length = 0;
    } else {
      const nextCenter = Math.floor((this.outIndex * this.down) / this.up);
      const drop = Math.max(0, nextCenter - this.halfWidth - this.base);
      if (drop > 0) {
        this.buffer.copyWithin(0, drop, this.length);
        this.length -= drop;
        this.base += drop;
      }
    }
    return output;
  }
}

export class StreamingUtterance {
  constructor(language, rate, {onPartial = null} = {}) {
    const inputRate = Math.round(rate);
    const url = new URL("/asr/stream", location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.search = new URLSearchParams({language, rate: targetRate});
    this.socket = new WebSocket(url);
    this.rate = targetRate;
    this.resampler = inputRate === targetRate ? null : new StreamResampler(inputRate, targetRate);
    this.onPartial = onPartial;
    this.chunks = [];
    this.frames = 0;
    this.sentFrames = 0;
    this.ended = false;
    this.limit = null;
    this.result = new Promise(resolve => { this.resolve = resolve; });
    this.socket.onopen = () => this.flush();
    this.socket.onclose = this.socket.onerror = () => this.close();
    this.socket.onmessage = event => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "partial" && typeof message.text === "string") {
          this.onPartial?.(message.text);
        } else if (message.type === "final" && typeof message.text === "string") {
          this.close(message.text);
        }
      } catch {
        this.close();
      }
    };
  }

  get connected() {
    return this.socket.readyState === WebSocket.OPEN;
  }

  append(chunks) {
    if (!this.resolve || this.ended) return;
    for (const chunk of chunks) {
      if (!chunk.length) continue;
      const samples = this.resampler ? this.resampler.push(chunk) : chunk;
      if (!samples.length) continue;
      this.chunks.push(samples);
      this.frames += samples.length;
    }
    if (this.frames > this.rate * 2) this.close();
    else if (this.frames >= this.rate * .04) this.flush();
  }

  flush() {
    if (!this.connected) return;
    if (this.socket.bufferedAmount > this.rate * 2) {
      this.close();
      return;
    }
    const maxPacketFrames = Math.floor(this.rate / 2);
    while (this.frames) {
      const batchFrames = Math.min(this.frames, maxPacketFrames);
      const data = new DataView(new ArrayBuffer(batchFrames * 2));
      let written = 0;
      while (written < batchFrames) {
        const chunk = this.chunks[0];
        const take = Math.min(chunk.length, batchFrames - written);
        for (let index = 0; index < take; index++) {
          const sample = Math.max(-1, Math.min(1, chunk[index]));
          data.setInt16((written + index) * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
        }
        written += take;
        if (take === chunk.length) this.chunks.shift();
        else this.chunks[0] = chunk.subarray(take);
      }
      this.frames -= batchFrames;
      this.sentFrames += batchFrames;
      this.socket.send(data.buffer);
    }
    if (this.ended) {
      if (this.sentFrames) this.socket.send("end");
      else this.close("");
    }
  }

  finish() {
    if (!this.resolve || this.ended) return;
    if (this.socket.readyState !== WebSocket.CONNECTING && this.socket.readyState !== WebSocket.OPEN) {
      this.close();
      return;
    }
    if (this.resampler) {
      const tail = this.resampler.flush();
      if (tail.length) {
        this.chunks.push(tail);
        this.frames += tail.length;
      }
    }
    this.ended = true;
    this.limit = setTimeout(() => this.close(), 2500);
    this.flush();
  }

  close(result = null) {
    if (!this.resolve) return;
    clearTimeout(this.limit);
    this.chunks = [];
    this.frames = 0;
    this.resampler = null;
    this.onPartial = null;
    if (this.socket.readyState === WebSocket.CONNECTING || this.socket.readyState === WebSocket.OPEN) {
      this.socket.close();
    }
    this.resolve(result);
    this.resolve = null;
  }
}
