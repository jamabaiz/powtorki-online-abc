import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { voiceFile } from '../../games/letters/src/core/voice.ts';
import { clips } from '../../games/letters/tools/audio/clips.mjs';

const folder = new URL('../../games/letters/src/voice/', import.meta.url);
const files = readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.mp3')).map((name) => name.replaceAll('\\', '/'));

test('every letter, syllable and word has its own recording, and there are no others', () => {
  assert.deepEqual(files.toSorted(), clips().map(({ file }) => `${file}.mp3`).toSorted());
});
test('the recordings say what the game shows now', () => {
  const made = Object.assign({}, ...['pl', 'en'].map((language) => JSON.parse(readFileSync(new URL(`${language}.json`, folder), 'utf8'))));
  for (const { id, say } of clips()) assert.equal(made[id]?.say, say, id);
});
test('recordings are small', () => {
  const sizes = files.map((file) => statSync(new URL(file, folder)).size);
  assert.ok(Math.max(...sizes) < 20_000);
  assert.ok(sizes.reduce((a, b) => a + b) < 2_000_000);
});
test('file names work on every computer', () => {
  assert.equal(voiceFile('pl/letter/ą'), 'pl/letter/261');
  for (const { file } of clips()) assert.match(file, /^[a-z]+\/[a-z]+\/[a-z0-9-]+$/);
});
