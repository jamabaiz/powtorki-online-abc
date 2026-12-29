import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { clips } from '../../games/numbers/tools/audio/clips.mjs';

const folder = new URL('../../games/numbers/src/voice/', import.meta.url);
const files = readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.mp3')).map((name) => name.replaceAll('\\', '/'));

test('every number up to 20 has its own small recording, and there are no others', () => {
  assert.deepEqual(files.toSorted(), clips().map(({ file }) => `${file}.mp3`).toSorted());
  for (const file of files) assert.ok(statSync(new URL(file, folder)).size < 20_000, file);
});
test('the recordings say what the game shows now', () => {
  const made = Object.assign({}, ...['pl', 'en'].map((language) => JSON.parse(readFileSync(new URL(`${language}.json`, folder), 'utf8'))));
  for (const { id, say } of clips()) assert.equal(made[id]?.say, say, id);
});
