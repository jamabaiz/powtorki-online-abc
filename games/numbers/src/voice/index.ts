// The recordings of the game. `packages/shared/tools/audio/speak.py` fills this folder.
import { createVoices } from '@abc/shared/page/voices.ts';

export const voices = createVoices(import.meta.glob<string>('./*/*/*.mp3', { eager: true, query: '?url', import: 'default' }));
