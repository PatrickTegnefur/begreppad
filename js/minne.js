/* Begreppslistorna: läsa, spara, öppna fil och hämta gamla listor.
   Det här är det enda stället som rör webbläsarens minne. Inget skickas någonsin härifrån.

   En lista: { id, namn, amne, omrade, ak: [7, 8], ord: [{ id, t: begrepp eller fråga, f: förklaring eller svar, tb: bild till t, fb: bild till f }] }
   Varje begrepp har ett fast id. Elevens självskattning ska följa med även om förklaringen ändras. */
const Minne = (() => {
  /* Verktyget hette begreppAD först. Namnen i webbläsarens minne ändras aldrig, för då försvinner allas listor och framsteg. */
  const NYCKEL = 'begreppad-listor', SPARAD = 'begreppad-senast-till-fil', GAMLA = 'pt-korsord-amnesbanker';
  const nyttId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const text = v => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';

  /* ---------- Bilder ----------
     localStorage rymmer bara några MB. Därför ligger bilderna i IndexedDB, webbläsarens större minne, och listan har bara bildens nummer (b-...).
     I resten av programmet syns inga nummer: där är tb och fb själva bilden som text (data:image/...). */
  const ARBILD = /^data:image\/(?:png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/, ARNUMMER = /^b-\w+$/;
  const bilder = new Map(), nummer = new Map();   // nummer till bild, och bild till nummer
  function bildnummer(b) {
    if (!nummer.has(b)) {   // samma bild får samma nummer, så att den bara sparas en gång
      let x = 0xdeadbeef, y = 0x41c6ce57; for (let i = 0; i < b.length; i++) { const c = b.charCodeAt(i); x = Math.imul(x ^ c, 2654435761); y = Math.imul(y ^ c, 1597334677); }
      nummer.set(b, 'b-' + (x >>> 0).toString(36) + (y >>> 0).toString(36) + b.length.toString(36));
    }
    return nummer.get(b);
  }
  const lofte = f => new Promise((ja, nej) => { f.onsuccess = () => ja(f.result); f.onerror = f.onblocked = () => nej(f.error); });
  let databas;
  const oppna = () => databas = databas || (async () => { const f = indexedDB.open('begreppad-bilder', 1); f.onupgradeneeded = () => f.result.createObjectStore('bilder'); return lofte(f); })();
  const lada = async lage => (await oppna()).transaction('bilder', lage).objectStore('bilder');
  /* Sparar bilder. Listan får peka på dem först när det här är klart. Ger false om webbläsaren inte kunde spara. */
  async function sparaBilder(nya) {
    try {
      const l = await lada('readwrite'), klar = new Promise((ja, nej) => { l.transaction.oncomplete = ja; l.transaction.onabort = l.transaction.onerror = () => nej(l.transaction.error); });
      nya.forEach(b => l.put({ b, tid: Date.now() }, bildnummer(b)));
      await klar; nya.forEach(b => bilder.set(bildnummer(b), b)); return true;
    } catch (e) { return false; }
  }
  const allaKort = () => mina.flatMap(l => l.ord), iListor = listor => [...new Set(listor.flatMap(l => l.ord).flatMap(o => [o.tb, o.fb]).filter(b => ARBILD.test(b || '')))];
  /* Byter nummer mot bilder. Hittas en bild inte får numret ligga kvar, ifall den går att läsa nästa gång. */
  async function hamtaBilder() {
    const saknas = [...new Set(allaKort().flatMap(o => [o.tb, o.fb]).filter(b => ARNUMMER.test(b || '')))];
    if (!saknas.length) return;
    try {
      const l = await lada('readonly');
      await Promise.all(saknas.map(async n => { const p = await lofte(l.get(n)); if (p && ARBILD.test(p.b)) { bilder.set(n, p.b); nummer.set(p.b, n); } }));
    } catch (e) { return; }
    for (const o of allaKort()) for (const d of ['tb', 'fb']) if (bilder.has(o[d])) o[d] = bilder.get(o[d]);
  }
  /* Tar bort bilder som ingen lista använder. Nya bilder lämnas, de kan höra till en annan flik. */
  async function stadaBilder() {
    try {
      if (!(await indexedDB.databases()).some(d => d.name === 'begreppad-bilder')) return;
      const l = await lada('readwrite'), anvands = new Set(las().flatMap(x => x.ord).flatMap(o => [o.tb, o.fb]));
      const f = l.openCursor(); f.onsuccess = () => { const c = f.result; if (!c) return; if (!anvands.has(c.key) && Date.now() - c.value.tid > 864e5) c.delete(); c.continue(); };
    } catch (e) { /* nästa gång */ }
  }

  /* Ämnen med förkortningar. Alla listor får samma namn, så att Ma, matte och matematik hamnar ihop i filtret. Okända ämnen behålls som de är. */
  const AMNEN = { Matematik: 'ma mat matte', Biologi: 'bi bio', Fysik: 'fy fys', Kemi: 'ke kem', Teknik: 'tk te tek', Geografi: 'ge geo', Historia: 'hi his', Religionskunskap: 're rel religion', Samhällskunskap: 'sh sam samhäll samhälle',
    Svenska: 'sv sve', 'Svenska som andraspråk': 'sva', Engelska: 'en eng', Franska: 'fr fra', Spanska: 'sp spa', Tyska: 'ty tys', Bild: 'bl', 'Hem- och konsumentkunskap': 'hkk hk hemkunskap', 'Idrott och hälsa': 'idh idrott', Musik: 'mu mus', Slöjd: 'sl', Modersmål: 'ml', NO: 'no', SO: 'so' };
  const AMNESNAMN = new Map(Object.entries(AMNEN).flatMap(([namn, kort]) => [namn.toLowerCase(), ...kort.split(' ')].map(k => [k, namn])));
  function amnesnamn(t) { t = t.trim(); return AMNESNAMN.get(t.toLowerCase().replace(/\.$/, '')) || t.charAt(0).toUpperCase() + t.slice(1); }

  /* Gör om okänt innehåll till en säker lista med rätt form. nyaId = true när listan är en kopia. */
  function stada(l, nyaId, egen) {
    if (!l || !Array.isArray(l.ord)) return null;
    const id = v => !nyaId && /^[\w-]+$/.test(text(v)) ? text(v) : nyttId();
    return {
      id: id(l.id), namn: text(l.namn), amne: amnesnamn(text(l.amne)), omrade: text(l.omrade), ...(/^(t|f|tf)$/.test(l.uppl) ? { uppl: l.uppl } : {}),
      ak: [7, 8, 9].filter(a => Array.isArray(l.ak) && l.ak.map(Number).includes(a)),
      ord: l.ord.filter(Boolean).map(o => {
        const k = { id: id(o.id), t: text(o.t), f: text(o.f) };
        for (const d of ['tb', 'fb']) if (ARBILD.test(text(o[d])) || (egen && ARNUMMER.test(text(o[d])))) k[d] = text(o[d]);
        return k;
      })
    };
  }

  /* Språkämnen: vilken sida som är på språket. Förval är framsidan. Ger 'en-t', 'en-f', 'en-tf' eller undefined för svenska. Används av uppläsningen. */
  const SPRAK = [[/^eng/i, 'en'], [/^tysk/i, 'de'], [/^fransk/i, 'fr'], [/^spansk/i, 'es']];
  const amnesprak = l => (SPRAK.find(([m]) => m.test((l.amne || '').trim())) || [])[1];
  const sprak = l => { const s = amnesprak(l); return s && s + '-' + (l.uppl || 't'); };

  /* ---------- Egna listor ---------- */
  function las() {
    try { return (JSON.parse(localStorage.getItem(NYCKEL)) || []).map(l => stada(l, false, true)).filter(Boolean); } catch (e) { return []; }
  }
  let mina = las();
  function spara() {
    try { localStorage.setItem(NYCKEL, JSON.stringify(mina, (k, v) => (k === 'tb' || k === 'fb') && ARBILD.test(v) ? bildnummer(v) : v)); return true; } catch (e) { return false; }
  }

  /* ---------- Standardlistor (listor/standard.js) ---------- */
  const standard = [];
  function standardlista({ id, namn, amne, omrade = '', ak, ord }) {
    standard.push({ id, namn, amne, omrade, ak, ord: ord.map(([kort, ...sidor]) => {
      const o = { id: id + '-' + kort };
      ['t', 'f'].forEach((d, i) => { const s = sidor[i]; if (s.bild) { o[d] = s.text || ''; o[d + 'b'] = s.bild; } else o[d] = s; });
      return o;
    }) });
  }

  /* ---------- Arbetsområden ----------
     Ett område sparas inte. Det räknas ut: alla listor med samma ämne och arbetsområde, när de är minst två.
     Det ser ut som en lista med allas ord, så flashcards fungerar likadant på det. */
  const omradesId = l => 'omr-' + (l.amne + ' ' + l.omrade).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  function omraden() {
    const o = new Map();
    for (const l of [...standard, ...mina]) if (l.omrade.trim()) { const id = omradesId(l); o.set(id, [...(o.get(id) || []), l]); }
    return [...o].filter(([, lekar]) => lekar.length > 1).map(([id, lekar]) => ({ id, namn: lekar[0].omrade.trim(), amne: lekar[0].amne, lekar,
      ak: [...new Set(lekar.flatMap(l => l.ak))].sort(), ord: lekar.flatMap(l => l.ord.map(k => ({ ...k, lek: l.id }))) }));
  }

  /* ---------- Fil ---------- */
  const finns = o => o.t || o.f || o.tb || o.fb;
  const utanTomma = l => ({ ...l, ord: l.ord.filter(finns).map(o => ({ ...o, tb: ARBILD.test(o.tb) ? o.tb : undefined, fb: ARBILD.test(o.fb) ? o.fb : undefined })) });
  const filtext = listor => JSON.stringify({ typ: 'begreppslistor', version: 1, listor: listor.map(utanTomma) }, null, 2);

  /* Gamla korsordets format, både i webbläsaren och i dess säkerhetskopior */
  function franGamla(d) {
    if (!d || typeof d.subjects !== 'object' || !d.subjects) return [];
    const ordning = Array.isArray(d.subjectOrder) ? d.subjectOrder : Object.keys(d.subjects);
    return ordning.map(k => d.subjects[k]).filter(s => s && Array.isArray(s.words)).map(s => stada({
      namn: s.name, amne: s.category, ak: s.grades, ord: s.words.filter(Boolean).map(w => ({ t: w.term, f: w.clue }))
    }, true));
  }
  function gamla() {
    try { return franGamla(JSON.parse(localStorage.getItem(GAMLA))).filter(l => l.ord.length); } catch (e) { return []; }
  }

  /* Läser en fil. Ger en lista med listor, eller null om filen inte kommer härifrån. */
  function tolka(filinnehall) {
    let d; try { d = JSON.parse(filinnehall); } catch (e) { return null; }
    if (d && d.typ === 'begreppslistor' && Array.isArray(d.listor)) return d.listor.map(l => stada(l, true)).filter(Boolean);
    const g = franGamla(d); return g.length ? g : null;
  }

  /* Lägger till listor utan att skriva över. En lista som redan finns med samma innehåll hoppas över. */
  const innehall = l => JSON.stringify([l.namn, l.amne, l.omrade, l.ak, l.uppl, l.ord.filter(finns).map(o => [o.t, o.f, ...[o.tb, o.fb].map(b => ARBILD.test(b || '') ? bildnummer(b) : b || '')])]);
  async function laggTill(listor) {
    const redan = new Set(mina.map(innehall)), nya = listor.filter(l => !redan.has(innehall(l)) && redan.add(innehall(l))), b = iListor(nya);
    const utanBilder = b.length > 0 && !await sparaBilder(b);
    if (utanBilder) nya.forEach(l => l.ord.forEach(o => { delete o.tb; delete o.fb; }));
    mina.push(...nya); spara();
    return { nya: nya.length, fanns: listor.length - nya.length, utanBilder };
  }

  /* ---------- Elevlänk ----------
     Hela övningen ligger i adressen efter #, och den delen skickas aldrig till någon server.
     { k: övning, b: 1 om eleven får byta övning, n: namn, o: [[id, begrepp, förklaring]], v: variant } */
  const koda = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const avkoda = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  const lank = (l, ord, k, byta, variant) => koda({ k, b: byta ? 1 : 0, n: l.namn, o: ord.map(o => [o.id, o.t, o.f]), v: variant });
  function lasLank(kod) {
    try {
      const d = avkoda(kod), l = stada({ namn: d.n, ord: d.o.map(([id, t, f]) => ({ id, t, f })) });
      return l.ord.length ? { k: text(d.k), byta: d.b === 1, namn: l.namn, ord: l.ord, variant: d.v } : null;
    } catch (e) { return null; }
  }

  /* Länk till flashcards för en eller flera listor. Den är komprimerad, eftersom ett helt område blir långt.
     { n: namn, a: årskurser, l: [[listans namn, [[id, begrepp, förklaring], ...], språk], ...] }. Börjar med z. (komprimerad) eller p. (äldre webbläsare) */
  const base64 = b => btoa(Array.from(b, x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const genom = async (bytes, strom) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(strom)).arrayBuffer());
  async function kortlank(paket) {
    const bytes = new TextEncoder().encode(JSON.stringify({ n: paket.namn, a: paket.ak, l: paket.lekar.map(l => [l.namn, l.kort.map(k => [k.id, k.t, k.f]), ...(l.sprak ? [l.sprak] : [])]) }));
    return self.CompressionStream ? 'z.' + base64(await genom(bytes, new CompressionStream('deflate-raw'))) : 'p.' + base64(bytes);
  }
  async function lasKortlank(kod) {
    try {
      let bytes = Uint8Array.from(atob(kod.slice(2).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      if (kod[0] === 'z') bytes = await genom(bytes, new DecompressionStream('deflate-raw'));
      const d = JSON.parse(new TextDecoder().decode(bytes));
      const lekar = d.l.map(([namn, ord, s]) => ({ ...stada({ namn, ak: d.a, ord: ord.map(([id, t, f]) => ({ id, t, f })) }), sprak: /^(en|de|fr|es)-(t|f|tf)$/.test(s) ? s : undefined })).filter(l => l.ord.length);
      return lekar.length ? { namn: text(d.n), ak: lekar[0].ak, lekar: lekar.map(l => ({ namn: l.namn, sprak: l.sprak, kort: l.ord })) } : null;
    } catch (e) { return null; }
  }

  /* ---------- Elevens framsteg, bara på elevens enhet ----------
     Övningarna sparas per länk. Flashcards sparas per begrepp i js/kort.js och gäller i alla länkar. */
  const lasObjekt = k => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
  const sparaObjekt = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) { /* privat läge: övningen går ändå att göra */ } };
  function elevminne(kod) {
    let h = 5381; for (const c of kod) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
    const nyckel = 'begreppad-elev-' + (h >>> 0).toString(36);
    const del = namn => ({ las: () => lasObjekt(nyckel)[namn], spara: d => sparaObjekt(nyckel, { ...lasObjekt(nyckel), [namn]: d }) });
    return {
      ovning: k => ['flashcards', 'quiz', 'lar', 'prov'].includes(k) ? KORT.minne(true) : del(k),
      variant: k => del(k + '-variant'),
      /* Glömmer en övning. Lämnar tillbaka en funktion som ångrar. */
      borjaOm(k, ord) {
        if (['flashcards', 'quiz', 'lar', 'prov'].includes(k)) return KORT.minne(true).borjaOm(ord);
        const fore = lasObjekt(nyckel), nu = { ...fore }; delete nu[k];
        sparaObjekt(nyckel, nu); return () => sparaObjekt(nyckel, fore);
      }
    };
  }

  return {
    lank, lasLank, kortlank, lasKortlank, elevminne, sprak, amnesprak, amnesnamn, amnen: Object.keys(AMNEN), omraden, omradesId,
    nyttId, spara, standard, standardlista, filtext, tolka, laggTill, gamla,
    get mina() { return mina; },
    async lasOm() { mina = las(); await hamtaBilder(); },
    hamtaBilder, stadaBilder, sparaBilder,
    hitta: id => mina.find(l => l.id === id) || standard.find(l => l.id === id) || omraden().find(o => o.id === id),
    arEgen: l => mina.includes(l),
    ny(som = { ak: [] }) { const l = { id: nyttId(), namn: '', amne: '', omrade: '', ...som, ord: [{ id: nyttId(), t: '', f: '' }] }; mina.push(l); spara(); return l; },
    async kopiera(l) { const k = stada({ ...l, namn: l.namn + ' (kopia)' }, true, true), b = iListor([k]); if (b.length) await sparaBilder(b); mina.push(k); spara(); return k; },
    /* Tar bort och ger tillbaka en funktion som ångrar */
    taBort(l) { const i = mina.indexOf(l); mina.splice(i, 1); spara(); return () => { mina.splice(i, 0, l); spara(); }; },
    get senastTillFil() { try { return localStorage.getItem(SPARAD); } catch (e) { return null; } },
    markeraSparad() { try { localStorage.setItem(SPARAD, new Date().toISOString()); } catch (e) { /* privat läge */ } },
    arMinNyckel: k => k === NYCKEL
  };
})();
