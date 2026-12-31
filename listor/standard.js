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

/* Räknesätten, Delbarhet, Kvadrater och Enheter hör ihop med träningen i matteverktyg (delbarhet/, kvadrater/, enheter/), som länkar hit med listans id. */
Minne.standardlista({
  id: 'raknesatt', namn: 'Räknesätten', amne: 'Matematik', omrade: 'Tal', ak: [7],
  ord: [
    ['term', 'Term', 'Tal som adderas eller subtraheras'],
    ['faktor', 'Faktor', 'Tal som multipliceras med ett annat tal'],
    ['tecken', 'Likhetstecken', 'Tecken som visar att båda sidor är lika mycket värda'],
    ['addition', 'Addition', 'Räknesättet som ger en summa'],
    ['subtraktion', 'Subtraktion', 'Räknesättet som ger en differens'],
    ['multiplikation', 'Multiplikation', 'Räknesättet som ger en produkt'],
    ['division', 'Division', 'Räknesättet som ger en kvot'],
    ['overslag', 'Överslag', 'Ungefärlig beräkning med avrundade tal'],
    ['avrunda', 'Avrunda', 'Byta ett tal mot ett enklare tal som ligger nära'],
    ['prioritet', 'Prioriteringsregler', 'Reglerna för i vilken ordning ett uttryck räknas']
  ]
});

Minne.standardlista({
  id: 'delbarhet-primtal', namn: 'Delbarhet och primtal', amne: 'Matematik', omrade: 'Tal', ak: [7],
  ord: [
    ['delbar', 'Delbar', 'När divisionen med ett heltal går jämnt ut'],
    ['delare', 'Delare', 'Heltal som ett annat tal kan divideras med utan rest'],
    ['multipel', 'Multipel', 'Tal som finns i ett annat tals multiplikationstabell'],
    ['primtal', 'Primtal', 'Heltal större än 1 som bara är delbart med 1 och sig självt'],
    ['sammansatt', 'Sammansatt tal', 'Heltal större än 1 som inte är ett primtal'],
    ['primfaktor', 'Primfaktor', 'Faktor som är ett primtal'],
    ['faktortrad', 'Faktorträd', 'Bild som visar hur ett tal delas upp i primtal, kallas också primtalsträd'],
    ['rest', 'Rest', 'Det som blir över när en division inte går jämnt ut'],
    ['siffersumma', 'Siffersumma', 'Summan av siffrorna i ett tal'],
    ['jamnt', 'Jämnt tal', 'Heltal som är delbart med 2'],
    ['udda', 'Udda tal', 'Heltal som inte är delbart med 2'],
    ['sgd', 'SGD', 'Förkortning för det största tal som två tal båda är delbara med'],
    ['mgm', 'MGM', 'Förkortning för det minsta positiva tal som finns i två tals tabeller']
  ]
});

Minne.standardlista({
  id: 'kvadrater-rotter', namn: 'Kvadrater och rötter', amne: 'Matematik', omrade: 'Tal', ak: [7, 8],
  ord: [
    ['kvadrattal', 'Kvadrattal', 'Produkten när ett heltal multipliceras med sig självt'],
    ['kvadratrot', 'Kvadratrot', 'Det positiva tal som multiplicerat med sig självt ger talet under rottecknet'],
    ['rottecken', 'Rottecken', 'Tecknet √'],
    ['kvadrera', 'Kvadrera', 'Multiplicera ett tal med sig självt'],
    ['bas', 'Bas', 'Talet som multipliceras med sig självt i en potens, till exempel 5 i 5²'],
    ['exponent', 'Exponent', 'Talet som visar hur många gånger basen är faktor, till exempel 2 i 5²'],
    ['potens', 'Potens', 'Kortare skrivsätt för upprepad multiplikation med samma tal'],
    ['kubiktal', 'Kubiktal', 'Produkten när ett heltal är faktor tre gånger, till exempel 8 = 2 · 2 · 2'],
    ['tiopotens', 'Tiopotens', 'Potens där basen är 10']
  ]
});

