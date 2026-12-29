# Literki: koncept

Gra dla dziecka, które uczy się liter, sylab i słów. Na ekranie pojawia się zadanie, dziecko odpowiada klawiaturą albo głosem, a litera efektownie znika. Nowa wersja powstaje od zera; prototyp to `polcia-type`.

## Zasady

- **Nie da się przegrać.** Bez punktów ujemnych, limitu czasu i licznika błędów. Pomyłka to łagodne zakołysanie i dalsze czekanie.
- **Dużo się dzieje.** Litery skaczą, rozpadają się, topią i odlatują, a co 10 trafień jest feta.
- **Gra nie czeka na animację.** Następne zadanie przyjmuje odpowiedź od razu, stary efekt kończy się w tle.
- **Losowanie z talii.** Nic się nie powtarza, dopóki nie pojawi się wszystko.
- **Bez ostrych błysków**, z ograniczeniem ruchu dla `prefers-reduced-motion`.
- **Prywatność.** Głos dziecka jest przetwarzany na urządzeniu i nigdzie nie jest wysyłany ani zapisywany.

## Tryby

Zadanie i sposób odpowiedzi to dwie niezależne rzeczy, więc każdy tryb może działać z klawiaturą i z głosem.

| Tryb | Na ekranie | Klawiatura | Głos |
|---|---|---|---|
| Litery | `K` | klawisz K | „ka” |
| Sylaby | `MA` | M, A | „ma” |
| Słowa | 🐱 `KOT` | K, O, T | „kot” albo „ka, o, te” |
| Balony | litery na balonach | klawisz przebija balon | nazwa litery |
| Obrazki (nowy) | sam 🐱 | K, O, T | „kot”, a po angielsku „cat” |

**Języki.** Język to osobny pakiet: alfabet, nazwy liter, sylaby, słowa, nagrania i model mowy. Polski ma 23 litery bez znaków diakrytycznych (na początek), angielski 26. Lista obrazków jest wspólna: 🐱 to KOT i CAT. W angielskim zamiast sylab lepiej sprawdzą się proste słowa typu CAT, DOG, SUN.

## Technologie

| Obszar | Wybór | Dlaczego |
|---|---|---|
| Język, budowanie | TypeScript, Vite | typy pilnują pakietów językowych |
| Grafika | Three.js (WebGL) | sprawdzone w prototypie, 60 kl./s na zintegrowanej karcie |
| Fizyka | Rapier (WASM) | odłamki i piłki naprawdę się zderzają |
| Cząsteczki | shader na karcie graficznej | tysiące naraz |
| Czcionka | Fredoka (OFL) | gruba, okrągła, czytelna |
| Efekty dźwiękowe | Web Audio | bez plików |
| Testy | Playwright, osobny projekt `tests/` | prawdziwa przeglądarka i zrzuty |

**Uruchamianie.** Prototyp był jednym plikiem na dwuklik. Modele mowy i mikrofon wymagają adresu `https://` albo `localhost`, więc nowa wersja będzie aplikacją instalowaną z przeglądarki (PWA), działającą potem bez internetu.

### Litery bez artefaktów

W prototypie obrys tworzyły dwie „skorupy” rysowane od środka i umieszczone za literą. Przy obrocie rozjeżdżały się, w dziurkach R, B i S było widać ich wnętrze, a zbyt mocne światło wypalało kolory.

Teraz litera to trzy zamknięte bryły wciśnięte jedna w drugą jak emaliowana przypinka: granatowa podkładka, biała podkładka, kolorowa litera. Przednie ściany leżą na różnych głębokościach, a podkładki nie mają dziurek. Test sprawdza, czy każda bryła jest szczelna.

## Open source i hosting

- **Same pliki statyczne**, bez serwera, kont, ciasteczek i analityki. Wystarczy dowolny hosting z `https://`, np. GitHub Pages.
- **Wszystko z jednej domeny.** Czcionki, nagrania i modele leżą obok gry, więc nikt inny nie widzi, kto się bawi.
- **Model mowy pobiera się dopiero po włączeniu trybu głosowego**, z podanym rozmiarem, i zostaje w pamięci przeglądarki.
- **O mikrofon gra prosi tylko w trybie głosowym**, po ekranie dla rodzica: głos nie opuszcza urządzenia.
- **Licencje.** Kod ma wolną licencję. Nagrania i modele mogą mieć własną, także niekomercyjną, i są wtedy wyraźnie oddzielone. Lista z autorami trafia do `CREDITS.md`.

## Koncept: czytanie na głos (TTS)

