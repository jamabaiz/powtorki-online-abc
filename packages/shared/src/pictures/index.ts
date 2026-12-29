// The pictures of the game, one file for each emoji. `npm run pictures` fills this folder.
const FILES = import.meta.glob<string>('./*.svg', { eager: true, query: '?url', import: 'default' });

/** The address of a picture. The code names pictures by emoji, so the set can change without touching it. */
export function pictureUrl(emoji: string) {
  const url = FILES[`./${emoji.codePointAt(0)!.toString(16)}.svg`];
  if (!url) throw new Error(`No picture for ${emoji}. Run: npm run pictures -w @abc/shared`);
  return url;
}

/** A picture of several things is written as several emoji, from the back to the front: a forest is 🌲🌳🌲. */
export const partsOf = (picture: string) => picture.match(/\p{Extended_Pictographic}/gu)!;

const images = new Map<string, Promise<HTMLImageElement>>();
/** Loads a picture once. Asking early makes it ready when a task needs it. */
export function loadPicture(emoji: string) {
  let image = images.get(emoji);
  if (!image) {
    const img = new Image();
    img.src = pictureUrl(emoji);
    images.set(emoji, image = img.decode().then(() => img));
    // Without a connection the next task that needs it tries again.
    image.catch(() => images.delete(emoji));
  }
  return image;
}
