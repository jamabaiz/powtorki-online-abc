// node apply.mjs <copy of the repository>: puts the readout of speed into the web game of that copy.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
const theatre = `${process.argv[2]}/packages/shared/src/theatre`;
copyFileSync(new URL('./meter.ts', import.meta.url), `${theatre}/meter.ts`);
let code = readFileSync(`${theatre}/engine.ts`, 'utf8');
const put = (from, to) => {
  if (code.split(from).length !== 2) throw new Error(`Not exactly once in engine.ts: ${from}`);
  code = code.replace(from, () => to);
};
put(`import { createPace } from './pace.ts';`, `import { createPace } from './pace.ts';\nimport { createMeter } from './meter.ts';`);
put(`function resize() {\n  renderer.setPixelRatio(quality.settings.pixelRatio);`,
  `const meter = createMeter(renderer, () => renderer.render(scene, camera), () => quality.settings.pixelRatio);\nfunction resize() {\n  renderer.setPixelRatio(meter.ratio ?? quality.settings.pixelRatio);`);
put(`    if (!due(now)) return;`, `    const began = performance.now(), regular = due(now);\n    if (!meter.refresh(now) && !regular) return;`);
put(`    quality.frame(time);`, `    if (meter.ratio === undefined) quality.frame(time);`);
put(`    renderer.render(scene, camera);\n  });`, `    if (!meter.testing) renderer.render(scene, camera);\n    meter.frame(now, began);\n  });`);
writeFileSync(`${theatre}/engine.ts`, code);

// The copy may lie in a folder of the same site as the real game. It must not touch its progress and settings.
const storage = `${process.argv[2]}/packages/shared/src/page/storage.ts`;
const kept = readFileSync(storage, 'utf8');
if (kept.split('Item(key').length !== 4) throw new Error('storage.ts has changed');
writeFileSync(storage, kept.replaceAll('Item(key', "Item('measure.' + key"));
