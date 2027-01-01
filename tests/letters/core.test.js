import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PICTURE_SIZES, TASKS_PER_CELEBRATION, createAlbum, readOldAlbums, readProgress, writeProgress } from '@abc/shared/core/album.ts';
import { MAX_OWN_WORD, readChoices, readWord, writeChoices } from '../../games/letters/src/core/choices.ts';
import { deck } from '@abc/shared/core/deck.ts';
import { keyOrder, letterOf, matches } from '@abc/shared/core/input.ts';
import { LANGUAGES, MAX_WORD_LENGTH, firstLettersOf, lettersOf } from '@abc/languages/index.ts';
import { HARDER_AFTER } from '@abc/shared/core/level.ts';
import { modesOf } from '../../games/letters/src/core/modes.ts';
import { BALLOONS, HINT, OWN_WORD_EVERY, createSession } from '../../games/letters/src/core/session.ts';
import { MIN_SYLLABLES, WAGONS, tasks } from '../../games/letters/src/core/tasks.ts';
import { THEMES, nextTheme } from '@abc/shared/core/themes.ts';

/** Repeatable random numbers. */
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const unique = (items) => new Set(items).size === items.length;
/** Types the whole current task and returns the last result. */
const solve = (session) => { let last; do last = session.press(session.wanted); while (!last.finished); return last; };

for (const language of LANGUAGES) {
  const alphabet = firstLettersOf(language), modes = modesOf(language);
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
}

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
  assert.deepEqual([word('KOT').length, word('KOT')[0].picture, word('ZOŚKA')[0].picture], [1, 'cat', undefined]);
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
    if (step.celebration) return { count, tiles, picture: step.picture, theme: step.theme };
  }
};
/** As many pictures as there are themes, each with its own, and two without. */
const PICTURES = [...THEMES.slice(1).map((theme) => ({ theme })), {}, {}];
const places = (n) => [...Array(n).keys()];
test('pictures grow, uncover tile by tile, bring their themes and end with a celebration', () => {
  const album = createAlbum(PICTURES);
  PICTURES.forEach(({ theme }, picture) => {
    const { tiles, tasksPerTile } = PICTURE_SIZES[Math.min(picture, PICTURE_SIZES.length - 1)];
    assert.deepEqual(album.current, { picture, tiles, tasksPerTile, uncovered: 0, tasksToNextTile: tasksPerTile });
    assert.deepEqual(finishPicture(album), { count: tiles * tasksPerTile, tiles: places(tiles), picture, theme });
  });
  assert.equal(album.current, null);
});
test('every picture takes at least as many tasks as the one before, and never more than 60', () => {
  const totals = PICTURE_SIZES.map((s) => s.tiles * s.tasksPerTile);
  totals.forEach((total, i) => assert.ok(total >= (totals[i - 1] ?? 1) && total <= 60));
});
test('free play and a full album celebrate every tenth task', () => {
  for (const album of [createAlbum([]), createAlbum([{}, {}], { finished: [1, 0], current: 0, tasks: 0 })]) {
    for (let i = 1; i <= 2 * TASKS_PER_CELEBRATION; i++) assert.deepEqual(album.advance(), { celebration: i % TASKS_PER_CELEBRATION === 0 });
  }
});
test('a theme from another game works here, and the next picture brings a new one', () => {
  const next = (elsewhere, saved) => createAlbum(PICTURES, saved, { earned: [], begun: [], ...elsewhere }).current.picture;
  assert.equal(next({ earned: ['disco', 'space'] }), 2);
  assert.equal(next({ earned: ['disco'], begun: ['space'] }), 2, 'the other game is about to bring space');
  assert.equal(next({ earned: THEMES.slice(1, -1), begun: THEMES.slice(-1) }), 9, 'the last theme may come from either game');
  assert.equal(next({ earned: THEMES }), 0, 'then the pictures that are left');
  const begun = { finished: [], current: 0, tasks: 19 };
  assert.equal(next({ earned: ['disco'] }, begun), 0, 'a picture that is begun stays');
  assert.equal(createAlbum(PICTURES, begun, { earned: ['disco'], begun: [] }).advance().theme, undefined, 'but its theme is not new');
});
test('an unfinished picture waits for the next visit', () => {
  const album = createAlbum(PICTURES);
  for (let i = 0; i < 27; i++) album.advance();
  const saved = readProgress(writeProgress(album.progress), PICTURES);
  assert.deepEqual(saved, { finished: [0], current: 1, tasks: 7 });
  assert.deepEqual(createAlbum(PICTURES, saved).current, album.current);
});
test('damaged or outdated saves never break the game', () => {
  for (const text of [null, '', '{', 'null', '7', '{"version":99}', '{"version":2}', '{"version":2,"finished":[0],"current":-1,"tasks":2}']) assert.equal(readProgress(text, PICTURES), null);
  assert.deepEqual(readProgress('{"version":2,"finished":[3,3,-1,99,null],"current":3,"tasks":2}', PICTURES), { finished: [3], current: 3, tasks: 2 });
  const album = createAlbum(PICTURES, { finished: [], current: 99, tasks: 9999 });
  assert.equal(album.current.uncovered, PICTURE_SIZES[0].tiles - 1);
  assert.equal(album.advance().celebration, true);
});

