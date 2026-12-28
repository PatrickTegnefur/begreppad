/* Sidorna och navigeringen. Adressen styr vad som visas:
   #start    startsidan (js/start.js), visas också utan något efter #
   #plugga/ID           kortleken som eleven ser den
   #plugga/ID/quiz      en övning i fokusläge
   #listor   alla listor, för den som gör egna
   #lista/ID   en lista
   #omrade/ID   ett arbetsområde med flera listor
   #korsord/ID (eller ordgomma, flashcards, lar, quiz, bokstavsmix, memory)   en övning
   #skrivut/ID (och /flerval)   allt som går att skriva ut från en lista eller ett område
   #elev/KOD   det eleven ser, allt ligger i koden. Koder som börjar med z. eller p. är flashcards */
{
const $ = id => document.getElementById(id), app = $('app');
const SEK = 'pt-knapp--sekundar', DIS = 'pt-knapp--diskret', MINST = 4;
let filter = 0, amnesval = '', bortvalda = new Set(), valdLista = null, baraOvning = false, elevByter = false, elevVal = null, facit = true, altBlad = {}, gomval = { niva: 2, storre: 0 }, tid;

const AKT = {
  flashcards: ['Flashcards', 'M7 3h13v13H7zM16 20H4V8'],
  quiz: ['Flerval', 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z'],
  lar: ['Lär', 'M4 20l1-4L16 5l3 3L8 19zM13 20h7'],
  prov: ['Prov', 'M5 5h14v16H5zM9 3h6v4H9zM8.5 14l2.5 2.5 4.5-5'],
  korsord: ['Korsord', 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16'],
  ordgomma: ['Ordgömma', 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.5 14.5L20 20'],
  bokstavsmix: ['Bokstavsmix', 'M4 7h13l-3-3M20 17H7l3 3'],
  memory: ['Memory', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']
};

const arKort = k => ['flashcards', 'quiz', 'lar', 'prov'].includes(k);   // de som ritas av js/kort.js
/* Frågor och svar passar inte i korsord och ordgömma. Är minst hälften av raderna frågor visas bara Kort, Flerval, Lär och Prov. */
const arFraga = o => !o.t.trim() || /[?=]\s*$/.test(o.t) || o.t.trim().split(/\s+/).length > 4;
const ovningarFor = ord => Object.keys(AKT).filter(k => arKort(k) || !ord.length || ord.filter(arFraga).length < ord.length / 2);
const minst = k => arKort(k) ? 2 : MINST;

/* ---------- Byggklossar ---------- */
/* el('p', { className: 'liten' }, 'text') skapar <p class="liten">text</p>. Text blir alltid text, aldrig HTML. */
function el(tagg, egenskaper, ...barn) {
  const e = document.createElement(tagg);
  for (const [k, v] of Object.entries(egenskaper || {})) if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  e.append(...barn.flat().filter(b => b != null && b !== false));
  return e;
}
const knapp = (text, vid, typ = '') => el('button', { className: 'pt-knapp ' + typ, type: 'button', onclick: vid }, text);
const ikon = d => { const s = el('span', { style: 'display:contents' }); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return s; };
const pill = (text, pa, vid) => el('button', { className: 'pt-pill', type: 'button', 'aria-pressed': pa, onclick: vid }, text);
const antalText = (n, en, flera) => n + ' ' + (n === 1 ? en : flera);

/* Meddelande längst ner, med Ångra om det går */
function sag(text, angra) {
  $('ruta').replaceChildren(text, angra ? el('button', { type: 'button', onclick: () => { $('ruta').hidden = true; angra(); } }, 'Ångra') : '');
  $('ruta').hidden = false; clearTimeout(tid); tid = setTimeout(() => $('ruta').hidden = true, angra ? 9000 : 4500);
}
function spara() { if (!Minne.spara()) sag('Webbläsaren kunde inte spara. Spara listan till fil så att den inte försvinner.'); }

/* ---------- Fil ---------- */
const tillFil = (listor, namn) => laddaNer(Minne.filtext(listor), namn, 'json', 'application/json');
async function laddaNer(data, namn, andelse, type) {
  const filename = (namn.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lista') + '.' + andelse;
  if (window.claude && claude.use) {   // bara i förhandsvisningen
    const d = await claude.use('downloads');
    if (!d) { sag('Filen kan inte sparas i förhandsvisningen.'); return false; }
    try { await d.save({ filename, data }); return true; } catch (e) { sag('Filen sparades inte.'); return false; }
  }
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: filename });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
/* Flashcards som en html-fil: fungerar utan nät och utan den här sidan. Mallen är stor och hämtas först när den behövs. */
async function kortfil(paket) {
  if (!window.FILMALL) try { await new Promise((ja, nej) => document.head.append(el('script', { src: 'js/filmall.js?v=20', onload: ja, onerror: nej }))); } catch (e) { return sag('Filen kunde inte göras. Kontrollera nätet och prova igen.'); }
  const data = JSON.stringify(paket).replace(/</g, '\\u003c');   // så att text på ett kort aldrig kan avsluta skriptet i filen
  if (await laddaNer(FILMALL.replace('"KORTLEKARNA"', () => data), paket.namn, 'html', 'text/html')) sag('Filen är sparad. Dela den med eleverna, till exempel i Teams.');
}
/* Det som följer med till eleverna: listorna med bara de kort som är ifyllda */
const paketFor = (namn, ak, listor) => ({ namn: namn || 'Flashcards', ak, lekar: listor.map(l => ({ namn: l.namn || 'Utan namn', sprak: Minne.sprak(l), kort: anvandbara(l).map(k => ({ id: k.id, t: k.t.trim(), f: k.f.trim(), tb: KORT.bild(k, 't') || undefined, fb: KORT.bild(k, 'f') || undefined })) })).filter(l => l.kort.length) });

function berattaTillagda({ nya, fanns, utanBilder }) {
  if (utanBilder) return sag('Listorna lades till, men webbläsaren kunde inte spara bilderna.');
  sag(nya ? antalText(nya, 'lista', 'listor') + ' lades till bland dina.' + (fanns ? ' ' + fanns + ' fanns redan.' : '') : 'Listorna finns redan bland dina. Inget ändrades.');
}
$('fil').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const listor = Minne.tolka(await f.text()); e.target.value = '';
  if (!listor) return sag('Filen gick inte att läsa. Välj en fil som är sparad från pluggAD eller gamla korsordet.');
  const r = await Minne.laggTill(listor); sidan(); berattaTillagda(r);
};

/* ---------- Dialogrutor ---------- */
document.querySelectorAll('[data-stang]').forEach(k => k.onclick = () => k.closest('dialog').close());
function oppnaHamta() {
  const gamla = Minne.gamla(), val = gamla.map(l => el('input', { type: 'checkbox', checked: true }));
  $('hamtlista').replaceChildren(...gamla.map((l, i) => el('label', { className: 'hamtval' }, val[i], el('span', {}, l.namn || 'Utan namn', el('span', { className: 'liten' }, ', ' + l.ord.length + ' begrepp')))));
  $('hamtaok').onclick = async () => { const r = await Minne.laggTill(gamla.filter((l, i) => val[i].checked)); $('hamta').close(); sidan(); if (r.nya || r.fanns) berattaTillagda(r); };
  $('hamta').showModal();
}

/* ---------- Alla listor ---------- */
const amneOk = l => !amnesval || l.amne === amnesval;
const marken = l => [...l.ak.map(a => el('span', { className: 'pt-badge ak' + a }, 'Åk ' + a)), l.amne ? el('span', { className: 'pt-badge' }, l.amne) : null];
function listkort(l) {
  const ord = l.ord.filter(o => o.t || KORT.bild(o, 't'));
  return el('button', { className: 'pt-kort listkort', type: 'button', onclick: () => ga('lista', l) },
    el('b', {}, l.namn || 'Utan namn'),
    ord.length && ord.slice(0, 4).every(o => KORT.bild(o, 't')) ? el('span', { className: 'smabilder' }, ord.slice(0, 4).map(o => KORT.iLista(o, 't')[0]))   // bildkort: visa bilderna
      : el('span', { className: 'ord' }, ord.slice(0, 4).flatMap((o, i) => [i ? ', ' : '', ...(o.t ? KORT.matte(o.t) : ['bild'])]), ord.length > 4 ? ' …' : ''),
    el('span', { className: 'pt-rad' }, marken(l), el('span', { className: 'liten' }, ord.length + ' kort')));
}
function sidaListor() {
  const amnen = [...new Set([...Minne.standard, ...Minne.mina].map(l => l.amne).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv')); if (!amnen.includes(amnesval)) amnesval = '';
  const syns = l => (!filter || l.ak.includes(filter)) && amneOk(l), omraden = Minne.omraden().filter(syns), mina = Minne.mina.filter(syns), std = Minne.standard.filter(syns);
  const nat = ls => el('div', { className: 'pt-rutnat' }, ls.map(listkort)), tomt = t => el('p', { className: 'tomt' }, t);
  const senast = Minne.senastTillFil, gamla = Minne.gamla().length;
  app.replaceChildren(...[
    el('div', { className: 'topprad' },
      el('div', {}, el('p', { style: 'margin:0 0 8px' }, el('a', { href: '#start' }, '← Allt att plugga på')), el('h2', {}, 'Skapa och dela'), el('p', {}, 'Välj en lista eller gör en egen. Gör sedan flashcards, korsord eller andra övningar av den.')),
      el('div', { className: 'filter' }, el('div', { className: 'pt-pillar', role: 'group', 'aria-label': 'Visa årskurs' }, [0, 7, 8, 9].map(a => pill(a ? 'Åk ' + a : 'Alla', filter === a, () => { filter = a; sidan(); }))),
        amnen.length > 1 && el('div', { className: 'pt-pillar', role: 'group', 'aria-label': 'Visa ämne' }, ['', ...amnen].map(a => pill(a || 'Alla ämnen', amnesval === a, () => { amnesval = a; sidan(); }))))),
    omraden.length ? [el('div', { className: 'grupp' }, el('h3', {}, 'Arbetsområden'), el('span', { className: 'liten' }, 'Flera listor som eleverna kan öva på samtidigt.')),
      el('div', { className: 'fc-lekar' }, omraden.map(o => KORT.lekkort(o.namn, o.ak, [[o.ak.map(a => 'Åk ' + a).join(', '), o.amne].filter(Boolean).join(', '), o.lekar.length + ' listor, ' + o.ord.filter(k => KORT.fylld(k, 't') && KORT.fylld(k, 'f')).length + ' kort'], () => ga('omrade', o), true)))] : '',
    el('div', { className: 'grupp' }, el('h3', {}, 'Mina listor'), el('span', { className: 'liten' }, 'Sparas bara i den här webbläsaren. ' + (Minne.mina.length ? (senast ? 'Senast sparade till fil ' + new Date(senast).toLocaleDateString('sv-SE') + '.' : 'Spara till fil då och då, så har du en kopia.') : ''))),
    mina.length ? nat(mina) : tomt(Minne.mina.length ? 'Du har inga egna listor för det valet.' : 'Här hamnar dina egna listor. Skriv en ny, öppna en fil från en kollega eller kopiera en standardlista.'),
    el('div', { className: 'pt-knapprad' },
      knapp('Ny lista', () => { ga('lista', Minne.ny()); $('namn').focus(); }),
      knapp('Öppna fil', () => $('fil').click(), SEK),
      Minne.mina.length > 0 && knapp('Spara mina listor till fil', async () => { if (await tillFil(Minne.mina, 'mina-listor')) { Minne.markeraSparad(); sidan(); } }, SEK),
      gamla > 0 && knapp('Hämta från gamla korsordet', oppnaHamta, SEK)),
    el('div', { className: 'grupp' }, el('h3', {}, 'Standardlistor'), el('span', { className: 'liten' }, 'Färdiga att använda. Kopiera en om du vill ändra i den.')),
    std.length ? nat(std) : tomt('Inga standardlistor för det valet.')].flat());
}

/* ---------- En lista ---------- */
/* Flashcards kan ha en bild i stället för text. De andra övningarna behöver text på båda sidor. */
const anvandbara = (l, k = 'flashcards') => l.ord.filter(o => (arKort(k) ? KORT.fylld(o, 't') && KORT.fylld(o, 'f') : o.t.trim() && o.f.trim()) && !bortvalda.has(o.id));
const vax = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
function sidaLista(l) {
  const min = Minne.arEgen(l), rader = el('div', {}), antal = el('p', { className: 'liten' });
  const ovningar = el('div', { className: 'aktiv' });
  let visade = '';
  const ritaOvningar = () => { const ks = ovningarFor(anvandbara(l)); if (visade === ks.join()) return; visade = ks.join(); ovningar.replaceChildren(...ks.map(k => el('button', { type: 'button', onclick: () => anvandbara(l, k).length < minst(k) ? sag('Det behövs minst ' + (minst(k) === 2 ? 'två' : 'fyra') + ' rader där båda sidorna är ifyllda' + (arKort(k) ? '.' : ' med text.')) : ga(k, l) }, ikon(AKT[k][1]), AKT[k][0]))); };
  const rakna = () => { ritaOvningar(); antal.textContent = anvandbara(l).length + ' av ' + l.ord.length + ' rader är med i övningarna.' + (l.ord.some(o => KORT.fylld(o, 't') !== KORT.fylld(o, 'f')) ? ' Rader där en sida är tom hoppas över.' : ''); };
  const rad = o => {
    const bock = el('input', { type: 'checkbox', checked: !bortvalda.has(o.id), 'aria-label': 'Ta med ' + (o.t || 'begreppet'), onchange: e => { e.target.checked ? bortvalda.delete(o.id) : bortvalda.add(o.id); rakna(); } });
    if (!min) return el('div', { className: 'rad las' }, bock, el('b', {}, KORT.iLista(o, 't')), el('span', { className: 'fo' }, KORT.iLista(o, 'f')));
    /* En sida av kortet: textfältet, en knapp för bild och bilden om det finns en */
    const sida = (del, falt) => {
      const namn = del === 't' ? 'framsidan' : 'baksidan', b = KORT.bild(o, del);
      const satt = async fil => {
        const ny = fil && await BILDER.las(fil);
        if (!ny) return sag('Bilden gick inte att läsa. Spara den som jpg eller png och prova igen.');
        if (!await Minne.sparaBilder([ny])) return sag('Webbläsaren kunde inte spara bilden.');
        o[del + 'b'] = ny; spara(); rita();
      };
      const valj = () => { const f = el('input', { type: 'file', accept: 'image/*', onchange: () => f.files[0] && satt(f.files[0]) }); f.click(); };
      const taBort = () => { const nyckel = del + 'b', fore = o[nyckel]; delete o[nyckel]; spara(); rita(); sag('Bilden togs bort.', () => { o[nyckel] = fore; spara(); sidan(); }); };
      const hall = el('div', { className: 'kortsida' + (del === 'f' ? ' fo' : '') }, falt,
        b ? el('div', { className: 'bilden' }, el('img', { src: b, alt: 'Bild på ' + namn }), el('button', { type: 'button', className: 'bort', 'aria-label': 'Ta bort bilden på ' + namn, onclick: taBort }, '×'))
          : el('button', { type: 'button', className: 'litenknapp', title: 'Lägg till bild. Du kan också klistra in eller dra hit en.', 'aria-label': 'Lägg till bild på ' + namn, onclick: valj }, ikon('M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01')));
      hall.addEventListener('paste', e => { const f = BILDER.ur(e.clipboardData); if (f && !e.clipboardData.getData('text/plain').trim()) { e.preventDefault(); satt(f); } });   // från Excel följer både text och bild med, då gäller texten
      const drar = e => [...e.dataTransfer.types].includes('Files');
      hall.addEventListener('dragover', e => { if (drar(e)) { e.preventDefault(); hall.classList.add('over'); } });
      hall.addEventListener('dragleave', e => { if (!hall.contains(e.relatedTarget)) hall.classList.remove('over'); });
      hall.addEventListener('drop', e => { if (!drar(e)) return; e.preventDefault(); hall.classList.remove('over'); satt(BILDER.ur(e.dataTransfer)); });
      return hall;
    };
    return el('div', { className: 'rad' }, bock,
      sida('t', el('input', { className: 'falt', value: o.t, placeholder: KORT.bild(o, 't') ? 'Rubrik eller fråga till bilden' : 'Begrepp eller fråga', 'aria-label': 'Begrepp eller fråga', oninput: e => { o.t = e.target.value; spara(); rakna(); } })),
      sida('f', el('textarea', { className: 'falt', rows: 1, value: o.f, placeholder: KORT.bild(o, 'f') ? 'Text till bilden' : 'Förklaring eller svar', 'aria-label': 'Förklaring eller svar', oninput: e => { o.f = e.target.value; vax(e.target); spara(); rakna(); } })),
      el('button', { className: 'bort', type: 'button', 'aria-label': 'Ta bort ' + (o.t || 'raden'), onclick: () => { const i = l.ord.indexOf(o); l.ord.splice(i, 1); spara(); rita(); if (o.t || o.f || o.tb || o.fb) sag((o.t || 'Raden') + ' togs bort.', () => { l.ord.splice(i, 0, o); spara(); sidan(); }); } }, '×'));
  };
  const rita = () => { rader.replaceChildren(...l.ord.map(rad)); rakna(); rader.querySelectorAll('textarea').forEach(vax); };
  const nyRad = () => { l.ord.push({ id: Minne.nyttId(), t: '', f: '' }); spara(); rita(); rader.lastChild.querySelector('.falt').focus(); };
  const amnen = [...new Set([...Minne.standard, ...Minne.mina].map(x => x.amne).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));

  /* I språkämnen väljer läraren vilken sida som ska läsas upp på språket */
  const NAMN = { en: 'engelska', de: 'tyska', fr: 'franska', es: 'spanska' }, sprakval = el('div', { className: 'hel' });
  const visaSprak = () => {
    const s = Minne.amnesprak(l); sprakval.hidden = !s; if (!s) return;
    const val = el('select', { className: 'falt', id: 'uppl', onchange: () => { l.uppl = val.value; spara(); } }, [['t', 'Framsidan är på '], ['f', 'Baksidan är på '], ['tf', 'Båda sidorna är på ']].map(([v, t]) => el('option', { value: v }, t + NAMN[s])));
    val.value = l.uppl || 't'; sprakval.replaceChildren(el('label', { className: 'pt-etikett', htmlFor: 'uppl' }, 'Uppläsning'), val);
  };
  visaSprak();

  const huvud = min
    ? el('div', { style: 'margin-bottom:16px' },
        el('div', { className: 'falt2' },
          el('div', {}, el('label', { className: 'pt-etikett', htmlFor: 'namn' }, 'Listans namn'), el('input', { className: 'falt', id: 'namn', value: l.namn, placeholder: 'T.ex. Ord till kapitel 3', oninput: e => { l.namn = e.target.value; spara(); } })),
          el('div', {}, el('label', { className: 'pt-etikett', htmlFor: 'amne' }, 'Ämne'), el('input', { className: 'falt', id: 'amne', value: l.amne, list: 'amnen', placeholder: 'Valfritt', oninput: e => { l.amne = Minne.amnesnamn(e.target.value); spara(); visaSprak(); }, onchange: e => { e.target.value = l.amne; } }), el('datalist', { id: 'amnen' }, [...new Set([...amnen, ...Minne.amnen])].map(a => el('option', { value: a })))),
          el('div', { className: 'hel' }, el('label', { className: 'pt-etikett', htmlFor: 'omrade' }, 'Arbetsområde'), el('input', { className: 'falt', id: 'omrade', value: l.omrade, list: 'omraden', placeholder: 'Valfritt. Listor med samma ämne och arbetsområde samlas.', oninput: e => { l.omrade = e.target.value; spara(); } }), el('datalist', { id: 'omraden' }, [...new Set([...Minne.standard, ...Minne.mina].map(x => x.omrade).filter(Boolean))].map(a => el('option', { value: a })))), sprakval),
        el('div', { className: 'pt-pillar', style: 'margin-top:12px', role: 'group', 'aria-label': 'Årskurs' }, [7, 8, 9].map(a => pill('Åk ' + a, l.ak.includes(a), e => { l.ak = l.ak.includes(a) ? l.ak.filter(x => x !== a) : [...l.ak, a].sort(); e.currentTarget.setAttribute('aria-pressed', l.ak.includes(a)); spara(); }))))
    : el('div', { style: 'margin-bottom:16px' }, el('h2', {}, l.namn), el('div', { className: 'pt-rad' }, marken(l), el('span', { className: 'liten' }, 'Standardlista')));

  app.replaceChildren(
    el('p', {}, ...vag(l)),
    el('div', { className: 'tva' },
      el('section', { className: 'pt-kort' }, huvud, antal, rader,
        el('div', { className: 'pt-knapprad' }, min
          ? [knapp('Lägg till en rad', nyRad), knapp('Klistra in', () => klistraIn(nya => { l.ord = l.ord.filter(o => o.t || o.f || o.tb || o.fb).concat(nya.map(k => ({ id: Minne.nyttId(), ...k }))); spara(); rita(); sag(antalText(nya.length, 'rad', 'rader') + ' lades till.'); }), SEK)]
          : knapp('Kopiera till mina listor', async () => { ga('lista', await Minne.kopiera(l)); sag('Kopian ligger bland dina listor och går att ändra.'); }, SEK))),
      el('aside', { className: 'sida' },
        el('div', { className: 'pt-kort' }, el('h3', {}, 'Gör en övning'), ovningar),
        skrivkort(l),
        el('div', { className: 'pt-kort' }, el('h3', {}, 'Dela listan med en kollega'), el('p', { className: 'liten' }, 'Kollegan väljer Öppna fil i pluggAD och får en egen kopia.'), knapp('Spara listan till fil', () => tillFil([l], l.namn), SEK),
          min && knapp('Ta bort listan', () => { const angra = Minne.taBort(l); ga('listor'); sag((l.namn || 'Listan') + ' togs bort.', () => { angra(); sidan(); }); }, DIS)))));
  rita();
}

/* Vägen tillbaka: alla listor, och området om listan ligger i ett */
function vag(l) {
  const o = l.omrade && Minne.omraden().find(x => x.id === Minne.omradesId(l));
  return [el('a', { href: '#listor' }, '← Alla listor'), ...(o ? ['  /  ', el('a', { href: '#omrade/' + o.id }, o.namn)] : [])];
}

/* ---------- Klistra in ---------- */
/* Steg 1 är en textruta, steg 2 en tabell där läraren rättar. klar(kort) får korten först när läraren trycker Lägg till. */
function klistraIn(klar) {
  const text = $('klistratext'), info = $('klistrainfo'), rutor = $('klistrarader'), ruta = $('klistra');
  let kort = [], hoppat = [], historik = [], inklistrat = '';
  const steg = visa => { $('klistra-in').hidden = visa; $('klistra-visa').hidden = !visa; ruta.classList.toggle('bred', visa); $('klistra-rubrik').textContent = visa ? 'Stämmer korten?' : 'Klistra in'; };
  const andra = vad => { historik.push(kort.map(k => ({ ...k }))); vad(); rita(); };
  const utan = () => kort.filter(k => k.t.trim() && !k.f.trim());
  const fyllda = () => kort.filter(k => k.t.trim() || k.f.trim());

  function rakna() {
    const n = utan().length;
    info.textContent = antalText(kort.length, 'kort', 'kort') + '. ' + (n ? antalText(n, 'saknar', 'saknar') + ' svar och är inte med i övningarna förrän du fyllt i det. ' : '')
      + (hoppat.length ? 'Togs inte med: ' + hoppat.slice(0, 3).map(h => '”' + (h.length > 50 ? h.slice(0, 50) + ' …' : h) + '”').join(', ') + (hoppat.length > 3 ? ' och ' + (hoppat.length - 3) + ' till' : '') + '.' : '');
    $('klistrasvar').hidden = !n; $('klistraangra').hidden = !historik.length; $('klistraok').disabled = !fyllda().length;
    $('klistraok').textContent = 'Lägg till ' + antalText(fyllda().length, 'kort', 'kort');
    [...rutor.children].forEach((r, i) => r.classList.toggle('saknar', !kort[i].f.trim()));
  }
  function rad(k, i) {
    const falt = (del, namn) => el('textarea', { className: 'falt', rows: 1, value: k[del], placeholder: del === 'f' ? 'Svar saknas' : 'Fråga eller begrepp', 'aria-label': namn + ' ' + (i + 1), oninput: e => { k[del] = e.target.value; vax(e.target); rakna(); } });
    const t = falt('t', 'Fråga'), f = falt('f', 'Svar');
    let sist = t; t.onfocus = () => sist = t; f.onfocus = () => sist = f;
    const dela = () => {
      const p = sist.selectionStart, a = sist.value.slice(0, p).trim(), b = sist.value.slice(p).trim();
      if (!a || !b) { sist.focus(); info.textContent = 'Ställ markören där texten ska delas och tryck på Dela igen.'; return; }
      andra(() => { if (sist === t) { k.t = a; k.f = (b + ' ' + k.f).trim(); } else { k.f = a; kort.splice(i + 1, 0, { t: b, f: '' }); } });
    };
    const liten = (namn, tecken, vid, av) => el('button', { type: 'button', className: 'litenknapp', title: namn, 'aria-label': namn + ', kort ' + (i + 1), disabled: !!av, onclick: vid }, ikon(tecken));
    return el('div', { className: 'klistrarad' }, el('span', { className: 'liten' }, i + 1), t, f, el('div', { className: 'verktyg' },
      liten('Dela vid markören', 'M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4', dela),
      // Raden hör till svaret ovanför, det är det vanligaste felet i text från pdf
      liten('Slå ihop med kortet ovanför', 'M12 20V5M6 11l6-6 6 6', () => andra(() => { const o = kort[i - 1]; o.f = [o.f, k.t, k.f].map(x => x.trim()).filter(Boolean).join(' '); kort.splice(i, 1); }), !i),
      liten('Ta bort', 'M6 6l12 12M18 6L6 18', () => andra(() => kort.splice(i, 1)))));
  }
  function rita() { rutor.replaceChildren(...kort.map(rad)); rakna(); rutor.querySelectorAll('textarea').forEach(vax); }

  const nyckel = s => s.toLowerCase().replace(/[^a-zåäö0-9]/g, '');
  function visaKort() {
    const r = INKLISTRING.tolka(text.value);
    if (!r.kort.length) {
      if (kort.length) return steg(true);
      text.placeholder = 'Klistra in texten här först'; return text.focus();
    }
    if (kort.length) {   // svar från en AI-tjänst eller mer text: fyll i de som saknas, resten blir nya kort
      const fore = kort.map(k => ({ ...k }));
      r.kort.forEach(n => { const k = kort.find(k => nyckel(k.t) === nyckel(n.t)); if (!k) kort.push(n); else if (!k.f.trim()) k.f = n.f; });
      historik.push(fore); hoppat = r.hoppat;
    } else { kort = r.kort; hoppat = r.hoppat; inklistrat = text.value; }
    text.value = ''; steg(true); rita(); rutor.scrollTop = 0;
  }

  text.value = ''; text.placeholder = text.dataset.exempel = text.dataset.exempel || text.placeholder;
  text.onpaste = e => {
    const t = INKLISTRING.tabell(e.clipboardData.getData('text/html'));
    if (t) { e.preventDefault(); text.setRangeText(t, text.selectionStart, text.selectionEnd, 'end'); }
  };
  $('klistravidare').onclick = visaKort;
  $('klistraangra').onclick = () => { kort = historik.pop(); rita(); };
  const mer = () => { steg(false); text.placeholder = 'Klistra in svaren här'; text.focus(); };
  $('klistratillbaka').onclick = () => { kort = []; hoppat = []; historik = []; text.placeholder = text.dataset.exempel; text.value = inklistrat; steg(false); text.focus(); };
  $('klistraok').onclick = () => { const nya = fyllda().map(k => ({ t: k.t.trim(), f: k.f.trim() })); ruta.close(); klar(nya); };
  $('klistrasvar').replaceChildren(el('p', { className: 'liten' }, 'Skriv svaren direkt i tabellen, eller låt skolans AI-tjänst föreslå dem: kopiera prompten, klistra in den där och hämta svaren hit. Läs igenom svaren innan eleverna får dem.'),
    el('div', { className: 'pt-knapprad' },
      knapp('Kopiera AI-prompt', async e => { const k = e.currentTarget; try { await navigator.clipboard.writeText(INKLISTRING.prompt(utan().map(x => x.t.trim()))); k.textContent = 'Kopierad'; } catch (x) { k.textContent = 'Gick inte att kopiera'; } setTimeout(() => k.textContent = 'Kopiera AI-prompt', 2500); }, SEK),
      knapp('Klistra in svaren', mer, SEK)));
  steg(false); ruta.showModal();
}

/* Svårighet och storlek i ordgömman. vid() körs när något har ändrats och ska göra en ny. */
function nivaval(vid) {
  const om = el('small', {}, HJALP.NIVAER[gomval.niva][2]);
  const rad = (rubrik, vad, namn) => [el('p', {}, rubrik), el('div', { className: 'pt-pillar', role: 'group', 'aria-label': rubrik }, Object.keys(namn).map(n => pill(namn[n], +n === gomval[vad], e => {
    if (+n === gomval[vad]) return;
    gomval[vad] = +n; om.textContent = HJALP.NIVAER[gomval.niva][2]; e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); vid();
  })))];
  return el('div', { className: 'fc-rostrad nivaval' }, rad('Svårighet', 'niva', Object.fromEntries(Object.entries(HJALP.NIVAER).map(([n, x]) => [n, x[0]]))), om, rad('Storlek', 'storre', HJALP.STORLEKAR));
}

/* ---------- En övning: samma upplägg för alla ---------- */
const flikar = (vald, vid, vilka = Object.keys(AKT)) => el('div', { className: 'flikar', role: 'group', 'aria-label': 'Välj övning' }, vilka.map(x => { const [n, d] = AKT[x], p = pill(ikon(d), x === vald, () => vid(x)); p.append(n); return p; }));
const scenFor = k => el('section', { className: arKort(k) ? 'fc-ovning' : 'pt-kort' });   // flashcards har egna kort och behöver ingen ram
/* Det som står på utskrivna kort: arbetsområde och lista. I ett område har varje kort sin egen lista. */
const kortlekensNamn = l => o => { const lista = l.lekar ? l.lekar.find(x => x.id === o.lek) : l, omrade = (lista.omrade || '').trim(); return [omrade !== lista.namn && omrade, lista.namn].filter(Boolean).join(' · '); };
/* Korten till en övning, med uppgift om språk för uppläsningen */
const medSprak = (l, k) => anvandbara(l, k).map(o => ({ ...o, sprak: Minne.sprak(l.lekar ? l.lekar.find(x => x.id === o.lek) : l) }));
function sidaOvning(l, k) {
  const scen = scenFor(k), ord = medSprak(l, k), egetKort = k === 'quiz' || k === 'prov'; let variant;
  const start = () => { UTSKRIFT.rensa(); if (baraOvning && arKort(k) && !egetKort) return KORT.tavla(scen, ord); variant = OVNINGAR[k](scen, ord, el, knapp, k === 'ordgomma' ? gomval : {}); };
  if (baraOvning) {
    KORT.fokus(app, { titel: l.namn || AKT[k][0], stang: () => { baraOvning = false; sidan(); }, extra: [knapp(arKort(k) ? 'Ny omgång' : 'Ny variant', () => start(), SEK + ' pt-knapp--liten'), k === 'ordgomma' && nivaval(start)], scen, sprak: arKort(k) ? ['sv'] : [] });
  } else {
    app.replaceChildren(
      el('p', {}, ...vag(l), '  /  ', el('a', { href: (l.lekar ? '#omrade/' : '#lista/') + l.id }, l.namn || 'Listan')),
      flikar(k, x => ga(x, l), l.lekar ? ['flashcards', 'quiz', 'lar', 'prov'] : ovningarFor(ord)),
      el('div', { className: 'tva' }, scen, el('aside', { className: 'sida' }, k === 'ordgomma' && el('div', { className: 'pt-kort' }, nivaval(start)), arKort(k) ? kortelev(paketFor(l.namn, l.ak, l.lekar || [l])) : elevkort(() => location.href.split('#')[0] + '#elev/' + Minne.lank(l, ord, k, elevByter, variant), k),
        k !== 'lar' && k !== 'prov' && papperskort(k, () => UTSKRIFT.skriv(k, l.namn || 'Begrepp', ord, variant, { facit, alt: !!altBlad[k], marke: kortlekensNamn(l) }), el('p', { className: 'liten', style: 'margin:12px 0 0' }, el('a', { href: '#skrivut/' + l.id }, 'Se alla blad som går att skriva ut'))),
        el('div', { className: 'pt-kort' }, el('h3', {}, 'I klassrummet'),
        el('p', { className: 'liten' }, egetKort ? 'Visa frågorna på tavlan utan knapparna runt om.' : arKort(k) ? 'Ett stort kort i taget. Tryck för att visa svaret.' : 'Visa på tavlan utan knapparna runt om, eller slumpa om övningen.'),
        knapp(arKort(k) && !egetKort ? 'Visa på tavlan' : 'Visa bara övningen', () => { baraOvning = true; sidan(); scrollTo(0, 0); }), knapp(arKort(k) ? 'Ny omgång' : 'Ny variant', start, SEK)))));
  }
  start();
}

/* ---------- Eleven övar från startsidan ---------- */
function sidaPlugga(l, k) {
  const hem = el('a', { href: '#start' }, '← Allt att plugga på');
  if (!k) return KORT.elevsida(app, paketFor(l.namn, l.ak, l.lekar || [l]), KORT.minne(true), el('span', { className: 'vagrad' }, hem, el('a', { href: '#skrivut/' + l.id }, ikon(SKRIVARE), 'Skriv ut')));
  const lagen = l.lekar ? Object.keys(AKT).filter(arKort) : ovningarFor(anvandbara(l)), scen = scenFor(k), stang = () => ga('start');
  START.minns(l, k);
  KORT.fokus(app, { titel: l.namn || AKT[k][0], lagen: lagen.filter(x => anvandbara(l, x).length >= minst(x)).map(x => [x, x === 'flashcards' ? 'Kort' : AKT[x][0]]), vald: k, extra: [!arKort(k) && knapp('Ny variant', () => rita(), SEK + ' pt-knapp--liten'), knapp('Skriv ut', () => ga('skrivut', l), SEK + ' pt-knapp--liten'), k === 'ordgomma' && nivaval(() => rita())],
    byt: x => { history.replaceState(null, '', '#plugga/' + l.id + '/' + x); sidan(); }, stang, scen, sprak: arKort(k) ? KORT.iKorten(medSprak(l, k)) : [] });
  const rita = () => OVNINGAR[k](scen, medSprak(l, k), el, knapp, arKort(k) ? { minne: KORT.minne(true), klar: stang } : k === 'ordgomma' ? gomval : {});
  rita();
}

/* Flashcards till eleverna: en länk eller en fil. Länken görs i förväg, så att den går att kopiera direkt vid klicket. */
function kortelev(paket) {
  const falt = el('input', { className: 'falt', readOnly: true, hidden: true, 'aria-label': 'Elevlänk' }), info = el('p', { className: 'liten' });
  const bilder = paket.lekar.some(l => l.kort.some(k => k.tb || k.fb));   // bilder får inte plats i en länk
  const omFilen = el('p', { className: 'liten', style: 'margin-top:8px' }, 'Filen öppnas i webbläsaren och fungerar utan nät. Ändrar du ett kort behöver eleverna en ny fil' + (bilder ? '.' : ' eller länk.'));
  if (bilder) return el('div', { className: 'pt-kort' }, el('h3', {}, 'Till eleverna'), el('p', { className: 'liten' }, 'Korten har bilder och får därför inte plats i en länk. Spara en fil och dela den, till exempel i Teams. Framstegen sparas på elevens egen enhet.'),
    knapp('Spara som fil till eleverna', () => kortfil(paket)), omFilen);
  Minne.kortlank(paket).then(kod => { falt.value = location.href.split('#')[0] + '#elev/' + kod; info.hidden = falt.value.length < 6000; });
  info.textContent = 'Länken blir lång. Prova den innan du delar, eller använd filen.'; info.hidden = true;
  const kopiera = async () => { try { await navigator.clipboard.writeText(falt.value); sag('Elevlänken är kopierad.'); } catch (e) { falt.hidden = false; falt.select(); sag('Kopiera länken i rutan.'); } };
  return el('div', { className: 'pt-kort' }, el('h3', {}, 'Till eleverna'), el('p', { className: 'liten' }, 'Eleven ser bara de här korten och övar med Kort, Flerval, Lär och Prov. Framstegen sparas på elevens egen enhet.'),
    knapp('Kopiera elevlänk', kopiera), knapp('Prova som elev', () => window.open(falt.value, '_blank'), SEK), knapp('Spara som fil till eleverna', () => kortfil(paket), SEK), falt, info, omFilen);
}

/* ---------- Ett arbetsområde ---------- */
function sidaOmrade(o) {
  const lekar = o.lekar.filter(l => anvandbara(l).length), kort = lekar.flatMap(l => anvandbara(l));
  app.replaceChildren(el('p', {}, el('a', { href: '#listor' }, '← Alla listor')),
    el('div', { className: 'tva' }, el('div', {},
      KORT.huvud(o.namn, o.ak, [o.amne, o.lekar.length + ' listor', kort.length + ' kort'].filter(Boolean).join(', '), kort),
      el('h3', { className: 'fc-mellan' }, 'Öva blandat från hela området'), KORT.satten(k => kort.length < 2 ? sag('Det behövs minst två rader där båda sidorna är ifyllda.') : ga(k, o)),
      el('h3', { className: 'fc-mellan' }, 'Listorna i området'), el('div', { className: 'fc-lekar' }, o.lekar.map(l => KORT.lekkort(l.namn || 'Utan namn', l.ak, [Minne.arEgen(l) ? 'Din lista' : 'Standardlista', anvandbara(l).length + ' kort'], () => ga('lista', l)))),
      el('div', { className: 'pt-knapprad', style: 'margin-top:32px' }, knapp('Ny lista i området', () => { ga('lista', Minne.ny({ amne: o.amne, omrade: o.namn, ak: [...o.ak] })); $('namn').focus(); }, SEK))),
    el('aside', { className: 'sida' }, ...(kort.length ? [kortelev(paketFor(o.namn, o.ak, o.lekar)), skrivkort(o)] : []),
      el('div', { className: 'pt-kort' }, el('h3', {}, 'Dela området med en kollega'), el('p', { className: 'liten' }, 'Kollegan väljer Öppna fil i pluggAD och får egna kopior av alla listor i området.'), knapp('Spara området till fil', () => tillFil(o.lekar, o.namn), SEK)))));
}

/* Kortet där läraren hämtar elevlänken. adress() räknas ut först vid klicket, så att rätt variant följer med. */
function elevkort(adress, k) {
  const falt = el('input', { className: 'falt', readOnly: true, hidden: true, 'aria-label': 'Elevlänk' });
  const kopiera = async () => {
    const a = adress(); falt.value = a;
    try { await navigator.clipboard.writeText(a); sag('Elevlänken är kopierad.' + (a.length > 6000 ? ' Den är lång, så välj gärna färre begrepp om den inte fungerar.' : '')); }
    catch (e) { falt.hidden = false; falt.select(); sag('Kopiera länken i rutan.'); }
  };
  return el('div', { className: 'pt-kort' }, el('h3', {}, 'Till eleverna'),
    el('p', { className: 'liten' }, (k === 'korsord' || k === 'ordgomma' ? 'Alla får samma ' + (k === 'korsord' ? 'korsord' : 'ordgömma') + ' som du ser här. ' : '') + 'Framstegen sparas på elevens egen enhet.'),
    el('label', { className: 'hamtval' }, el('input', { type: 'checkbox', checked: elevByter, onchange: e => elevByter = e.target.checked }), el('span', { className: 'liten' }, 'Eleven får byta övning')),
    knapp('Kopiera elevlänk', kopiera), knapp('Prova som elev', () => window.open(adress(), '_blank'), SEK), falt);
}

/* ---------- Skriv ut ----------
   Allt som går att skriva ut på ett ställe, med bladen synliga innan de skrivs ut. Hit leder knappen Skriv ut på alla sidor. */
const SKRIVARE = 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z';
const PAPPER = {   // övning, om det är den andra varianten av bladet (alt), namn och förklaring
  kort: ['flashcards', false, 'Kort, dubbelsidiga', 'Svaret på baksidan. Skriv ut dubbelsidigt och vänd längs långsidan.'],
  vikkort: ['flashcards', true, 'Kort att vika', 'För skrivare som bara skriver på ena sidan.'],
  flerval: ['quiz', false, 'Flerval', 'Kryssa för rätt svar.'],
  matcha: ['quiz', true, 'Matcha ihop', 'Para ihop frågor och svar.'],
  korsord: ['korsord', false, 'Korsord', 'Förklaringarna är ledtrådar.'],
  ordgomma: ['ordgomma', false, 'Ordgömma', 'Orden att hitta står under.'],
  ledtradar: ['ordgomma', true, 'Ordgömma med ledtrådar', 'Förklaringar i stället för ord.'],
  bokstavsmix: ['bokstavsmix', false, 'Bokstavsmix', 'Ordna bokstäverna till ett ord.'],
  memory: ['memory', false, 'Memory', 'Kort att klippa ut.']
};
let forra = '#start';   // sidan man kom från, så att Tillbaka leder rätt
const skrivkort = l => el('div', { className: 'pt-kort' }, el('h3', {}, 'På papper'), el('p', { className: 'liten' }, l.lekar ? 'Kort att klippa ut, flerval och matcha ihop.' : 'Kort att klippa ut, flerval, korsord och andra blad.'),
  knapp('Skriv ut', () => anvandbara(l).length < 2 ? sag('Det behövs minst två rader där båda sidorna är ifyllda.') : ga('skrivut', l)));
function sidaSkrivut(l, vald) {
  const lagen = l.lekar ? ['flashcards', 'quiz'] : ovningarFor(anvandbara(l)), vilka = Object.keys(PAPPER).filter(p => { const k = PAPPER[p][0]; return lagen.includes(k) && medSprak(l, k).filter(o => k !== 'quiz' || o[KORT.fragaSvar(o).a].trim()).length >= minst(k); });
  if (!vilka.includes(vald)) vald = vilka[0];
  const visa = el('div', { className: 'bladen' }), antal = el('p', { className: 'liten', role: 'status' }), namn = l.namn || 'Begrepp';
  const skalan = new ResizeObserver(() => { const b = visa.querySelector('.bladet'); if (b) visa.style.setProperty('--skala', b.clientWidth / b.firstChild.offsetWidth); }); skalan.observe(visa);
  const facitval = el('label', { className: 'hamtval' }, el('input', { type: 'checkbox', checked: facit, onchange: e => { facit = e.target.checked; rita(); } }), el('span', {}, 'Facit på egen sida'));
  const svarighet = nivaval(() => rita(true));
  const ut = knapp('Skriv ut', () => window.print()), ny = knapp('Blanda om', () => rita(true), SEK);
  const val = el('div', { className: 'bladval', role: 'group', 'aria-label': 'Välj blad' }, vilka.map(p => el('button', { type: 'button', 'data-blad': p, onclick: () => { if (p === vald) return; vald = p; history.replaceState(history.state, '', '#skrivut/' + l.id + '/' + p); rita(true); } }, el('b', {}, PAPPER[p][2]), el('span', {}, PAPPER[p][3]))));
  let variant, omgang = 0;
  async function rita(nyVariant) {
    const [k, alt] = PAPPER[vald], ord = medSprak(l, k), denna = ++omgang;
    val.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.blad === vald));
    facitval.hidden = !UTSKRIFT.harFacit(k); ny.hidden = k === 'flashcards'; svarighet.hidden = k !== 'ordgomma';
    if (nyVariant) {   // korsord och ordgömma läggs av övningen själv, på en yta som inte syns
      variant = null; if (!arKort(k) && k !== 'memory') { const yta = el('div', { className: 'osynlig' }); app.append(yta); variant = OVNINGAR[k](yta, ord, el, knapp, k === 'ordgomma' ? gomval : {}); yta.remove(); }
    }
    ut.disabled = true;
    const blad = await UTSKRIFT.bladen(k, namn, ord, variant, { facit, alt, marke: kortlekensNamn(l) });
    if (denna !== omgang || !visa.isConnected) return;
    ut.disabled = !blad.length;
    antal.textContent = !blad.length ? 'Det gick inte att lägga ett korsord av orden.' : k === 'flashcards' && !alt ? antalText(blad.length / 2, 'papper', 'papper') + ', fram- och baksida' : antalText(blad.length, 'sida', 'sidor') + ' på A4';
    visa.replaceChildren(...blad.map(b => el('div', { className: 'bladet' }, b.cloneNode(true))));
    if (blad.length) visa.style.setProperty('--skala', visa.firstChild.clientWidth / visa.firstChild.firstChild.offsetWidth);
  }
  app.replaceChildren(el('p', {}, el('a', { href: forra }, '← Tillbaka')),
    el('div', { className: 'topprad' }, el('div', {}, el('h2', {}, 'Skriv ut: ' + namn), el('p', {}, 'Välj ett blad. Så här blir det på papper.'))),
    el('div', { className: 'skrivut' }, el('aside', { className: 'sida' }, el('div', { className: 'pt-kort' }, val, svarighet, facitval,
      l.lekar ? null : el('p', { className: 'liten', style: 'margin:12px 0 0' }, el('a', { href: '#lista/' + l.id }, 'Välj vilka kort som ska vara med')))),
      el('div', {}, el('div', { className: 'utrad' }, ut, ny, antal), el('div', { 'aria-hidden': 'true' }, visa))));
  rita(true);
}

/* Kortet för utskrift bredvid en övning */
function papperskort(k, skriv, alla) {
  const val = (text, pa, vid) => el('label', { className: 'hamtval' }, el('input', { type: 'checkbox', checked: pa, onchange: e => vid(e.target.checked) }), el('span', { className: 'liten' }, text));
  const rad = el('p', { className: 'liten' }), text = () => rad.textContent = k === 'flashcards' ? (altBlad[k] ? 'Kort att klippa ut och vika på mitten, på A4.' : 'Begreppet på framsidan och förklaringen på baksidan. Välj dubbelsidigt och vänd längs långsidan när du skriver ut.') : k === 'memory' ? 'Kort att klippa ut, på A4.' : 'Arbetsblad på A4.';
  text();
  return el('div', { className: 'pt-kort' }, el('h3', {}, 'På papper'), rad,
    UTSKRIFT.harFacit(k) && val('Facit på egen sida', facit, v => facit = v),
    UTSKRIFT.VAL[k] && val(UTSKRIFT.VAL[k], !!altBlad[k], v => { altBlad[k] = v; text(); }),
    knapp('Skriv ut', skriv, SEK), alla);
}

/* ---------- Elevens sida ---------- */
const trasigLank = () => app.replaceChildren(el('div', { className: 'pt-kort' }, el('h2', {}, 'Länken är inte hel'), el('p', {}, 'En del av adressen verkar saknas. Be din lärare skicka länken igen.')));
let oppnad = {};   // den senast lästa kortlänken, så att bakåtknappen går direkt
async function sidaElevkort(kod) {
  if (oppnad.kod !== kod) oppnad = { kod, paket: await Minne.lasKortlank(kod) };
  if (location.hash !== '#elev/' + kod) return;
  if (!oppnad.paket) return trasigLank();
  document.title = oppnad.paket.namn; KORT.elevsida(app, oppnad.paket, KORT.minne(true));
}
function sidaElev(kod) {
  document.querySelector('.pt-banner__logo').removeAttribute('href');
  if (/^[zp]\./.test(kod)) return sidaElevkort(kod);
  const d = Minne.lasLank(kod);
  if (!d || !AKT[d.k]) return trasigLank();
  const minne = Minne.elevminne(kod), k = d.byta && AKT[elevVal] ? elevVal : d.k, scen = scenFor(k);
  document.title = d.namn || AKT[k][0];
  const start = () => {
    const sparad = minne.variant(k), variant = (k === d.k && d.variant) || sparad.las();
    const ny = OVNINGAR[k](scen, d.ord, el, knapp, { variant, minne: minne.ovning(k) });
    if (ny && !variant) sparad.spara(ny);
  };
  const lagen = d.byta ? ovningarFor(d.ord).map(x => [x, x === 'flashcards' ? 'Kort' : AKT[x][0]]) : [];
  KORT.fokus(app, { titel: d.namn || AKT[k][0], lagen, vald: k, byt: x => { elevVal = x; sidan(); }, scen, sprak: arKort(k) ? ['sv'] : [],
    extra: [k !== 'memory' && knapp('Börja om', () => { const angra = minne.borjaOm(k, d.ord); start(); sag(arKort(k) ? 'Självskattningen är rensad.' : 'Du börjar om från början.', () => { angra(); start(); }); }, SEK + ' pt-knapp--liten')] });
  start();
}

const START = skapaStart({ $, app, el, AKT, arKort, anvandbara, ovningarFor, minst });

/* ---------- Navigering ---------- */
function ga(vy, l) { const h = '#' + vy + (l ? '/' + l.id : ''); if (location.hash !== h) history.pushState(null, '', h); sidan(); scrollTo(0, 0); }
function sidan() {
  UTSKRIFT.rensa(); KORT.utanFokus();
  const [vy, id, lage] = location.hash.slice(1).split('/'), start = !vy || vy === 'start';
  if (vy !== 'skrivut') forra = location.hash || '#start';
  START.visa(start); if (start) { baraOvning = false; return; }
  if (vy === 'elev') return sidaElev(id || '');
  const l = id && Minne.hitta(id);
  if (id !== valdLista) { valdLista = id; bortvalda = new Set(); }
  if (!l || !AKT[vy]) baraOvning = false;
  if (vy === 'plugga') return l && anvandbara(l).length >= 2 && (!lage || AKT[lage] && anvandbara(l, lage).length >= minst(lage) && (arKort(lage) || !l.lekar)) ? sidaPlugga(l, lage) : ga('start');
  if (vy === 'skrivut' && l && anvandbara(l).length >= 2) return sidaSkrivut(l, lage);
  if (l && AKT[vy] && anvandbara(l, vy).length >= minst(vy) && (arKort(vy) || !l.lekar)) sidaOvning(l, vy); else if (l && l.lekar) sidaOmrade(l); else if (l) sidaLista(l); else sidaListor();
}
addEventListener('popstate', sidan);
/* Ändras listorna i en annan flik läses de om, så att flikarna inte skriver över varandra */
addEventListener('storage', e => { if (Minne.arMinNyckel(e.key) && !location.hash.startsWith('#elev')) Minne.lasOm().then(sidan); });
/* Vrider eleven på telefonen ritas korsord och ordgömma om i ny storlek. Framstegen är sparade. */
let bredd = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === bredd) return;
  bredd = innerWidth;
  if (location.hash.startsWith('#elev/') && app.querySelector('.krys, .gom')) sidan();
});
/* En bild som släpps bredvid ett kort ska inte öppnas i stället för sidan */
for (const h of ['dragover', 'drop']) addEventListener(h, e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
if (location.hash.startsWith('#elev/')) sidan(); else Minne.hamtaBilder().then(() => { sidan(); Minne.stadaBilder(); });
}
