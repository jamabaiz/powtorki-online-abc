/** The file of a recording, without `.mp3`. Names keep to plain letters: `pl/letter/ą` is in `pl/letter/261`. */
export const voiceFile = (id: string) => id.replace(/[^\x21-\x7e]/gu, (ch) => String(ch.codePointAt(0)));
