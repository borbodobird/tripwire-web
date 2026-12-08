class FrameCollector extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Float32Array(2048);
    this.filled = 0;
  }

  process(inputs) {
    const channel = inputs[0][0];
    if (!channel) return true;

    let spot = 0;
    while (spot < channel.length) {
      const room = this.frame.length - this.filled;
      const take = Math.min(room, channel.length - spot);
      this.frame.set(channel.subarray(spot, spot + take), this.filled);
      this.filled += take;
      spot += take;

      if (this.filled === this.frame.length) {
        const copy = this.frame.slice();
        this.port.postMessage({ frame: copy }, [copy.buffer]);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor("frame-collector", FrameCollector);
