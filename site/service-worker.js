// Keeps the whole game in the browser, so it starts without a network and can live on the screen of a phone.
// The build puts three constants above this line: BUILD names all files of the build together, VERSION is the one
// of the page, and FILES says how many bytes each file has.
const SCOPE = new URL(registration.scope).pathname, FAMILY = `abc ${SCOPE} `, NAME = FAMILY + BUILD;
/** How long a weak network may hold up the start when the game is already here. */
const PATIENCE = 4000;
/** Few enough to leave room for the game that is being played meanwhile. */
const AT_ONCE = 4;

/** Files in `assets` have names that change with their content, so the copy of an older build is as good. */
const neverChanges = (file) => file.startsWith('assets/');
const stored = async (file) => (await caches.open(NAME)).match(SCOPE + file);

async function complete(file, answer) {
  const body = await answer.clone().blob();
  return answer.ok && body.size === FILES[file] && (file !== 'index.html' || (await body.text()).includes(`content="${VERSION}"`));
}
async function keep(cache, file) {
  const address = SCOPE + file;
  const old = neverChanges(file) && await caches.match(address);
  if (old) return cache.put(address, old);
  let answer = await fetch(address, { cache: neverChanges(file) ? 'default' : 'reload' });
  // While the files are being uploaded, one can be missing, cut off or still the old one. The browser may have kept it like that.
  if (!await complete(file, answer)) answer = await fetch(address, { cache: 'reload' });
  if (!await complete(file, answer)) throw new Error(`${file} is not complete yet`);
  return cache.put(address, answer);
}
// All files or none: if one fails, the build before stays in use and the browser tries again at the next visit.
addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(NAME), waiting = Object.keys(FILES);
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let file; (file = waiting.pop());) await keep(cache, file); }));
  await skipWaiting();
})()));
addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(FAMILY) && name !== NAME) await caches.delete(name);
  await clients.claim();
})()));

/** The page comes from the network whenever there is one, so nobody stays with an old version. */
async function page(request) {
  const kept = await stored('index.html'), asked = fetch(request, { cache: 'no-cache' });
  if (!kept) return asked;
  const late = new Promise((done) => { setTimeout(done, PATIENCE, kept); });
  return Promise.race([asked.then((answer) => (answer.ok || answer.type === 'opaqueredirect' ? answer : kept), () => kept), late]);
}
addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request, { origin, pathname } = new URL(url);
  if (method !== 'GET' || origin !== location.origin || !pathname.startsWith(SCOPE)) return;
  const file = pathname.slice(SCOPE.length), isPage = file === '' || file === 'index.html';
  // Everything else on the website, such as other folders and version.json, goes its usual way.
  if (isPage) { if (mode === 'navigate') e.respondWith(page(e.request)); }
  else if (Object.hasOwn(FILES, file)) e.respondWith(stored(file).then((answer) => answer ?? fetch(e.request)));
});
