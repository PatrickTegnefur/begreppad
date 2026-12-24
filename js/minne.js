/* Begreppslistorna: läsa, spara, öppna fil och hämta gamla listor.
   Det här är det enda stället som rör webbläsarens minne. Inget skickas någonsin härifrån.

   En lista: { id, namn, amne, ak: [7, 8], ord: [{ id, t: begrepp, f: förklaring }] }
   Varje begrepp har ett fast id. Elevens självskattning ska följa med även om förklaringen ändras. */
const Minne = (() => {
  const NYCKEL = 'begreppad-listor', SPARAD = 'begreppad-senast-till-fil', GAMLA = 'pt-korsord-amnesbanker';
  const nyttId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const text = v => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';

  /* Gör om okänt innehåll till en säker lista med rätt form. nyaId = true när listan är en kopia. */
  function stada(l, nyaId) {
    if (!l || !Array.isArray(l.ord)) return null;
    const id = v => !nyaId && /^[\w-]+$/.test(text(v)) ? text(v) : nyttId();
    return {
      id: id(l.id), namn: text(l.namn), amne: text(l.amne),
      ak: [7, 8, 9].filter(a => Array.isArray(l.ak) && l.ak.map(Number).includes(a)),
      ord: l.ord.filter(Boolean).map(o => ({ id: id(o.id), t: text(o.t), f: text(o.f) }))
    };
  }

  /* ---------- Egna listor ---------- */
  function las() {
    try { return (JSON.parse(localStorage.getItem(NYCKEL)) || []).map(l => stada(l)).filter(Boolean); } catch (e) { return []; }
  }
  let mina = las();
  function spara() {
    try { localStorage.setItem(NYCKEL, JSON.stringify(mina)); return true; } catch (e) { return false; }
  }

  /* ---------- Standardlistor (listor/standard.js) ---------- */
  const standard = [];
  function standardlista({ id, namn, amne, ak, ord }) {
    standard.push({ id, namn, amne, ak, ord: ord.map(([kort, t, f]) => ({ id: id + '-' + kort, t, f })) });
  }

  /* ---------- Fil ---------- */
  const utanTomma = l => ({ ...l, ord: l.ord.filter(o => o.t || o.f) });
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
  const innehall = l => JSON.stringify([l.namn, l.amne, l.ak, l.ord.filter(o => o.t || o.f).map(o => [o.t, o.f])]);
  function laggTill(listor) {
    const finns = new Set(mina.map(innehall)), nya = listor.filter(l => !finns.has(innehall(l)) && finns.add(innehall(l)));
    mina.push(...nya); spara();
    return { nya: nya.length, fanns: listor.length - nya.length };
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

  /* ---------- Elevens framsteg, bara på elevens enhet ----------
     Övningarna sparas per länk. Självskattningen sparas per begrepp och gäller i alla länkar. */
  const SKATTNING = 'begreppad-skattning';
  const lasObjekt = k => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
  const sparaObjekt = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) { /* privat läge: övningen går ändå att göra */ } };
  function elevminne(kod) {
    let h = 5381; for (const c of kod) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
    const nyckel = 'begreppad-elev-' + (h >>> 0).toString(36);
    const del = namn => ({ las: () => lasObjekt(nyckel)[namn], spara: d => sparaObjekt(nyckel, { ...lasObjekt(nyckel), [namn]: d }) });
    return {
      ovning: k => k === 'flashcards' ? { las: () => lasObjekt(SKATTNING), spara: d => sparaObjekt(SKATTNING, { ...lasObjekt(SKATTNING), ...d }) } : del(k),
      variant: k => del(k + '-variant'),
      /* Glömmer en övning. Lämnar tillbaka en funktion som ångrar. */
      borjaOm(k, ord) {
        const n = k === 'flashcards' ? SKATTNING : nyckel, fore = lasObjekt(n), nu = { ...fore };
        if (k === 'flashcards') ord.forEach(o => delete nu[o.id]); else delete nu[k];
        sparaObjekt(n, nu); return () => sparaObjekt(n, fore);
      }
    };
  }

  return {
    lank, lasLank, elevminne,
    nyttId, spara, standard, standardlista, filtext, tolka, laggTill, gamla,
    get mina() { return mina; },
    lasOm() { mina = las(); },
    hitta: id => mina.find(l => l.id === id) || standard.find(l => l.id === id),
    arEgen: l => mina.includes(l),
    ny() { const l = { id: nyttId(), namn: '', amne: '', ak: [], ord: [{ id: nyttId(), t: '', f: '' }] }; mina.push(l); spara(); return l; },
    kopiera(l) { const k = stada({ ...l, namn: l.namn + ' (kopia)' }, true); mina.push(k); spara(); return k; },
    /* Tar bort och ger tillbaka en funktion som ångrar */
    taBort(l) { const i = mina.indexOf(l); mina.splice(i, 1); spara(); return () => { mina.splice(i, 0, l); spara(); }; },
    get senastTillFil() { try { return localStorage.getItem(SPARAD); } catch (e) { return null; } },
    markeraSparad() { try { localStorage.setItem(SPARAD, new Date().toISOString()); } catch (e) { /* privat läge */ } },
    arMinNyckel: k => k === NYCKEL
  };
})();
