# Letters: design

A game for Polish children who are learning letters and their first Polish and English words. A letter, syllable or word appears, the child types it, and it leaves with a small show. On screen the game is called "Literki".

Play the design: `npm run dev`. With `?review` at the end of the address, the panel "Pokaż ruch" replays each motion. Visitors do not see it.

## Principles

1. **Nobody can lose.** No timer, no error count, no sad sounds. A wrong key makes the letter shake its head and wait.
2. **The letter is the star.** Letters are the only shiny, saturated, three-dimensional things on screen. Everything else is matt paper.
3. **One thing moves at a time.** Scenery stands still while the child thinks. The camera only zooms, slowly and slightly: closer for a short task, back for a long one. It never slides sideways, so every task sits exactly in the middle.
4. **Pictures before text.** The child cannot read yet, so the menu shows an example of each mode. Labels are there for the parent.
5. **Light.** Static files, no server, no model, no physics engine.

## The look: a paper theatre

The prototype game had a gradient sky, balls, balloons and hills drifting behind the letters, and exits that did not belong together: white slabs, jagged halves, red beads, a sandy pile. The background competed with the letter and each effect had its own style.

The new stage is a toy theatre cut from paper:

- Each scene has a sky, a sun or moon and three cut layers, one colour family from light at the back to dark at the front. Real shadows fall between the sheets.
- The dark **stage strip** in front hides a slot. Letters rise from it and pieces fall behind it, so nothing ever piles up or fades out in mid-air.
- Letters keep the enamel-pin look approved in stage 1: a white and a navy plate behind the whole letter, so openings such as those in A and O are white inside. Pictures get the same white and navy outline.

| Mode | Scene | Colours, back to front |
|---|---|---|
| Letters | Forest hills | `#c4e9e4` `#a3dac6` `#74c3a6` `#3f9c86` `#17605f` |
| Syllables | Sea at sunset | `#ffdccb` `#8fcbd3` `#5aa9c2` `#2f7ea6` `#17456b` |
| Words | Lilac town | `#dcd8f7` `#bdb2ec` `#9486d8` `#6d5dba` `#3b2e80` |
| Pictures | Mountains at night | `#34468c` `#4a63ad` `#30508f` `#223a70` `#121c45` |
| Balloons | Above the clouds | `#a5d9f5` `#86c0e6` `#d6eefb` `#ffffff` `#2f78b0` |

Ink is `#2b1a5a`, the hint colour is `#ffc94d`, and the typeface is Fredoka.

## Motion

Every move has a small wind-up, a clear action and one settle. The same five moments apply everywhere:

| Moment | What happens | Time |
|---|---|---|
| Entrance | Rises from the slot, overshoots once | 0.55 s |
| Idle | Still for about 2 s, then one small hop. Only the awaited letter hops | loop |
| Hit | Presses down. Inside a word the blank letter gets its colour | 0.28 s |
| Miss | Shakes its head once | 0.4 s |
| Exit | One of five, never the same twice in a row | 0.2 to 1.9 s |

| Exit | What the child sees |
|---|---|
| `leap` | Crouches and jumps out through the top |
| `puzzle` | Comes apart into six large pieces that keep colour and outline |
| `confetti` | Bursts into paper scraps of its own colours |
| `balloon` | A paper balloon carries it away |
| `flip` | One somersault and a dive into the slot |

A whole word leaves with one exit, letter after letter. A finished picture brings the **celebration**: a garland drops and two paper cannons fire once. With `prefers-reduced-motion` letters do not hop, the camera does not zoom and there is a quarter of the confetti.

## Screens

- **Menu.** ABC in 3D, and one paper ticket per mode with its scene and an example. Two flags choose the learning language.
- **Game.** The task, a small preview of the hidden picture with its tiles, and two buttons: home and sound. Esc also goes home.
- **Hint.** After 6 seconds or two misses a paper keyboard slides up from the stage strip with the right key hopping. On touch screens the keyboard is always there and works, so a tablet needs no hardware keyboard.
- **For the parent** (stage 5). Choose which letters are in play, and add a child's own words, such as a name. Kept only in the browser.

| Mode | On screen | The child types |
|---|---|---|
| Letters | `K` | K |
| Syllables | blank `MA` | M, A |
| Words | 🐱 and blank `KOT` | K, O, T |
| Pictures | 🐱 and three pegs. Help shows the next letter unpainted | K, O, T |
| Balloons | five letters on balloons | any of them, in any order |

## The goal: an album of pictures

The child needs a reason to play one more word. Each mode except balloons hides a picture under paper tiles. Finished tasks take the tiles off, and the finished picture goes into the album of that mode.

| Picture | Tiles | Tasks per tile | Tasks in all |
|---|---|---|---|
| 1st | 4 | 5 | 20 |
| 2nd | 6 | 5 | 30 |
| 3rd | 8 | 8 | 64 |
| 4th and later | 12 | 10 | 120 |

- **The first reward comes soon.** A tile falls after five tasks, so even a short visit changes something. The numbers live in one table in `core/album.ts` and wait for a trial with a child.
- **One reward at a time.** A tile falls with a short, quiet move. The big celebration belongs to the finished picture. Balloons, and a mode whose album is full, celebrate every tenth task instead.
- **Every mode has its own album.** Letters give simple pictures for the youngest, syllables and words more detailed ones. Both learning languages fill the same album. A later start page can show the albums of all games together.
- **Pictures are unlocked, never modes.** A child who likes words can start with words.
- **Nothing is lost.** Mistakes take nothing away, and an unfinished picture waits for the next visit. Progress is kept only in this browser, without an account, so clearing browser data clears it too.

