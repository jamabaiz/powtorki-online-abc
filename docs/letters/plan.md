# Plan

Każdy etap kończy się czymś, co można uruchomić i ocenić. Następny zaczyna się po akceptacji poprzedniego.

| Etap | Co powstaje | Gotowe, gdy |
|---|---|---|
| **1. Litera** (do oceny) | galeria 26 liter, generator obrysów, projekt testów | bryły są szczelne, a litery podobają się z każdego kąta |
| **2. Scena** | niebo, trawa, światło, piłki z fizyką, cząsteczki | 60 kl./s i żadna litera nie jest zasłonięta |
| **3. Rdzeń gry** | pakiety językowe, talia, zadania, wejście z klawiatury; bez grafiki | testy logiki dla polskiego i angielskiego |
| **4. Tryby** | litery, sylaby, słowa, balony, obrazki, menu | wszystkie tryby działają z klawiaturą |
| **5. Efekty** | wejścia, 8 zniknięć, feta, dźwięki | scena się sprząta, feta trzyma płynność |
| **6. Głos gry** | próbki z 2-3 modeli TTS, wybór, nagrania obu języków | każde nagranie odsłuchane i zaakceptowane |
| **7. Próba STT** | strona testowa: Web Speech i Vosk na tych samych słowach | wiadomo, który lepiej rozumie dziecko |
| **8. Odpowiadanie głosem** | najpierw słowa, potem sylaby, na końcu litery | dziecko przechodzi 10 słów bez pomocy klawiatury |
| **9. Publikacja** | PWA bez internetu, wybór języka, ekran dla rodzica, `LICENSE`, `CREDITS.md`, hosting | działa pod publicznym adresem i po odłączeniu sieci |

Etap 7 nie zależy od grafiki, więc można go zrobić wcześniej, jeśli głos jest ważniejszy.

## Ustalone

- Kod trafia na GitHuba, a gra jest udostępniana niekomercyjnie na stronie. Zasoby z licencją niekomercyjną są dozwolone, oddzielone od kodu.

## Do decyzji

- **Licencja kodu:** proponowana MIT (przed publikacją repo).
- **Czyj głos ma czytać:** syntetyczny czy nagrany przez rodzica (przed etapem 6).
- **Firefox:** rozpoznawanie mowy wymaga wersji 160 lub nowszej (przed etapem 7).
