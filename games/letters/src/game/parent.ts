// The screen for the parent: which letters are in play, and own words. It opens from the menu only
// after a long press, so a child does not get there by accident.
import { MAX_OWN_WORD, readWord, type Choice } from '../core/choices.ts';
import { KEY_ORDERS, type KeyOrder } from '../core/input.ts';
import { LANGUAGES, PACKS, type Language } from '../core/languages.ts';
import { syllablesInPlay } from '../core/tasks.ts';
import { flatLetter } from '../letters/flat.ts';
import { choiceFor, saveChoice, saveSettings, settings } from './storage.ts';
import { ui } from './text.ts';

const HOLD = 2000;
const button = document.querySelector<HTMLElement>('#open-parent')!, dialog = document.querySelector<HTMLDialogElement>('#parent')!;
const page = dialog.querySelector<HTMLElement>('div')!;
let language: Language = 'pl';

// ---------- opening ----------
let timer = 0, telling = 0;
function hold() { if (timer) return; button.classList.remove('hint'); button.classList.add('holding'); timer = window.setTimeout(() => { release(); open(); }, HOLD); }
function release(tooSoon = false) {
  if (!timer) return;
  clearTimeout(timer); timer = 0;
  button.classList.remove('holding');
  button.classList.toggle('hint', tooSoon);
  clearTimeout(telling);
  if (tooSoon) telling = window.setTimeout(() => button.classList.remove('hint'), 3000);
}
button.addEventListener('pointerdown', hold);
for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) button.addEventListener(type, () => release(true));
button.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) hold(); });
button.addEventListener('keyup', () => release(true));
button.addEventListener('contextmenu', (e) => e.preventDefault());

function open() { language = settings.language; draw(); dialog.showModal(); }

// ---------- the page ----------
function draw() {
  page.innerHTML = `<h2>${ui.parentTitle}</h2>
    <div class="row" role="group" aria-label="${ui.learn}">${LANGUAGES.map((l) => `<button type="button" data-language="${l}">${ui.languages[l]}</button>`).join('')}</div>
    <section><h3>${ui.letters}</h3>
      <div class="letters">${PACKS[language].letters.map((ch) => `<button type="button" data-letter="${ch}" aria-label="${ch}">${flatLetter(ch)}</button>`).join('')}</div>
      <div class="row">${(['start', 'all', 'none'] as const).filter((set) => set !== 'start' || marked()).map((set) => `<button type="button" data-set="${set}">${ui.letterSets[set]}</button>`).join('')}</div>
      <p id="letters-info" aria-live="polite"></p></section>
    <section><h3>${ui.ownWords}</h3><p>${ui.ownWordsInfo}</p>
      <form novalidate><input name="word" aria-label="${ui.ownWord}" placeholder="${ui.ownWord}" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" /><button>${ui.add}</button></form>
      <p id="word-error" role="alert"></p><ul></ul></section>
    <section><h3>${ui.keys}</h3>
      <div class="row" role="group" aria-label="${ui.keys}">${KEY_ORDERS.map((order) => `<button type="button" data-keys="${order}">${ui.keyOrders[order]}</button>`).join('')}</div>
      <p id="keys-info" aria-live="polite"></p></section>
    <p class="note">${ui.onDevice} ${ui.voices(link('Wilga 1.5 (lion-ai)', 'https://huggingface.co/lion-ai/wilga-1.5'), link('CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/deed.pl'))}</p>`;
  refresh();
}
const link = (text: string, address: string) => `<a href="${address}" target="_blank" rel="noopener">${text}</a>`;
/** Whether the language has letters beyond those a child starts with. */
const marked = () => PACKS[language].letters.length > PACKS[language].alphabet.length;
/** Shows the choice without drawing the page again, so the focus stays where it is. */
function refresh() {
  const choice = choiceFor(language), { alphabet, syllables } = PACKS[language], shown = choice.letters.length || none ? choice.letters : alphabet;
  page.querySelectorAll<HTMLElement>('[data-language]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.language === language)));
  page.querySelectorAll<HTMLElement>('[data-letter]').forEach((b) => b.setAttribute('aria-pressed', String(shown.includes(b.dataset.letter!))));
  page.querySelectorAll<HTMLElement>('[data-keys]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.keys === settings.keys)));
  page.querySelector('#keys-info')!.textContent = ui.keysInfo[settings.keys];
  const info = [shown.length ? ui.lettersInfo : ui.lettersNone];
  if (syllables.length && shown.length) { const now = syllablesInPlay(language, choice); info.push(now === syllables ? ui.syllablesAll : ui.syllablesFrom(now.length)); }
  if (marked()) info.push(ui.marksInfo);
  page.querySelector('#letters-info')!.textContent = info.join(' ');
  page.querySelector('ul')!.innerHTML = choice.words.map((word) => `<li>${word}<button type="button" data-remove="${word}" aria-label="${ui.remove(word)}">×</button></li>`).join('');
}
/** The parent took all letters away and has not chosen new ones yet. */
let none = false;
function change(part: Partial<Choice>) { saveChoice(language, { ...choiceFor(language), ...part }); refresh(); }
function choose(letters: readonly string[]) {
  const { alphabet, letters: all } = PACKS[language];
  none = !letters.length;
  // The usual letters are saved as no choice, so they follow the game when it changes.
  const usual = letters.length === alphabet.length && alphabet.every((ch) => letters.includes(ch));
  change({ letters: usual ? [] : all.filter((ch) => letters.includes(ch)) });
}

page.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button'), { language: other, letter, set, remove, keys } = b?.dataset ?? {};
  const { alphabet, letters: all } = PACKS[language], choice = choiceFor(language);
  if (other) { language = other as Language; none = false; draw(); page.querySelector<HTMLElement>(`[data-language=${other}]`)!.focus(); }
  if (letter) { const now = choice.letters.length || none ? choice.letters : alphabet; choose(now.includes(letter) ? now.filter((ch) => ch !== letter) : [...now, letter]); }
  if (keys) { settings.keys = keys as KeyOrder; saveSettings(); refresh(); }
  if (set) choose(set === 'all' ? all : set === 'start' ? alphabet : []);
  if (remove) { change({ words: choice.words.filter((word) => word !== remove) }); page.querySelector('input')!.focus(); }
});
page.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = page.querySelector('input')!, word = readWord(input.value), { words } = choiceFor(language), error = page.querySelector('#word-error')!;
  error.textContent = !word ? ui.wordError(MAX_OWN_WORD) : words.includes(word) ? ui.wordTwice : '';
  if (error.textContent) return;
  change({ words: [...words, word!] });
  input.value = '';
});
dialog.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('dialog > button')) dialog.close(); });
dialog.addEventListener('close', () => { none = false; });
