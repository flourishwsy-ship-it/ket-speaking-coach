class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._targetRate = 16000;
    this._chunkSize = 3200; // 200ms at 16kHz (halves WS packet rate)
    this._outBuffer = new Int16Array(this._chunkSize);
    this._outIndex = 0;
    this._srcRemainder = new Float32Array(0);
    this._srcPos = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    const channel = input[0];
    const ratio = sampleRate / this._targetRate;

    // Combine leftover tail with current frame for clean linear interpolation
    const prevLen = this._srcRemainder.length;
    const combined = new Float32Array(prevLen + channel.length);
    if (prevLen > 0) {
      combined.set(this._srcRemainder, 0);
    }
    combined.set(channel, prevLen);

    let pos = this._srcPos;
    while (pos + 1 < combined.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const sample = combined[idx] * (1 - frac) + combined[idx + 1] * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      this._outBuffer[this._outIndex++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;

      if (this._outIndex >= this._chunkSize) {
        let sumSq = 0;
        for (let i = 0; i < this._chunkSize; i++) {
          const norm = this._outBuffer[i] / 32768;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / this._chunkSize);
        const packet = this._outBuffer;
        this.port.postMessage({ pcm16: packet, rms }, [packet.buffer]);
        this._outBuffer = new Int16Array(this._chunkSize);
        this._outIndex = 0;
      }

      pos += ratio;
    }

    const consumed = Math.floor(pos);
    this._srcRemainder = combined.slice(consumed);
    this._srcPos = pos - consumed;
    return true;
  }
}

registerProcessor('pcm-processor', PcmProcessor);
