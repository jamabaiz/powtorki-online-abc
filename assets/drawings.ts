// The drawings that become a part of the stage or of the page: landscapes, what belongs to a theme or a mode, and icons.
// They come with the code, because they are small and the first view needs most of them.
const FILES = import.meta.glob<string>(['./icons/*.svg', './modes/*/*.svg', './scenes/*.svg', './themes/*/*.svg'], { eager: true, query: '?raw', import: 'default' });

/** A drawing as SVG text, by its path: `themes/underwater/fish`. */
export function drawing(path: string) {
  const svg = FILES[`./${path}.svg`];
  if (!svg) throw new Error(`No drawing is called ${path}`);
  return svg;
}
export const hasDrawing = (path: string) => `./${path}.svg` in FILES;
/** What is inside a drawing, to be put into another one. */
export const insideOf = (path: string) => drawing(path).replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
