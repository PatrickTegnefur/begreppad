/* Sidorna och navigeringen. Adressen styr vad som visas:
   #listor   alla listor
   #lista/ID   en lista
   #korsord/ID (eller ordgomma, flashcards, quiz, bokstavsmix, memory)   en övning
   #elev/KOD   det eleven ser, allt ligger i koden */
{
const $ = id => document.getElementById(id), app = $('app');
const SEK = 'pt-knapp--sekundar', DIS = 'pt-knapp--diskret', MINST = 4;
let filter = 0, bortvalda = new Set(), valdLista = null, baraOvning = false, elevByter = false, elevVal = null, facit = true, altBlad = {}, tid;

const AKT = {
  korsord: ['Korsord', 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16'],
  ordgomma: ['Ordgömma', 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M14.5 14.5L20 20'],
  flashcards: ['Flashcards', 'M7 3h13v13H7zM16 20H4V8'],
  quiz: ['Quiz', 'M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10'],
  bokstavsmix: ['Bokstavsmix', 'M4 7h13l-3-3M20 17H7l3 3'],
  memory: ['Memory', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']
};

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
async function tillFil(listor, namn) {
  const data = Minne.filtext(listor), filename = (namn.toLowerCase().replace(/[^a-zåäö0-9]+/g, '-').replace(/^-|-$/g, '') || 'begreppslista') + '.json';
  if (window.claude && claude.use) {   // bara i förhandsvisningen
    const d = await claude.use('downloads');
    if (!d) { sag('Filen kan inte sparas i förhandsvisningen.'); return false; }
    try { await d.save({ filename, data }); return true; } catch (e) { sag('Filen sparades inte.'); return false; }
  }
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: filename });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
function berattaTillagda({ nya, fanns }) {
  sag(nya ? antalText(nya, 'lista', 'listor') + ' lades till bland dina.' + (fanns ? ' ' + fanns + ' fanns redan.' : '') : 'Listorna finns redan bland dina. Inget ändrades.');
}
$('fil').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const listor = Minne.tolka(await f.text()); e.target.value = '';
  if (!listor) return sag('Filen gick inte att läsa. Välj en fil som är sparad från begreppAD eller gamla korsordet.');
  const r = Minne.laggTill(listor); sidan(); berattaTillagda(r);
};

/* ---------- Dialogrutor ---------- */
document.querySelectorAll('[data-stang]').forEach(k => k.onclick = () => k.closest('dialog').close());
function oppnaHamta() {
  const gamla = Minne.gamla(), val = gamla.map(l => el('input', { type: 'checkbox', checked: true }));
  $('hamtlista').replaceChildren(...gamla.map((l, i) => el('label', { className: 'hamtval' }, val[i], el('span', {}, l.namn || 'Utan namn', el('span', { className: 'liten' }, ', ' + l.ord.length + ' begrepp')))));
  $('hamtaok').onclick = () => { const r = Minne.laggTill(gamla.filter((l, i) => val[i].checked)); $('hamta').close(); sidan(); if (r.nya || r.fanns) berattaTillagda(r); };
  $('hamta').showModal();
}

/* ---------- Alla listor ---------- */
const marken = l => [...l.ak.map(a => el('span', { className: 'pt-badge ak' + a }, 'Åk ' + a)), l.amne ? el('span', { className: 'pt-badge' }, l.amne) : null];
function listkort(l) {
  const ord = l.ord.filter(o => o.t);
  return el('button', { className: 'pt-kort listkort', type: 'button', onclick: () => ga('lista', l) },
    el('b', {}, l.namn || 'Utan namn'),
    el('span', { className: 'ord' }, ord.slice(0, 4).map(o => o.t).join(', ') + (ord.length > 4 ? ' …' : '')),
    el('span', { className: 'pt-rad' }, marken(l), el('span', { className: 'liten' }, ord.length + ' begrepp')));
}
function sidaListor() {
  const syns = l => !filter || l.ak.includes(filter), mina = Minne.mina.filter(syns), std = Minne.standard.filter(syns);
  const nat = ls => el('div', { className: 'pt-rutnat' }, ls.map(listkort)), tomt = t => el('p', { className: 'tomt' }, t);
  const senast = Minne.senastTillFil, gamla = Minne.gamla().length;
  app.replaceChildren(
    el('div', { className: 'topprad' },
      el('div', {}, el('h2', {}, 'Välj en begreppslista'), el('p', {}, 'Gör sedan korsord, flashcards eller andra övningar av den.')),
      el('div', { className: 'pt-pillar', role: 'group', 'aria-label': 'Visa årskurs' }, [0, 7, 8, 9].map(a => pill(a ? 'Åk ' + a : 'Alla', filter === a, () => { filter = a; sidan(); })))),
    el('div', { className: 'grupp' }, el('h3', {}, 'Mina listor'), el('span', { className: 'liten' }, 'Sparas bara i den här webbläsaren. ' + (Minne.mina.length ? (senast ? 'Senast sparade till fil ' + new Date(senast).toLocaleDateString('sv-SE') + '.' : 'Spara till fil då och då, så har du en kopia.') : ''))),
    mina.length ? nat(mina) : tomt(Minne.mina.length ? 'Du har inga egna listor för den årskursen.' : 'Här hamnar dina egna listor. Skriv en ny, öppna en fil från en kollega eller kopiera en standardlista.'),
    el('div', { className: 'pt-knapprad' },
      knapp('Ny lista', () => { ga('lista', Minne.ny()); $('namn').focus(); }),
      knapp('Öppna fil', () => $('fil').click(), SEK),
      Minne.mina.length > 0 && knapp('Spara mina listor till fil', async () => { if (await tillFil(Minne.mina, 'mina-begreppslistor')) { Minne.markeraSparad(); sidan(); } }, SEK),
      gamla > 0 && knapp('Hämta från gamla korsordet', oppnaHamta, SEK)),
    el('div', { className: 'grupp' }, el('h3', {}, 'Standardlistor'), el('span', { className: 'liten' }, 'Färdiga att använda. Kopiera en om du vill ändra i den.')),
    std.length ? nat(std) : tomt('Inga standardlistor för den årskursen.'));
}

/* ---------- En lista ---------- */
const anvandbara = l => l.ord.filter(o => o.t.trim() && o.f.trim() && !bortvalda.has(o.id));
const vax = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
function sidaLista(l) {
  const min = Minne.arEgen(l), rader = el('div', {}), antal = el('p', { className: 'liten' });
  const rakna = () => antal.textContent = anvandbara(l).length + ' av ' + l.ord.length + ' begrepp är med i övningarna.' + (l.ord.some(o => o.t.trim() && !o.f.trim()) ? ' Begrepp utan förklaring hoppas över.' : '');
  const rad = o => {
    const bock = el('input', { type: 'checkbox', checked: !bortvalda.has(o.id), 'aria-label': 'Ta med ' + (o.t || 'begreppet'), onchange: e => { e.target.checked ? bortvalda.delete(o.id) : bortvalda.add(o.id); rakna(); } });
    if (!min) return el('div', { className: 'rad las' }, bock, el('b', {}, o.t), el('span', { className: 'fo' }, o.f));
    return el('div', { className: 'rad' }, bock,
      el('input', { className: 'falt', value: o.t, placeholder: 'Begrepp', 'aria-label': 'Begrepp', oninput: e => { o.t = e.target.value; spara(); rakna(); } }),
      el('textarea', { className: 'falt fo', rows: 1, value: o.f, placeholder: 'Förklaring', 'aria-label': 'Förklaring', oninput: e => { o.f = e.target.value; vax(e.target); spara(); rakna(); } }),
      el('button', { className: 'bort', type: 'button', 'aria-label': 'Ta bort ' + (o.t || 'raden'), onclick: () => { const i = l.ord.indexOf(o); l.ord.splice(i, 1); spara(); rita(); if (o.t || o.f) sag((o.t || 'Raden') + ' togs bort.', () => { l.ord.splice(i, 0, o); spara(); sidan(); }); } }, '×'));
  };
  const rita = () => { rader.replaceChildren(...l.ord.map(rad)); rakna(); rader.querySelectorAll('textarea').forEach(vax); };
  const nyRad = () => { l.ord.push({ id: Minne.nyttId(), t: '', f: '' }); spara(); rita(); rader.lastChild.querySelector('.falt').focus(); };
  const amnen = [...new Set([...Minne.standard, ...Minne.mina].map(x => x.amne).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));

  const huvud = min
    ? el('div', { style: 'margin-bottom:16px' },
        el('div', { className: 'falt2' },
          el('div', {}, el('label', { className: 'pt-etikett', htmlFor: 'namn' }, 'Listans namn'), el('input', { className: 'falt', id: 'namn', value: l.namn, placeholder: 'T.ex. Ord till kapitel 3', oninput: e => { l.namn = e.target.value; spara(); } })),
          el('div', {}, el('label', { className: 'pt-etikett', htmlFor: 'amne' }, 'Ämne'), el('input', { className: 'falt', id: 'amne', value: l.amne, list: 'amnen', placeholder: 'Valfritt', oninput: e => { l.amne = e.target.value; spara(); } }), el('datalist', { id: 'amnen' }, amnen.map(a => el('option', { value: a }))))),
        el('div', { className: 'pt-pillar', style: 'margin-top:12px', role: 'group', 'aria-label': 'Årskurs' }, [7, 8, 9].map(a => pill('Åk ' + a, l.ak.includes(a), e => { l.ak = l.ak.includes(a) ? l.ak.filter(x => x !== a) : [...l.ak, a].sort(); e.currentTarget.setAttribute('aria-pressed', l.ak.includes(a)); spara(); }))))
    : el('div', { style: 'margin-bottom:16px' }, el('h2', {}, l.namn), el('div', { className: 'pt-rad' }, marken(l), el('span', { className: 'liten' }, 'Standardlista')));

  app.replaceChildren(
    el('p', {}, el('a', { href: '#listor' }, '← Alla listor')),
    el('div', { className: 'tva' },
      el('section', { className: 'pt-kort' }, huvud, antal, rader,
        el('div', { className: 'pt-knapprad' }, min
          ? [knapp('Lägg till begrepp', nyRad), knapp('Klistra in från Excel', () => { $('klistratext').value = ''; $('klistra').showModal(); }, SEK)]
          : knapp('Kopiera till mina listor', () => { ga('lista', Minne.kopiera(l)); sag('Kopian ligger bland dina listor och går att ändra.'); }, SEK))),
      el('aside', { className: 'sida' },
        el('div', { className: 'pt-kort' }, el('h3', {}, 'Gör en övning'), el('div', { className: 'aktiv' }, Object.entries(AKT).map(([k, [n, d]]) => el('button', { type: 'button', onclick: () => anvandbara(l).length < MINST ? sag('Det behövs minst fyra begrepp med förklaring.') : ga(k, l) }, ikon(d), n)))),
        el('div', { className: 'pt-kort' }, el('h3', {}, 'Dela listan med en kollega'), el('p', { className: 'liten' }, 'Kollegan väljer Öppna fil i begreppAD och får en egen kopia.'), knapp('Spara listan till fil', () => tillFil([l], l.namn), SEK),
          min && knapp('Ta bort listan', () => { const angra = Minne.taBort(l); ga('listor'); sag((l.namn || 'Listan') + ' togs bort.', () => { angra(); sidan(); }); }, DIS)))));
  rita();
  $('klistraok').onclick = () => {
    const nya = tolkaInklistrat($('klistratext').value);
    l.ord = l.ord.filter(o => o.t || o.f).concat(nya); spara(); rita(); $('klistra').close(); sag(nya.length + ' begrepp lades till.');
  };
}

/* Två kolumner från Excel (tabb) eller begrepp; förklaring. Excel sätter citattecken runt celler med radbrytning. */
function tolkaInklistrat(text) {
  const rader = []; let cell = '', rad = [], citat = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (citat) { if (c === undefined) citat = false; else if (c !== '"') { cell += c; continue; } else if (text[i + 1] === '"') { cell += '"'; i++; continue; } else { citat = false; continue; } }
    if (c === '"' && cell === '' && /^"(?:[^"]|"")*"(?=\t|\r?\n|$)/.test(text.slice(i))) { citat = true; continue; }
    if (c === '\t') { rad.push(cell); cell = ''; } else if (c === '\n' || c === undefined) { rad.push(cell); rader.push(rad); cell = ''; rad = []; } else if (c !== '\r') cell += c;
  }
  return rader.map(r => {
    if (r.length < 2) { const i = r[0].indexOf(';'); if (i >= 0) r = [r[0].slice(0, i), r[0].slice(i + 1)]; }
    const rena = s => s.replace(/\s+/g, ' ').trim();
    return { id: Minne.nyttId(), t: rena(r[0]), f: rena(r.slice(1).join(' ')) };
  }).filter(o => o.t || o.f);
}

