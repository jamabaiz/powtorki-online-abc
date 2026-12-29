import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PICTURE_SIZES, TASKS_PER_CELEBRATION, createAlbum, readAlbums, writeAlbums } from '@abc/shared/core/album.ts';
import { MAX_OWN_WORD, readChoices, readWord, writeChoices } from '../../games/letters/src/core/choices.ts';
import { CONCEPTS, MAX_WORD_LENGTH } from '../../games/letters/src/core/concepts.ts';
import { deck } from '@abc/shared/core/deck.ts';
import { keyOrder, letterOf, matches } from '@abc/shared/core/input.ts';
import { LANGUAGES } from '@abc/shared/core/languages.ts';
import { HARDER_AFTER } from '@abc/shared/core/level.ts';
import { PACKS } from '../../games/letters/src/core/languages.ts';
import { BALLOONS, HINT, OWN_WORD_EVERY, createSession } from '../../games/letters/src/core/session.ts';
import { MIN_SYLLABLES, WAGONS, tasks } from '../../games/letters/src/core/tasks.ts';
import { nextTheme, unlockedThemes } from '@abc/shared/core/themes.ts';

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
  const root = new URL('../../', import.meta.url);
  for (const folder of ['games/', 'packages/', 'site/']) for (const file of readdirSync(new URL(folder, root), { recursive: true })) {
    if (!file.endsWith('.ts') || file.includes('node_modules')) continue;
    for (const emoji of readFileSync(new URL(folder + file, root), 'utf8').match(/\p{Extended_Pictographic}/gu) ?? []) assert.ok(existsSync(new URL(`packages/shared/src/pictures/${emoji.codePointAt(0).toString(16)}.svg`, root)), `${emoji} in ${file}`);
  }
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
  assert.ok(matches('Ż', 'z') && matches('Ż', 'ż') && !matches('Ż', 'ź'), 'another mark is another letter');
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

