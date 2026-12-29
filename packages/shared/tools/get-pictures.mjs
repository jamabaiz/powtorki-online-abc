// Copies the pictures that the games use from a ready set into src/pictures, one SVG file for each emoji.
// To try another set, change SET (for example 'fluent-emoji-flat' or 'twemoji'), run `npm run pictures`
// and replace the licence in src/pictures and in the README.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SET = 'noto', VERSION = '1.2.10';
/** Sparks and glows, by their place in the file. The outline of a sticker would turn them into blots. */
const WITHOUT = { noto: { rocket: [1, 2, 3], 'birthday-cake': [8], 'flying-saucer': [0, 1, 2, 3] } };

const src = new URL('../src/', import.meta.url), target = new URL('pictures/', src);
const top = fileURLToPath(new URL('../../../', import.meta.url));
const files = ['packages', 'games', 'site'].flatMap((folder) => readdirSync(join(top, folder), { recursive: true }).filter((file) => file.endsWith('.ts') && !file.includes('node_modules')).map((file) => join(top, folder, file)));
const code = files.map((file) => readFileSync(file, 'utf8')).join('');
const used = [...new Set(code.match(/\p{Extended_Pictographic}/gu))];

const folder = mkdtempSync(join(tmpdir(), 'pictures-'));
try {
  execFileSync('npm', ['pack', '--silent', `@iconify-json/${SET}@${VERSION}`], { cwd: folder });
  execFileSync('tar', ['xzf', readdirSync(folder)[0]], { cwd: folder });
  const read = (name) => JSON.parse(readFileSync(join(folder, 'package', name), 'utf8'));
  const { icons, width = 16, height = 16 } = read('icons.json'), names = read('chars.json');
  for (const file of readdirSync(target)) if (file.endsWith('.svg')) rmSync(new URL(file, target));
  for (const emoji of used) {
    const code = emoji.codePointAt(0).toString(16), name = names[code] ?? names[`${code}-fe0f`], icon = icons[name];
    if (!icon) throw new Error(`${SET} has no picture for ${emoji}`);
    const without = WITHOUT[SET]?.[name] ?? [];
    let place = 0;
    const body = icon.body.replace(/<(path|ellipse|circle)[^>]*\/>/g, (part) => (without.includes(place++) ? '' : part));
    // Firefox draws a picture on a canvas only when its size is given.
    writeFileSync(new URL(`${code}.svg`, target), `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${icon.width ?? width} ${icon.height ?? height}">${body}</svg>\n`);
  }
  console.log(`${SET}: ${used.length} pictures`);
} finally { rmSync(folder, { recursive: true }); }
