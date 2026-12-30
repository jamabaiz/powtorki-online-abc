// Every recording the games need, from language.json of each language: { id, file, kind, language, text, say, digits }.
// `say` is what a voice reads, and `digits` is how speech recognition may write a number.
import { LANGUAGES, PACKS, voiceFile, voiceId } from '../index.ts';

export function clips() {
  return LANGUAGES.flatMap((language) => {
    const { alphabet, syllables = [], words = {}, numbers = [] } = PACKS[language];
    const clip = (kind, name, text, say = text.toLowerCase()) => { const id = voiceId(language, kind, name); return { id, file: voiceFile(id), language, kind, text, say }; };
    return [
      ...Object.entries(alphabet).map(([letter, name]) => clip('letter', letter, letter, name)),
      ...syllables.map((text) => clip('syllable', text, text)),
      ...Object.entries(words).map(([picture, text]) => clip('word', picture, text)),
      ...numbers.map((text, n) => ({ ...clip('number', n, text), digits: String(n) })),
    ];
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = clips(), count = {};
  for (const { language, kind } of all) count[`${language} ${kind}`] = (count[`${language} ${kind}`] ?? 0) + 1;
  if (process.argv.includes('--json')) console.log(JSON.stringify(all, null, 1)); else console.log(count, all.length, 'clips');
}
