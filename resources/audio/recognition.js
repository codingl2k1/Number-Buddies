const targetRate = 16000;
const filterZeroCrossings = 6;
const filterCutoff = .95;

export const OVERLAP_LEAD_IN_SECONDS = {zh: .04, en: .06};
export const TARGET_PRE_SPEECH_SECONDS = .24;
export const STRONG_OVERLAP_RMS = .09;
export const QUIET_EMPTY_RMS = .02;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function voiceThresholds({ambient = .001, broadcastAudio = false, musicLevel = 0} = {}) {
  if (broadcastAudio) {
    const broadcastFloor = musicLevel > 0 ? clamp(.032 + musicLevel * .05, .032, .065) : .024;
    return {
      onset: clamp(ambient * 3, broadcastFloor, .065),
      hold: clamp(ambient * 1.8, broadcastFloor * .45, .028),
    };
  }
  return {
    onset: clamp(ambient * 3, .0065, .027),
    hold: clamp(ambient * 2, .0035, .02),
  };
}

export function shouldSuppressQuietEmpty({
  automatic = false,
  wasTest = false,
  modal = false,
  transcript = "",
  peakRms = 0,
} = {}) {
  return Boolean(automatic && !wasTest && !modal && transcript === "" && peakRms < QUIET_EMPTY_RMS);
}

export function computeLeadInPadFrames({
  bufferedFrames = 0,
  voicedFrames = 0,
  rate = 48000,
  maxFrames = rate * 5,
  targetPreSpeechSeconds = TARGET_PRE_SPEECH_SECONDS,
} = {}) {
  const preSpeechFrames = Math.max(0, bufferedFrames - voicedFrames);
  const targetFrames = Math.round(rate * targetPreSpeechSeconds);
  if (preSpeechFrames >= targetFrames) return 0;
  const headroom = Math.max(0, maxFrames - bufferedFrames);
  return Math.min(targetFrames - preSpeechFrames, headroom);
}

export function classifyOverlapResult({
  transcript = "",
  number = null,
  question = null,
  endedDuringBroadcast = false,
  endedAt = 0,
  startedAt = 0,
  broadcastStartedAt = 0,
  lastBroadcastEndedAt = 0,
  peakRms = 0,
} = {}) {
  if (!question) return null;
  const strongSpeech = peakRms >= STRONG_OVERLAP_RMS;
  if (number === null) {
    if (strongSpeech) return null;
    if (transcript === null) return "overlap-error";
    return transcript.trim() ? "overlap-unrecognized" : "overlap-empty";
  }
  const isSpokenOperand = number === question.a || number === question.b;
  if (!isSpokenOperand) return null;
  const endedNearBroadcast = Boolean(
    endedDuringBroadcast || (lastBroadcastEndedAt && endedAt - lastBroadcastEndedAt < 180),
  );
  if (number !== question.answer && endedNearBroadcast) {
    return "overlap-operand";
  }
  const nearBroadcastStart = Boolean(broadcastStartedAt && startedAt - broadcastStartedAt < 320);
  if (number === question.answer && endedDuringBroadcast && nearBroadcastStart && !strongSpeech) {
    return "overlap-early";
  }
  return null;
}

export function voiceAnswerSubmission({question, number, decoder, deadline = false}) {
  const pending = question.pendingVoiceAnswer;
  const confirmed = pending?.number === number;
  if (number !== question.answer && !question.wrong && !confirmed && !deadline) return null;
  // A repeated number confirms the original utterance and its timing sample.
  return {confirmed, decoder: confirmed ? pending.decoder : decoder};
}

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
  constructor(language, rate, {onPartial = null, overlap = false} = {}) {
    const inputRate = Math.round(rate);
    const url = new URL("/asr/stream", location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const params = {language, rate: targetRate};
    if (overlap) params.overlap = "1";
    url.search = new URLSearchParams(params);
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