Minne.standardlista({
  id: 'enheter-prefix', namn: 'Enheter och prefix', amne: 'Matematik', omrade: 'Mätning', ak: [7],
  ord: [
    ['enhet', 'Enhet', 'Det man mäter i, till exempel meter eller gram'],
    ['matetal', 'Mätetal', 'Talet framför enheten'],
    ['storhet', 'Storhet', 'Egenskap som går att mäta, till exempel längd, massa eller tid'],
    ['prefix', 'Prefix', 'Ord före en enhet som visar hur stor den är, till exempel kilo'],
    ['kilo', 'Kilo', 'Prefix som betyder tusen'],
    ['hekto', 'Hekto', 'Prefix som betyder hundra'],
    ['deci', 'Deci', 'Prefix som betyder tiondel'],
    ['centi', 'Centi', 'Prefix som betyder hundradel'],
    ['milli', 'Milli', 'Prefix som betyder tusendel'],
    ['massa', 'Massa', 'Storhet som mäts i kilogram'],
    ['hektar', 'Hektar', 'Arean av en kvadrat med sidan 100 meter'],
    ['ton', 'Ton', 'Tusen kilogram'],
    ['kubikdecimeter', 'Kubikdecimeter', 'Volym som är precis lika stor som en liter']
  ]
});

Minne.standardlista({
  id: 'statistik', namn: 'Lägesmått och diagram', amne: 'Matematik', omrade: 'Statistik och sannolikhet', ak: [7, 8],
  ord: [
    ['medelvarde', 'Medelvärde', 'Summan av alla värden dividerad med antalet värden'],
    ['median', 'Median', 'Värdet i mitten när alla värden står i storleksordning'],
    ['typvarde', 'Typvärde', 'Värdet som förekommer flest gånger'],
    ['variationsbredd', 'Variationsbredd', 'Skillnaden mellan det största och det minsta värdet'],
    ['frekvens', 'Frekvens', 'Hur många gånger ett värde förekommer'],
    ['relativ', 'Relativ frekvens', 'Frekvensen dividerad med antalet värden, ofta i procent'],
    ['stapel', 'Stapeldiagram', 'Diagram där höjden visar frekvensen för varje kategori, med mellanrum mellan'],
    ['cirkel', 'Cirkeldiagram', 'Diagram där det hela är delat i sektorer'],
    ['linje', 'Linjediagram', 'Diagram som visar hur något ändras över tid']
  ]
});

Minne.standardlista({
  id: 'sannolikhet', namn: 'Sannolikhet', amne: 'Matematik', omrade: 'Statistik och sannolikhet', ak: [8],
  ord: [
    ['sannolikhet', 'Sannolikhet', 'Hur troligt något är, ett tal från 0 till 1'],
    ['utfall', 'Utfall', 'Ett möjligt resultat av ett slumpförsök'],
    ['handelse', 'Händelse', 'Ett eller flera utfall som man är intresserad av'],
    ['gynnsamma', 'Gynnsamma utfall', 'De utfall som ger den händelse man räknar på'],
    ['likformig', 'Likformig sannolikhet', 'När alla utfall är lika troliga'],
    ['trad', 'Träddiagram', 'Diagram med grenar som visar alla utfall i flera steg'],
    ['slumpforsok', 'Slumpförsök', 'Försök där resultatet inte går att veta i förväg'],
    ['komplement', 'Komplementhändelse', 'Att en händelse inte inträffar']
  ]
});

Minne.standardlista({
  id: 'samband', namn: 'Samband och funktioner', amne: 'Matematik', omrade: 'Algebra och samband', ak: [8, 9],
  ord: [
    ['funktion', 'Funktion', 'Samband där varje x-värde ger exakt ett y-värde'],
    ['proportionell', 'Proportionellt samband', 'Samband där kvoten mellan y och x alltid är densamma'],
    ['linjart', 'Linjärt samband', 'Samband vars graf är en rät linje'],
    ['graf', 'Graf', 'Bilden av ett samband i ett koordinatsystem'],
    ['koordinatsystem', 'Koordinatsystem', 'Två tallinjer som korsar varandra i rät vinkel'],
    ['origo', 'Origo', 'Punkten där axlarna korsar varandra'],
    ['kvadrant', 'Kvadrant', 'En av de fyra delarna i ett koordinatsystem'],
    ['koordinater', 'Koordinater', 'Två tal som anger en punkts läge'],
    ['k-varde', 'Riktningskoefficient', 'Visar hur mycket y ändras när x ökar med 1, kallas också k-värde'],
    ['m-varde', 'm-värde', 'Det y-värde där en rät linje skär y-axeln']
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
