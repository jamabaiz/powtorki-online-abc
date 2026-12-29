// Every recording the game needs, from the same data as the game: { id, file, language, kind, text, say }.
// `say` is what a voice reads. A letter is given as its name is spoken, because models read a lone letter badly.
// Sounds between slashes are read as they are: a final ę in a word would lose its nasal sound.
import { LANGUAGES } from '@abc/shared/core/languages.ts';
import { voiceFile } from '@abc/shared/core/voice.ts';
import { PACKS } from '../../src/core/languages.ts';
import { tasks } from '../../src/core/tasks.ts';

const names = (text) => Object.fromEntries(text.trim().split(/\s*,\s*/).map((pair) => pair.split('=')));
const LETTER_NAMES = {
  pl: names('A=a, Ą=ą, B=be, C=ce, Ć=cie, D=de, E=e, Ę=/ɛ̃/, F=ef, G=gie, H=ha, I=i, J=jot, K=ka, L=el, Ł=eł, M=em, N=en, Ń=eń, O=o, Ó=o z kreską, P=pe, R=er, S=es, Ś=eś, T=te, U=u, W=wu, Y=igrek, Z=zet, Ź=ziet, Ż=żet'),
  en: names('A=a, B=bee, C=see, D=dee, E=ee, F=eff, G=gee, H=aitch, I=eye, J=jay, K=kay, L=ell, M=em, N=en, O=oh, P=pee, Q=cue, R=ar, S=ess, T=tee, U=you, V=vee, W=double you, X=ex, Y=why, Z=zed'),
};

export function clips() {
  return LANGUAGES.flatMap((language) => {
    const { modes, letters } = PACKS[language];
    const kinds = { letter: tasks('letters', language, { letters, words: [] }), syllable: modes.includes('syllables') ? tasks('syllables', language) : [], word: tasks('words', language) };
    return Object.entries(kinds).flatMap(([kind, all]) => all.map(({ id, text }) => {
      const say = kind === 'letter' ? LETTER_NAMES[language][text] : text.toLowerCase();
      if (!say) throw new Error(`${id} has no spoken form`);
      return { id, file: voiceFile(id), language, kind, text, say };
    }));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = clips(), count = {};
  for (const { language, kind } of all) count[`${language} ${kind}`] = (count[`${language} ${kind}`] ?? 0) + 1;
  if (process.argv.includes('--json')) console.log(JSON.stringify(all, null, 1)); else console.log(count, all.length, 'clips');
}
