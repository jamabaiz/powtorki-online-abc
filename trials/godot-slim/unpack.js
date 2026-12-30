// The hosting sends .wasm and .pck as they are, so they are stored packed and are unpacked here, before Godot sees them.
(() => {
  const plain = window.fetch.bind(window), PACKED = /^index\.(wasm|pck)$/;
  const native = (() => { try { return !!new DecompressionStream('brotli'); } catch { return false; } })();
  // For browsers that cannot unpack Brotli by themselves: a small unpacker, 100 KB.
  const unpacker = native ? null : Promise.all([import('./brotli.js'), plain('brotli.wasm.gz.bin').then((r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())])
    .then(async ([lib, code]) => { await lib.default({ module_or_path: code }); return lib; });
  window.fetch = async (what, how) => {
    const name = String(what.url ?? what).split('?')[0].split('/').pop();
    if (!PACKED.test(name)) return plain(what, how);
    const got = await plain(`${name}.br.bin`, how);
    if (!got.ok) return got;
    const headers = { 'content-type': name.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' };
    if (native) return new Response(got.body.pipeThrough(new DecompressionStream('brotli')), { headers });
    const [lib, bytes] = await Promise.all([unpacker, got.arrayBuffer()]);
    return new Response(lib.decompress(new Uint8Array(bytes)), { headers });
  };
})();

// With ?pomiar at the end of the address the game shows its speed. It cannot find out how often the screen
// shows a new picture, so that is counted here while the game loads: over twelve pictures, as clocks in browsers are coarse.
const meterArgs = [];
if (/[?&]pomiar\b/.test(location.search)) {
  meterArgs.push('--', '--meter', '--hz=60');
  let times = [], best = Infinity;
  const count = (now) => {
    times.push(now);
    if (times.length > 12) { best = Math.min(best, (now - times[0]) / 12); meterArgs[2] = `--hz=${Math.round(1000 / best)}`; times = []; }
    if (document.querySelector('#status')) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
}
