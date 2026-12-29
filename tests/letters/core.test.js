import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PICTURE_SIZES, TASKS_PER_CELEBRATION, createAlbum, readAlbums, writeAlbums } from '../../games/letters/src/core/album.ts';
import { CONCEPTS, MAX_WORD_LENGTH } from '../../games/letters/src/core/concepts.ts';
import { deck } from '../../games/letters/src/core/deck.ts';
import { letterOf, matches } from '../../games/letters/src/core/input.ts';
import { LANGUAGES, PACKS } from '../../games/letters/src/core/languages.ts';
import { BALLOONS, HINT, createSession } from '../../games/letters/src/core/session.ts';
import { tasks } from '../../games/letters/src/core/tasks.ts';
import { nextTheme, unlockedThemes } from '../../games/letters/src/core/themes.ts';

/** Repeatable random numbers. */
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const unique = (items) => new Set(items).size === items.length;
/** Types the whole current task and returns the last result. */
const solve = (session) => { let last; do last = session.press(session.wanted); while (!last.finished); return last; };

for (const language of LANGUAGES) {
  const { alphabet, modes, syllables } = PACKS[language];
  test(`${language}: every task can be typed with the letters of its alphabet`, () => {
    for (const mode of modes) for (const { id, text } of tasks(mode, language)) {
      assert.ok(text.length && [...text].every((letter) => alphabet.includes(letter)), `${id}: ${text}`);
    }
  });
  test(`${language}: words fit the screen, have pictures and do not repeat`, () => {
    const words = tasks('words', language);
    assert.ok(words.length >= 40, `only ${words.length} words`);
    for (const { text, picture } of words) assert.ok(picture && text.length >= 2 && text.length <= MAX_WORD_LENGTH, text);
    assert.ok(unique(words.map((w) => w.text)));
  });
  test(`${language}: letters and syllables do not repeat`, () => assert.ok(unique(alphabet) && unique(syllables)));
}

test('concepts have unique names and pictures and at least one word', () => {
  assert.ok(unique(CONCEPTS.map((c) => c.id)) && unique(CONCEPTS.map((c) => c.picture)));
  for (const { id, words } of CONCEPTS) assert.ok(Object.keys(words).length, id);
});
test('every picture has a file', () => {
  const src = new URL('../../games/letters/src/', import.meta.url);
  const code = ['core/concepts.ts', 'game/pictures.ts', 'game/menu.ts'].map((file) => readFileSync(new URL(file, src), 'utf8')).join('');
  for (const emoji of code.match(/\p{Extended_Pictographic}/gu)) assert.ok(existsSync(new URL(`pictures/${emoji.codePointAt(0).toString(16)}.svg`, src)), emoji);
});
test('a word with the same meaning keeps its picture in both languages', () => {
  const cat = (language) => tasks('words', language).find((task) => task.id === `${language}/word/cat`);
  assert.deepEqual([cat('pl').text, cat('en').text], ['KOT', 'CAT']);
  assert.equal(cat('pl').picture, cat('en').picture);
});
test('English has no syllables mode', () => assert.throws(() => createSession('syllables', 'en')));

test('a deck shows everything once before it repeats, and never the same twice in a row', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const items = [1, 2, 3, 4], draw = deck(items, seeded(seed));
    const drawn = Array.from({ length: 20 }, draw);
    for (let i = 0; i < 20; i += 4) assert.deepEqual(drawn.slice(i, i + 4).sort(), items);
    drawn.forEach((item, i) => assert.notEqual(item, drawn[i - 1]));
  }
});
test('a deck of one item works', () => { const draw = deck(['A']); assert.deepEqual([draw(), draw()], ['A', 'A']); });

test('keys are read as letters, other keys are not', () => {
  assert.deepEqual(['a', 'A', 'ł', 'Shift', '7', ' ', 'Dead', 'F5', ''].map(letterOf), ['A', 'A', 'Ł', null, null, null, null, null, null]);
});
test('diacritics are forgiven', () => {
  assert.ok(matches('L', 'Ł') && matches('Ą', 'A') && matches('A', 'Ą') && matches('Ä', 'A'));
  assert.ok(!matches('A', 'E'));
});

