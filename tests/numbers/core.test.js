import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGES } from '@abc/languages/index.ts';
import { HARDER_AFTER } from '@abc/shared/core/level.ts';
import { USUAL, OPERATIONS, RANGES, readChoice, writeChoice } from '../../games/numbers/src/core/choices.ts';
import { numberWords } from '../../games/numbers/src/core/numbers.ts';
import { LARGEST, places, rowsFor, seeded } from '../../games/numbers/src/core/places.ts';
import { HINT, MOST_FOOD, createSession } from '../../games/numbers/src/core/session.ts';
import { MODES, MOST_THINGS, sums } from '../../games/numbers/src/core/tasks.ts';
import { THINGS, MEALS } from '../../games/numbers/src/core/things.ts';

const open = (mode, { language = 'pl', choice = USUAL, seed = 1, beginner = true } = {}) => createSession(mode, language, choice, () => beginner, seeded(seed));
/** Does what the session asks for until the task is finished. */
function solve(session) {
  for (let i = 0; session.wanted !== null; i++) { assert.ok(i < 40); assert.notEqual(session.press(session.wanted).type, 'miss'); }
}
const ask = (session, count) => Array.from({ length: count }, () => { const { task } = session; solve(session); session.next(); return task; });

for (const language of LANGUAGES) for (const mode of MODES) test(`${language} ${mode}: a child can solve every task`, () => {
  for (const range of RANGES) for (const task of ask(open(mode, { language, choice: { ...USUAL, range } }), 60)) {
    assert.ok(task.n >= 0 && task.n <= (mode === 'sums' || mode === 'train' ? range : 10), JSON.stringify(task));
    if (mode !== 'feed') assert.match(task.answer, mode === 'words' ? /^\p{Lu}+$/u : /^\d{1,4}$/u);
  }
});
test('numbers come in order first and then shuffled', () => {
  const first = (mode, count) => ask(open(mode), count).map((t) => t.n);
  assert.deepEqual(first('digits', 10), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(first('words', 10), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(first('numerals', 11), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const words = first('words', 21).slice(10);
  assert.notDeepEqual(words, words.toSorted((a, b) => a - b));
  assert.deepEqual(words.toSorted((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
test('every sum of every range stays between 0 and the range', () => {
  for (const range of RANGES) for (const operations of OPERATIONS) {
    const all = sums({ range, operations, pictures: true });
    for (const { a, sign, b, n } of all) {
      assert.equal(n, sign === '+' ? a + b : a - b);
      assert.ok(n >= 0 && n <= range && a > 0 && b > 0 && a <= range);
      assert.ok(operations === 'both' || (operations === 'plus') === (sign === '+'));
    }
    // Every result from 0 appears, and only 1 cannot be a sum of two numbers above zero.
    const results = new Set(all.map((sum) => sum.n));
    assert.equal(results.size, { both: range + 1, plus: range - 1, minus: range }[operations]);
  }
});
test('things to find are mixed with others, and never too many', () => {
  for (const { n, wanted, things } of ask(open('find'), 200)) {
    assert.equal(things.filter((t) => t === wanted).length, n);
    assert.ok(things.length > n && things.length <= MOST_THINGS && new Set(things).size >= 3);
  }
});
test('up to four things stand in one row, and up to ten in two halves', () => {
  const rows = (count) => rowsFor(count, 1).join('+');
  assert.deepEqual([1, 4, 5, 6, 7, 8, 9, 10].map(rows), ['1', '4', '3+2', '3+3', '4+3', '4+4', '5+4', '5+5']);
  for (const aspect of [0.7, 1, 2.5, 6]) for (let count = 11; count <= 20; count++) {
    const all = rowsFor(count, aspect);
    assert.equal(all.reduce((a, b) => a + b), count);
    assert.ok(all[0] - all.at(-1) <= 1);
  }
});
test('things stand in straight rows, never overlap and never leave their area', () => {
  for (const aspect of [0.7, 1, 1.4, 2.5]) for (let count = 1; count <= MOST_THINGS; count++) for (let seed = 0; seed < 20; seed++) {
    const { columns, rows, at } = places(count, aspect, seed), half = LARGEST / 2;
    assert.equal(at.length, count);
    assert.equal(new Set(at.map(([, y]) => y)).size, rows);
    at.forEach(([x, y], i) => {
      assert.ok(x >= half && y >= half && x <= columns - half && y <= rows - half);
      for (const [u, v] of at.slice(0, i)) assert.ok(Math.abs(x - u) >= LARGEST - 1e-9 || Math.abs(y - v) >= LARGEST - 1e-9);
    });
  }
});
test('help comes in two steps and goes back to counting after a hit', () => {
  const session = open('count');
  session.wait(HINT.afterSeconds - 0.1); assert.equal(session.hint, 0);
  session.wait(0.1); assert.equal(session.hint, 1);
  session.wait(HINT.afterSeconds); assert.equal(session.hint, 2);
  solve(session); assert.equal(session.hint, 0);
  session.next();
  const wrong = String((session.task.n + 1) % 10);
  session.press(wrong); assert.equal(session.hint, 0);
  session.press(wrong); assert.equal(session.hint, 1);
  session.press(wrong); session.press(wrong); assert.equal(session.hint, 2);
});
test('without anything to count help shows the key at once', () => {
  for (const [mode, choice] of [['digits', USUAL], ['words', USUAL], ['sums', { ...USUAL, pictures: false }], ['numerals', USUAL]]) {
    const session = open(mode, { choice });
    session.wait(HINT.afterSeconds);
    assert.equal(session.hint, 2, mode);
  }
});
test('after the first picture help never shows a digit key', () => {
  const last = (mode, choice = USUAL) => {
    const session = open(mode, { choice, beginner: false });
    for (let i = 0; i < 4; i++) session.wait(HINT.afterSeconds);
    return session.hint;
  };
  for (const mode of ['count', 'find', 'sums', 'train', 'ten']) assert.equal(last(mode), 1, mode);
  assert.equal(last('digits'), 0);
  assert.equal(last('sums', { ...USUAL, pictures: false }), 0);
  // These keys are letters and food.
  assert.equal(last('words'), 2);
  assert.equal(last('feed'), 2);
});
test('help does not count for a child who has begun to count by touch', () => {
  for (const mode of ['count', 'find']) for (const beginner of [true, false]) {
    const session = open(mode, { beginner });
    while (session.task.n < 2) { solve(session); session.next(); }
    const { things, wanted } = session.task, [first, ...others] = things.flatMap((t, i) => (t === wanted ? [i] : []));
    assert.equal(session.touch(first), 1);
    for (let i = 0; i < 4; i++) session.wait(HINT.afterSeconds);
    for (let i = 0; i < 4; i++) session.press(String((session.task.n + 1) % 10));
    assert.equal(session.hint, 0);
    // The child goes on where it stopped. With everything counted a beginner may still look for the digit.
    assert.deepEqual(others.map((i) => session.touch(i)), others.map((_, i) => i + 2));
    session.wait(HINT.afterSeconds);
    assert.equal(session.hint, beginner ? 2 : 0);
    solve(session); session.next(); session.wait(HINT.afterSeconds);
    assert.equal(session.hint, 1);
  }
});
test('E counts for Ę and a key that is no digit is no miss', () => {
  const word = open('words');
  for (let n = 1; n < 5; n++) { solve(word); word.next(); }
  assert.equal(word.task.answer, 'PIĘĆ');
  assert.deepEqual([...'piec'].map((ch) => word.press(ch).type), ['hit', 'hit', 'hit', 'hit']);
  assert.deepEqual(open('digits').press('A'), { type: 'ignored' });
  assert.deepEqual(open('digits').press('F5'), { type: 'ignored' });
  assert.deepEqual(open('words').press('5'), { type: 'ignored' });
});
test('touching counts each thing once', () => {
  const session = open('find'), { things, wanted, n } = session.task;
  const right = things.flatMap((t, i) => (t === wanted ? [i] : [])), wrong = things.findIndex((t) => t !== wanted);
  assert.equal(session.touch(wrong), 0);
  assert.deepEqual(right.map((i) => session.touch(i)), Array.from({ length: n }, (_, i) => i + 1));
  assert.equal(session.touch(right[0]), null);
  assert.equal(open('digits').touch(0), null);
});
test('an animal can be given food, relieved of it, and has to get the right number', () => {
  const session = open('feed'), { n } = session.task;
  assert.equal(session.press('Enter').type, 'ignored');
  assert.equal(session.press('Backspace').type, 'ignored');
  for (let i = 1; i <= MOST_FOOD; i++) assert.deepEqual(session.press(' '), { type: 'given', given: i });
  assert.equal(session.press(' ').type, 'ignored');
  assert.deepEqual(session.press('Enter'), { type: 'miss', given: MOST_FOOD });
  assert.equal(session.wanted, 'Backspace');
  while (session.given > n) session.press('Backspace');
  assert.equal(session.wanted, 'Enter');
  assert.deepEqual(session.press('Enter'), { type: 'hit', index: 0, finished: true });
  assert.equal(new Set(ask(open('feed'), MEALS.length).map((t) => t.animal)).size, MEALS.length);
});
test('trains lose a second number after a while, and get it back when a child needs help', () => {
  const session = open('train');
  assert.ok(ask(session, HARDER_AFTER).every((t) => t.gaps.length === 1));
  assert.ok(ask(session, 5).every((t) => t.gaps.length === 2));
  for (let i = 0; i < 2; i++) { assert.equal(session.task.gaps.length, 2); session.wait(HINT.afterSeconds); solve(session); session.next(); }
  assert.ok(ask(session, HARDER_AFTER).every((t) => t.gaps.length === 1));
  assert.equal(session.task.gaps.length, 2);
});
test('the choice of the parent survives a save, and damage brings the usual one', () => {
  const choice = { range: 20, operations: 'minus', pictures: false };
  assert.deepEqual(readChoice(writeChoice(choice)), choice);
  for (const text of [null, '', '{', 'null', '7', '[]', '{"version":9,"range":20}', '{"version":1,"range":7,"operations":"times"}']) assert.deepEqual(readChoice(text), USUAL);
});
test('the content is complete', () => {
  assert.equal(new Set(THINGS).size, THINGS.length);
  assert.equal(new Set(MEALS.flat()).size, MEALS.length * 2);
  for (const language of LANGUAGES) assert.equal(new Set(numberWords(language)).size, 11);
});
