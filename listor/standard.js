/* STANDARDLISTOR: de färdiga listorna som alla ser.

   Så lägger du till ett begrepp: kopiera en rad och ändra de tre delarna.
     ['kort-id', 'Begreppet', 'Förklaringen'],

   Så lägger du till en lista: kopiera ett helt block från Minne.standardlista({ till }); och ändra.

   omrade (arbetsområde) är valfritt. Listor med samma ämne och arbetsområde samlas och kan övas och delas tillsammans.
   Frågor och svar går lika bra som begrepp. Bråk skrivs 3/4 och visas som stående bråk.

   En bild från listor/figurer.js skrivs { bild: FIGURER.kvadrat }, eller med text till: { bild: FIGURER.kvadrat, text: 'Vad heter figuren?' }.

   Viktigt om id: listans id och begreppets kort-id ska aldrig ändras när de väl används.
   Elevernas självskattning hör ihop med dem. Begreppet och förklaringen får du ändra hur du vill.
   Använd bara a-z, siffror och bindestreck i id. */

Minne.standardlista({
  id: 'brak', namn: 'Begrepp i bråk och procent', amne: 'Matematik', omrade: 'Bråk och procent', ak: [7],
  ord: [
    ['taljare', 'Täljare', 'Talet över bråkstrecket'],
    ['namnare', 'Nämnare', 'Talet under bråkstrecket'],
    ['brak', 'Bråk', 'Ett tal skrivet som täljare genom nämnare'],
    ['procent', 'Procent', 'Hundradel, skrivs med tecknet %'],
    ['kvot', 'Kvot', 'Resultatet när man dividerar två tal'],
    ['produkt', 'Produkt', 'Resultatet när man multiplicerar två tal'],
    ['summa', 'Summa', 'Resultatet när man adderar tal'],
    ['differens', 'Differens', 'Resultatet när man subtraherar två tal'],
    ['primtal', 'Primtal', 'Heltal större än 1 som bara är delbart med 1 och sig självt']
  ]
});

Minne.standardlista({
  id: 'brak-huvud', namn: 'Huvudräkning', amne: 'Matematik', omrade: 'Bråk och procent', ak: [7],
  ord: [
    ['tiondel', '0,05 · 10 =', '0,5'],
    ['fjardedel', '1/4 av 80 =', '20'],
    ['ganger-01', '0,1 · 30 =', '3'],
    ['p25', '25 % av 200 =', '50'],
    ['halv-fjardedel', '1/2 + 1/4 =', '3/4'],
    ['ganger-dec', '0,2 · 0,3 =', '0,06'],
    ['tre-femtedelar', '3/5 av 100 =', '60'],
    ['p10', '10 % av 450 =', '45']
  ]
});

Minne.standardlista({
  id: 'brak-forklara', namn: 'Förklara med egna ord', amne: 'Matematik', omrade: 'Bråk och procent', ak: [7],
  ord: [
    ['storre', 'Varför är 1/3 större än 1/4?', 'Det hela är delat i färre delar, så varje del blir större.'],
    ['addera', 'Hur gör du när du adderar två bråk med olika nämnare?', 'Skriv om bråken så att de får samma nämnare och addera sedan täljarna.'],
    ['p20', 'Hur räknar du ut 20 % av ett tal?', 'Ta en tiondel av talet, det är 10 %, och dubbla det.'],
    ['lika', 'Varför är 2/4 lika mycket som 1/2?', 'Täljaren och nämnaren har delats med samma tal, så värdet är oförändrat.']
  ]
});

Minne.standardlista({
  id: 'geometri-figurer', namn: 'Geometriska figurer', amne: 'Matematik', omrade: 'Geometri', ak: [7],
  ord: [
    ['kvadrat', { bild: FIGURER.kvadrat, text: 'Vad heter figuren?' }, 'Kvadrat'],
    ['rektangel', { bild: FIGURER.rektangel, text: 'Vad heter figuren?' }, 'Rektangel'],
    ['romb', { bild: FIGURER.romb, text: 'Vad heter figuren?' }, 'Romb'],
    ['parallellogram', { bild: FIGURER.parallellogram, text: 'Vad heter figuren?' }, 'Parallellogram'],
    ['parallelltrapets', { bild: FIGURER.parallelltrapets, text: 'Vad heter figuren?' }, 'Parallelltrapets'],
    ['ratvinklig', { bild: FIGURER.ratvinklig, text: 'Vad heter figuren?' }, 'Rätvinklig triangel'],
    ['likbent', { bild: FIGURER.likbent, text: 'Vad heter figuren?' }, 'Likbent triangel'],
    ['liksidig', { bild: FIGURER.liksidig, text: 'Vad heter figuren?' }, 'Liksidig triangel'],
    ['femhorning', { bild: FIGURER.femhorning, text: 'Vad heter figuren?' }, 'Femhörning'],
    ['sexhorning', { bild: FIGURER.sexhorning, text: 'Vad heter figuren?' }, 'Sexhörning'],
    ['cirkel', { bild: FIGURER.cirkel, text: 'Vad heter figuren?' }, 'Cirkel']
  ]
});

