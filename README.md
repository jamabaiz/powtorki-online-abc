# Literki

Gra do nauki liter, sylab i słów, po polsku i angielsku. Zobacz [koncept](docs/KONCEPT.md) i [plan](docs/PLAN.md).

- `app/`: gra (TypeScript, Three.js, Vite)
- `tests/`: osobny projekt z testami (Playwright)

## Uruchomienie

    cd app
    npm install
    npm run dev

Teraz to galeria liter (etap 1): klawisz powiększa literę, Esc wraca do wszystkich.
`npm run outlines` tworzy na nowo kształty liter z czcionki Fredoka (OFL).

## Testy

    cd tests
    npm install
    npx playwright install chromium
    npm test

Zmienna `CHROMIUM=/ścieżka/do/chrome` pozwala użyć już zainstalowanej przeglądarki.

## Licencje

Kod: [MIT](LICENSE). Kształty liter w `app/src/letters/outlines.json` pochodzą z czcionki Fredoka i mają licencję [SIL OFL 1.1](app/src/letters/OFL.txt).
