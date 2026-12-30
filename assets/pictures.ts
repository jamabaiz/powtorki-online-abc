// The pictures, by name: `cat` is pictures/cat.svg. pictures/catalog.json lists them, and `npm run pictures` fetches
// those from a ready set. A picture of one's own is a file in the folder and a line in the catalog.
import catalog from './pictures/catalog.json' with { type: 'json' };

const FILES = import.meta.glob<string>('./pictures/*.svg', { eager: true, query: '?url', import: 'default' });

export type PictureName = keyof typeof catalog;
/** A picture may be made of others, from the back to the front: a forest is three trees. */
export const partsOf = (name: string): readonly string[] => { const from = (catalog as Record<string, string | string[]>)[name]; return Array.isArray(from) ? from : [name]; };

export function pictureUrl(name: string) {
  const url = FILES[`./pictures/${name}.svg`];
  if (!url) throw new Error(`No picture is called ${name}`);
  return url;
}

const images = new Map<string, Promise<HTMLImageElement>>();
/** Loads a picture once. Asking early makes it ready when a task needs it. */
export function loadPicture(name: string) {
  let image = images.get(name);
  if (!image) {
    const img = new Image();
    img.src = pictureUrl(name);
    images.set(name, image = img.decode().then(() => img));
    // Without a connection the next task that needs it tries again.
    image.catch(() => images.delete(name));
  }
  return image;
}
