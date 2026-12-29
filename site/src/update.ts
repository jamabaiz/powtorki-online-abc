// Brings a newly uploaded version to a browser that still keeps the old page. Many hosts say nothing about
// caching, and then a phone may show the old page for a long time, although all other files have new names.
import { game } from './games.ts';

/** The build writes the same text into the page and into version.json. Without a build there is none. */
const mine = document.querySelector<HTMLMetaElement>('meta[name=version]')?.content;
const PARAMETER = 'version', address = new URL(location.href);
/** The version this page was opened for. If the host still sent an old page, asking again would never end. */
let tried = address.searchParams.get(PARAMETER), newest = mine;
if (tried) { address.searchParams.delete(PARAMETER); history.replaceState(history.state, '', address); }

/** Opens the newest version, but only from the menu: never during a game or under an open window. */
export function update() {
  if (newest === mine || newest === tried || game.mode || document.querySelector('dialog[open]')) return;
  tried = newest!;
  const next = new URL(location.href);
  // No cache on the way knows this address.
  next.searchParams.set(PARAMETER, newest!);
  location.replace(next);
}
async function check() {
  try {
    const answer = await fetch(`./version.json?${Date.now()}`, { cache: 'no-store' });
    const { version } = await answer.json();
    if (!answer.ok || typeof version !== 'string' || version === mine || version === tried) return;
    // Replaces the page that the browser keeps, so the next visit starts with the new one.
    await fetch(location.pathname, { cache: 'reload' });
    newest = version;
    update();
  } catch { /* offline, or a host without the file: the game goes on as it is */ }
}
if (mine) {
  check();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  document.addEventListener('close', update, true);
}