/** Two old albums with the same themes: `a` is at the even places of the new list and `b` at the odd ones. */
const TWO = THEMES.slice(1).flatMap((theme) => [{ theme }, { theme }]);
const OLD = { a: (n) => places(Math.min(n, 10)).map((i) => 2 * i), b: (n) => places(Math.min(n, 10)).map((i) => 2 * i + 1) };
const old = (albums) => readOldAlbums(JSON.stringify({ version: 1, albums }), TWO, OLD);
test('the tasks of old albums are added up', () => {
  assert.deepEqual(old({ a: { pictures: 0, tasks: 7 }, b: { pictures: 0, tasks: 8 } }), { finished: [], current: 0, tasks: 15 });
  assert.deepEqual(old({ a: { pictures: 0, tasks: 12 }, b: { pictures: 0, tasks: 12 } }), { finished: [0], current: 2, tasks: 4 });
  // 20 + 20 tasks paid for one theme and 20 tasks of the next picture, but both pictures stay.
  assert.deepEqual(old({ a: { pictures: 1, tasks: 0 }, b: { pictures: 1, tasks: 0 } }), { finished: [0, 1], current: 2, tasks: 20 });
  for (const text of [null, '', '{', 'null', '{"version":1}', '{"version":1,"albums":{"a":{"pictures":-1,"tasks":2},"b":null}}']) assert.deepEqual(readOldAlbums(text, TWO, OLD).finished, []);
});
test('no picture, theme or task of an old album is lost', () => {
  const themes = (which) => new Set(which.map((i) => TWO[i].theme)), tasksOf = [20, 30, 64, ...Array(7).fill(120), 1];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) for (const part of [0, 0.5, 0.99]) {
    const now = old({ a: { pictures: a, tasks: Math.floor(tasksOf[a] * part) }, b: { pictures: b, tasks: Math.floor(tasksOf[b] * part) } });
    for (const had of [...OLD.a(a), ...OLD.b(b)]) assert.ok(now.finished.includes(had));
    assert.ok(unique(now.finished));
    assert.ok(themes(now.finished).size >= Math.max(a, b));
    const album = createAlbum(TWO, now);
    assert.equal(album.progress.tasks, now.tasks, 'the tasks fit in the next picture');
    if (album.current && themes(now.finished).size < 10) assert.ok(!themes(now.finished).has(TWO[album.current.picture].theme));
  }
});
test('balloons go through all themes and start again', () => {
  assert.deepEqual(['pastoral', 'disco', 'space', 'underwater', 'school', 'sweets', 'forest', 'winter', 'playground', 'farm', 'orchard'].map(nextTheme), ['disco', 'space', 'underwater', 'school', 'sweets', 'forest', 'winter', 'playground', 'farm', 'orchard', 'pastoral']);
});

test('the keys follow the alphabet for letters and a keyboard for words, unless the parent chose otherwise', () => {
  assert.deepEqual([keyOrder(false, 'auto'), keyOrder(true, 'auto')], ['abc', 'qwerty']);
  assert.deepEqual([keyOrder(true, 'abc'), keyOrder(false, 'qwerty')], ['abc', 'qwerty']);
});

test('trains carry a piece of the alphabet in its order, and only letters in play are missing', () => {
  const choices = [[], ['A', 'Ł'], lettersOf('pl')].map((letters) => ({ letters, words: [] }));
  for (const language of LANGUAGES) for (const choice of language === 'pl' ? choices : choices.slice(0, 1)) {
    const alphabet = firstLettersOf(language), all = tasks('train', language, choice), inPlay = choice.letters.length ? choice.letters : alphabet;
    const line = lettersOf(language).filter((ch) => alphabet.includes(ch) || inPlay.includes(ch));
    assert.ok(unique(all.map((t) => t.id)));
    for (const { wagons, gaps, text } of all) {
      const places = wagons.map((ch) => line.indexOf(ch));
      assert.equal(wagons.length, WAGONS);
      // Neighbours in the alphabet. Ą comes after A only while it is in play.
      assert.deepEqual(places, places.map((_, i) => places[0] + i));
      assert.equal(text, gaps.map((i) => wagons[i]).join(''));
      assert.ok([...text].every((ch) => inPlay.includes(ch)));
    }
    assert.deepEqual(new Set(all.map((t) => t.text).filter((t) => t.length === 1)), new Set(inPlay));
  }
});
test('letters with marks ride on a train only while the parent has them on', () => {
  const first = (letters) => tasks('train', 'pl', { letters, words: [] })[0].wagons.join('');
  assert.deepEqual([[], ['A', 'Ć'], lettersOf('pl')].map(first), ['ABCD', 'ABCĆ', 'AĄBC']);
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