Źródło: [Open TTS Leaderboard, polski](https://huggingface.co/spaces/hf-audio/open_tts_leaderboard?languages=pl). Ranking mierzy zrozumiałość całych zdań (WER), szybkość i podobieństwo głosu. **Nie mówi, jak model czyta pojedynczą literę lub sylabę**, a to jest u nas najważniejsze, więc trzeba posłuchać.

**Rekomendacja: nagrania przygotowane wcześniej.** Zestaw jest zamknięty: 23 litery, 129 sylab i kilkadziesiąt słów na język. Można je raz wygenerować, odsłuchać, poprawić i dołączyć jako małe pliki. Nie trzeba wtedy pobierać modelu, głos odzywa się natychmiast, a model może być dowolnie duży. Tą samą drogą można wgrać głos rodzica.

Kod jest na GitHubie, a gra działa na stronie niekomercyjnie, więc modele z licencją CC BY-NC też wchodzą w grę. Wszyscy kandydaci znają polski:

| Kandydat | Licencja | Uwagi |
|---|---|---|
| [Wilga](https://huggingface.co/lion-ai/wilga) | CC BY-NC 4.0 | 7 polskich i 3 angielskie głosy, 24 MB na język, działa też w przeglądarce; pierwsza do próby |
| [Reverb-TTS](https://huggingface.co/software-mansion/Reverb-TTS) | CC BY-NC 4.0 | klonuje głos z 3-20 s nagrania; tylko za zgodą właściciela głosu |
| [Phonon 40M PL](https://huggingface.co/gradium/phonon-40m-pl) | CC BY-NC 4.0 | pobranie wymaga konta i akceptacji warunków; angielski to osobny model |
| [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) | Apache 2.0 | głos można opisać słowami; Wilga użyła go do stworzenia swoich polskich głosów |
| [Chatterbox Multilingual](https://huggingface.co/ResembleAI/chatterbox) | MIT | dodaje do nagrań niesłyszalny znak wodny |
| [Pokka](https://huggingface.co/bgub/pokka) | Apache 2.0 | trzeba podać autorów Mimi (CC BY 4.0) i sprawdzić licencję wybranego głosu |
| [Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/pl/pl_PL): gosia, darkman, mc_speech | MIT, dane głosów CC0 | model 63 MB, najprostszy w użyciu; angielski to osobny głos |

Przy podobnej jakości lepszy jest model z wolną licencją (Apache, MIT), bo wtedy inni mogą używać całego projektu bez ograniczeń. Nagrania z modelu CC BY-NC leżą w osobnym katalogu z własnym plikiem licencji i podanym autorem, żeby nikt nie wziął ich za część wolnego kodu.

Litery podajemy modelowi jako wymowę („ka”, „te”, „igrek”), a nie jako znak.

## Koncept: rozpoznawanie mowy (STT)

Tak, da się to zrobić w przeglądarce. Są trzy realne drogi:

| Droga | Polski | Pobranie | Ocena |
|---|---|---|---|
| **Web Speech API na urządzeniu** ([MDN](https://developer.mozilla.org/docs/Web/API/SpeechRecognition)) | do sprawdzenia | pakiet języka instaluje przeglądarka | Chrome i Edge od 139, Firefox od 160 na komputerach ([40 języków](https://developer.mozilla.org/docs/Mozilla/Firefox/Releases/160)). Najmniej pracy. Safari nie ma trybu lokalnego |
| **Vosk** ([modele](https://alphacephei.com/vosk/models), [vosk-browser](https://github.com/ccoreilly/vosk-browser)) | tak, mały model | ok. 50 MB (angielski 40 MB) | Apache 2.0. Można podać listę dozwolonych słów, co pasuje do gry. Minus: biblioteka przeglądarkowa ostatnio wydana w 2022 |
| **Whisper base** ([wersja ONNX](https://huggingface.co/onnx-community/whisper-base)) | tak | ok. 77 MB | jeden model na oba języki. Uczony na dłuższej mowie, na pojedynczych głoskach może zmyślać |

Odrzucone na start: [Parakeet v3](https://huggingface.co/striimit/parakeet-tdt-0.6b-v3-webgpu). Zna polski, ale w przeglądarce waży ok. 1,3 GB i wymaga WebGPU.

**Rekomendacja:** jeden wspólny interfejs `Recognizer` i porównanie Web Speech z Voskiem na tych samych nagraniach. Whisper jako trzeci, gdyby oba zawiodły.

Zwykłego trybu Web Speech bez `processLocally` nie używamy, bo może wysyłać głos na serwer.

### Jak oceniać odpowiedź

Gra zna poprawną odpowiedź, więc nie pyta „co powiedziało dziecko?”, tylko „czy to mogło być KOT?”.

- Dla każdego zadania jest lista przyjmowanych form: `K` to „ka” i „k”, `KOT` to „kot”, „ka o te”, „k o t”.
- Niepewny wynik działa na korzyść dziecka. Niesłuszna pochwała szkodzi mniej niż niesłuszna odmowa.
- Cisza i szum niczego nie wywołują. Po kilku próbach gra podpowiada głosem.
- Klawiatura działa zawsze, także w trybie głosowym.
- Mikrofon nie słucha, gdy gra sama mówi, i na ekranie zawsze widać, że słucha.

### Ryzyka

1. **Mowa małych dzieci.** Rozpoznawanie jest gorsze, im młodsze dziecko ([badanie dla angielskiego](https://arxiv.org/pdf/2102.09918)). Dla polskich dzieci nie znalazłem danych, więc decyduje próba z prawdziwym głosem.
2. **Pojedyncze litery.** „be”, „de”, „pe” i „te” brzmią podobnie. Najłatwiejsze będą całe słowa, potem sylaby, na końcu litery, dlatego głos zaczynamy od słów.
