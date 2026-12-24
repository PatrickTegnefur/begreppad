/* STANDARDLISTOR: de färdiga listorna som alla ser.

   Så lägger du till ett begrepp: kopiera en rad och ändra de tre delarna.
     ['kort-id', 'Begreppet', 'Förklaringen'],

   Så lägger du till en lista: kopiera ett helt block från Minne.standardlista({ till }); och ändra.

   Viktigt om id: listans id och begreppets kort-id ska aldrig ändras när de väl används.
   Elevernas självskattning hör ihop med dem. Begreppet och förklaringen får du ändra hur du vill.
   Använd bara a-z, siffror och bindestreck i id. */

Minne.standardlista({
  id: 'brak', namn: 'Bråk och procent', amne: 'Matematik', ak: [7],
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
