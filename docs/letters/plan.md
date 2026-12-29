# Letters: plan

Each stage ends with something to run and judge, and arrives as a pull request. The next one starts when the previous one is accepted.

## First version: keyboard

| Stage | What is built | Done when |
|---|---|---|
| **1. Letter** (done) | 26 letters, outline generator, tests | solids are watertight and the letters are approved |
| **2. Design** (done) | this design and a playable prototype | the look, motion and modes are approved |
| **3. Core** (in review) | language packs, concepts, deck, tasks, input, album, themes. No graphics | rules are tested for Polish and English, including every word against its alphabet |
| **4. Theatre** | scenes in both themes, letters, the five exits, celebration, sounds, rebuilt from the prototype | all motions work within the performance limits |
| **5. Game** | menu, five modes, hints, touch keyboard, parent screen, picture set, albums with their pictures | every mode can be played from start to celebration in both languages |

The prototype is deleted once stage 5 replaces it.

## Then

| Stage | What is built | Done when |
|---|---|---|
| **6. Recordings** | `tools/audio`, voice samples to choose from, clips for both languages | every clip has been listened to and accepted |
| **7. Release** | start page for choosing a game, works offline, credits, upload to the hosting | the game runs at its public address and without a network |
| **8. Answering by voice** | a trial of the speech recognition built into browsers, then words, syllables, letters | a child gets through ten words without the keyboard |

## Settled

- One repository for all games, each in `games/`. Shared code moves to `packages/` when a second game needs it.
- Names and documents in English, interface in Polish, Polish and English to learn.
- Keyboard first. Reading aloud and speech recognition come later.
- Ordinary static hosting: no models on the server, little work in the browser.
- Code under MIT, the game shared non-commercially. Assets with other licences are kept apart.

## To decide

- **Themes** (before stage 5): which ones come after disco, and which picture brings each.
- **Album pictures** (before stage 5): their style, themes and how many per mode. The sizes in `core/album.ts` are a first guess.
- **Picture set** (before stage 5): a ready set with an open licence, or drawn for this game.
- **Voice** (before stage 6): synthetic, or recorded by a parent.