test('a word is typed letter by letter', () => {
  const session = createSession('words', 'pl', seeded(3)), { text } = session.tasks[0];
  [...text].forEach((letter, i) => {
    assert.equal(session.wanted, letter);
    const result = session.press(letter.toLowerCase());
    assert.equal(result.index, i);
    assert.equal(!!result.finished, i === text.length - 1);
  });
  assert.equal(session.solved, 1);
});
test('a mistake loses nothing', () => {
  const session = createSession('words', 'pl', seeded(3));
  session.press(session.wanted);
  const { wanted } = session;
  assert.deepEqual(session.press(wanted === 'X' ? 'Q' : 'X'), { type: 'miss' });
  assert.equal(session.wanted, wanted);
  assert.equal(session.press(wanted).type, 'hit');
});
test('keys are ignored between tasks, and a task cannot be skipped', () => {
  const session = createSession('letters', 'en', seeded(5));
  assert.throws(() => session.next());
  const { text } = session.tasks[0];
  solve(session);
  assert.equal(session.wanted, null);
  assert.deepEqual(session.press(text), { type: 'ignored' });
  assert.notEqual(session.next().text, text);
  assert.equal(session.press('Shift').type, 'ignored');
});
test('help comes after a pause or repeated mistakes, and goes away after a hit', () => {
  const session = createSession('syllables', 'pl', seeded(9));
  const wrong = () => session.press([...'QX'].find((c) => c !== session.wanted));
  session.wait(HINT.afterSeconds - 0.1); assert.equal(session.hint, false);
  session.wait(0.2); assert.equal(session.hint, true);
  session.press(session.wanted); assert.equal(session.hint, false);
  wrong(); assert.equal(session.hint, false);
  wrong(); assert.equal(session.hint, true);
  session.press(session.wanted);
  session.wait(60); assert.equal(session.hint, false, 'no help while the task leaves the stage');
});
test('balloons always carry different letters and can be popped in any order', () => {
  const session = createSession('balloons', 'pl', seeded(11));
  for (let i = 0; i < 200; i++) {
    assert.equal(session.tasks.length, BALLOONS);
    assert.ok(unique(session.tasks.map((t) => t.text)));
    const index = i % BALLOONS, { text } = session.tasks[index];
    const result = session.press(text);
    assert.equal(result.index, index);
    assert.equal(result.finished.text, text);
    assert.equal(session.press(text).type, 'miss', 'a popped balloon is gone');
    session.next(index);
  }
  assert.equal(session.solved, 200);
});
test('balloons survive all being popped at once', () => {
  const session = createSession('balloons', 'en', seeded(13));
  for (const { text } of [...session.tasks]) session.press(text);
  assert.equal(session.wanted, null);
  assert.equal(session.press('A').type, 'ignored');
  for (let i = 0; i < BALLOONS; i++) session.next(i);
  assert.ok(session.wanted && unique(session.tasks.map((t) => t.text)));
});

/** Finishes tasks until a picture is done. Returns how many it took and the tiles in order. */
const finishPicture = (album) => {
  const tiles = [];
  for (let count = 1; ; count++) {
    const step = album.advance();
    if (step.tile !== undefined) tiles.push(step.tile);
    assert.equal(step.celebration, step.picture !== undefined, 'only a finished picture brings a celebration');
    if (step.celebration) return { count, tiles, picture: step.picture };
  }
};
test('pictures grow, uncover tile by tile and end with a celebration', () => {
  const album = createAlbum(5);
  for (let picture = 0; picture < 5; picture++) {
    const { tiles, tasksPerTile } = PICTURE_SIZES[Math.min(picture, PICTURE_SIZES.length - 1)];
    assert.deepEqual(album.current, { picture, tiles, uncovered: 0, tasksToNextTile: tasksPerTile });
    assert.deepEqual(finishPicture(album), { count: tiles * tasksPerTile, tiles: [...Array(tiles).keys()], picture });
  }
  assert.equal(album.current, null);
});
test('every picture takes at least as many tasks as the one before', () => {
  const totals = PICTURE_SIZES.map((s) => s.tiles * s.tasksPerTile);
  totals.forEach((total, i) => assert.ok(total >= (totals[i - 1] ?? 1)));
});
test('free play and a full album celebrate every tenth task', () => {
  for (const album of [createAlbum(0), createAlbum(2, { pictures: 2, tasks: 0 })]) {
    for (let i = 1; i <= 2 * TASKS_PER_CELEBRATION; i++) assert.deepEqual(album.advance(), { celebration: i % TASKS_PER_CELEBRATION === 0 });
  }
});
test('an unfinished picture waits for the next visit', () => {
  const album = createAlbum(3);
  for (let i = 0; i < 27; i++) album.advance();
  const saved = readAlbums(writeAlbums({ words: album.progress }));
  assert.deepEqual(saved, { words: { pictures: 1, tasks: 7 } });
  assert.deepEqual(createAlbum(3, saved.words).current, album.current);
});
test('damaged or outdated saves never break the game', () => {
  for (const text of [null, '', '{', 'null', '7', '{"version":99}', '{"version":1}', '{"version":1,"albums":{"words":{"pictures":-1,"tasks":2},"letters":null}}']) assert.deepEqual(readAlbums(text), {});
  const album = createAlbum(1, { pictures: 0, tasks: 9999 });
  assert.equal(album.current.uncovered, PICTURE_SIZES[0].tiles - 1);
  assert.equal(album.advance().celebration, true);
  assert.equal(createAlbum(1, { pictures: 50, tasks: 3 }).current, null);
});
test('finished pictures unlock their themes and the first theme is always there', () => {
  const pictures = [{ theme: 'disco' }, {}, { theme: 'disco' }];
  assert.deepEqual(unlockedThemes(pictures, 0), ['pastoral']);
  assert.deepEqual(unlockedThemes(pictures, 1), ['pastoral', 'disco']);
  assert.deepEqual(unlockedThemes(pictures, 3), ['pastoral', 'disco']);
});
test('balloons go through all themes and start again', () => {
  assert.deepEqual(['pastoral', 'disco', 'space', 'underwater'].map(nextTheme), ['disco', 'space', 'underwater', 'pastoral']);
});