const texts = (mode, language, choice) => tasks(mode, language, choice).map((task) => task.text);
test('the parent chooses the letters', () => {
  const choice = { letters: ['A', 'Ą', 'M', 'T', 'O', 'E'], words: [] };
  for (const mode of ['letters', 'balloons']) assert.deepEqual(texts(mode, 'pl', choice), choice.letters);
  assert.deepEqual(texts('syllables', 'pl', choice), ['MA', 'ME', 'MO', 'TA', 'TE', 'TO']);
  assert.deepEqual(texts('syllables', 'pl', { letters: ['A', 'M'], words: [] }), texts('syllables', 'pl'), `fewer than ${MIN_SYLLABLES} syllables are too few`);
  assert.deepEqual(texts('words', 'pl', choice), texts('words', 'pl'));
});
test('a few letters bring only as many balloons', () => {
  for (const letters of [['A'], ['A', 'Ą', 'B']]) {
    const session = createSession('balloons', 'pl', seeded(17), { letters, words: [] });
    assert.equal(session.tasks.length, letters.length);
    for (let i = 0; i < 20; i++) { const index = i % letters.length; assert.equal(session.press(session.tasks[index].text).index, index); session.next(index); }
  }
});
test('own words come first and often', () => {
  const session = createSession('words', 'pl', seeded(19), { letters: [], words: ['ZOŚKA', 'KOT'] });
  const seen = [session.tasks[0]];
  for (let i = 1; i < 30; i++) { solve(session); seen.push(session.next()); }
  seen.forEach((task, i) => assert.equal(!!task.own, i % OWN_WORD_EVERY === 0, `${i}: ${task.text}`));
  const word = (text) => tasks('words', 'pl', { letters: [], words: ['ZOŚKA', 'KOT'] }).filter((task) => task.text === text);
  assert.deepEqual([word('KOT').length, word('KOT')[0].picture, word('ZOŚKA')[0].picture], [1, '🐱', undefined]);
  assert.ok(!texts('pictures', 'pl', { letters: [], words: ['ZOŚKA'] }).includes('ZOŚKA'));
});
test('own words are cleaned, and what cannot be typed is refused', () => {
  assert.deepEqual([' zośka ', 'Max', 'Michał'.normalize('NFD')].map(readWord), ['ZOŚKA', 'MAX', 'MICHAŁ']);
  for (const text of ['', 'A', 'ANNA MARIA', 'ALA-2', 'JÜRGEN', 'A'.repeat(MAX_OWN_WORD + 1)]) assert.equal(readWord(text), null, text);
});
test('choices survive a reload, and damaged ones never break the game', () => {
  const choices = { pl: { letters: ['A', 'Ą'], words: ['ZOŚKA'] }, en: { letters: [], words: [] } };
  assert.deepEqual(readChoices(writeChoices(choices)), choices);
  for (const text of [null, '{', '7', '{"version":99}']) assert.deepEqual(readChoices(text), {});
  assert.deepEqual(readChoices('{"version":1,"choices":{"pl":{"letters":["A",7,"?"],"words":["ALA","x y","ALA"]},"en":7}}'), { pl: { letters: ['A'], words: ['ALA'] }, en: { letters: [], words: [] } });
});
test('with A and Ą in the air each key pops its own balloon', () => {
  const session = createSession('balloons', 'pl', seeded(23), { letters: ['Ą', 'A'], words: [] });
  const plain = session.tasks.findIndex((task) => task.text === 'A');
  assert.equal(session.press('a').index, plain);
  assert.equal(session.press('a').index, 1 - plain, 'then A counts for Ą');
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
  const saved = readAlbums(writeAlbums({ words: album.progress }), ['words']);
  assert.deepEqual(saved, { words: { pictures: 1, tasks: 7 } });
  assert.deepEqual(createAlbum(3, saved.words).current, album.current);
});
test('damaged or outdated saves never break the game', () => {
  for (const text of [null, '', '{', 'null', '7', '{"version":99}', '{"version":1}', '{"version":1,"albums":{"words":{"pictures":-1,"tasks":2},"letters":null}}']) assert.deepEqual(readAlbums(text, ['letters', 'words']), {});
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

test('the keys follow the alphabet for letters and a keyboard for words, unless the parent chose otherwise', () => {
  assert.deepEqual([keyOrder(false, 'auto'), keyOrder(true, 'auto')], ['abc', 'qwerty']);
  assert.deepEqual([keyOrder(true, 'abc'), keyOrder(false, 'qwerty')], ['abc', 'qwerty']);
});

test('trains carry a piece of the alphabet in its order, and only letters in play are missing', () => {
  const choices = [{ letters: [], words: [] }, { letters: ['A', 'Ł'], words: [] }];
  for (const language of LANGUAGES) for (const choice of language === 'pl' ? choices : choices.slice(0, 1)) {
    const { alphabet, letters } = PACKS[language], all = tasks('train', language, choice), inPlay = choice.letters.length ? choice.letters : alphabet;
    assert.ok(unique(all.map((t) => t.id)));
    for (const { wagons, gaps, text } of all) {
      const places = wagons.map((ch) => letters.indexOf(ch));
      assert.equal(wagons.length, WAGONS);
      // Neighbours in the whole alphabet, Ą after A, whatever is in play.
      assert.deepEqual(places, places.map((_, i) => places[0] + i));
      assert.equal(text, gaps.map((i) => wagons[i]).join(''));
      assert.ok([...text].every((ch) => inPlay.includes(ch)));
    }
    assert.deepEqual(new Set(all.map((t) => t.text).filter((t) => t.length === 1)), new Set(inPlay));
  }
});
test('trains lose a second letter after a while, and get it back when a child needs help', () => {
  const session = createSession('train', 'pl', seeded(31)), gaps = () => session.tasks[0].gaps.length;
  for (let i = 0; i < HARDER_AFTER; i++) { assert.equal(gaps(), 1); solve(session); session.next(); }
  assert.equal(gaps(), 2);
  for (let i = 0; i < 2; i++) { session.wait(HINT.afterSeconds); solve(session); session.next(); }
  assert.equal(gaps(), 1);
});
test('a plain A for the Ą of a train counts only once help shows that key', () => {
  const session = createSession('train', 'pl', seeded(5), { letters: ['Ą'], words: [] });
  assert.equal(session.wanted, 'Ą');
  for (let i = 0; i < HINT.afterMisses; i++) assert.equal(session.press('a').type, 'miss');
  assert.equal(session.press('a').type, 'hit');
  session.next();
  assert.equal(session.press('ą').type, 'hit');
});
