// Runs beside the page while it listens: takes the microphone's sound and hands over 16,000 samples a second,
// which is what speech recognition works with, in tenths of a second.
registerProcessor('ear', class extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Int16Array(1600); this.n = 0; this.sum = 0; this.count = 0; this.pos = 0; }
  process([input]) {
    const ch = input[0]; if (!ch) return true;
    const step = 16000 / sampleRate;
    for (const v of ch) {
      this.sum += v; this.count++; this.pos += step;
      if (this.pos < 1) continue;
      this.pos -= 1;
      const x = Math.max(-1, Math.min(1, this.sum / this.count)); this.sum = 0; this.count = 0;
      this.out[this.n++] = x * 32767;
      if (this.n === this.out.length) { this.port.postMessage(this.out, [this.out.buffer]); this.out = new Int16Array(1600); this.n = 0; }
    }
    return true;
  }
});
