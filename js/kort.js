/* Flashcards: Kort (vänd och skatta dig själv), Flerval, Lär (flerval, sedan skriva svaret) och elevens sida.
   Filen klarar sig utan resten av pluggAD, för den ligger också i html-filerna som läraren ger till elever.
   Ändrar du något här eller i kort.css: kör bygg/filmall.py, så att html-filerna får samma ändring.

   Ett kort:      { id, t: begrepp eller fråga (framsidan), f: förklaring eller svar (baksidan), lek }
                  tb och fb är bilden på fram- och baksidan (data:image/...), om det finns någon
   En kortlek:    { namn, ak: [7], kort: [...] }
   Ett område:    { namn, ak: [7], lekar: [kortlek, ...] } */
const KORT = (() => {
  /* ---------- Byggklossar ---------- */
  function el(tagg, attr = {}, ...barn) {
    const e = document.createElement(tagg);
    for (const [k, v] of Object.entries(attr)) { if (v == null || v === false) continue; if (k in e) e[k] = v; else e.setAttribute(k, v); }
    e.append(...barn.flat().filter(b => b != null && b !== false && b !== '')); return e;
  }
  const knapp = (text, onclick, slag = '') => el('button', { type: 'button', className: 'pt-knapp ' + slag, onclick }, text);
  const SEK = 'pt-knapp--sekundar', DIS = 'pt-knapp--diskret';
  const blanda = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* Text där 3/4 blir ett stående bråk */
  const matte = t => String(t).split(/((?<![\d/])\d+\/\d+(?![\d/]))/).map((d, i) => { if (i % 2 === 0) return d; const [a, b] = d.split('/'); return el('span', { className: 'pt-brak' }, el('span', {}, a), el('span', {}, b)); });
  const text = t => el('span', { className: 'fc-text' + (t.length > 60 ? ' fc-text--lang' : '') }, matte(t));
  /* En sida av kortet, del är 't' eller 'f'. Bild, text eller båda. Texten står som rubrik ovanför bilden, så att eleven vet vad frågan gäller. */
  const bild = (k, del) => /^data:image\//.test(k[del + 'b'] || '') ? k[del + 'b'] : '';
  const fylld = (k, del) => !!(k[del].trim() || bild(k, del));
  const bildtagg = (k, del, slag) => el('img', { className: slag, src: bild(k, del), alt: k[del].trim() ? '' : 'Bild', decoding: 'sync', draggable: false });
  const sida = (k, del) => bild(k, del) ? el('span', { className: 'fc-medbild' }, k[del].trim() ? text(k[del]) : null, bildtagg(k, del, 'fc-bild')) : text(k[del]);
  /* Samma sak i listor, med en liten bild */
  const iLista = (k, del) => bild(k, del) ? [bildtagg(k, del, 'fc-minibild'), ...matte(k[del])] : matte(k[del]);
  const stilla = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const antal = n => n + ' kort';
  /* Tangenter gäller så länge övningen syns, men inte när någon skriver i ett fält */
  function tangenter(ruta, vid) {
    const lyssna = e => { if (!ruta.isConnected) return removeEventListener('keydown', lyssna); if (!e.target.closest('input, textarea, select, dialog')) vid(e); };
    addEventListener('keydown', lyssna); return () => removeEventListener('keydown', lyssna);
  }

  /* ---------- Vad eleven kan ----------
     Sparas per kort i elevens webbläsare, aldrig någon annanstans. sparas = false när läraren provar.
     Per kort: s = hur många gånger i rad, n = nästa dag kortet ska övas, d = senaste dagen, kan = senaste skattningen */
  const NYCKEL = 'begreppad-steg', GAMMAL = 'begreppad-skattning', DAGAR = [1, 3, 7, 14, 30];
  const datum = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  function minne(sparas) {
    const las = k => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
    let steg = (sparas && las(NYCKEL)) || null;
    if (!steg) {   // första gången: ta med skattningen från det gamla sättet (0 = kan inte, 1 = osäker, 2 = kan)
      steg = {};
      if (sparas) for (const [id, v] of Object.entries(las(GAMMAL) || {})) steg[id] = { s: v === 2 ? 1 : 0, n: datum(), kan: v === 2 };
    }
    const spara = () => { if (sparas) try { localStorage.setItem(NYCKEL, JSON.stringify(steg)); } catch (e) { /* privat läge: det går ändå att öva */ } };
    const attRepetera = kort => kort.filter(k => steg[k.id] && steg[k.id].n <= datum());
    return {
      attRepetera, kan: k => !!(steg[k.id] && steg[k.id].kan),
      /* Bara dagens första svar flyttar fram kortet, så att det inte går att öva bort en vecka på fem minuter */
      skatta(k, kan) {
        const s = steg[k.id] || { s: 0 }, idag = datum(), forst = s.d !== idag;
        if (!kan) Object.assign(s, { s: 0, n: idag, kan: false });
        else if (forst) Object.assign(s, { n: datum(DAGAR[Math.min(s.s, DAGAR.length - 1)]), s: s.s + 1, kan: true });
        else if (!s.kan) Object.assign(s, { n: datum(1), kan: true });
        s.d = idag; steg[k.id] = s; spara();
      },
      /* Kort som ska repeteras först, sedan nya. Finns inget sådant blir det en extra omgång av allt. */
      omgang(kort, max) {
        const valda = [...blanda(attRepetera(kort)), ...blanda(kort.filter(k => !steg[k.id]))].slice(0, max);
        return blanda(valda.length ? valda : blanda(kort).slice(0, max));
      },
      /* Glömmer korten. Lämnar tillbaka en funktion som ångrar. */
      borjaOm(kort) { const fore = { ...steg }; kort.forEach(k => delete steg[k.id]); spara(); return () => { steg = fore; spara(); }; }
    };
  }

  /* ---------- Kort: vänd och skatta dig själv ---------- */
  /* klar() anropas när eleven är färdig. Utan klar erbjuds en omgång till. */
  function ovaKort(ruta, kort, m, klar, ko = m.omgang(kort, 10), bakForst = false) {
    let i = 0, vand = false, sedd = false; const kan = [], ova = [];
    const rutor = ko.map(() => el('i'));
    const hog = (namn, slag) => { const n = el('b', {}, '0'); return [el('div', { className: 'fc-hog fc-hog--' + slag }, el('span', { className: 'fc-hog__kort', 'aria-hidden': 'true' }), el('span', {}, namn), n), n]; };
    const [hogOva, nOva] = hog('Öva mer', 'ova'), [hogKan, nKan] = hog('Kan', 'kan');
    const fram = el('span', { className: 'fc-sida' }), bak = el('span', { className: 'fc-sida fc-sida--bak' }), inre = el('span', { className: 'fc-kort__inre' }, fram, bak);
    const stampel = el('span', { className: 'fc-stampel', 'aria-hidden': 'true' }); let grepp = null, drog = false;
    const kortet = el('button', { type: 'button', className: 'fc-kort', onclick: e => { if (!drog) vandKort(e); } }, inre, stampel);
    const lager = el('div', { className: 'fc-lager', 'aria-hidden': 'true' });   // korten som är kvar ligger under
    const visa = knapp('Visa svaret', () => vandKort()), skatta = [knapp('Öva mer', () => svara(false), 'fc-val fc-val--ova'), knapp('Kan', () => svara(true), 'fc-val fc-val--kan')];
    const rad = el('div', { className: 'fc-rad' }), tips = el('p', { className: 'fc-tangenter' }), svep = el('p', { className: 'fc-svep' });

    /* Kortet lyfter från bunten, snurrar åt det håll man tryckte, slår över lite och landar */
    const stoppa = () => inre.getAnimations().forEach(x => x.id === 'snurr' && x.cancel());
    function snurra(hall) {
      const a = vand ? 0 : 180, vinkel = d => `rotateY(${a + d * hall}deg)`; stoppa();
      inre.animate([
        { transform: `translateY(0) rotateZ(0deg) scale(1) ${vinkel(0)}`, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translateY(-34px) rotateZ(${-4 * hall}deg) scale(1.07) ${vinkel(90)}`, offset: .38, easing: 'cubic-bezier(.1,.5,.4,1)' },
        { transform: `translateY(-14px) rotateZ(${1.5 * hall}deg) scale(1.04) ${vinkel(196)}`, offset: .7, easing: 'ease-in-out' },
        { transform: `translateY(3px) rotateZ(0deg) scale(.985) ${vinkel(177)}`, offset: .88, easing: 'ease-out' },
        { transform: `translateY(0) rotateZ(0deg) scale(1) ${vinkel(180)}` }
      ], { duration: 640, id: 'snurr' });
    }
    /* Med mus lutar kortet lite mot pekaren */
    function luta(e) { if (e.pointerType !== 'mouse' || stilla()) return; const r = kortet.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; inre.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 11).toFixed(1)}deg`; };
    kortet.onpointerleave = () => { inre.style.rotate = ''; };
    /* Svep: höger är Kan, vänster är Öva mer. Det gäller först när svaret är visat, innan dess fjädrar kortet tillbaka. */
    kortet.onpointerdown = e => { if (e.isPrimary && !e.button) grepp = { x: e.clientX, y: e.clientY, tid: e.timeStamp, id: e.pointerId, dx: 0 }; };
    kortet.onpointermove = e => {
      if (!grepp || e.pointerId !== grepp.id) return luta(e);
      const dx = e.clientX - grepp.x;
      if (!drog) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - grepp.y)) return; drog = true; kortet.setPointerCapture(e.pointerId); kortet.classList.add('fc-dras'); inre.style.rotate = ''; }
      grepp.dx = dx; const x = sedd ? dx : dx * .2;
      kortet.style.transform = `translateX(${x}px) rotate(${x / 28}deg)`;
      if (!sedd) return;
      stampel.textContent = dx > 0 ? 'Kan' : 'Öva mer'; stampel.className = 'fc-stampel fc-stampel--' + (dx > 0 ? 'kan' : 'ova'); stampel.style.opacity = Math.min(1, Math.abs(dx) / grans());
    };
    const grans = () => Math.min(120, kortet.offsetWidth * .28);
    function slapp(e, avbrutet) {
      if (!grepp || e.pointerId !== grepp.id) return;
      const { dx, tid } = grepp, snabbt = Math.abs(dx) > 40 && Math.abs(dx) / (e.timeStamp - tid) > .6; grepp = null; if (!drog) return;
      setTimeout(() => drog = false);   // klicket som följer efter ett svep ska inte vända kortet
      if (!avbrutet && sedd && (Math.abs(dx) > grans() || snabbt)) svara(dx > 0);   // svara() tar över från där kortet är
      kortet.classList.remove('fc-dras'); kortet.style.transform = ''; stampel.style.opacity = 0;
    }
    kortet.onpointerup = e => slapp(e); kortet.onpointercancel = e => slapp(e, true);

    const etikett = () => kortet.setAttribute('aria-label', (vand ? 'Baksidan: ' : 'Framsidan: ') + ((vand ? bak : fram).textContent || 'bild'));
    const knappar = () => { rad.replaceChildren(...(sedd ? skatta : [visa])); tips.textContent = sedd ? 'Vänster- och högerpil väljer, mellanslag vänder' : 'Mellanslag vänder kortet'; svep.textContent = sedd ? 'Svep åt höger om du kan, åt vänster för att öva mer' : 'Tryck på kortet för att vända det'; };
    function vandKort(e) {
      vand = !vand; sedd = true; kortet.classList.toggle('fc-vand', vand);
      if (!stilla()) { const r = kortet.getBoundingClientRect(); snurra(e && e.detail && e.clientX < r.left + r.width / 2 ? -1 : 1); }
      etikett(); knappar();
      if (document.activeElement === document.body) kortet.focus({ preventScroll: true });
    }
    function nytt() {
      if (i >= ko.length) return slut();
      const k = ko[i]; vand = sedd = false; stoppa();
      kortet.classList.add('fc-direkt'); kortet.classList.remove('fc-vand');
      fram.replaceChildren(sida(k, bakForst ? 'f' : 't')); bak.replaceChildren(sida(k, bakForst ? 't' : 'f'));
      void kortet.offsetWidth; kortet.classList.remove('fc-direkt');
      lager.replaceChildren(...Array.from({ length: Math.min(5, ko.length - i - 1) }, () => el('i')));
      rutor[i].className = 'nu'; etikett(); knappar(); kortet.focus({ preventScroll: true });
    }
    function svara(ok) {
      if (!sedd || i >= ko.length) return;
      flyg(ok ? hogKan : hogOva); m.skatta(ko[i], ok); (ok ? kan : ova).push(ko[i]); rutor[i].className = ok ? 'kan' : 'ova';
      nKan.textContent = kan.length; nOva.textContent = ova.length; i++; nytt();
    }
    /* Kortet flyger till sin hög. Det är en kopia, så eleven kan fortsätta direkt. */
    function flyg(till) {
      if (stilla()) return;
      const a = kortet.getBoundingClientRect(), b = till.querySelector('.fc-hog__kort').getBoundingClientRect(), k = el('div', { className: 'fc-flygande', 'aria-hidden': 'true' });
      Object.assign(k.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(k);
      const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
      k.animate([{ transform: 'none' }, { transform: `translate(${x}px,${y}px) rotate(${x < 0 ? -10 : 10}deg) scale(${b.width / a.width})`, opacity: .9 }], { duration: 320, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => k.remove());
    }
    function slut() {
      sluta();
      const igen = ova.length ? knapp('Öva på ' + (ova.length === 1 ? 'kortet' : 'de ' + ova.length) + ' igen', () => ovaKort(ruta, kort, m, klar, blanda(ova), bakForst)) : null;
      ruta.replaceChildren(el('div', { className: 'fc-klart' }, el('div', { className: 'fc-segment' }, rutor),
        el('h2', {}, ova.length ? kan.length + ' av ' + ko.length + ' kan du redan' : ko.length === 1 ? 'Du kan kortet!' : 'Du kan alla ' + ko.length + ' kort!'),
        el('p', {}, ova.length ? 'Ta de andra en gång till innan du slutar. De kommer också tillbaka nästa gång du övar.' : 'De kommer tillbaka om några dagar, så att du minns dem länge.'),
        ova.length ? el('ul', { className: 'fc-kvar' }, ova.map(k => el('li', {}, el('span', {}, iLista(k, 't')), el('span', {}, iLista(k, 'f'))))) : null,
        el('div', { className: 'pt-knapprad' }, igen, klar ? knapp('Klar', klar, igen ? SEK : '') : knapp('En omgång till', () => ovaKort(ruta, kort, m, klar), igen ? SEK : ''))));
      ruta.querySelector('.pt-knapp').focus({ preventScroll: true });
    }
    const sluta = tangenter(kortet, e => {
      if (e.key === 'ArrowLeft') svara(false); else if (e.key === 'ArrowRight') svara(true);
      else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); vandKort(); }
    });
    ruta.replaceChildren(el('div', { className: 'fc-segment', 'aria-hidden': 'true' }, rutor), el('div', { className: 'fc-bord' }, hogOva, el('div', { className: 'fc-hogen' }, lager, kortet), hogKan), rad, tips, svep,
      el('div', { className: 'fc-mitt' }, knapp('Byt fram- och baksida', () => { sluta(); ovaKort(ruta, kort, m, klar, ko.slice(i), !bakForst); }, DIS + ' pt-knapp--liten')));
    nytt();
  }

  /* ---------- Lär: flerval först, sedan skriva svaret ---------- */
  /* Vilken sida är frågan och vilken är svaret? En fråga ("?" eller "=") svaras med baksidan. För begrepp svarar eleven med det kortare, alltså begreppet.
     Har bara en sida text är den svaret, för en bild går inte att skriva. */
  const fragaSvar = k => { const t = k.t.trim(), f = k.f.trim(); return !f && t && !/[?=]$/.test(t) || f && t && !/[?=]$/.test(t) && t.length <= f.length ? { q: 'f', a: 't' } : { q: 't', a: 'f' }; };
  const innehall = (k, del) => k[del].trim() || bild(k, del);
  const arLangt = t => t.trim().split(/\s+/).length > 3;   // längre svar går inte att rätta automatiskt
  const rensa = t => t.toLowerCase().replace(/−/g, '-').replace(/[.!?()"”]+(?=\s|$)|["“”()]/g, '').replace(/\s+/g, ' ').trim();
  /* Rätt svar och upp till tre fel svar. De felaktiga är svaren på andra kort, helst från samma kortlek och av samma sort (text eller bild). */
  function svarsval(k, kort) {
    const sidan = fragaSvar(k).a, baraBild = !k[sidan].trim(), ratt = innehall(k, sidan), alla = new Map();
    for (const x of blanda(kort)) { const del = fragaSvar(x).a, t = innehall(x, del); if (t !== ratt && rensa(t) !== rensa(ratt) && !alla.has(t)) alla.set(t, { x, del, poang: (!x[del].trim() === baraBild ? 2 : 0) + (x.lek === k.lek ? 1 : 0) }); }
    return blanda([{ x: k, del: sidan, ratt: true }, ...[...alla.values()].sort((p, q) => q.poang - p.poang).slice(0, 3)]);
  }
  /* Svarsknapparna ser ut som i ADlas: A till D, och färgen fyller knappen när man svarar. vid(val, knapp) anropas vid klick. */
  function svarsknappar(val, vid) {
    const ruta = el('div', { className: 'fc-flerval', role: 'group', 'aria-label': 'Svarsalternativ' });
    val.forEach((v, i) => { v.b = el('button', { type: 'button', className: 'fc-alt', 'data-tecken': 'ABCD'[i], style: '--i:' + i, onclick: () => vid(v) }, el('span', {}, v.x[v.del].trim() ? matte(v.x[v.del].trim()) : bildtagg(v.x, v.del, 'fc-bild'))); ruta.append(v.b); });
    tangenter(ruta, e => { const i = 'abcd'.indexOf(e.key.toLowerCase()); if (i >= 0 && e.key.length === 1 && val[i] && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) val[i].b.click(); });
    return ruta;
  }

  /* ---------- Flerval: välj rätt svar av fyra ----------
     Fel ger ett försök till, sedan visas svaret. Ett kort som missas kommer tillbaka i de andra lägena.
     Ett rätt svar räknas inte som Kan, för det är lättare att känna igen ett svar än att minnas det. */
  function ovaFlerval(ruta, kort, m, klar, ko = m.omgang(kort, 10)) {
    let i = 0; const missade = [], rutor = ko.map(() => el('i')), PAUS = 750;
    function nasta() {
      if (i >= ko.length) return slut();
      const k = ko[i], val = svarsval(k, kort), ratt = val.find(v => v.ratt), fb = el('div', { className: 'pt-feedback', role: 'status' }); let fel = 0, klart = false;
      const saga = (ok, ...t) => { fb.className = 'pt-feedback ' + (ok ? 'ar-ratt' : 'ar-fel'); fb.replaceChildren(el('span', {}, ...t)); };
      const knappar = svarsknappar(val, v => {
        if (klart || v.b.disabled) return;
        if (v.ratt) {
          klart = true; v.b.classList.remove('fc-visa'); v.b.classList.add('fc-ratt'); knappar.classList.add('fc-besvarad'); rutor[i].className = fel ? 'ova' : 'kan'; saga(true, fel ? 'Ja, där är det!' : 'Rätt!');
          i++; setTimeout(() => { if (knappar.isConnected) nasta(); }, PAUS); return;
        }
        if (!fel++) { missade.push(k); m.skatta(k, false); }
        v.b.disabled = true; v.b.classList.add('fc-fel');
        if (fel < 2 && val.length > 2) return saga(false, 'Inte riktigt. Prova igen!');
        val.forEach(x => { if (!x.ratt) x.b.disabled = true; }); ratt.b.classList.add('fc-visa'); saga(false, 'Rätt svar är markerat. Tryck på det för att gå vidare.');
      });
      rutor[i].className = 'nu';
      const tangentbord = ruta.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
      ruta.replaceChildren(el('div', { className: 'fc-segment', 'aria-hidden': 'true' }, rutor), el('section', { className: 'pt-kort' }, el('div', { className: 'fc-fraga' }, sida(k, fragaSvar(k).q)), knappar, fb));
      if (tangentbord) knappar.firstChild.focus({ preventScroll: true });
    }
    function slut() {
      const n = ko.length - missade.length, igen = missade.length ? knapp('Öva på ' + (missade.length === 1 ? 'kortet' : 'de ' + missade.length) + ' igen', () => ovaFlerval(ruta, kort, m, klar, blanda(missade))) : null;
      ruta.replaceChildren(el('div', { className: 'fc-klart' }, el('div', { className: 'fc-segment' }, rutor),
        el('h2', {}, missade.length ? n + ' av ' + ko.length + ' rätt på första försöket' : 'Alla rätt på första försöket!'),
        el('p', {}, missade.length ? 'De här behöver du öva mer på:' : 'Prova Kort eller Lär nu. Då får du minnas svaren själv.'),
        missade.length ? el('ul', { className: 'fc-kvar' }, missade.map(k => el('li', {}, el('span', {}, iLista(k, 't')), el('span', {}, iLista(k, 'f'))))) : null,
        el('div', { className: 'pt-knapprad' }, igen, klar ? knapp('Klar', klar, igen ? SEK : '') : knapp('En omgång till', () => ovaFlerval(ruta, kort, m, klar), igen ? SEK : ''))));
      ruta.querySelector('.pt-knapp').focus({ preventScroll: true });
    }
    nasta();
  }

  function ovaLar(ruta, kort, m, klar) {
    const valda = m.omgang(kort, 7), ko = valda.map(k => ({ k, steg: 1 })), poang = new Map(valda.map(k => [k, 0])), missade = new Set();
    const segment = el('div', { className: 'fc-segment', 'aria-hidden': 'true' });
    const ritaSegment = () => segment.replaceChildren(...valda.map(k => el('i', { className: ['', 'halv', 'kan'][poang.get(k)] })));
    function resultat(o, ok) {
      if (ok) { poang.set(o.k, o.steg); if (o.steg === 1) ko.push({ k: o.k, steg: 2 }); else m.skatta(o.k, true); }
      else { missade.add(o.k); m.skatta(o.k, false); ko.splice(Math.min(2, ko.length), 0, o); }   // kommer igen om två kort
      ritaSegment();
    }
    function nasta() {
      if (!ko.length) return slut();
      const o = ko.shift(), { q, a: sidan } = fragaSvar(o.k), a = innehall(o.k, sidan), baraBild = !o.k[sidan].trim(), svar = el('div', {}), fb = el('div', { className: 'pt-feedback', role: 'status' }), rad = el('div', { className: 'fc-rad' });
      const vidare = () => { const b = knapp('Nästa', nasta); rad.replaceChildren(b); b.focus({ preventScroll: true }); };
      const saga = (ok, ...t) => { fb.className = 'pt-feedback ' + (ok ? 'ar-ratt' : 'ar-fel'); fb.replaceChildren(el('span', {}, ...t)); };
      if (o.steg === 1) {
        let vald = false; const val = svarsval(o.k, kort), knappar = svarsknappar(val, v => {
          if (vald) return; vald = true; knappar.classList.add('fc-besvarad'); val.find(x => x.ratt).b.classList.add('fc-ratt'); if (!v.ratt) v.b.classList.add('fc-fel');
          saga(!!v.ratt, v.ratt ? 'Rätt!' : 'Inte riktigt. Kortet kommer snart igen.'); resultat(o, !!v.ratt); vidare();
        });
        svar.append(knappar);
      } else if (baraBild || arLangt(a)) {
        const t = el('textarea', { id: 'fc-svar', className: 'fc-falt', rows: 4, placeholder: baraBild ? 'Beskriv bilden med ord' : 'Skriv med egna ord' });
        svar.append(el('label', { className: 'pt-etikett', htmlFor: 'fc-svar' }, 'Ditt svar'), t);
        rad.append(knapp('Jämför med svaret', () => {
          t.readOnly = true; svar.append(el('div', { className: 'fc-facit' }, el('b', {}, 'Svaret på kortet'), el('p', {}, bild(o.k, sidan) ? bildtagg(o.k, sidan, 'fc-bild') : null, matte(o.k[sidan]))));
          const val = ok => { resultat(o, ok); nasta(); }; rad.replaceChildren(knapp('Öva mer', () => val(false), 'fc-val fc-val--ova'), knapp('Kan', () => val(true), 'fc-val fc-val--kan'));
        }));
      } else {
        const falt = el('input', { id: 'fc-svar', className: 'pt-svar', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
        const kolla = () => {
          if (falt.readOnly || !falt.value.trim()) return; falt.readOnly = true;
          const ok = rensa(falt.value) === rensa(a); falt.classList.add(ok ? 'ar-ratt' : 'ar-fel');
          if (ok) { saga(true, 'Rätt!'); resultat(o, true); return vidare(); }
          saga(false, 'Svaret är ', el('b', {}, matte(a)));
          const b = knapp('Nästa', () => { resultat(o, false); nasta(); }); rad.replaceChildren(knapp('Jag hade rätt', () => { resultat(o, true); nasta(); }, DIS), b); b.focus({ preventScroll: true });
        };
        falt.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); kolla(); } };
        svar.append(el('label', { className: 'pt-etikett', htmlFor: 'fc-svar' }, 'Skriv svaret'), el('div', { className: 'fc-skriv' }, falt, knapp('Svara', kolla)));
      }
      ruta.replaceChildren(segment, el('section', { className: 'pt-kort' }, el('div', { className: 'fc-fraga' }, sida(o.k, q)), svar, fb), rad);
      const falt = svar.querySelector('input, textarea'); if (falt) falt.focus({ preventScroll: true });
    }
    function slut() {
      ruta.replaceChildren(el('div', { className: 'fc-klart' }, segment, el('h2', {}, 'Klart! ' + antal(valda.length) + ' är genomgångna.'),
        el('p', {}, missade.size ? 'Du missade ' + missade.size + ' på vägen men kunde dem till slut. De kommer tillbaka i morgon.' : 'Du kunde alla på första försöket.'),
        el('div', { className: 'pt-knapprad' }, klar ? knapp('Klar', klar) : null, knapp('En omgång till', () => ovaLar(ruta, kort, m, klar), klar ? SEK : ''))));
    }
    ritaSegment(); nasta();
  }

  /* ---------- Tavlan: ett stort kort i taget, utan skattning ---------- */
  const tavelsida = (k, del) => bild(k, del) ? [el('span', { className: 'fc-tavla__rubrik' }, matte(k[del])), bildtagg(k, del, 'fc-bild')] : matte(k[del]);
  function tavla(ruta, kort) {
    let ko = [...kort], i = 0, visas = false; const stort = el('button', { type: 'button', className: 'fc-tavla', onclick: () => { if (visas) ga(1); else { visas = true; rita(); } } }), nr = el('span', { className: 'pt-num' });
    const rita = () => { const k = ko[i]; nr.textContent = i + 1 + ' av ' + ko.length; stort.replaceChildren(el('span', { className: 'fc-tavla__fraga' }, tavelsida(k, 't')), el('span', { className: 'fc-tavla__svar' + (visas ? '' : ' fc-dold') }, tavelsida(k, 'f'))); };
    const ga = n => { i = (i + n + ko.length) % ko.length; visas = false; rita(); };
    tangenter(stort, e => { if (e.key === 'ArrowRight') ga(1); if (e.key === 'ArrowLeft') ga(-1); });
    ruta.replaceChildren(stort, el('div', { className: 'fc-rad' }, knapp('Föregående', () => ga(-1), SEK), nr, knapp('Nästa', () => ga(1), SEK), knapp('Blanda', () => { ko = blanda(ko); i = 0; visas = false; rita(); }, DIS)));
    rita(); stort.focus({ preventScroll: true });
  }

  /* ---------- Kortleken som en bunt i perspektiv, tjockare ju fler kort den har ---------- */
  const farg = ak => ak && ak.length === 1 ? 'var(--ak' + ak[0] + ')' : 'var(--gra)';
  function bunt(kort, ak) {
    const n = Math.max(3, Math.min(14, kort.length));
    return el('div', { className: 'fc-bunt', 'aria-hidden': 'true', style: '--farg:' + farg(ak) }, el('div', { className: 'fc-bunt__in' }, Array.from({ length: n }, (_, i) =>
      el('div', { className: 'fc-blad', style: 'transform:translateZ(' + i * 5 + 'px) rotate(' + (i < n - 1 ? [0, .7, -.6, .4, -.9][i % 5] : 0) + 'deg)' }, i === n - 1 && kort[0] ? (bild(kort[0], 't') ? bildtagg(kort[0], 't', 'fc-bild') : el('span', {}, matte(kort[0].t))) : null))));
  }
  const huvud = (namn, ak, info, kort) => el('div', { className: 'fc-huvud' }, bunt(kort, ak), el('div', {}, ak && ak.length ? el('span', { className: 'pt-badge' + (ak.length === 1 ? ' ak' + ak[0] : '') }, 'Åk ' + ak.join(', ')) : null, el('h2', {}, namn), el('p', { className: 'pt-muted' }, info)));
  /* Knapparna Kort, Flerval och Lär. vid('flashcards'), vid('quiz') eller vid('lar') */
  const satten = vid => el('div', { className: 'fc-satten' }, [
    ['flashcards', 'Kort', 'Tänk efter, vänd och säg om du kan', '<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 7V4h14v13h-4"/>'],
    ['quiz', 'Flerval', 'Välj rätt svar av fyra', '<rect x="4" y="5" width="7" height="6" rx="1.5"/><rect x="13" y="5" width="7" height="6" rx="1.5"/><rect x="4" y="13" width="7" height="6" rx="1.5"/><rect x="13" y="13" width="7" height="6" rx="1.5"/>'],
    ['lar', 'Lär', 'Välj rätt svar, skriv det sedan själv', '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M13 20h7"/>']
  ].map(([k, namn, om, ikon]) => { const b = el('button', { type: 'button', className: 'fc-satt', onclick: () => vid(k) }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ikon + '</svg>'; b.append(el('b', {}, namn), el('span', {}, om)); return b; }));
  /* Ett litet kort som leder till en kortlek eller ett område */
  const lekkort = (namn, ak, info, vid, omrade) => el('button', { type: 'button', className: 'fc-lek' + (omrade ? ' fc-lek--omrade' : ''), style: '--farg:' + farg(ak), onclick: vid }, el('b', {}, namn), info.filter(Boolean).map(t => el('span', {}, t)));

  /* ---------- Elevens sida: ett område eller en kortlek ----------
     Var eleven är ligger i history.state, så att webbläsarens bakåtknapp fungerar. */
  function elevsida(app, omrade, m) {
    const lekar = omrade.lekar.map((l, i) => ({ ...l, kort: l.kort.map(k => ({ ...k, lek: i })) })), alla = lekar.flatMap(l => l.kort), ensam = lekar.length === 1;
    const ga = lage => { history.pushState({ fc: lage }, ''); rita(); scrollTo(0, 0); };
    const info = kort => { const n = m.attRepetera(kort).length; return antal(kort.length) + (n ? ', ' + n + ' att repetera i dag' : ''); };
    const bakat = (t, lage) => el('p', {}, knapp('← ' + t, () => ga(lage), 'fc-bakat'));
    function rita() {
      const { lek, ova } = (history.state && history.state.fc) || {}, l = lekar[ensam ? 0 : lek], kort = l ? l.kort : alla, namn = l ? (ensam ? l.namn || omrade.namn : l.namn) : omrade.namn;
      if (ova) { const ruta = el('div', { className: 'fc-ovning' }); app.replaceChildren(bakat(namn, { lek }), ruta); ({ lar: ovaLar, quiz: ovaFlerval }[ova] || ovaKort)(ruta, kort, m, () => ga({ lek })); return; }
      const nolla = knapp('Börja om från början', () => { if (!nolla.dataset.saker) { nolla.dataset.saker = 1; nolla.textContent = 'Tryck igen för att glömma vad du kan'; } else { m.borjaOm(kort); rita(); } }, DIS + ' pt-knapp--liten');
      app.replaceChildren(l && !ensam ? bakat(omrade.namn, {}) : '', huvud(namn, omrade.ak, (l ? '' : lekar.length + ' kortlekar, ') + info(kort), kort),
        l ? '' : el('h3', { className: 'fc-mellan' }, 'Öva blandat från allt'), satten(k => ga({ lek, ova: k })),
        ...(l ? [kortlista(kort, m)] : [el('h3', { className: 'fc-mellan' }, 'Eller ta en kortlek i taget'), el('div', { className: 'fc-lekar' }, lekar.map((x, i) => lekkort(x.namn, omrade.ak, [info(x.kort)], () => ga({ lek: i }))))]),
        kort.some(k => m.kan(k)) ? el('p', { className: 'fc-nolla' }, nolla) : '');
    }
    rita(); return rita;
  }
  const kortlista = (kort, m) => el('section', { className: 'pt-kort fc-alla' }, el('div', { className: 'fc-listhuvud' }, el('h3', {}, 'Alla kort'), el('span', { className: 'pt-muted' }, 'Du kan ' + kort.filter(k => m.kan(k)).length + ' av ' + kort.length)),
    el('ul', {}, kort.map(k => el('li', {}, el('span', { className: 'fc-bock' + (m.kan(k) ? ' ja' : ''), role: 'img', 'aria-label': m.kan(k) ? 'Kan' : 'Inte klar' }, m.kan(k) ? '✓' : ''), el('b', {}, iLista(k, 't')), el('span', {}, iLista(k, 'f'))))));

  return { minne, ovaKort, ovaFlerval, ovaLar, fragaSvar, tavla, elevsida, huvud, satten, lekkort, matte, bild, fylld, iLista };
})();
