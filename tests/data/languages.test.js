// What every language has to bring, and whether its recordings fit it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { LANGUAGES, PACKS, firstLettersOf, lettersOf, voiceFile } from '@abc/languages/index.ts';
import { clips } from '@abc/languages/tools/clips.mjs';

const folder = new URL('../../languages/', import.meta.url), json = (url) => JSON.parse(readFileSync(url, 'utf8'));
const pictures = json(new URL('../../assets/pictures/catalog.json', import.meta.url));
const shapes = ['fredoka', 'block', 'plump', 'slab'].map((font) => [font, json(new URL(`../../assets/letters/${font}.json`, import.meta.url))]);
const unique = (items) => new Set(items).size === items.length;

for (const language of LANGUAGES) {
  const { name, learn, voice, syllables = [], words = {}, numbers = [] } = PACKS[language], letters = lettersOf(language);
  test(`${language}: has names, a voice and a flag`, () => assert.ok(name && learn && voice && existsSync(new URL(`${language}/flag.svg`, folder))));
  test(`${language}: every letter can be drawn in all fonts`, () => {
    for (const letter of letters) for (const [font, shape] of shapes) assert.ok(shape[letter], `${letter} in ${font}. Run: npm run outlines -w @abc/assets`);
  });
  test(`${language}: nothing repeats, and everything is written with its letters`, () => {
    const first = firstLettersOf(language);
    for (const list of [first, syllables, Object.values(words), numbers]) assert.ok(unique(list));
    assert.deepEqual(first, letters.filter((letter) => first.includes(letter)), 'in the order of the alphabet');
    for (const text of [...first, ...syllables, ...Object.values(words), ...numbers.map((n) => n.toUpperCase())]) assert.ok([...text].every((letter) => letters.includes(letter)), text);
  });
  test(`${language}: every word has a picture`, () => { for (const picture of Object.keys(words)) assert.ok(picture in pictures, picture); });
  test(`${language}: counts to 20, or has no numbers`, () => assert.ok([0, 21].includes(numbers.length)));
  test(`${language}: every recording is there, small, and says what the games show now`, () => {
    const mine = clips().filter((clip) => clip.language === language), made = json(new URL(`${language}/voice/made.json`, folder));
    const files = readdirSync(new URL(`${language}/voice/`, folder), { recursive: true }).filter((file) => file.endsWith('.mp3')).map((file) => `${language}/voice/${file.replaceAll('\\', '/')}`);
    assert.deepEqual(files.toSorted(), mine.map(({ file }) => `${file}.mp3`).toSorted());
    for (const { id, say } of mine) assert.equal(made[id]?.say, say, id);
    const sizes = files.map((file) => statSync(new URL(file, folder)).size);
    assert.ok(Math.max(...sizes) < 20_000 && sizes.reduce((a, b) => a + b) < 1_500_000);
  });
}
test('file names of recordings work on every computer', () => {
  assert.equal(voiceFile('pl/letter/ą'), 'pl/voice/letter/261');
  for (const { file } of clips()) assert.match(file, /^[a-z]+\/voice\/[a-z]+\/[a-z0-9-]+$/);
});
