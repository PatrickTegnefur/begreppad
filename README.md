# pluggAD

Plugga i alla ämnen. Välj en lista med begrepp, frågor eller bilder och gör flashcards, korsord, flerval, ordgömma, bokstavsmix eller memory av den.

Sidan finns på https://patricktegnefur.github.io/pluggad/

Verktyget hette först begreppAD. Den gamla adressen skickar vidare (mappen `begreppad/` i repot PatrickTegnefur.github.io). Namnen i webbläsarens minne börjar fortfarande på `begreppad-` och får inte ändras, för då försvinner sparade listor och framsteg.

| Fil | Innehåll |
|---|---|
| `listor/standard.js` | Standardlistorna som alla ser. Här fyller du på med begrepp |
| `listor/figurer.js` | Figurerna som standardlistorna använder |
| `js/minne.js` | Sparar egna listor, läser och skriver filer, hämtar listor från gamla korsordet |
| `js/bilder.js` | Förminskar bilder innan de sparas på ett kort |
| `js/inklistring.js` | Gör om text från Word, pdf, Excel och OneNote till kort |
| `js/sidor.js` | Sidorna: alla listor, en lista, en övning |
| `js/start.js`, `start.css` | Startsidan med bildkort, filter och Öva direkt |
| `js/kort.js`, `kort.css` | Kort, Flerval, Lär, Prov, uppläsning och elevens sida |
| `js/ovningar.js` | De andra övningarna |
| `js/filmall.js` | Mall för html-filen till eleverna. Byggs av `bygg/filmall.py`, ändra inte för hand |
| `js/utskrift.js` | Arbetsblad, kort att klippa ut och facit på A4. Sidan `#skrivut` visar bladen, se `PAPPER` i `js/sidor.js` |
| `pluggad.css` | Utseende utöver PT Design 2.0 |

Det enda som byggs är `js/filmall.js` (se nedan). Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).

## Fylla på standardlistorna

Öppna `listor/standard.js`, kopiera en rad och ändra den. Instruktionen står överst i filen.
Ändra aldrig ett id som redan används, eftersom elevernas självskattning ska höra ihop med det.

## Bilder på korten

Läraren klistrar in, drar dit eller väljer en bild. Den förminskas till högst 900 punkter och sparas i webbläsarens större minne (IndexedDB), eftersom localStorage bara rymmer några MB. Listfiler och html-filen till eleverna har bilderna i sig. En elevlänk rymmer inga bilder.

## När du ändrar en fil

Webbläsare sparar gamla versioner en stund. Därför slutar länkarna i `index.html` på `?v=22`, och raden med `filmall.js` i `js/sidor.js`.
Höj siffran på alla ställen när du har ändrat en `.js`- eller `.css`-fil.

## Arbetsområden

Listor med samma ämne och arbetsområde (`omrade`) samlas automatiskt när de är minst två. Området sparas inte någonstans, utan räknas ut.
Ett område kan övas blandat och delas med eleverna som en länk eller en html-fil.

## Html-filen till eleverna

Läraren trycker på Spara som fil till eleverna. Filen innehåller korten, designen och `js/kort.js`, och fungerar utan nät.
När `js/kort.js`, `kort.css` eller den gemensamma designen har ändrats behöver mallen byggas om:

    python3 bygg/filmall.py MAPPEN-BRAND

`MAPPEN-BRAND` är mappen `brand/` i repot PatrickTegnefur.github.io.

## Uppgifter stannar på datorn

Egna listor sparas bara i webbläsaren (localStorage) eller i en fil som användaren själv sparar.
Sidan har en spärr (Content-Security-Policy) som stoppar försök att skicka uppgifter. Lägg aldrig in elevuppgifter i repot.

## Elevlänkar

Hela övningen ligger i länken efter `#`, och den delen skickas aldrig till någon server. Korsord och ordgömma har sin layout i länken, så alla elever får samma.
Elevens framsteg sparas i elevens webbläsare, utan namn. Flashcards sparas per begrepp (`begreppad-steg`) och följer med mellan länkar. Den gamla självskattningen (`begreppad-skattning`) läses in första gången.
Den som kan läsa koden i länken kan få fram svaren. Läget Prov är till för att eleven ska testa sig själv, inte för bedömning.

## Ämnen

Startsidan går att filtrera på årskurs och ämne. Knapparna byggs av de ämnen som listorna har, så ett nytt ämne i `listor/standard.js` dyker upp av sig självt. Förkortningar som Ma, matte och bi görs om till hela namnet, se `AMNEN` i `js/minne.js`.

## Uppläsning

Korten läses upp med röster som finns på elevens enhet, utan nät och utan AI-tjänster. I Edge går det också att välja Sofie eller Mattias i menyn när man övar. De läser via nätet, så kortets text skickas då till Microsoft. De är aldrig förvalda (`natroster` i `js/kort.js`), och svarar de inte läser datorns egen röst i stället. Är ämnet engelska, tyska, franska eller spanska läses den ena sidan på språket, och läraren väljer vilken i listan.
Flashcards har egna, komprimerade länkar som börjar med `z.` (`kortlank` och `lasKortlank`).
Ändra inte formen på länkarna (`lank`, `lasLank`, `kortlank` och `lasKortlank` i `js/minne.js`) utan att gamla länkar fortfarande går att öppna.

## Villkor

© Patrick Tegnefur. Använd gärna verktygen i din undervisning och låt dig inspireras, men kopiera eller publicera inte koden och innehållet vidare utan samtycke. Hela texten finns i [LICENSE.md](LICENSE.md).
