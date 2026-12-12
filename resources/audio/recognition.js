export class StreamingUtterance {
  constructor(language, rate, {onPartial = null} = {}) {
    const url = new URL("/asr/stream", location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.search = new URLSearchParams({language, rate});
    this.socket = new WebSocket(url);
    this.rate = rate;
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
      this.chunks.push(chunk);
      this.frames += chunk.length;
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
    this.ended = true;
    this.limit = setTimeout(() => this.close(), 2500);
    this.flush();
  }

  close(result = null) {
    if (!this.resolve) return;
    clearTimeout(this.limit);
    this.chunks = [];
    this.frames = 0;
    this.onPartial = null;
    if (this.socket.readyState === WebSocket.CONNECTING || this.socket.readyState === WebSocket.OPEN) {
      this.socket.close();
    }
    this.resolve(result);
    this.resolve = null;
  }
}
