// Fetches the pictures of pictures/catalog.json from a ready set of emoji, one SVG file for each name.
// To try another set, change SET (for example 'fluent-emoji-flat' or 'twemoji'), run `npm run pictures`
// and replace the licence in pictures/ and in the README. A picture with `null` in the catalog is our own and stays as it is.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SET = 'noto', VERSION = '1.2.10';
/** Sparks and glows, by their place in the file. The outline of a sticker would turn them into blots. */
const WITHOUT = { noto: { rocket: [1, 2, 3], cake: [8], ufo: [0, 1, 2, 3] } };

const target = new URL('../pictures/', import.meta.url), catalog = JSON.parse(readFileSync(new URL('catalog.json', target), 'utf8'));
const folder = mkdtempSync(join(tmpdir(), 'pictures-'));
try {
  execFileSync('npm', ['pack', '--silent', `@iconify-json/${SET}@${VERSION}`], { cwd: folder });
  execFileSync('tar', ['xzf', readdirSync(folder)[0]], { cwd: folder });
  const read = (name) => JSON.parse(readFileSync(join(folder, 'package', name), 'utf8'));
  const { icons, width = 16, height = 16 } = read('icons.json'), names = read('chars.json');
  for (const file of readdirSync(target)) if (file.endsWith('.svg') && !(file.slice(0, -4) in catalog)) rmSync(new URL(file, target));
  for (const [name, emoji] of Object.entries(catalog)) {
    // A list is made of other pictures.
    if (typeof emoji !== 'string') continue;
    const code = emoji.codePointAt(0).toString(16), icon = icons[names[code] ?? names[`${code}-fe0f`]];
    if (!icon) throw new Error(`${SET} has no picture for ${emoji}`);
    const without = WITHOUT[SET]?.[name] ?? [];
    let place = 0;
    const body = icon.body.replace(/<(path|ellipse|circle)[^>]*\/>/g, (part) => (without.includes(place++) ? '' : part));
    // Firefox draws a picture on a canvas only when its size is given.
    writeFileSync(new URL(`${name}.svg`, target), `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${icon.width ?? width} ${icon.height ?? height}">${body}</svg>\n`);
  }
} finally { rmSync(folder, { recursive: true }); }
