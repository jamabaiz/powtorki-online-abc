![Powtórki Online: ABC](.github/hero.webp)

# Powtórki Online: ABC

A collection of browser games that teach the youngest children letters, syllables, words, digits and counting in Polish and English. Play at [abc.powtorkionline.pl](https://abc.powtorkionline.pl/).

Planned work is in the [issues](https://github.com/jamabaiz/powtorki-online-abc/issues).

| Path | What it holds |
|---|---|
| `languages/<code>` | One learning language for all games: letters, syllables, words and numbers in `language.json`, its flag and its recordings |
| `assets` | Everything that is drawn, see below |
| `games/letters` | The first game (TypeScript, Three.js). `src/core` holds the rules, `src/game` what happens on the stage. `src/game/modes.ts` says how each mode looks |
| `games/numbers` | The second game: digits, counting, sums. The same folders as in the first one |
| `packages/shared` | The code all games use: `src/letters` makes letters of their shapes, `src/theatre` is the stage, `src/core` the deck, albums and themes, `src/page` the keys, the goal and what the browser remembers |
| `site` | The website: one page and one menu for all games, and a 3D letter gallery. Its build is what goes to the hosting |
| `tests` | `data` checks the languages and the assets, `letters` and `numbers` the games (Playwright) |

## Run

    npm install
    npm run dev

This opens the game. Add `?review` to the address for a panel that replays each motion. At `/gallery.html` a key enlarges its letter, and Esc shows all letters again.
`npm run outlines -w @abc/assets` rebuilds the shapes of letters and digits from the fonts. `npm run marks -w @abc/assets` adds the Polish letters that Fredoka lacks, for the texts of the page. `npm run pictures -w @abc/assets` fetches the pictures again, after a line was added to the catalog or another set chosen.
`languages/tools/speak.py` records what is new or changed in the languages. It needs Python and a speech model, and the file says how to set them up. Listen to every new recording before you commit it.

## Test

    npx playwright install chromium
    npm test

Set `CHROMIUM=/path/to/chrome` to use a browser you already have.

## Put it on a website

`npm run build` writes the website to `site/dist`. These are plain files: upload them to any folder of ordinary hosting. They need a web address and do not start from a double-click.

Tests run in pull requests. Every merge to `main` that changes a game becomes a [release](https://github.com/jamabaiz/powtorki-online-abc/releases) with these files in one package. The newest one is always at the same address:

<https://github.com/jamabaiz/powtorki-online-abc/releases/latest/download/letters-site.zip>

Unpack all of it, with the `assets` folder, into the folder of the website.

A browser that still keeps the old page finds out by itself: the game reads `version.json` when it starts and when it returns to the front, and opens the new version from the menu. `service-worker.js` keeps the whole game (about 4 MB) after the first visit, so it can be installed on a phone and starts without a network. With a network the page is always the newest one. A new version is kept only once all its files are on the website, so a half-finished upload never stays on a phone. The service worker needs `https` and touches only the files of the game: other folders on the same website work as before.

It helps if the host also says what may be kept. For nginx:

    location / { add_header Cache-Control "no-cache"; }
    location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }

## Assets

| Folder of `assets` | What it holds |
|---|---|
| `pictures` | What words, counting and albums show, by name: `cat.svg`. `catalog.json` lists them with the emoji each comes from. A picture of your own is a file there and a line with `null` in the catalog. A list, such as `forest`, puts three pictures together |
| `scenes` | The landscapes behind the letters, in the menu and in the albums |
| `modes/<mode>` | What belongs to a mode: the train, the balloon |
| `themes/<theme>` | What lives in a theme: fish and seaweed, the rocket and the planet, the bell and the desk, the owl and the snowman |
| `letters` | The shapes of letters and digits, made from fonts |
| `icons` | The buttons of the page |

A drawing in `scenes`, `modes` or `themes` can be edited in any program for SVG. On the stage every shape of the file becomes a sheet of paper, the first one at the back. 100 units are one unit of the stage. A shape with a class can get another colour in the code:

    prop('themes/underwater/fish', { body: '#ff8fb8', fin: '#e0558f' })

Use fills only, because a line without a filled area does not become paper. (The `album` and `ticket` drawings stay flat, so there lines are fine.)

## Adding a language

1. Create `languages/<code>/language.json` with `name`, `learn`, `voice`, `alphabet` and `firstLetters`, and a `flag.svg` beside it.
2. Add what you have: `syllables`, `words`, `numbers`. A mode appears in the menu when the language has the part it needs, so all three may come later.
3. Add the language to `languages/index.ts`. New letters need shapes: add them to `assets/tools/make-outlines.mjs`.
4. Record it with `languages/tools/speak.py`. `npm test -w @abc/data-tests` tells what is still missing.

A word in `words` stands beside the name of its picture: `"cat": "KOT"`. Leave out words that need letters outside `firstLetters`, have a space or more than 8 letters.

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
| **language pack** | All data for one learning language, in its `language.json` |
| **picture** | A drawing with a name that all languages share: `cat` is KOT and CAT |
| **prop** | A drawing of `assets` that stands on the stage as paper |
| **deck** | A shuffled set that repeats nothing until it runs out |
| **scene**, **stage strip** | The scenery of a mode, and its front sheet that letters rise from |
| **entrance**, **idle**, **hit**, **miss**, **exit** | The five moments of a letter |
| **hint** | Help after a pause or repeated misses. In `numbers` it first shows what to count, then the key. A digit key is shown only to a beginner, and nothing is counted for a child who has begun to count by touch |
| **beginner** | In `numbers`: a child who has not finished the first picture yet. The game counts one by one for a beginner, and later says only how many there are |
| **album**, **tile** | The pictures that the modes of a game uncover together, and a piece of paper that hides a part of one. In free play (`balloons`) there is no picture |
| **celebration** | The show after a finished picture. In free play, after every tenth task |
| **theme** | How all games look, move and sound. A picture brings one, which then works in every mode of every game: `pastoral`, `disco`, `space`, `underwater`, `school`, `sweets`, `forest`, `winter`, `playground`, `farm`, `orchard` |
| **voice beat** | The pause after a finished word, where its recording plays |

## Licences

Code: [MIT](LICENSE). The shapes of letters and digits in `assets/letters/fredoka.json`, and the Polish letters in `marks.otf` beside it, come from the Fredoka font and are under the [SIL OFL 1.1](assets/letters/OFL.txt). The extra shapes for balloons come from three more fonts under [the same licence](assets/letters/OFL-balloons.txt). The pictures come from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google, under [Apache 2.0](assets/pictures/LICENSE.txt).

The recordings in `languages/*/voice` are synthetic speech made with [Wilga 1.5](https://huggingface.co/lion-ai/wilga-1.5) by lion-ai. They are under [CC BY-NC 4.0](languages/VOICES-LICENSE.txt), so they may not be used commercially.
