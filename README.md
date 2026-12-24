# begreppAD

Träna begrepp i alla ämnen. Välj en begreppslista och gör korsord, ordgömma, flashcards, quiz, bokstavsmix eller memory av den.

Sidan finns på https://patricktegnefur.github.io/begreppad/

| Fil | Innehåll |
|---|---|
| `listor/standard.js` | Standardlistorna som alla ser. Här fyller du på med begrepp |
| `js/minne.js` | Sparar egna listor, läser och skriver filer, hämtar listor från gamla korsordet |
| `js/sidor.js` | Sidorna: alla listor, en lista, en övning |
| `js/ovningar.js` | Övningarna |
| `begreppad.css` | Utseende utöver PT Design 2.0 |

Inget behöver byggas eller installeras. Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).

## Fylla på standardlistorna

Öppna `listor/standard.js`, kopiera en rad och ändra den. Instruktionen står överst i filen.
Ändra aldrig ett id som redan används, eftersom elevernas självskattning ska höra ihop med det.

## När du ändrar en fil

Webbläsare sparar gamla versioner en stund. Därför slutar länkarna i `index.html` på `?v=1`.
Höj siffran på alla ställen när du har ändrat en `.js`- eller `.css`-fil.

## Uppgifter stannar på datorn

Egna listor sparas bara i webbläsaren (localStorage) eller i en fil som användaren själv sparar.
Sidan har en spärr (Content-Security-Policy) som stoppar försök att skicka uppgifter. Lägg aldrig in elevuppgifter i repot.

## På väg

1. Elevlänkar, där framsteg och självskattning sparas på elevens egen enhet
2. Utskrift på A4 med facit på egen sida