Minne.standardlista({
  id: 'geometri-vinklar', namn: 'Vinklar', amne: 'Matematik', omrade: 'Geometri', ak: [7],
  ord: [
    ['spetsig', { bild: FIGURER.spetsig, text: 'Vad kallas en sådan här vinkel?' }, 'Spetsig vinkel'],
    ['rat', { bild: FIGURER.rat, text: 'Vad kallas en sådan här vinkel?' }, 'Rät vinkel'],
    ['trubbig', { bild: FIGURER.trubbig, text: 'Vad kallas en sådan här vinkel?' }, 'Trubbig vinkel'],
    ['rak', { bild: FIGURER.rak, text: 'Vad kallas en sådan här vinkel?' }, 'Rak vinkel'],
    ['vertikal', { bild: FIGURER.vertikal, text: 'Vad kallas de här vinklarna?' }, 'Vertikalvinklar'],
    ['sido', { bild: FIGURER.sido, text: 'Vad kallas de här vinklarna?' }, 'Sidovinklar']
  ]
});

Minne.standardlista({
  id: 'algebra', namn: 'Algebra', amne: 'Matematik', ak: [8],
  ord: [
    ['variabel', 'Variabel', 'Bokstav som står för ett tal som kan ändras'],
    ['ekvation', 'Ekvation', 'Likhet med ett okänt tal som ska lösas ut'],
    ['koefficient', 'Koefficient', 'Talet som multipliceras med en variabel, till exempel 5 i 5x'],
    ['potens', 'Potens', 'Upprepad multiplikation med samma tal, skrivs med en exponent'],
    ['exponent', 'Exponent', 'Talet som visar hur många gånger basen multipliceras'],
    ['konstant', 'Konstant', 'En term som inte ändras när variabeln ändras'],
    ['uttryck', 'Uttryck', 'Tal, variabler och räknesätt utan likhetstecken'],
    ['funktion', 'Funktion', 'Samband där varje x-värde ger exakt ett y-värde']
  ]
});

Minne.standardlista({
  id: 'geometri', namn: 'Geometri', amne: 'Matematik', ak: [8, 9],
  ord: [
    ['hypotenusa', 'Hypotenusa', 'Den längsta sidan i en rätvinklig triangel'],
    ['katet', 'Katet', 'En av de två sidor som bildar den räta vinkeln i en triangel'],
    ['diameter', 'Diameter', 'Avståndet tvärs igenom en cirkel, genom mittpunkten'],
    ['radie', 'Radie', 'Avståndet från cirkelns mittpunkt till dess kant'],
    ['omkrets', 'Omkrets', 'Sträckan runt en figur'],
    ['area', 'Area', 'Hur stor yta en figur täcker'],
    ['volym', 'Volym', 'Hur stor plats en kropp tar'],
    ['vinkel', 'Vinkel', 'Bildas av två strålar från samma punkt och mäts i grader']
  ]
});

Minne.standardlista({
  id: 'biologi', namn: 'Cellen och livet', amne: 'Biologi', ak: [7],
  ord: [
    ['fotosyntes', 'Fotosyntes', 'Processen där växter omvandlar ljusenergi till kemisk energi'],
    ['cell', 'Cell', 'Den minsta levande byggstenen i en organism'],
    ['dna', 'DNA', 'Molekylen som bär det genetiska arvet'],
    ['mitokondrie', 'Mitokondrie', 'Cellens kraftverk, där energi frigörs'],
    ['klorofyll', 'Klorofyll', 'Det gröna färgämnet i växter som fångar upp ljus'],
    ['enzym', 'Enzym', 'Protein som påskyndar kemiska reaktioner i kroppen'],
    ['mutation', 'Mutation', 'En förändring i arvsmassan'],
    ['bakterie', 'Bakterie', 'Encellig organism utan cellkärna']
  ]
});
