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

  return {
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
