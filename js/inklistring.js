/* Gör om inklistrad text till kort. Inget sparas här, läraren rättar först i förhandsvisningen (sidor.js).

   INKLISTRING.tolka(text)   ger { kort: [{ t: fråga, f: svar }], hoppat: [rader som inte blev kort] }
   INKLISTRING.tabell(html)   gör tabeller från Word, OneNote och webben till kolumner med tabb emellan
   INKLISTRING.prompt(fragor)   text till en AI-tjänst som ska skriva svar

   Text tolkas på det första sätt som passar:
   1. två kolumner          Fråga [tabb] Svar
   2. skiljetecken på de flesta rader   Fråga; Svar
   3. numrerade frågor      1. Fråga, svaret på raderna under eller i ett facit sist
   4. frågor utan nummer    en rad som slutar på ? börjar ett nytt kort
   5. annars blir varje rad ett kort utan svar */
const INKLISTRING = (() => {
  const ren = s => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

  /* ---------- Rader ---------- */
  const NUMMER = /^\s*(?:(?:uppgift|fråga)\s+)?(\d{1,3}(?:\.\d{1,2})?)(?:\s?([a-hA-H]))?(?:[.):]+(?=\s|[A-ZÅÄÖ]|$)|(?<=\.\d+)(?=\s+[A-ZÅÄÖ])|(?<=[a-h])(?=\s+[A-ZÅÄÖ]))\s*/i;
  const BOKSTAV = /^\s*([a-h])[.)]+(?=\s|[A-ZÅÄÖ])\s*/;
  const PUNKT = /^\s*[•·●○▪–\-*]\s+/;
  const FRAGA = /^\s*(?:fråga|f|q)\s*\d*\s*:\s*/i, SVAR = /^\s*(?:svar|s|a)\s*\d*\s*:\s*/i;
  const FACIT = /^\s*(?:facit|svar|lösningar|lösningsförslag)\s*:?\s*$/i;
  const UPPMANING = /^(?:förklara|beskriv|motivera|ge|nämn|rita|skriv|jämför|redogör|berätta|ange|räkna|beräkna|definiera|diskutera|resonera|fundera|sammanfatta|använd|visa|lös|förenkla|para|sortera|välj|sätt)\b/i;
  const FRAGEORD = /^(?:vad|hur|varför|vilken|vilka|vilket|när|var|vem|vems|vart|varifrån|är|kan|finns|stämmer)(?=\s)/i;
  const slutar = s => /[.?!:…]["”)]?$/.test(s);

  /* Excel sätter citattecken runt celler med radbrytning */
  function celler(text) {
    const rader = []; let cell = '', rad = [], citat = false;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (citat) { if (c === undefined) citat = false; else if (c !== '"') { cell += c; continue; } else if (text[i + 1] === '"') { cell += '"'; i++; continue; } else { citat = false; continue; } }
      if (c === '"' && cell === '' && /^"(?:[^"]|"")*"(?=\t|\n|$)/.test(text.slice(i))) { citat = true; continue; }
      if (c === '\t') { rad.push(cell); cell = ''; } else if (c === '\n' || c === undefined) { rad.push(cell); rader.push(rad); cell = ''; rad = []; } else cell += c;
    }
    return rader;
  }

  /* ---------- 1. Kolumner ---------- */
  function kolumner(text) {
    let rader = celler(text).filter(r => r.join('').trim());
    if (!rader.length) return null;
    // Word skriver "1.[tabb]Fråga" för numrerade listor. Numret är ingen kolumn.
    const nr = r => /^\s*(?:\d{1,3}[.)]?|[a-h][.)]|[•·●○▪o\-–])\s*$/.test(r[0]) && r.length > 1;
    const numrerad = rader.filter(nr).length > rader.length / 2 && rader.filter(nr).every((r, i, a) => r.length > 2 || /\D/.test(r[0]) || !i || +r[0] === +a[i - 1][0] + 1);
    if (numrerad) rader = rader.map(r => nr(r) ? r.slice(1) : r);
    const fyllda = r => r.filter(c => c.trim()).length;
    if (rader.filter(r => fyllda(r) > 1).length <= rader.length / 2 && !(rader.every(r => r.length > 1) && !numrerad)) return null;
    if (rader.length > 1 && /^(?:fråg(?:a|or)|begrepp|ord|term)$/i.test(ren(rader[0][0])) && rader[0].length > 1) rader.shift();
    return rader.map(r => ({ t: ren(r[0]), f: ren(r.slice(1).join(' ')) }));
  }

  /* ---------- 2. Skiljetecken ---------- */
  function skiljetecken(rader) {
    const kvar = rader.map(r => r.text).filter(Boolean);
    if (kvar.some(r => FRAGA.test(r) || SVAR.test(r))) return null;
    const har = (r, s) => r.includes(s) && !(r.endsWith('?') && !r.slice(0, r.indexOf(s)).endsWith('?'));
    const s = [';', ' – ', ' - ', ': '].find(s => kvar.filter(r => har(r, s)).length > kvar.length / 2);
    if (!s) return null;
    return kvar.map(r => {
      r = r.replace(NUMMER, '') || r;
      const i = har(r, s) ? r.indexOf(s) : -1;
      return i < 0 ? { t: ren(r), f: '' } : { t: ren(r.slice(0, i)), f: ren(r.slice(i + s.length)) };
    });
  }

  /* ---------- 3 och 4. Löpande text ---------- */
  /* I en pdf är varje rad på sidan en egen rad. Raden hör ihop med nästa om den är lång eller om nästa börjar med liten bokstav. */
  function foga(a, b) {
    if (/[a-zåäö]-$/.test(a) && /^[a-zåäö]/.test(b) && !/^(?:och|eller|samt)\b/.test(b)) return a.slice(0, -1) + b;
    return a ? a + ' ' + b : b;
  }
  const fortsatter = (a, b, bredd) => !slutar(a) && (/^[a-zåäö(]/.test(b) || a.length > bredd * .75);

  /* "Vad är 3 + 4? 7" på en rad, men "Vad är energi? Ge exempel." är bara en fråga */
  function delaRad(k) {
    const m = !k.f && k.t.match(/^(.*?\?)\s+(\S.*)$/);
    if (m && !m[2].includes('?') && !UPPMANING.test(m[2]) && !/^\(/.test(m[2])) { k.t = m[1]; k.f = m[2]; }
    return k;
  }

  function lopande(rader, facit) {
    const bredd = Math.max(50, ...rader.map(r => r.text.length)), kort = [], hoppat = [];
    const numrerade = rader.filter(r => r.nr).length, medNummer = numrerade > 1 || facit || (numrerade === 1 && rader.find(r => r.text).nr);
    const medFraga = rader.some(r => FRAGA.test(r.text));
    let k = null, stam = null;
    const nytt = (t, id, stycke) => { k = { t, f: '', id }; kort.push(k); if (stycke) k.stam = stycke; };
    // Korta rader som börjar med stor bokstav är troligen en punktlista där punkterna försvann
    const svara = (text, ny) => { if (ny || !k.f) k.f = k.f ? k.f + ' ' + text : text; else k.f = k.sist && k.sist.length < bredd / 2 && !/[.?!:;,]$/.test(k.sist) && /^[A-ZÅÄÖ]/.test(text) ? k.f + '; ' + text : foga(k.f, text); };
    rader.forEach((r, i) => {
      let text = r.text;
      if (!text) { if (k) k.tomt = true; return; }
      const nasta = rader.slice(i + 1).find(x => x.text);
      if (r.nr && r.bokstav) { if (!stam || stam.id !== r.nr) stam = null; nytt(text.replace(FRAGA, ''), r.nr + r.bokstav, stam && stam.t); return; }
      if (r.nr) { stam = null; nytt(text.replace(FRAGA, ''), r.nr); return; }
      if (r.bokstav && medNummer && k) {
        const nr = (k.id || '').replace(/[a-h]$/, '');
        if (!/[a-h]$/.test(k.id || '') && !k.f) { stam = { id: nr, t: k.t }; kort.pop(); }   // "3. Vad betyder" följt av a) och b)
        if (stam || /[a-h]$/.test(k.id || '')) { nytt(text, nr + r.bokstav, stam && stam.t); return; }
      }
      if (SVAR.test(text) && k) { k.svar = true; text = text.replace(SVAR, ''); if (text) svara(text, true); k.tomt = false; return; }
      if (medFraga) {
        if (FRAGA.test(text)) return nytt(text.replace(FRAGA, ''));
        if (!k) return hoppat.push(text);
        return k.svar ? svara(text) : void (k.t = foga(k.t, text));
      }
      if (medNummer) {
        if (!k) return hoppat.push(text);
        if (facit) { k.t = foga(k.t, text); return; }
      } else {
        const mitt = k && !k.f && !k.svar && !k.tomt && fortsatter(k.t, text, bredd);
        // En fråga kan vara delad på flera rader: titta efter frågetecknet på de två följande
        const kommer = () => { let j = i, s = text; while (!slutar(s) && rader[j + 1] && rader[j + 1].text && j < i + 2) s = rader[++j].text; return s.endsWith('?'); };
        if (!mitt && (text.endsWith('?') && !(k && k.f && !k.tomt && fortsatter(k.sist, text, bredd) && !FRAGEORD.test(text)) || UPPMANING.test(text) || FRAGEORD.test(text) && kommer())) return nytt(text);
        if (!k) return hoppat.push(text);
      }
      if (!k.f && !k.svar && !k.tomt && fortsatter(k.t, text, bredd)) { k.t = foga(k.t, text); return; }
      svara(text);
      k.sist = text; k.ensam = !nasta || !!nasta.nr;
    });
    kort.forEach(x => { x.t = ren(x.t); x.f = ren(x.f); if (!facit) delaRad(x); if (x.stam) x.t = ren(x.stam + ' ' + x.t); });
    // Saknar nästan alla frågor svar är en kort rad mellan två frågor troligen en rubrik
    const med = kort.filter(x => x.f);
    if (!facit && kort.length > 3 && med.length <= kort.length / 4) med.forEach(x => { if (!x.svar && x.tomt && x.ensam && x.f === x.sist && x.f.length < 60 && !slutar(x.f)) { hoppat.push(x.f); x.f = ''; } });
    return { kort, hoppat };
  }

  function dela(rad) {
    let text = ren(rad), nr = '', bokstav = '', punkt = false, m;
    if ((m = text.match(NUMMER))) { nr = m[1]; bokstav = (m[2] || '').toLowerCase(); text = text.slice(m[0].length); if (!bokstav && (m = text.match(BOKSTAV))) { bokstav = m[1]; text = text.slice(m[0].length); } }
    else if ((m = text.match(BOKSTAV))) { bokstav = m[1]; text = text.slice(m[0].length); }
    else if ((m = text.match(PUNKT))) { punkt = true; text = text.slice(m[0].length); }
    return { text: text || (nr ? ' ' : ''), nr, bokstav, punkt };
  }

  function tolka(ratext) {
    const text = ratext.replace(/\r\n?|[\v\f\u2028\u2029]/g, '\n').replace(/[\u00a0\u202f]/g, ' ').replace(/[\u00ad\u200b\ufeff]/g, '');
    const klart = (kort, hoppat = []) => ({ kort: kort.map(({ t, f }) => ({ t, f })).filter(k => k.t || k.f), hoppat });
    let kort = kolumner(text);
    if (kort) return klart(kort);
    const rader = text.split('\n').map(dela);
    if ((kort = skiljetecken(rader))) return klart(kort);

    // Ett facit sist: samma nummer en gång till efter rubriken Facit eller Svar
    const f = rader.findIndex(r => !r.nr && FACIT.test(r.text));
    if (f > 0 && rader.slice(0, f).some(r => r.nr) && rader.slice(f).filter(r => r.nr).length > 1 && !rader.slice(f + 1).some(r => FACIT.test(r.text))) {
      const a = lopande(rader.slice(0, f)), b = lopande(rader.slice(f + 1), true);
      b.kort.forEach(s => { const k = a.kort.find(x => x.id === s.id); if (k && !k.f) k.f = s.t; else a.hoppat.push(s.id + '. ' + s.t); });
      return klart(a.kort, a.hoppat.concat(b.hoppat));
    }
    if (rader.filter(r => r.nr).length > 1 || rader.some(r => r.text.endsWith('?') || FRAGA.test(r.text) || UPPMANING.test(r.text))) { const r = lopande(rader); if (r.kort.length) return klart(r.kort, r.hoppat); }
    return klart(rader.map(r => delaRad({ t: ren(r.text), f: '' })));
  }

  /* ---------- Tabeller ---------- */
  /* Den vanliga texten från Word tappar bort var en cell slutar när cellen har flera stycken. Därför läses tabellen ur html-varianten.
     DOMParser kör inga skript och hämtar inga bilder. */
  function tabell(html) {
    if (!/<table/i.test(html)) return '';
    const sida = new DOMParser().parseFromString(html, 'text/html');
    sida.querySelectorAll('style,script,title').forEach(e => e.remove());
    sida.querySelectorAll('sup').forEach(e => { e.textContent = e.textContent.replace(/[23]/g, x => ({ 2: '²', 3: '³' })[x]); });
    const cell = c => { c.querySelectorAll('p,div,li,br').forEach(e => e.after(' ')); return c.textContent.replace(/\s+/g, ' ').trim(); };
    const rader = [...sida.querySelectorAll('tr')].filter(r => !r.querySelector('table')).map(r => [...r.cells].map(cell)).filter(r => r.some(Boolean));
    const iTabell = rader.flat().join('').length, allt = sida.body.textContent.replace(/\s+/g, '').length;
    if (!rader.some(r => r.length > 1) || iTabell < allt / 2) return '';
    return rader.map(r => r.map(c => c.startsWith('"') ? '"' + c.replace(/"/g, '""') + '"' : c).join('\t')).join('\n');
  }

  const prompt = fragor => 'Skriv ett kort svar på varje fråga, högst två meningar, på ett språk som elever i årskurs 7–9 förstår.\n'
    + 'Upprepa varje fråga ordagrant och svara bara i det här formatet, utan numrering och utan annan text:\n\nFråga: frågan\nSvar: svaret\n\nFrågor:\n' + fragor.map(f => '- ' + f).join('\n');

  return { tolka, tabell, prompt };
})();
