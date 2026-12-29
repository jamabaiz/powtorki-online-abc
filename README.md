# Powtórki Online ABC

A collection of browser games that teach the youngest children letters, syllables and words in Polish and English.

| Path | What it holds |
|---|---|
| `games/letters` | The first game (TypeScript, Three.js, Vite). Currently a playable prototype and a 3D letter gallery |
| `tests/letters` | Its browser tests (Playwright), kept as a separate project |
| `docs` | [Glossary](docs/glossary.md), and the [design](docs/letters/design.md) and [plan](docs/letters/plan.md) of the first game |

## Run

    npm install
    npm run dev

This opens the playable prototype. Add `?review` to the address for a panel that replays each motion. At `/gallery.html` a key enlarges its letter, and Esc shows all letters again.
`npm run outlines -w @abc/letters` rebuilds the letter shapes from the Fredoka font.

## Test

    npx playwright install chromium
    npm test

Set `CHROMIUM=/path/to/chrome` to use a browser you already have.

## Put it on a website

`npm run build` writes the game to `games/letters/dist`. These are plain files: upload them to any folder of ordinary hosting. They need a web address and do not start from a double-click.

Every run of the [CI workflow](https://github.com/jamabaiz/powtorki-online-abc/actions/workflows/ci.yml) that passes its tests has the same files ready to download, as `letters-site` under "Artifacts".

## Adding a game

Create `games/<name>` and, for its tests, `tests/<name>`. When a second game needs code from the first one, move that code to `packages/<name>` and import it from both.

## Licences

Code: [MIT](LICENSE). The letter shapes in `games/letters/src/letters/outlines.json` come from the Fredoka font and are under the [SIL OFL 1.1](games/letters/src/letters/OFL.txt). The extra shapes for balloons come from three more fonts under [the same licence](games/letters/src/letters/shapes/OFL.txt).
