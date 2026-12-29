/** Notes how long each recording is that starts to play, and which ones are cut short. Call it before the page opens. */
export const listen = (page) => page.addInitScript(() => {
  window.spoken = []; window.cut = [];
  const { start, stop } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (...time) { window.spoken.push(this.buffer.duration); return start.apply(this, time); };
  AudioBufferSourceNode.prototype.stop = function (...time) { window.cut.push(this.buffer.duration); return stop.apply(this, time); };
});
export const spoken = (page) => page.evaluate(() => window.spoken);
