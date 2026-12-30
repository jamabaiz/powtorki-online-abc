import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MEALS, THINGS } from '../../games/numbers/src/core/things.ts';

const root = new URL('../../', import.meta.url), text = (path) => readFileSync(new URL(path, root), 'utf8');
const files = (folder) => readdirSync(new URL(folder, root), { recursive: true }).map((file) => file.replaceAll('\\', '/'));
const names = files('assets/pictures/').filter((file) => file.endsWith('.svg')).map((file) => file.slice(0, -4));
const catalog = JSON.parse(text('assets/pictures/catalog.json'));

test('the catalog and the folder of pictures hold the same', () => {
  const single = Object.entries(catalog).filter(([, from]) => !Array.isArray(from)).map(([name]) => name);
  assert.deepEqual(names.toSorted(), single.toSorted());
  for (const from of Object.values(catalog)) if (Array.isArray(from)) assert.ok(from.length === 3 && from.every((name) => single.includes(name)), from);
});
test('everything to count and to feed has a picture', () => { for (const name of [...THINGS, ...MEALS.flat()]) assert.ok(names.includes(name), name); });
test('Firefox needs the size of a picture', () => { for (const name of names) assert.match(text(`assets/pictures/${name}.svg`), /^<svg [^>]*width="512" height="512"/, name); });
test('landscapes have all their parts', () => {
  for (const file of files('assets/scenes/')) for (const part of ['sky', 'sun', 'back', 'middle', 'front', 'strip']) assert.ok(text(`assets/scenes/${file}`).includes(`class="${part}"`), `${part} in ${file}`);
});
test('every drawing is used, and every drawing in use exists', () => {
  const code = ['games/', 'packages/', 'site/src/'].flatMap((folder) => files(folder).filter((file) => file.endsWith('.ts') && !file.includes('node_modules')).map((file) => text(folder + file))).join('') + text('site/index.html');
  const drawings = files('assets/').filter((file) => /^(icons|modes|themes)\/.*\.svg$/.test(file)).map((file) => file.slice(0, -4));
  const used = [...code.matchAll(/'((?:modes|themes)\/[\w/-]+)'/g)].map(([, path]) => path).concat([...code.matchAll(/data-icon="([\w-]+)"/g)].map(([, icon]) => `icons/${icon}`));
  for (const path of used) assert.ok(drawings.includes(path), path);
  // Those for albums are found by the name of the theme.
  for (const path of drawings) assert.ok(used.includes(path) || path.endsWith('/album'), `${path} is not used`);
});
