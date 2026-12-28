/* Flashcards: Kort (vänd och skatta dig själv), Flerval, Lär (flerval, sedan skriva svaret), Prov (rättas i slutet) och elevens sida.
   Filen klarar sig utan resten av pluggAD, för den ligger också i html-filerna som läraren ger till elever.
   Ändrar du något här eller i kort.css: kör bygg/filmall.py, så att html-filerna får samma ändring.

   Ett kort:      { id, t: begrepp eller fråga (framsidan), f: förklaring eller svar (baksidan), lek }
                  tb och fb är bilden på fram- och baksidan (data:image/...), om det finns någon
                  sprak är till exempel 'en-t' (framsidan är på engelska) eller 'en-tf' (båda sidorna). Saknas det är kortet på svenska.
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
  const text = (t, lang) => el('span', { className: 'fc-text' + (t.length > 60 ? ' fc-text--lang' : ''), lang }, matte(t));
  const sprakFor = (k, del) => { const [lang, sidor] = (k.sprak || '').split('-'); return sidor && sidor.includes(del) ? lang : 'sv'; };
  /* En sida av kortet, del är 't' eller 'f'. Bild, text eller båda. Texten står som rubrik ovanför bilden, så att eleven vet vad frågan gäller. */
  const bild = (k, del) => /^data:image\//.test(k[del + 'b'] || '') ? k[del + 'b'] : '';
  const fylld = (k, del) => !!(k[del].trim() || bild(k, del));
  const bildtagg = (k, del, slag) => el('img', { className: slag, src: bild(k, del), alt: k[del].trim() ? '' : 'Bild', decoding: 'sync', draggable: false });
  const sida = (k, del) => bild(k, del) ? el('span', { className: 'fc-medbild' }, k[del].trim() ? text(k[del], sprakFor(k, del)) : null, bildtagg(k, del, 'fc-bild')) : text(k[del], sprakFor(k, del));
  /* Samma sak i listor, med en liten bild */
  const iLista = (k, del) => bild(k, del) ? [bildtagg(k, del, 'fc-minibild'), ...matte(k[del])] : matte(k[del]);
  const stilla = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const antal = n => n + ' kort';
  /* Tangenter gäller så länge övningen syns, men inte när någon skriver i ett fält */
  function tangenter(ruta, vid) {
    const lyssna = e => { if (!ruta.isConnected) return removeEventListener('keydown', lyssna); if (!e.target.closest('input, textarea, select, dialog')) vid(e); };
    addEventListener('keydown', lyssna); return () => removeEventListener('keydown', lyssna);
  }

  /* ---------- Uppläsning ----------
     Förvalet är alltid en röst på enheten (localService), så att ingen text lämnar datorn.
     Edges svenska röster på nätet (Sofie och Mattias) skickar kortets text till Microsoft och används bara när eleven själv har valt dem i menyn. */
  const tal = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
  if (tal) tal.getVoices();   // listan läses in i bakgrunden, så be om den i förväg
  const LANDET = { sv: 'sv-SE', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES' }, SPRAK = { sv: 'svensk', en: 'engelsk', de: 'tysk', fr: 'fransk', es: 'spansk' };
  /* Rösten väljs i fokuslägets meny när enheten har flera. Valet sparas i webbläsaren, ett per språk. */
  const ROST = 'begreppad-rost', valdaRoster = () => { try { return JSON.parse(localStorage.getItem(ROST)) || {}; } catch (e) { return {}; } };
  const forSpraket = lang => tal ? tal.getVoices().filter(v => v.lang.slice(0, 2).toLowerCase() === lang) : [];
  const roster = lang => forSpraket(lang).filter(v => v.localService);
  const natroster = lang => lang === 'sv' ? forSpraket(lang).filter(v => !v.localService && /^Microsoft .*Online/.test(v.name)) : [];
  const rostnamn = v => v.name.replace(/^Microsoft | Online.*$| - .*$/g, '');
  /* utanNat = true ger alltid en röst på enheten */
  function rost(lang, utanNat = !navigator.onLine) {
    const r = roster(lang), vald = valdaRoster()[lang];
    return (vald && [...r, ...(utanNat ? [] : natroster(lang))].find(v => v.voiceURI === vald)) || r.find(v => v.lang.replace('_', '-') === LANDET[lang]) || r[0];
  }
  /* Tal och tecken som de sägs på svenska */
  const DELAR = { 2: 'halv', 3: 'tredjedel', 4: 'fjärdedel', 5: 'femtedel', 6: 'sjättedel', 7: 'sjundedel', 8: 'åttondel', 9: 'niondel', 10: 'tiondel', 100: 'hundradel' };
  const uttal = t => t.replace(/(?<![\d/])(\d+)\/(\d+)(?![\d/])/g, (_, a, b) => !DELAR[b] ? a + ' genom ' + b : a === '1' ? 'en ' + DELAR[b] : a + ' ' + (b === '2' ? 'halva' : DELAR[b] + 'ar'))
    .replace(/²/g, ' upphöjt till 2').replace(/³/g, ' upphöjt till 3').replace(/[·×]/g, ' gånger ').replace(/=/g, ' är lika med ').replace(/ \+ /g, ' plus ').replace(/ [-−–] (?=\d|\(|[a-z](?![a-zåäö]))/g, ' minus ').replace(/−(?=\d)/g, 'minus ').replace(/_{2,}/g, ', ').replace(/\s+/g, ' ').trim();
  const PROV = { sv: 'Så här låter jag.', en: 'This is how I sound.', de: 'So klinge ich.', fr: 'Voici ma voix.', es: 'Así sueno yo.' };
  const mening = t => t.charAt(0).toUpperCase() + t.slice(1);
  function rostval(sprak) {
    return sprak.filter(lang => roster(lang).length > 1 || natroster(lang).length).map(lang => {
      const nat = natroster(lang), nu = rost(lang, false), rubrik = mening(SPRAK[lang]) + ' röst';
      const valj = (v, knapp) => {
        try { localStorage.setItem(ROST, JSON.stringify({ ...valdaRoster(), [lang]: v.voiceURI })); } catch (e) { /* privat läge */ }
        knapp.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === knapp));
        tyst(); const u = new SpeechSynthesisUtterance(PROV[lang]); u.voice = v; u.lang = v.lang; tal.speak(u);
      };
      return el('div', { className: 'fc-rostrad' }, el('p', {}, rubrik),
        el('div', { className: 'pt-pillar', role: 'group', 'aria-label': rubrik }, [...roster(lang), ...nat].map(v => el('button', { type: 'button', className: 'pt-pill', 'aria-pressed': v === nu, onclick: e => valj(v, e.currentTarget) }, rostnamn(v)))),
        nat.length ? el('small', {}, nat.map(rostnamn).join(' och ') + ' läser via nätet. Då skickas kortets text till Microsoft.') : null);
    });
  }
  const tyst = () => { if (tal) tal.cancel(); };
  /* Högtalarknappen. delar() ger det som ska läsas: [[kort, 't' eller 'f', text före], ...] */
  function hogtalare(delar, slag = '') {
    if (!tal) return null;
    const b = el('button', { type: 'button', className: 'fc-las ' + slag, title: 'Läs upp (L)', 'aria-label': 'Läs upp', 'aria-pressed': 'false' }), info = el('span', { className: 'fc-las__info', role: 'status', hidden: true });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
    let vakt, omgang = 0;
    const slut = () => { clearInterval(vakt); b.setAttribute('aria-pressed', 'false'); };
    const las = utanNat => {
      const denna = ++omgang, texter = delar().filter(([k, del]) => k[del].trim()).map(([k, del, fore]) => [k[del].trim(), sprakFor(k, del), fore]), saknas = texter.map(x => x[1]).find(l => !rost(l, utanNat));
      info.hidden = !saknas; if (saknas) { tyst(); slut(); info.textContent = 'Det finns ingen ' + SPRAK[saknas] + ' röst på den här enheten. I Windows: Inställningar, Tid och språk, Tal, Lägg till röster.' + (natroster(saknas).length && navigator.onLine ? ' Du kan också välja ' + natroster(saknas).map(rostnamn).join(' eller ') + ' under Inställningar när du övar.' : ''); return; }
      tyst(); if (!texter.length) return;
      /* Svarar inte rösten på nätet läser enhetens egen röst i stället */
      let igang = false; const start = Date.now(), reserv = () => { if (denna === omgang && !utanNat) las(true); };
      const yttra = (t, lang) => { const u = new SpeechSynthesisUtterance(t); u.voice = rost(lang, utanNat); u.lang = u.voice.lang; u.rate = .95;
        if (!u.voice.localService) { u.onstart = () => { igang = true; }; u.onerror = e => { if (!/^(interrupted|canceled)$/.test(e.error)) reserv(); }; }
        tal.speak(u); return u; };
      let sist; for (const [t, lang, fore] of texter) { if (fore && rost('sv', utanNat)) yttra(fore, 'sv'); sist = yttra(lang === 'sv' ? uttal(t) : t, lang); }
      const harNat = texter.some(x => !rost(x[1], utanNat).localService); b.setAttribute('aria-pressed', 'true'); sist.onend = () => { if (denna === omgang) slut(); }; if (sist.voice.localService) sist.onerror = sist.onend;
      clearInterval(vakt); vakt = setInterval(() => { if (!b.isConnected) { tyst(); slut(); } else if (harNat && !igang && Date.now() - start > 4000) reserv(); }, 200);   // tystnar när eleven går vidare
    };
    b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') { omgang++; tyst(); return slut(); } las(!navigator.onLine); };
    tangenter(b, e => { if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !b.hidden) b.click(); });
    const hel = el('span', { className: 'fc-lasare' }, b, info); hel.knapp = b;
    hel.tyst = () => { if (b.getAttribute('aria-pressed') === 'true') { omgang++; tyst(); slut(); } info.hidden = true; }; return hel;
  }
  const upplasFraga = (k, val = []) => hogtalare(() => [[k, fragaSvar(k).q], ...val.map((v, i) => [v.x, v.del, 'ABCD'[i] + '.'])]);

  /* ---------- Vad eleven minns ----------
     Sparas per kort i elevens webbläsare, aldrig någon annanstans. sparas = false när läraren provar.
     Per kort: s = hur många gånger i rad, n = nästa dag kortet ska övas, d = senaste dagen, kan = eleven mindes det senast */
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
        const fore = steg[k.id], s = { s: 0, ...fore }, idag = datum(), forst = s.d !== idag;
        if (!kan) Object.assign(s, { s: 0, n: idag, kan: false });
        else if (forst) Object.assign(s, { n: datum(DAGAR[Math.min(s.s, DAGAR.length - 1)]), s: s.s + 1, kan: true });
        else if (!s.kan) Object.assign(s, { n: datum(1), kan: true });
        s.d = idag; steg[k.id] = s; spara();
        return () => { if (fore) steg[k.id] = fore; else delete steg[k.id]; spara(); };   // ångrar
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
    const [hogOva, nOva] = hog('Öva mer', 'ova'), [hogKan, nKan] = hog('Minns', 'kan');
    const fram = el('span', { className: 'fc-sida' }), bak = el('span', { className: 'fc-sida fc-sida--bak' }), inre = el('span', { className: 'fc-kort__inre' }, fram, bak);
    const stampel = el('span', { className: 'fc-stampel', 'aria-hidden': 'true' }); let grepp = null, drog = false;
    const kortet = el('button', { type: 'button', className: 'fc-kort', onclick: e => { if (!drog) vandKort(e); } }, inre, stampel);
    const lager = el('div', { className: 'fc-lager', 'aria-hidden': 'true' });   // korten som är kvar ligger under
    const visa = knapp('Visa svaret', () => vandKort()), skatta = [knapp('Öva mer', () => svara(false), 'fc-val fc-val--ova'), knapp('Minns', () => svara(true), 'fc-val fc-val--kan')];
    const lasare = hogtalare(() => [[ko[i], synlig()]], 'fc-las--kort'), synlig = () => vand === bakForst ? 't' : 'f';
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
    /* Svep: höger är Minns, vänster är Öva mer. Det gäller först när svaret är visat, innan dess fjädrar kortet tillbaka. */
    kortet.onpointerdown = e => { if (e.isPrimary && !e.button) grepp = { x: e.clientX, y: e.clientY, tid: e.timeStamp, id: e.pointerId, dx: 0 }; };
    kortet.onpointermove = e => {
      if (!grepp || e.pointerId !== grepp.id) return;
      const dx = e.clientX - grepp.x;
      if (!drog) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - grepp.y)) return; drog = true; kortet.setPointerCapture(e.pointerId); kortet.classList.add('fc-dras'); }
      grepp.dx = dx; const x = sedd ? dx : dx * .2;
      kortet.style.transform = `translateX(${x}px) rotate(${x / 28}deg)`;
      if (!sedd) return;
      stampel.textContent = dx > 0 ? 'Minns' : 'Öva mer'; stampel.className = 'fc-stampel fc-stampel--' + (dx > 0 ? 'kan' : 'ova'); stampel.style.opacity = Math.min(1, Math.abs(dx) / grans());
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
    if (lasare) lasare.addEventListener('click', e => { if (e.detail) kortet.focus({ preventScroll: true }); });   // så att mellanslag och pilar fortfarande styr kortet
    const knappar = () => { if (lasare) { lasare.tyst(); lasare.knapp.hidden = !ko[i][synlig()].trim(); } rad.replaceChildren(...(sedd ? skatta : [visa])); tips.textContent = (sedd ? 'Vänster- och högerpil väljer, mellanslag vänder' : 'Mellanslag vänder kortet') + (lasare && !lasare.knapp.hidden ? ', L läser upp' : ''); svep.textContent = sedd ? 'Svep åt höger om du minns, åt vänster för att öva mer' : 'Tryck på kortet för att vända det'; };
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
        el('h2', {}, ova.length ? kan.length + ' av ' + ko.length + ' minns du redan' : ko.length === 1 ? 'Du minns kortet!' : 'Du minns alla ' + ko.length + ' kort!'),
        el('p', {}, ova.length ? 'Ta de andra en gång till innan du slutar. De kommer också tillbaka nästa gång du övar.' : 'De kommer tillbaka om några dagar, så att du minns dem länge.'),
        ova.length ? el('ul', { className: 'fc-kvar' }, ova.map(k => el('li', {}, el('span', {}, iLista(k, 't')), el('span', {}, iLista(k, 'f'))))) : null,
        el('div', { className: 'pt-knapprad' }, igen, klar ? knapp('Klar', klar, igen ? SEK : '') : knapp('En omgång till', () => ovaKort(ruta, kort, m, klar), igen ? SEK : ''))));
      ruta.querySelector('.pt-knapp').focus({ preventScroll: true });
    }
    const sluta = tangenter(kortet, e => {
      if (e.key === 'ArrowLeft') svara(false); else if (e.key === 'ArrowRight') svara(true);
      else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); vandKort(); }
    });
    ruta.replaceChildren(el('div', { className: 'fc-segment', 'aria-hidden': 'true' }, rutor), el('div', { className: 'fc-bord' }, hogOva, el('div', { className: 'fc-hogen' }, lager, kortet, lasare), hogKan), rad, tips, svep,
      el('div', { className: 'fc-mitt' }, knapp('Byt fram- och baksida', () => { sluta(); ovaKort(ruta, kort, m, klar, ko.slice(i), !bakForst); }, DIS + ' pt-knapp--liten')));
    nytt();
  }

  /* ---------- Lär: flerval först, sedan skriva svaret ---------- */
  /* Vilken sida är frågan och vilken är svaret? En fråga ("?" eller "=") svaras med baksidan. För begrepp svarar eleven med det kortare, alltså begreppet.
     Har bara en sida text är den svaret, för en bild går inte att skriva. */
  const fragaSvar = k => {
    const t = k.t.trim(), f = k.f.trim(), [, sida] = (k.sprak || '').split('-');
    if (sida && sida !== 'tf' && k[sida].trim()) return { q: sida === 't' ? 'f' : 't', a: sida };   // glosor: svara alltid på språket
    return !f && t && !/[?=]$/.test(t) || f && t && !/[?=]$/.test(t) && t.length <= f.length ? { q: 'f', a: 't' } : { q: 't', a: 'f' };
  };
  const innehall = (k, del) => k[del].trim() || bild(k, del);
  const arLangt = t => t.trim().split(/\s+/).length > 3;   // längre svar går inte att rätta automatiskt
  const rensa = t => t.toLowerCase().replace(/−/g, '-').replace(/[.!?()"”]+(?=\s|$)|["“”()]/g, '').replace(/\s+/g, ' ').trim();
  /* Rätt svar och upp till tre fel svar. De felaktiga är svaren på andra kort, helst av samma sort (text eller bild), från samma sida av kortet och från samma kortlek. */
  function svarsval(k, kort) {
    const sidan = fragaSvar(k).a, baraBild = !k[sidan].trim(), ratt = innehall(k, sidan), alla = new Map();
    for (const x of blanda(kort)) { const del = fragaSvar(x).a, t = innehall(x, del); if (t !== ratt && rensa(t) !== rensa(ratt) && !alla.has(t)) alla.set(t, { x, del, poang: (!x[del].trim() === baraBild ? 4 : 0) + (del === sidan ? 2 : 0) + (x.lek === k.lek ? 1 : 0) }); }
    return blanda([{ x: k, del: sidan, ratt: true }, ...[...alla.values()].sort((p, q) => q.poang - p.poang).slice(0, 3)]);
  }
  /* Svarsknapparna ser ut som i ADlas: A till D, och färgen fyller knappen när man svarar. vid(val, knapp) anropas vid klick. */
  function svarsknappar(val, vid) {
    const ruta = el('div', { className: 'fc-flerval', role: 'group', 'aria-label': 'Svarsalternativ' });
    val.forEach((v, i) => { v.b = el('button', { type: 'button', className: 'fc-alt', 'data-tecken': 'ABCD'[i], style: '--i:' + i, onclick: () => vid(v) }, el('span', { lang: sprakFor(v.x, v.del) }, v.x[v.del].trim() ? matte(v.x[v.del].trim()) : bildtagg(v.x, v.del, 'fc-bild'))); ruta.append(v.b); });
    tangenter(ruta, e => { const i = 'abcd'.indexOf(e.key.toLowerCase()); if (i >= 0 && e.key.length === 1 && val[i] && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) val[i].b.click(); });
    return ruta;
  }

  /* ---------- Flerval: välj rätt svar av fyra ----------
     Fel ger ett försök till, sedan visas svaret. Ett kort som missas kommer tillbaka i de andra lägena.
     Ett rätt svar räknas inte som Minns, för det är lättare att känna igen ett svar än att minnas det. */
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
      ruta.replaceChildren(el('div', { className: 'fc-segment', 'aria-hidden': 'true' }, rutor), el('section', { className: 'pt-kort' }, upplasFraga(k, val), el('div', { className: 'fc-fraga' }, sida(k, fragaSvar(k).q)), knappar, fb));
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
      const o = ko.shift(), { q, a: sidan } = fragaSvar(o.k), a = innehall(o.k, sidan), baraBild = !o.k[sidan].trim(), svar = el('div', {}), val = o.steg === 1 ? svarsval(o.k, kort) : [], fb = el('div', { className: 'pt-feedback', role: 'status' }), rad = el('div', { className: 'fc-rad' });
      const vidare = () => { const b = knapp('Nästa', nasta); rad.replaceChildren(b); b.focus({ preventScroll: true }); };
      const saga = (ok, ...t) => { fb.className = 'pt-feedback ' + (ok ? 'ar-ratt' : 'ar-fel'); fb.replaceChildren(el('span', {}, ...t)); };
      if (o.steg === 1) {
        let vald = false; const knappar = svarsknappar(val, v => {
          if (vald) return; vald = true; knappar.classList.add('fc-besvarad'); val.find(x => x.ratt).b.classList.add('fc-ratt'); if (!v.ratt) v.b.classList.add('fc-fel');
          saga(!!v.ratt, v.ratt ? 'Rätt!' : 'Inte riktigt. Kortet kommer snart igen.'); resultat(o, !!v.ratt); vidare();
        });
        svar.append(knappar);
      } else if (baraBild || arLangt(a)) {
        const t = el('textarea', { id: 'fc-svar', className: 'fc-falt', rows: 4, placeholder: baraBild ? 'Beskriv bilden med ord' : 'Skriv med egna ord' });
        svar.append(el('label', { className: 'pt-etikett', htmlFor: 'fc-svar' }, 'Ditt svar'), t);
        rad.append(knapp('Jämför med svaret', () => {
          t.readOnly = true; svar.append(el('div', { className: 'fc-facit' }, el('b', {}, 'Svaret på kortet'), el('p', {}, bild(o.k, sidan) ? bildtagg(o.k, sidan, 'fc-bild') : null, matte(o.k[sidan]))));
          const val = ok => { resultat(o, ok); nasta(); }; rad.replaceChildren(knapp('Öva mer', () => val(false), 'fc-val fc-val--ova'), knapp('Minns', () => val(true), 'fc-val fc-val--kan'));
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
      ruta.replaceChildren(segment, el('section', { className: 'pt-kort' }, upplasFraga(o.k, val), el('div', { className: 'fc-fraga' }, sida(o.k, q)), svar, fb), rad);
      const falt = svar.querySelector('input, textarea'); if (falt) falt.focus({ preventScroll: true });
    }
    function slut() {
      ruta.replaceChildren(el('div', { className: 'fc-klart' }, segment, el('h2', {}, 'Klart! ' + antal(valda.length) + ' är genomgångna.'),
        el('p', {}, missade.size ? 'Du missade ' + missade.size + ' på vägen men mindes dem till slut. De kommer tillbaka i morgon.' : 'Du mindes alla på första försöket.'),
        el('div', { className: 'pt-knapprad' }, klar ? knapp('Klar', klar) : null, knapp('En omgång till', () => ovaLar(ruta, kort, m, klar), klar ? SEK : ''))));
    }
    ritaSegment(); nasta();
  }

  /* ---------- Prov: allt rättas i slutet ----------
     Varannan fråga är flerval och varannan ska eleven skriva svaret på. Långa svar och bilder går inte att rätta automatiskt, så de är alltid flerval. */
  function ovaProv(ruta, kort, m, klar) {
    let i = 0, varnad = false;
    const fragor = m.omgang(kort, 10).map((k, n) => {
      const { q, a } = fragaSvar(k), val = svarsval(k, kort), kort1 = k[a].trim() && !arLangt(k[a]);
      return { k, q, a, val: val.length > 1 && (n % 2 === 0 || !kort1) ? val : null, svar: null };
    });
    const besvarad = f => f.val ? !!f.svar : !!(f.svar || '').trim(), rutor = fragor.map((f, n) => el('button', { type: 'button', onclick: () => ga(n) }, el('i')));
    const sista = () => i === fragor.length - 1, tomma = () => fragor.filter(f => !besvarad(f)).length;
    const info = el('p', { className: 'fc-provinfo', role: 'status' });
    function markera() { rutor.forEach((r, n) => { r.firstChild.className = n === i ? 'nu' : besvarad(fragor[n]) ? 'svarad' : ''; r.setAttribute('aria-label', 'Fråga ' + (n + 1) + (besvarad(fragor[n]) ? ', besvarad' : '')); if (n === i) r.setAttribute('aria-current', 'step'); else r.removeAttribute('aria-current'); }); }
    const ga = n => { i = n; varnad = false; rita(); };
    function lamna() {
      const n = tomma(); if (n && !varnad) { varnad = true; info.textContent = (n === 1 ? 'En fråga saknar' : n + ' frågor saknar') + ' svar. Tryck på Rätta provet igen om du ändå är klar.'; return; }
      ratta();
    }
    function rita() {
      const f = fragor[i], svar = el('div', {}); let falt;
      const vidare = () => sista() ? lamna() : ga(i + 1);
      if (f.val) {
        const visa = () => { knappar.classList.toggle('fc-harvalt', !!f.svar); f.val.forEach(v => { v.b.classList.toggle('fc-vald', v === f.svar); v.b.setAttribute('aria-pressed', v === f.svar); }); };
        const knappar = svarsknappar(f.val, v => { f.svar = v; varnad = false; info.textContent = ''; visa(); markera(); }); visa(); svar.append(knappar);
      } else {
        falt = el('input', { id: 'fc-svar', className: 'pt-svar', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, value: f.svar || '', oninput: () => { f.svar = falt.value; varnad = false; info.textContent = ''; markera(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); vidare(); } } });
        svar.append(el('label', { className: 'pt-etikett', htmlFor: 'fc-svar' }, 'Skriv svaret'), el('div', { className: 'fc-skriv' }, falt));
      }
      info.textContent = ''; markera();
      const framat = knapp(sista() ? 'Rätta provet' : 'Nästa', vidare), bakat = knapp('Föregående', () => ga(i - 1), SEK); bakat.disabled = i === 0;
      ruta.replaceChildren(el('div', { className: 'fc-segment fc-segment--prov', role: 'group', 'aria-label': 'Frågor' }, rutor), el('section', { className: 'pt-kort' }, upplasFraga(f.k, f.val || []), el('p', { className: 'fc-provnr' }, 'Fråga ' + (i + 1) + ' av ' + fragor.length), el('div', { className: 'fc-fraga' }, sida(f.k, f.q)), svar), el('div', { className: 'fc-rad' }, bakat, framat), info);
      if (falt) falt.focus({ preventScroll: true });
    }
    function ratta() {
      fragor.forEach(f => {
        f.ratt = f.val ? !!(f.svar && f.svar.ratt) : besvarad(f) && rensa(f.svar) === rensa(f.k[f.a]);
        if (!f.ratt) f.angra = m.skatta(f.k, false); else if (!f.val) m.skatta(f.k, true);   // ett rätt flervalssvar räknas inte som Minns
      });
      resultat(); scrollTo(0, 0);
    }
    function resultat() {
      const n = fragor.filter(f => f.ratt).length;
      const eget = f => !besvarad(f) ? el('em', {}, 'Inget svar') : f.val ? iLista(f.svar.x, f.svar.del) : matte(f.svar.trim());
      ruta.replaceChildren(el('div', { className: 'fc-klart' }, el('div', { className: 'fc-segment', 'aria-hidden': 'true' }, fragor.map(f => el('i', { className: f.ratt ? 'kan' : 'ova' }))),
        el('h2', {}, n === fragor.length ? 'Alla rätt!' : n + ' av ' + fragor.length + ' rätt'), n < fragor.length ? el('p', {}, 'Det du missade kommer tillbaka nästa gång du övar.') : null,
        el('ol', { className: 'fc-facitlista' }, fragor.map(f => el('li', { className: f.ratt ? 'ja' : 'nej' }, el('span', { className: 'fc-provmark', role: 'img', 'aria-label': f.ratt ? 'Rätt' : 'Fel' }, f.ratt ? '✓' : '✕'),
          el('div', {}, el('b', {}, iLista(f.k, f.q)), el('p', {}, el('span', { className: 'pt-muted' }, 'Ditt svar: '), eget(f)), f.ratt ? null : el('p', {}, el('span', { className: 'pt-muted' }, 'Rätt svar: '), iLista(f.k, f.a)),
            !f.ratt && !f.val && besvarad(f) ? knapp('Jag hade rätt', () => { f.angra(); m.skatta(f.k, true); f.ratt = true; resultat(); }, DIS + ' pt-knapp--liten') : null)))),
        el('div', { className: 'pt-knapprad' }, klar ? knapp('Klar', klar) : null, knapp('Ett nytt prov', () => ovaProv(ruta, kort, m, klar), klar ? SEK : ''))));
    }
    rita();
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
  /* Knapparna Kort, Flerval, Lär och Prov. vid('flashcards'), vid('quiz'), vid('lar') eller vid('prov') */
  const satten = vid => el('div', { className: 'fc-satten' }, [
    ['flashcards', 'Kort', 'Tänk efter, vänd och säg om du minns', '<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 7V4h14v13h-4"/>'],
    ['quiz', 'Flerval', 'Välj rätt svar av fyra', '<rect x="4" y="5" width="7" height="6" rx="1.5"/><rect x="13" y="5" width="7" height="6" rx="1.5"/><rect x="4" y="13" width="7" height="6" rx="1.5"/><rect x="13" y="13" width="7" height="6" rx="1.5"/>'],
    ['lar', 'Lär', 'Välj rätt svar, skriv det sedan själv', '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M13 20h7"/>'],
    ['prov', 'Prov', 'Svara på allt, rättningen kommer sist', '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.5 13.5l2.5 2.5 4.5-5"/>']
  ].map(([k, namn, om, ikon]) => { const b = el('button', { type: 'button', className: 'fc-satt', onclick: () => vid(k) }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ikon + '</svg>'; b.append(el('b', {}, namn), el('span', {}, om)); return b; }));
  /* Ett litet kort som leder till en kortlek eller ett område */
  const lekkort = (namn, ak, info, vid, omrade) => el('button', { type: 'button', className: 'fc-lek' + (omrade ? ' fc-lek--omrade' : ''), style: '--farg:' + farg(ak), onclick: vid }, el('b', {}, namn), info.filter(Boolean).map(t => el('span', {}, t)));

  /* ---------- Fokusläge ----------
     Övningen fyller fönstret utan banner och sidfot, som i ADlas. Överst: kryss, lägen och en meny för skärmen.
     lagen är [[nyckel, namn], ...]. stang, byt och extra (knappar i menyn) får utelämnas. */
  const LAGEN = [['flashcards', 'Kort'], ['quiz', 'Flerval'], ['lar', 'Lär'], ['prov', 'Prov']];
  function fokus(app, { titel, lagen = [], vald, byt, stang, extra = [], scen, sprak = ['sv'] }) {
    const html = document.documentElement; html.dataset.fokus = '';
    const ikon = d => { const s = el('span', { style: 'display:contents' }); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; return s; };
    const lamna = () => { if (document.fullscreenElement) document.exitFullscreen(); stang(); };
    const val = (text, attr) => el('button', { type: 'button', className: 'pt-pill', ...attr }, text);
    const hel = document.fullscreenEnabled ? val('Helskärm', { 'aria-pressed': !!document.fullscreenElement, onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else html.requestFullscreen().catch(() => {}); meny.open = false; } }) : null;
    const rostruta = el('div', {}), meny = el('details', { ontoggle: () => { if (meny.open) rostruta.replaceChildren(...rostval(sprak)); },   // rösterna är inte alltid inlästa när sidan ritas
      className: 'fc-meny' }, el('summary', { className: 'fc-rund', title: 'Inställningar' }, el('span', { className: 'pt-dold' }, 'Inställningar'), ikon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>')),
      el('div', { className: 'fc-meny__ruta' }, el('p', {}, titel), el('div', { className: 'pt-pillar' },
        val('Mörkt tema', { 'data-pt-tema': '', 'data-egen-ikon': '', 'aria-pressed': html.dataset.theme === 'dark' }), val('Större text', { 'data-pt-storlek': '', 'data-egen-ikon': '', 'aria-pressed': html.dataset.storlek === 'stor' }), hel, extra), rostruta));
    const rad = el('div', { className: 'fc-fokusrad' }, stang ? el('button', { type: 'button', className: 'fc-rund', title: 'Avsluta', 'aria-label': 'Avsluta', onclick: lamna }, ikon('<path d="M6 6l12 12M18 6L6 18"/>')) : el('span', {}),
      lagen.length > 1 ? el('div', { className: 'fc-lagen', role: 'group', 'aria-label': 'Läge' }, lagen.map(([k, namn]) => el('button', { type: 'button', 'aria-pressed': k === vald, onclick: () => { if (k !== vald) byt(k); } }, namn))) : el('b', {}, titel), meny);
    const utanfor = e => { if (!meny.isConnected) { removeEventListener('click', utanfor); removeEventListener('keydown', utanfor); document.removeEventListener('fullscreenchange', bytt); return; } if (e.type === 'click' ? !meny.contains(e.target) : e.key === 'Escape') meny.open = false; };
    const bytt = () => { if (hel) hel.setAttribute('aria-pressed', !!document.fullscreenElement); };
    addEventListener('click', utanfor); addEventListener('keydown', utanfor); document.addEventListener('fullscreenchange', bytt);
    app.replaceChildren(rad, el('div', { className: 'fc-fokus' }, scen));
    const pa = rad.querySelector('.fc-lagen [aria-pressed="true"]'); if (pa) pa.parentNode.scrollLeft = pa.offsetLeft - pa.parentNode.offsetLeft - 60;   // många lägen får inte plats på mobilen
    return scen;
  }
  const iKorten = kort => [...new Set(['sv', ...kort.map(k => (k.sprak || '').split('-')[0]).filter(Boolean)])];   // språken som läses upp
  const utanFokus = () => { delete document.documentElement.dataset.fokus; };

  /* ---------- Elevens sida: ett område eller en kortlek ----------
     Var eleven är ligger i history.state, så att webbläsarens bakåtknapp fungerar. */
  function elevsida(app, omrade, m, hem) {   // hem är en länk tillbaka, om det finns något att gå tillbaka till
    const lekar = omrade.lekar.map((l, i) => ({ ...l, kort: l.kort.map(k => ({ ...k, lek: i, sprak: l.sprak })) })), alla = lekar.flatMap(l => l.kort), ensam = lekar.length === 1;
    const ga = (lage, ersatt) => { history[ersatt ? 'replaceState' : 'pushState']({ fc: lage }, ''); rita(); scrollTo(0, 0); };
    const info = kort => { const n = m.attRepetera(kort).length; return antal(kort.length) + (n ? ', ' + n + ' att repetera i dag' : ''); };
    const bakat = (t, lage) => el('p', {}, knapp('← ' + t, () => ga(lage), 'fc-bakat'));
    function rita() {
      const { lek, ova } = (history.state && history.state.fc) || {}, l = lekar[ensam ? 0 : lek], kort = l ? l.kort : alla, namn = l ? (ensam ? l.namn || omrade.namn : l.namn) : omrade.namn;
      utanFokus();
      if (ova) { const ruta = fokus(app, { titel: namn, lagen: LAGEN, vald: ova, byt: k => ga({ lek, ova: k }, true), stang: () => ga({ lek }), sprak: iKorten(kort), scen: el('div', { className: 'fc-ovning' }) }); ({ lar: ovaLar, quiz: ovaFlerval, prov: ovaProv }[ova] || ovaKort)(ruta, kort, m, () => ga({ lek })); return; }
      const nolla = knapp('Börja om från början', () => { if (!nolla.dataset.saker) { nolla.dataset.saker = 1; nolla.textContent = 'Tryck igen för att nollställa det du minns'; } else { m.borjaOm(kort); rita(); } }, DIS + ' pt-knapp--liten');
      app.replaceChildren(l && !ensam ? bakat(omrade.namn, {}) : hem ? el('p', {}, hem) : '', huvud(namn, omrade.ak, (l ? '' : lekar.length + ' kortlekar, ') + info(kort), kort),
        l ? '' : el('h3', { className: 'fc-mellan' }, 'Öva blandat från allt'), satten(k => ga({ lek, ova: k })),
        ...(l ? [kortlista(kort, m)] : [el('h3', { className: 'fc-mellan' }, 'Eller ta en kortlek i taget'), el('div', { className: 'fc-lekar' }, lekar.map((x, i) => lekkort(x.namn, omrade.ak, [info(x.kort)], () => ga({ lek: i }))))]),
        kort.some(k => m.kan(k)) ? el('p', { className: 'fc-nolla' }, nolla) : '');
    }
    rita(); return rita;
  }
  const kortlista = (kort, m) => el('section', { className: 'pt-kort fc-alla' }, el('div', { className: 'fc-listhuvud' }, el('h3', {}, 'Alla kort'), el('span', { className: 'pt-muted' }, 'Du minns ' + kort.filter(k => m.kan(k)).length + ' av ' + kort.length)),
    el('ul', {}, kort.map(k => el('li', {}, el('span', { className: 'fc-bock' + (m.kan(k) ? ' ja' : ''), role: 'img', 'aria-label': m.kan(k) ? 'Minns' : 'Inte klar' }, m.kan(k) ? '✓' : ''), el('b', {}, iLista(k, 't')), el('span', {}, iLista(k, 'f'))))));

  return { minne, ovaKort, ovaFlerval, ovaLar, ovaProv, fragaSvar, tavla, fokus, iKorten, utanFokus, LAGEN, elevsida, huvud, satten, lekkort, matte, bild, fylld, iLista, uttal };
})();
