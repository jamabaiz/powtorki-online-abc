![Powtórki Online: ABC](.github/hero.webp)

# Powtórki Online: ABC

A collection of browser games that teach the youngest children letters, syllables, words, digits and counting in Polish and English. Play at [abc.powtorkionline.pl](https://abc.powtorkionline.pl/).

Planned work is in the [issues](https://github.com/jamabaiz/powtorki-online-abc/issues).

| Path | What it holds |
|---|---|
| `site` | The website: one page and one menu for all games, and a 3D letter gallery. Its build is what goes to the hosting |
| `games/letters` | The first game (TypeScript, Three.js). `src/core` holds the rules, `src/game` what happens on the stage, `src/voice` the recordings |
| `games/numbers` | The second game: digits, counting, sums. The same folders as in the first one |
| `packages/shared` | What all games use: `src/letters` the shapes of letters and digits, `src/theatre` the stage, `src/pictures` the pictures, `src/core` the deck, albums and themes, `src/page` the keys, the goal and what the browser remembers |
| `tests/letters`, `tests/numbers` | The tests of each game (Playwright), kept as separate projects |

## Run

    npm install
    npm run dev

This opens the game. Add `?review` to the address for a panel that replays each motion. At `/gallery.html` a key enlarges its letter, and Esc shows all letters again.
`npm run outlines -w @abc/shared` rebuilds the shapes of letters and digits from the Fredoka font. `npm run marks -w @abc/shared` adds the Polish letters that Fredoka lacks, for the texts of the page. `npm run pictures -w @abc/shared` copies the pictures again, after a new emoji was added or another set chosen.
`packages/shared/tools/audio/speak.py --game letters` records new or changed letters, syllables and words, and `--game numbers` the numbers. It needs Python and a speech model, and the file says how to set them up. Listen to every new recording before you commit it.

## Test

    npx playwright install chromium
    npm test

Set `CHROMIUM=/path/to/chrome` to use a browser you already have.

## Put it on a website

`npm run build` writes the website to `site/dist`. These are plain files: upload them to any folder of ordinary hosting. They need a web address and do not start from a double-click.

Tests run in pull requests. Every merge to `main` that changes a game becomes a [release](https://github.com/jamabaiz/powtorki-online-abc/releases) with these files in one package. The newest one is always at the same address:

<https://github.com/jamabaiz/powtorki-online-abc/releases/latest/download/letters-site.zip>

Unpack all of it, with the `assets` folder, into the folder of the website.

A browser that still keeps the old page finds out by itself: the game reads `version.json` when it starts and when it returns to the front, and opens the new version from the menu. It helps if the host also says what may be kept. For nginx:

    location / { add_header Cache-Control "no-cache"; }
    location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }

## Adding a game

Create `games/<name>` and, for its tests, `tests/<name>`. The game exports one object of the type `Game` from `packages/shared/src/page/game.ts`: its tickets for the menu, how it starts and stops, and what a key does. Add it to `site/src/games.ts`. Code that a second game needs moves from the first one to `packages/shared`.

## How the games are made

- **Nobody can lose.** No timer, no error count, no sad sounds.
- **The letter is the star.** Only letters are shiny and three-dimensional, everything else is matt paper.
- **One thing moves at a time.** Scenery is quiet while the child thinks, nothing flashes, and `prefers-reduced-motion` is respected.
- **Light.** Static files on ordinary hosting: no server, no account, no model. Progress stays in the browser.

| Limit | Value |
|---|---|
| Download before the first letter, compressed | 500 KB |
| Frame rate on integrated graphics at 1920 × 1080 | 60 fps in play, 30 at worst in a celebration |
| Whole game with pictures and audio | 5 MB |

`npm run measure -w @abc/letters-tests` prints the time between frames in every theme.

## Names

Everything in the repository is in English: files, code, branches, commits, issues and pull requests. The interface is in Polish. One word per idea:

| Term | Meaning |
|---|---|
| **game** | One playable title in `games/`, such as `letters` and `numbers`. Each has a tab in the menu, ABC and 123 |
| **mode** | A way to play. In `letters`: `letters`, `syllables`, `words`, `pictures`, `balloons`, `train`. In `numbers`: `digits`, `words`, `numerals`, `count`, `find`, `sums`, `feed`, `train`, `ten` |
| **thing** | A picture to count |
| **board** | A task of the numbers game on the stage, with its help and what follows the answer |
| **choice** | What a parent set: for each learning language the letters in play and own words, for numbers the range and the sums |
| **mark** | The part that makes Ą out of A. A plain letter also counts for one with a mark |
| **task** | One thing to answer: a letter, a syllable, a word or a number |
| **learning language**, **interface language** | The language of the tasks (`pl` or `en`), and of the buttons (`pl`) |
| **language pack** | Data for one learning language: alphabet, modes, syllables |
| **concept** | One picture with a word per language: 🐱 is KOT and CAT |
| **deck** | A shuffled set that repeats nothing until it runs out |
| **scene**, **stage strip** | The scenery of a mode, and its front sheet that letters rise from |
| **entrance**, **idle**, **hit**, **miss**, **exit** | The five moments of a letter |
| **hint** | Help after a pause or repeated misses. In `numbers` it first shows how to count, then the key |
| **album**, **tile** | The finished pictures of a mode, or of the whole numbers game, and a piece of paper that hides a part of one |
| **celebration** | The show after a finished picture. In free play, after every tenth task |
| **theme** | How a mode looks, moves and sounds: `pastoral`, `disco`, `space`, `underwater` |
| **voice beat** | The pause after a finished word, where its recording plays |

## Licences

Code: [MIT](LICENSE). The shapes of letters and digits in `packages/shared/src/letters/outlines.json`, and the Polish letters in `marks.otf` beside it, come from the Fredoka font and are under the [SIL OFL 1.1](packages/shared/src/letters/OFL.txt). The extra shapes for balloons come from three more fonts under [the same licence](packages/shared/src/letters/shapes/OFL.txt). The pictures come from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google, under [Apache 2.0](packages/shared/src/pictures/LICENSE.txt).

The recordings in `games/letters/src/voice` and `games/numbers/src/voice` are synthetic speech made with [Wilga 1.5](https://huggingface.co/lion-ai/wilga-1.5) by lion-ai. They are under [CC BY-NC 4.0](games/letters/src/voice/LICENSE.txt), so they may not be used commercially.