/* ---------- En övning: samma upplägg för alla ---------- */
const flikar = (vald, vid) => el('div', { className: 'flikar', role: 'group', 'aria-label': 'Välj övning' }, Object.entries(AKT).map(([x, [n, d]]) => { const p = pill(ikon(d), x === vald, () => vid(x)); p.append(n); return p; }));
function sidaOvning(l, k) {
  const scen = el('section', { className: 'pt-kort' }), ord = anvandbara(l); let variant;
  const start = () => { UTSKRIFT.rensa(); variant = OVNINGAR[k](scen, ord, el, knapp); };
  if (baraOvning) {
    app.replaceChildren(el('div', { className: 'topprad' }, el('div', {}, el('h2', {}, l.namn || AKT[k][0]), el('p', {}, AKT[k][0])), knapp('Tillbaka', () => { baraOvning = false; sidan(); }, SEK)), scen);
  } else {
    app.replaceChildren(
      el('p', {}, el('a', { href: '#listor' }, '← Alla listor'), '  /  ', el('a', { href: '#lista/' + l.id }, l.namn || 'Listan')),
      flikar(k, x => ga(x, l)),
      el('div', { className: 'tva' }, scen, el('aside', { className: 'sida' }, elevkort(() => location.href.split('#')[0] + '#elev/' + Minne.lank(l, ord, k, elevByter, variant), k),
        papperskort(k, () => UTSKRIFT.skriv(k, l.namn || 'Begrepp', ord, variant, { facit, alt: !!altBlad[k] })),
        el('div', { className: 'pt-kort' }, el('h3', {}, 'I klassrummet'),
        el('p', { className: 'liten' }, 'Visa på tavlan utan knapparna runt om, eller slumpa om övningen.'),
        knapp('Visa bara övningen', () => { baraOvning = true; sidan(); scrollTo(0, 0); }), knapp('Ny variant', start, SEK)))));
  }
  start();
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

/* Kortet för utskrift */
function papperskort(k, skriv) {
  const val = (text, pa, vid) => el('label', { className: 'hamtval' }, el('input', { type: 'checkbox', checked: pa, onchange: e => vid(e.target.checked) }), el('span', { className: 'liten' }, text));
  const rad = el('p', { className: 'liten' }), text = () => rad.textContent = k === 'flashcards' ? (altBlad[k] ? 'Kort att klippa ut och vika på mitten, på A4.' : 'Begreppet på framsidan och förklaringen på baksidan. Välj dubbelsidigt och vänd längs långsidan när du skriver ut.') : k === 'memory' ? 'Kort att klippa ut, på A4.' : 'Arbetsblad på A4.';
  text();
  return el('div', { className: 'pt-kort' }, el('h3', {}, 'På papper'), rad,
    UTSKRIFT.harFacit(k) && val('Facit på egen sida', facit, v => facit = v),
    UTSKRIFT.VAL[k] && val(UTSKRIFT.VAL[k], !!altBlad[k], v => { altBlad[k] = v; text(); }),
    knapp('Skriv ut', skriv, SEK));
}

/* ---------- Elevens sida ---------- */
function sidaElev(kod) {
  const d = Minne.lasLank(kod);
  document.querySelector('.pt-banner__logo').removeAttribute('href');
  if (!d || !AKT[d.k]) return app.replaceChildren(el('div', { className: 'pt-kort' }, el('h2', {}, 'Länken är inte hel'), el('p', {}, 'En del av adressen verkar saknas. Be din lärare skicka länken igen.')));
  const minne = Minne.elevminne(kod), k = d.byta && AKT[elevVal] ? elevVal : d.k, scen = el('section', { className: 'pt-kort' });
  document.title = d.namn || AKT[k][0];
  const start = () => {
    const sparad = minne.variant(k), variant = (k === d.k && d.variant) || sparad.las();
    const ny = OVNINGAR[k](scen, d.ord, el, knapp, { variant, minne: minne.ovning(k) });
    if (ny && !variant) sparad.spara(ny);
  };
  app.replaceChildren(
    el('div', { className: 'topprad' }, el('div', {}, el('h2', {}, d.namn || AKT[k][0]), el('p', {}, AKT[k][0])),
      k !== 'memory' && knapp('Börja om', () => { const angra = minne.borjaOm(k, d.ord); start(); sag(k === 'flashcards' ? 'Självskattningen är rensad.' : 'Du börjar om från början.', () => { angra(); start(); }); }, DIS)),
    d.byta ? flikar(k, x => { elevVal = x; sidan(); }) : '', scen);
  start();
}

/* ---------- Navigering ---------- */
function ga(vy, l) { const h = '#' + vy + (l ? '/' + l.id : ''); if (location.hash !== h) history.pushState(null, '', h); sidan(); scrollTo(0, 0); }
function sidan() {
  UTSKRIFT.rensa();
  const [vy, id] = location.hash.slice(1).split('/');
  if (vy === 'elev') return sidaElev(id || '');
  const l = id && Minne.hitta(id);
  if (id !== valdLista) { valdLista = id; bortvalda = new Set(); }
  if (!l || !AKT[vy]) baraOvning = false;
  if (l && AKT[vy] && anvandbara(l).length >= MINST) sidaOvning(l, vy); else if (l) sidaLista(l); else sidaListor();
}
addEventListener('popstate', sidan);
/* Ändras listorna i en annan flik läses de om, så att flikarna inte skriver över varandra */
addEventListener('storage', e => { if (Minne.arMinNyckel(e.key) && !location.hash.startsWith('#elev')) { Minne.lasOm(); sidan(); } });
/* Vrider eleven på telefonen ritas korsord och ordgömma om i ny storlek. Framstegen är sparade. */
let bredd = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === bredd) return;
  bredd = innerWidth;
  if (location.hash.startsWith('#elev/') && app.querySelector('.krys, .gom')) sidan();
});
sidan();
}
