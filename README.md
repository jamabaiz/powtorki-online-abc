# Powtórki Online ABC

A collection of browser games that teach the youngest children letters, syllables and words in Polish and English.

| Path | What it holds |
|---|---|
| `games/letters` | The first game (TypeScript, Three.js, Vite). Currently stage 1: a 3D letter gallery |
| `tests/letters` | Its browser tests (Playwright), kept as a separate project |
| `docs` | [Glossary](docs/glossary.md), and the [design](docs/letters/design.md) and [plan](docs/letters/plan.md) of the first game |

## Run

    npm install
    npm run dev

In the gallery a key enlarges its letter, and Esc shows all letters again. The playable design prototype is at `/prototype.html`.
`npm run outlines -w @abc/letters` rebuilds the letter shapes from the Fredoka font.

## Test

    npx playwright install chromium
    npm test

Set `CHROMIUM=/path/to/chrome` to use a browser you already have.

## Adding a game

Create `games/<name>` and, for its tests, `tests/<name>`. When a second game needs code from the first one, move that code to `packages/<name>` and import it from both.

## Licences

Code: [MIT](LICENSE). The letter shapes in `games/letters/src/letters/outlines.json` come from the Fredoka font and are under the [SIL OFL 1.1](games/letters/src/letters/OFL.txt).
