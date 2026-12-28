/* Utskrift: gör färdiga A4-blad av en övning.
   UTSKRIFT.skriv(övning, namn, ord, variant, { facit, alt }) lägger bladen i #papper och öppnar utskriften.
   UTSKRIFT.bladen(...) gör samma sak utan att skriva ut, för förhandsvisningen på sidan #skrivut.
   Varje blad är exakt en sida. Innehållet mäts, så att inget hamnar mitt i ett sidbyte. */
const UTSKRIFT = (() => {
  const { NIVAER, nivatext, blanda, rena, franVariant, delar, antalOrd, grans, GRANSTEXT } = HJALP, MM = 96 / 25.4, BREDD = 182;   // 210 mm minus marginaler. Rutnät räknas på BREDD - 1, så att ramen får plats
  const papper = () => document.getElementById('papper');
  const e = (tagg, klass, ...barn) => { const x = document.createElement(tagg); if (klass) x.className = klass; x.append(...barn.flat().filter(b => b != null)); return x; };

  /* Längst ner på bladen: skolans fågel, pluggAD och PT-loggan */
  const bildfil = namn => { const b = e('img'); b.src = 'bilder/' + namn; b.alt = ''; return b; };
  const emblem = () => e('footer', '', bildfil('ad-fagel-svart.svg'), e('span', '', 'pluggAD'), bildfil('pt-logo-svart.svg'));

  /* Ett tomt blad med rubrik. Ger tillbaka ytan att fylla. */
  function blad(titel, info, namnrad) {
    const yta = e('div', 'yta'), fagel = bildfil('ad-fagel.png');
    papper().append(e('section', 'blad',
      namnrad ? e('p', 'namnrad', e('span', '', 'Namn:'), e('i'), e('span', '', 'Klass:'), e('i', 'kort')) : null,
      e('header', '', e('div', '', e('h1', '', titel), info ? e('p', '', info) : null), fagel), yta,
      emblem()));
    return yta;
  }
  const full = yta => yta.scrollHeight > yta.clientHeight + 1;

  /* Lägger bitarna på så många blad som behövs */
  function fyll(titel, info, namnrad, bitar, klass) {
    let yta = blad(titel, info, namnrad), rad = e('div', klass); yta.append(rad);
    bitar.forEach(b => {
      rad.append(b);
      if (full(yta) && rad.children.length > 1) { yta = blad(titel, 'Fortsättning', false); rad = e('div', klass); yta.append(rad); rad.append(b); }
    });
  }
  const parvis = bitar => { const r = []; for (let i = 0; i < bitar.length; i += 2) r.push(e('div', 'par', bitar[i], bitar[i + 1])); return r; };
  const lista = rader => rader.map((r, i) => e('p', 'prad', e('b', '', i + 1 + '. '), r));
  const facitlista = (namn, rader) => fyll('Facit: ' + namn, '', false, parvis(lista(rader)), 'facit');
  const rutnat = (klass, w, c, celler) => { const n = e('div', klass, celler); n.style.gridTemplateColumns = 'repeat(' + w + ',' + c + 'mm)'; n.style.setProperty('--r', c + 'mm'); return n; };

  /* ---------- Korsord ---------- */
  function korsord(namn, ord, variant, { facit }) {
    const k = franVariant(variant, ord), nr = {}, bokstav = {}, gr = {}; if (!k) return;
    k.lagda.sort((a, b) => a.y - b.y || a.x - b.x).forEach(o => { const p = o.x + ',' + o.y; o.nr = nr[p] = nr[p] || Object.keys(nr).length + 1; [...o.s].forEach((b, i) => { const q = (o.x + (o.h ? i : 0)) + ',' + (o.y + (o.h ? 0 : i)); bokstav[q] = b; gr[q] = (gr[q] || '') + grans(o, i); }); });
    const info = 'Korsord' + (k.lagda.some(o => Object.values(delar(o.t).brott).includes('ord')) ? '. ' + GRANSTEXT : '');
    const rita = (c, svar) => { const celler = []; for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) { const q = x + ',' + y; celler.push(bokstav[q] ? e('div', 'r' + gr[q], nr[q] ? e('small', '', nr[q]) : null, svar ? bokstav[q] : null) : e('div')); } return rutnat('pkors', k.w, c, celler); };
    const led = () => e('div', 'pled', [true, false].map(h => e('div', '', e('h2', '', h ? 'Vågrätt' : 'Lodrätt'), k.lagda.filter(o => o.h === h).map(o => e('p', 'prad', e('b', '', o.nr + '. '), o.f + antalOrd(o.t))))));
    const yta = blad(namn, info, true), l = led(); yta.append(l);
    const plats = (yta.clientHeight - l.offsetHeight) / MM - 8, delat = Math.min(11, (BREDD - 1) / k.w, plats / k.h);
    if (delat >= 7) yta.prepend(rita(delat));
    else {   // förklaringarna får ett eget blad, så att rutorna går att skriva i
      l.remove(); yta.append(rita(Math.min(13, (BREDD - 1) / k.w, (yta.clientHeight / MM - 8) / k.h)));
      fyll(namn, 'Förklaringar', false, [true, false].flatMap(h => [e('h2', '', h ? 'Vågrätt' : 'Lodrätt'), ...k.lagda.filter(o => o.h === h).map(o => e('p', 'prad', e('b', '', o.nr + '. '), o.f + antalOrd(o.t)))]), '');
    }
    if (facit) { const f = blad('Facit: ' + namn, 'Korsord', false); f.append(rita(Math.min(9, (BREDD - 1) / k.w, (f.clientHeight / MM - 8) / k.h), true)); }
  }

  /* ---------- Ordgömma ---------- */
  function ordgomma(namn, ord, variant, { facit, alt }) {
    const N = variant.n, g = [...variant.g], losta = new Set();
    ord.forEach(o => { const s = [...rena(o.t)]; for (let p = 0; p < N * N; p++) for (const [dx, dy] of NIVAER[3][1]) { const x = p % N, y = p / N | 0, ute = z => z < 0 || z >= N; if (ute(x + dx * (s.length - 1)) || ute(y + dy * (s.length - 1))) continue; const l = s.map((_, i) => (y + dy * i) * N + x + dx * i); if (l.every((j, i) => g[j] === s[i])) { l.forEach(j => losta.add(j)); return; } } });
    const rita = (c, svar) => rutnat('pgom', N, c, g.map((b, i) => e('span', svar ? (losta.has(i) ? 'ja' : 'nej') : '', b)));
    const yta = blad(namn, 'Ordgömma. ' + nivatext(variant), true);
    const l = alt ? e('div', 'fraglista', ord.map(o => e('div', 'pfraga', e('p', '', o.f), e('i', 'linje')))) : e('div', 'kryss', ord.map(o => e('span', '', o.t)));
    yta.append(l); const c = Math.min(12, (BREDD - 1) / N, ((yta.clientHeight - l.offsetHeight) / MM - 8) / N);
    if (c >= 7) yta.prepend(rita(c));
    else { l.remove(); yta.append(rita(Math.min(12, (BREDD - 1) / N, (yta.clientHeight / MM - 8) / N))); fyll(namn, alt ? 'Förklaringar' : 'Ord att hitta', false, [...l.children], alt ? 'fraglista' : 'kryss'); }
    if (facit) { const f = blad('Facit: ' + namn, 'Ordgömma', false); const svar = alt ? e('p', 'prad', ord.map(o => o.t).join(', ')) : ''; f.append(svar); f.prepend(rita(Math.min(10, (BREDD - 1) / N, ((f.clientHeight - (svar.offsetHeight || 0)) / MM - 9) / N), true)); }
  }

  /* ---------- Quiz: flerval, eller matcha ihop ---------- */
  /* Frågan står i f och svaret i t, åt samma håll som på skärmen. Kort där svaret bara är en bild går inte att kryssa på papper. */
  function quiz(namn, kortlek, variant, { facit, alt }) {
    const ord = kortlek.map(k => { const { q, a } = KORT.fragaSvar(k); return { f: k[q], t: k[a], bild: KORT.bild(k, q) }; }).filter(o => o.t.trim());
    const fraga = o => { const b = o.bild && e('img', 'fragebild'); if (b) { b.src = o.bild; b.alt = ''; } return [...KORT.matte(o.f), b || null]; };
    const ko = blanda(ord), BOKST = 'ABCDEFGHIJ';
    if (!alt) {
      const val = ko.map(o => blanda([o, ...blanda(ord.filter(x => x.t !== o.t)).slice(0, 3)]));
      fyll(namn, 'Kryssa för rätt svar.', true, parvis(ko.map((o, i) => e('div', 'pfraga', e('p', '', e('b', '', i + 1 + '. '), fraga(o)), val[i].map((x, j) => e('p', 'val', e('i', 'box'), e('span', '', BOKST[j] + '. ', KORT.matte(x.t))))))), '');
      if (facit) facitlista(namn, ko.map((o, i) => BOKST[val[i].indexOf(o)] + ', ' + o.t));
      return;
    }
    const per = ko.some(o => o.bild) ? 6 : 10, delar = []; for (let i = 0; i < ko.length; i += per) delar.push(ko.slice(i, i + per));   // en del får plats på ett blad, bilder tar mer plats
    if (delar.length > 1 && delar[delar.length - 1].length < 3) { const sist = delar.pop(), fore = delar.pop(), alla = [...fore, ...sist], m = Math.ceil(alla.length / 2); delar.push(alla.slice(0, m), alla.slice(m)); }
    const hoger = delar.map(d => blanda(d));
    fyll(namn, 'Skriv bokstaven för rätt svar i rutan.', true, delar.map((d, n) => e('div', '', delar.length > 1 ? e('h2', '', 'Del ' + (n + 1)) : null, e('div', 'matcha', e('div', '', d.map((o, i) => e('p', '', e('i', 'box stor2'), e('span', '', i + 1 + '. ', fraga(o))))), e('div', 'svarsida', hoger[n].map((o, i) => e('p', '', e('b', '', BOKST[i] + '  '), e('span', '', KORT.matte(o.t)))))))), '');
    if (facit) fyll('Facit: ' + namn, '', false, delar.map((d, n) => e('div', '', delar.length > 1 ? e('h2', '', 'Del ' + (n + 1)) : null, parvis(lista(d.map(o => BOKST[hoger[n].indexOf(o)] + ', ' + o.t))))), 'facit');
  }

  /* ---------- Bokstavsmix ---------- */
  function bokstavsmix(namn, ord, variant, { facit }) {
    const ko = blanda(ord);
    fyll(namn, 'Ordna bokstäverna och skriv ordet.', true, parvis(ko.map((o, i) => { const s = rena(o.t); let m = s; for (let n = 0; n < 20 && m === s; n++) m = blanda([...s]).join(''); return e('div', 'pfraga', e('p', '', e('b', '', i + 1 + '. '), o.f + antalOrd(o.t)), e('p', 'mix', [...m].join(' ')), e('i', 'linje')); })), '');
    if (facit) facitlista(namn, ko.map(o => o.t));
  }

  /* ---------- Kort att klippa ut ---------- */
  /* Minskar texten tills den ryms på kortet */
  const krymp = n => { let pt = parseFloat(getComputedStyle(n).fontSize) * .75; while (pt > 6 && (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth)) n.style.fontSize = (pt -= .5) + 'pt'; };
  const kort = (o, t) => e('div', 'pkort' + (t ? ' begrepp' : ''), e('span', '', KORT.matte(t ? o.t : o.f)));
  /* Flashcards kan ha en bild ovanför texten */
  const kortMedBild = (o, t) => { const k = kort(o, t), b = KORT.bild(o, t ? 't' : 'f'); if (b) { const i = e('img'); i.src = b; i.alt = ''; k.classList.add('medbild'); if ((t ? o.t : o.f).trim()) k.append(i); else k.replaceChildren(i); } return k; };
  function memory(namn, ord, variant, { facit }) {
    const alla = blanda(ord.flatMap(o => [kort(o, true), kort(o, false)])), rader = [];
    for (let i = 0; i < alla.length; i += 3) rader.push(e('div', 'tre', alla.slice(i, i + 3)));
    fyll(namn, 'Memory. Klipp ut korten längs linjerna.', false, rader, '');
    if (facit) facitlista(namn, ord.map(o => o.t + ': ' + o.f));
  }
  /* Dubbelsidigt: tio kort per blad. Baksidan har kolumnerna i omvänd ordning, så att förklaringen hamnar bakom sitt begrepp
     när papperet vänds längs långsidan. Baksidan saknar linjer, så att det inte syns om skrivaren drar papperet lite snett. */
  /* marke(kort) ger namnet på kortleken. Det står längst ner på båda sidorna, så att det går att sortera korten. */
  function flashcards(namn, ord, variant, { alt, marke }) {
    const bildkort = (o, t) => { const k = kortMedBild(o, t), m = marke && marke(o); if (m) k.append(e('small', 'kortlek', m)); return k; };
    if (!alt) {
      const sida = (klass, text, celler) => { const s = e('section', 'blad dubbel ' + klass, e('p', '', text), e('div', 'tio', celler), klass === 'fram' ? emblem() : null); papper().append(s); s.querySelectorAll('.pkort').forEach(krymp); };
      for (let i = 0; i < ord.length; i += 10) {
        const del = ord.slice(i, i + 10), bak = [];
        for (let j = 0; j < del.length; j += 2) bak.push(del[j + 1] ? bildkort(del[j + 1], false) : e('div'), bildkort(del[j], false));
        sida('fram', namn + '. Skriv ut dubbelsidigt och vänd längs långsidan.', del.map(o => bildkort(o, true)));
        sida('bak', '', bak);
      }
      return;
    }
    fyll(namn, 'Flashcards. Klipp längs de heldragna linjerna och vik på mitten.', false, ord.map(o => e('div', 'vik', bildkort(o, true), bildkort(o, false))), '');
  }

  const BLAD = { korsord, ordgomma, flashcards, quiz, bokstavsmix, memory };
  /* Det som går att välja för en viss övning */
  const VAL = { ordgomma: 'Förklaringar i stället för ord', quiz: 'Matcha ihop i stället för flerval', flashcards: 'Vikbara kort, för enkelsidig utskrift' };

  function rensa() { papper().replaceChildren(); document.body.classList.remove('har-blad'); }
  function gor(k, namn, ord, variant, val) { rensa(); BLAD[k](namn, ord, variant, val); document.body.classList.add('har-blad'); }
  /* Gör bladen och ger tillbaka dem när de är klara */
  async function bladen(...a) {
    gor(...a);
    await Promise.all([...papper().querySelectorAll('img')].map(b => b.decode().catch(() => {})));   // bilderna har ingen storlek förrän de är lästa
    papper().querySelectorAll('.dubbel .pkort, .vik .pkort').forEach(krymp);
    return [...papper().children];
  }
  const skriv = (...a) => bladen(...a).then(() => window.print());
  return { skriv, bladen, gor, rensa, VAL, harFacit: k => k !== 'flashcards' };
})();
