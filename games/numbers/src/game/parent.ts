// The page for the parent: the range of numbers, the sums and the keys.
import { KEY_ORDERS, type KeyOrder } from '@abc/shared/core/input.ts';
import { saveSettings, settings } from '@abc/shared/page/storage.ts';
import { common } from '@abc/shared/page/text.ts';
import { OPERATIONS, RANGES, type Choice } from '../core/choices.ts';
import { choice, saveChoice } from './storage.ts';
import { ui } from './text.ts';

const page = document.createElement('div');
export const parent = { element: page, open: draw };

const row = (name: string, title: string, options: (readonly [value: string | number | boolean, text: string])[], info: string) => `<section><h3>${title}</h3>
  <div class="row" role="group" aria-label="${title}">${options.map(([value, text]) => `<button type="button" data-${name}="${value}">${text}</button>`).join('')}</div><p>${info}</p></section>`;
function draw() {
  page.innerHTML = `<h2>${common.parentTitle}</h2>`
    + row('range', ui.range, RANGES.map((n) => [n, ui.rangeTo(n)]), ui.rangeInfo)
    + row('operations', ui.operations, OPERATIONS.map((o) => [o, ui.operationNames[o]]), '')
    + row('pictures', ui.pictures, [[true, ui.picturesOn], [false, ui.picturesOff]], ui.picturesInfo)
    + row('keys', common.keys, KEY_ORDERS.map((o) => [o, common.keyOrders[o]]), ui.keysInfo)
    + `<p class="note">${common.onDevice}</p>`;
  refresh();
}
function refresh() {
  const now: Record<string, string> = { range: String(choice.range), operations: choice.operations, pictures: String(choice.pictures), keys: settings.keys };
  page.querySelectorAll<HTMLElement>('.row button').forEach((b) => { const [[name, value]] = Object.entries(b.dataset) as [[string, string]]; b.setAttribute('aria-pressed', String(now[name] === value)); });
}
page.addEventListener('click', (e) => {
  const { range, operations, pictures, keys } = (e.target as HTMLElement).closest('button')?.dataset ?? {};
  if (range) saveChoice({ range: Number(range) as Choice['range'] });
  if (operations) saveChoice({ operations: operations as Choice['operations'] });
  if (pictures) saveChoice({ pictures: pictures === 'true' });
  if (keys) { settings.keys = keys as KeyOrder; saveSettings(); }
  refresh();
});
