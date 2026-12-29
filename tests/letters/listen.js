/** Notes how long each recording is that starts to play. Call it before the page opens. */
export const listen = (page) => page.addInitScript(() => {
  window.spoken = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...time) { window.spoken.push(this.buffer.duration); return start.apply(this, time); };
});
export const spoken = (page) => page.evaluate(() => window.spoken);
