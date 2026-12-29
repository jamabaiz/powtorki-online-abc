// Every recording the game needs: { id, file, language, kind, text, say, digits }.
// `say` is what a voice reads, and `digits` is how speech recognition may write it.
import { LANGUAGES } from '@abc/shared/core/languages.ts';
import { voiceFile } from '@abc/shared/core/voice.ts';
import { RANGES } from '../../src/core/choices.ts';
import { numbers, voiceOf } from '../../src/core/numbers.ts';

const WORDS = {
  pl: 'zero jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście trzynaście czternaście piętnaście szesnaście siedemnaście osiemnaście dziewiętnaście dwadzieścia'.split(' '),
  en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '),
};
export const clips = () => LANGUAGES.flatMap((language) => numbers(0, Math.max(...RANGES)).map((n) => {
  const id = voiceOf(language, n), word = WORDS[language][n];
  return { id, file: voiceFile(id), language, kind: 'word', text: word, say: word, digits: String(n) };
}));

if (import.meta.url === `file://${process.argv[1]}`) console.log(process.argv.includes('--json') ? JSON.stringify(clips(), null, 1) : `${clips().length} clips`);