In play the hidden picture sits in the top left corner, with a dot for each task until the next tile. A finished picture comes to the middle of the stage, stays for the celebration and flies to the album button. The prototype shows all of this with stickers as stand-ins for the drawn pictures. Its review panel can drop a tile, finish a picture or clear the album at once.

### Themes

A finished picture also changes how its mode looks, moves and sounds. The picture shows what is coming: a disco picture brings disco. The theme stays until a later picture brings another one.

Every theme keeps the landscape of the mode and changes the rest:

| | Pastoral | Disco | Space | Underwater |
|---|---|---|---|---|
| Comes with | the start | 1st picture | 2nd picture | 3rd picture |
| Scenery | paper scene by day | after dark, neon edges, mirror ball, drifting lights | stars, ringed planet, moon, a passing rocket | light from the surface, bubbles, fish, seaweed, sand |
| Awaited letter | one small hop | two dance steps | floats up slowly | sways like seaweed |
| Letters in the balloon mode | sway on balloons | sway faster | drift slowly and far | float in bubbles |
| Scraps | fall | fall, neon colours join in | drift down slowly | rise like bubbles |
| Sound | short soft notes | synthesiser with a soft beat | long notes with an echo | bubbling notes |

- **A theme is not a mode.** It changes no rules and closes nothing.
- **Balloons borrow themes.** They have no pictures, so at each celebration they move on to the next theme the child has unlocked in any other mode. Without one they stay pastoral.
- **The child can go back.** The album lists the unlocked themes of each mode.
- **Calm on the eyes.** Lights only drift and change colour slowly, nothing flashes. With `prefers-reduced-motion` they stand still.
- **The letter stays the star.** Letters keep their colours, light and outline in every theme.
- **Light.** A theme is colours, a few shapes, small changes of motion and synthesised sounds. It adds no files.

The prototype has all four. Pictures from the fourth on have no theme of their own yet, so the last one stays.

## Languages

Two settings that never mix:

- **Interface language**: Polish. All interface texts live in one file, so another language is one more entry.
- **Learning language**: Polish or English, chosen with a flag.

A word is one **concept**: one picture and a word per learning language.

    { picture: '🐱', pl: 'KOT', en: 'CAT' }

Each language pack says which alphabet and which modes it has:

| | Polish | English |
|---|---|---|
| Alphabet | 23 letters, no diacritics yet | 26 letters |
| Syllables | yes | no: English spelling does not split into regular typed syllables, short words do that job |
| Words | short, spelled without diacritics | short, everyday |

Adding German later means a third word per concept and an alphabet. Keys such as Ä will also accept A, because Polish keyboards do not have them. The same rule will serve Ą or Ł.

### English before there is sound

Text alone cannot teach how CAT sounds, and a Polish child would read it the Polish way. Until recordings exist, English mode teaches the picture and the written word, and a parent reads it aloud. The game already leaves a **voice beat**: after the last letter, the whole word and its picture stay on stage for about a second. A recording drops into that beat with no redesign.

For this reason the plan adds recordings before the public release, right after the keyboard version.

## Sound and recordings

Effects are short synthesised notes: no files. Voice is recorded ahead of time and shipped as plain audio. No model ever runs in the game or on the hosting.

`tools/audio` is a script for the author's computer:

1. It reads the same language data as the game, so nothing is listed twice.
2. It generates only clips that are missing or whose text, voice or settings changed.
3. It checks words with speech recognition and lists the doubtful ones. Letters and syllables are too short for that and need a human ear.
4. It writes compressed MP3 files and a `manifest.json`. The game finds clips only through the manifest, and stays playable when one is missing.

**Where the audio lives: in the repository.** The current content is 259 clips. At about 5 KB each that is roughly 1.3 MB, an estimate until the first real batch. Every version of the game then has matching sound, and a change is visible in a pull request. Raw recordings stay out of git. If the audio passes about 30 MB, for example with more voices, it moves to release packs, and only the address in the manifest changes.

Audio sits in its own folder with its own licence and author, because some voices allow non-commercial use only. Voice and recognition candidates are in [speech.md](speech.md).

## Technology

| Area | Choice | Why |
|---|---|---|
| Language, build | TypeScript, Vite | types guard the language packs |
| Graphics | Three.js | letters are real solids |
| Physics | none | the slot swallows everything, simple arcs are enough. Rapier is dropped |
| Pictures | one drawn set, shipped as files | system emoji look different on every computer. The prototype still uses them |
| Hosting | static files on ordinary hosting | nothing to run or maintain |

### Limits

| | Limit | Prototype |
|---|---|---|
| Download before the first letter, compressed | 500 KB | 290 KB |
| Frame rate on integrated graphics at 1920 × 1080 | 60 fps in play, 30 at worst in a celebration | see below |
| Whole game with pictures and audio | 5 MB | not there yet |

`npm run measure -w @abc/letters-tests` measures every theme. On an Intel UHD laptop chip the typical time between frames is 16.7 ms, so 60 fps, in play and in a celebration. Some frames, more than one in twenty, take twice as long. Weaker computers still have to be tried.

When most frames are slow, the game lowers its resolution step by step and then turns off shadows. A change that does not help is taken back. Themes and letters stay the same.
