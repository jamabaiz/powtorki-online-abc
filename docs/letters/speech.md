# Speech: notes for later stages

Collected on 2026-12-29, before the keyboard version. Check licences again before use.

## Voices for the recordings (stage 6)

The [Open TTS Leaderboard for Polish](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard?languages=pl) rates whole sentences. It says nothing about single letters and syllables, so candidates have to be listened to. Letters are given to the model as they are spoken ("ka", "igrek"), not as a character.

| Candidate | Licence | Notes |
|---|---|---|
| [Wilga](https://huggingface.co/lion-ai/wilga) | CC BY-NC 4.0 | 7 Polish and 3 English voices, 24 MB per language. First to try |
| [Reverb-TTS](https://huggingface.co/software-mansion/Reverb-TTS) | CC BY-NC 4.0 | clones a voice from 3 to 20 s, only with its owner's consent |
| [Phonon 40M PL](https://huggingface.co/gradium/phonon-40m-pl) | CC BY-NC 4.0 | needs an account and accepted terms. English is a separate model |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | Apache 2.0 | the voice can be described in words |
| [Chatterbox Multilingual](https://huggingface.co/ResembleAI/chatterbox) | MIT | adds an inaudible watermark |
| [Pokka](https://huggingface.co/bgub/pokka) | Apache 2.0 | credit Mimi's authors (CC BY 4.0), check the chosen voice |
| [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/pl/pl_PL) | MIT, voice data CC0 | 63 MB, the simplest to run |

At similar quality an open licence wins, because others can then use the whole project freely. The model runs only on the author's computer, so its size does not matter.

## Recognition in the game (stage 8)

| Way | Download | Verdict |
|---|---|---|
| [Web Speech API](https://developer.mozilla.org/docs/Web/API/SpeechRecognition) on the device | the browser installs a language pack | first choice: nothing to host. Chrome and Edge from 139, Firefox from 160. Polish on the device is not confirmed |
| [Vosk](https://alphacephei.com/vosk/models) | about 50 MB per language | too heavy for this project. Only if the first way fails and the limits change |

Without `processLocally` a browser may send the voice to a server, so that mode is not used. The microphone needs an `https://` address.

The game knows the right answer, so it asks "could this have been KOT?" rather than "what was said?". Doubt counts in the child's favour. Recognition is worse for younger children ([study for English](https://arxiv.org/pdf/2102.09918)), and "be", "de" and "pe" sound alike, which is why words come first and letters last. The keyboard keeps working all the time.
