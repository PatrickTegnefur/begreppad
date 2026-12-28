/* Startsidan: allt som går att plugga på, ett bildkort per arbetsområde eller lista. Följer avsnittet Landningssidor i designguiden, med ADlas som förebild.
   Eleven kommer igång på ett tryck. Läraren går vidare till #listor med "Skapa egna kort". */
/* Funktionerna kommer från js/sidor.js, som anropar skapaStart en gång. */
function skapaStart({ $, app, el, AKT, arKort, anvandbara, ovningarFor, minst }) {
  /* Raden Öva direkt: upp till tio frågor med svar att välja på. Id från listor/standard.js, finns listan inte hoppas den över. */
  const DIREKT = ['geometri-figurer', 'brak-huvud', 'biologi', 'algebra', 'geometri-vinklar'];
  const SENAST = 'begreppad-plugga-senast';
  const ruta = $('start'), stillsam = matchMedia('(prefers-reduced-motion: reduce)');
  const pil = () => { const s = el('span', { style: 'display:contents' }); s.innerHTML = '<svg class="st-pil" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'; return s.firstChild; };
  const lank = (l, k) => '#plugga/' + l.id + (k ? '/' + k : '');
  const namnet = l => l.namn || 'Utan namn', laget = k => k === 'flashcards' ? 'Kort' : AKT[k][0];
  let val = 0, amne = '';   // vald årskurs (0 är alla) och valt ämne ('' är alla)

  /* Listor som hör till ett arbetsområde visas tillsammans som ett kort */
  function innehall() {
    const omraden = Minne.omraden(), iOmrade = new Set(omraden.flatMap(o => o.lekar.map(l => l.id)));
    return [...omraden, ...[...Minne.mina, ...Minne.standard].filter(l => !iOmrade.has(l.id))].filter(l => anvandbara(l).length >= 2);
  }
  const lagenFor = l => (l.lekar ? Object.keys(AKT).filter(arKort) : ovningarFor(anvandbara(l))).filter(k => anvandbara(l, k).length >= minst(k));

  /* Tre fält i skolans färger, med lite olika delning så att korten inte blir likadana */
  function falt(i) {
    const f = [['teal', 'gul', 'rosa'], ['gul', 'rosa'], ['teal', 'gul'], ['rosa', 'gul', 'teal'], ['gul', 'teal'], ['rosa', 'gul']][i % 6], b = 320 / f.length, s = i % 2 ? -26 : 26;
    return `<svg viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true">${f.map((n, j) => `<path fill="var(--${n})" d="M${j ? j * b + s : 0} 0H320V170H${j ? j * b - s : 0}z"/>`).join('')}<path fill="#fff" fill-opacity=".18" d="M0 0H210L0 120z"/><path fill="#fff" fill-opacity=".12" d="M320 40V170H120z"/></svg>`;
  }
  /* Det kort som får stå på bilden: helst en bild, annars den kortaste texten */
  function omslag(kort) {
    const k = kort.find(x => KORT.bild(x, 't')) || [...kort].sort((a, b) => a.t.length - b.t.length)[0], b = KORT.bild(k, 't');
    return el('span', {}, b ? el('img', { src: b, alt: '' }) : el('span', {}, KORT.matte(k.t)));
  }
  function bildkort(l, i, nr, minne) {
    const kort = anvandbara(l), rep = minne.attRepetera(kort).length, bild = el('a', { className: 'st-bild', href: lank(l), tabIndex: -1, 'aria-hidden': 'true' });
    bild.innerHTML = falt(i); bild.append(el('i', {}), omslag(kort));
    return el('article', { className: 'st-lek st-in', style: '--i:' + nr }, bild, el('div', { className: 'st-text' }, el('h4', {}, el('a', { href: lank(l), style: 'color:inherit;text-decoration:none' }, namnet(l))),
      el('p', {}, [l.ak.map(a => 'Åk ' + a).join(', '), l.amne, kort.length + ' kort', !l.lekar && Minne.arEgen(l) && 'din egen'].filter(Boolean).join(' · '), rep ? el('b', {}, ' · ' + rep + ' att repetera i dag') : null),
      el('div', { className: 'st-valen' }, lagenFor(l).map(k => el('a', { href: lank(l, k) }, el('span', { className: 'pt-dold' }, namnet(l) + ': '), laget(k))),
        (() => { const a = el('a', { className: 'st-skriv', href: '#skrivut/' + l.id, title: 'Skriv ut', 'aria-label': 'Skriv ut ' + namnet(l) }); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z"/></svg>'; return a; })())));
  }
  function ritaKort() {
    const allt = innehall(), minne = KORT.minne(true);
    $('st-direktruta').hidden = val !== 0 || !!amne;   // den som filtrerar vill se korten direkt
    const visas = allt.filter(l => (!val || l.ak.includes(val)) && (!amne || l.amne === amne));
    $('st-lekar').replaceChildren(...(visas.length ? visas.map((l, nr) => bildkort(l, allt.indexOf(l), nr, minne)) : [el('p', { className: 'pt-muted' }, 'Det finns inga kortlekar i ' + amne.toLowerCase() + ' för åk ' + val + ' än.')]));
  }
  function ritaDirekt() {
    const alla = [...Minne.standard, ...Minne.mina].filter(l => anvandbara(l).length >= 4), slump = alla[Math.random() * alla.length | 0];
    const rad = (namn, l, tecken) => { const a = el('a', { href: lank(l, 'quiz') }); a.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20"/>' + tecken + '</svg>'; a.append(el('span', {}, namn)); return a; };
    $('st-direkt').replaceChildren(...DIREKT.map(id => alla.find(l => l.id === id)).filter(Boolean).map(l => rad(l.namn, l, '<path d="M16 12.5v15l12-7.5z"/>')),
      rad('Överraska mig', slump, '<path class="st-fraga" d="M15 16a5 5 0 1 1 7 4.6c-1.5.7-2 1.5-2 3.4M20 28.5v.1"/>'));
  }

  /* ---------- Det senaste passet, så att eleven kan fortsätta. Sparas bara i webbläsaren. ---------- */
  const minns = (l, k) => { try { localStorage.setItem(SENAST, JSON.stringify({ id: l.id, k })); } catch (e) { /* privat läge */ } };
  function fortsatt() {
    try { const { id, k } = JSON.parse(localStorage.getItem(SENAST)), l = Minne.hitta(id); return l && lagenFor(l).includes(k) ? el('a', { href: lank(l, k) }, el('span', {}, 'Fortsätt med', el('b', {}, namnet(l) + ', ' + laget(k))), pil()) : null; } catch (e) { return null; }
  }

  /* ---------- Filtren: årskurs och ämne, två likadana rader med knappar ---------- */
  function markera(rad) {
    const v = rad.firstElementChild, b = rad.querySelector('[aria-pressed="true"]'); if (!b) return;
    v.style.setProperty('--x', b.offsetLeft + 'px'); v.style.setProperty('--b', b.offsetWidth + 'px');
  }
  const RADER = [$('st-filter'), $('st-amne')];
  const arFast = () => $('st-filterrad').classList.contains('fast'), tillRubriken = behavior => scrollBy({ top: $('st-valj').getBoundingClientRect().top - 136, behavior });
  let vantar;
  /* hall är åt vilket håll korten glider, 0 när inget ändras */
  function byt(rad, knappen, hall) {
    if (!hall) { if (arFast()) tillRubriken(stillsam.matches ? 'instant' : 'smooth'); return; }
    const fast = arFast(), lekar = $('st-lekar'); lekar.style.setProperty('--hall', hall);
    rad.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === knappen)); markera(rad); lekar.classList.add('ut'); clearTimeout(vantar);
    if (rad.scrollWidth > rad.clientWidth) rad.scrollTo({ left: knappen.offsetLeft - (rad.clientWidth - knappen.offsetWidth) / 2, behavior: stillsam.matches ? 'instant' : 'smooth' });
    vantar = setTimeout(() => { lekar.classList.remove('ut'); lekar.classList.add('byt'); ritaKort(); if (fast) tillRubriken('instant'); }, stillsam.matches ? 0 : 160);
  }
  function ritaFilter() {
    const allt = innehall(), ak = [0, ...[7, 8, 9].filter(a => allt.some(l => l.ak.includes(a)))], amnen = ['', ...[...new Set(allt.map(l => l.amne).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'))];
    if (!ak.includes(val)) val = 0; if (!amnen.includes(amne)) amne = '';
    const fyll = (rad, varden, valt, namn, satt) => {
      rad.replaceChildren(el('span', { className: 'st-val' }), ...varden.map((v, i) => el('button', { type: 'button', 'aria-pressed': v === valt, onclick: e => byt(rad, e.currentTarget, Math.sign(i - varden.indexOf(satt(v)))) }, namn(v))));
      rad.hidden = varden.length < 3; markera(rad);
    };
    /* satt() byter värdet och ger tillbaka det som gällde innan */
    fyll(RADER[0], ak, val, a => a ? 'Åk ' + a : 'Alla', v => { const fore = val; val = v; return fore; });
    fyll(RADER[1], amnen, amne, a => a || 'Alla ämnen', v => { const fore = amne; amne = v; return fore; });
  }

  /* ---------- Den levande figuren: korten breds ut och det främsta vänds. Den stannar sedan, och ett tryck visar nästa kort. ---------- */
  const figur = $('st-figur'); let klockor = [], forra = null, svaret = false;
  const sen = (vad, ms) => klockor.push(setTimeout(() => { if (!ruta.hidden) vad(); }, ms));
  const vand = () => { svaret = true; figur.classList.add('vand'); };
  function nyttKort() {
    const passar = Minne.standard.flatMap(l => l.ord).filter(k => { const { q, a } = KORT.fragaSvar(k); return k !== forra && k[a].trim() && k[a].length <= 16 && k[q].length <= 44 && !KORT.bild(k, a); });
    if (!passar.length) return figur.hidden = true;
    const k = forra = passar[Math.random() * passar.length | 0], { q, a } = KORT.fragaSvar(k), b = KORT.bild(k, q);
    figur.classList.add('st-direkt-vand'); figur.classList.remove('vand'); svaret = false;
    $('st-framsida').replaceChildren(el('span', {}, KORT.matte(k[q])), b ? el('img', { src: b, alt: '' }) : ''); $('st-baksida').replaceChildren(el('span', {}, KORT.matte(k[a])));
    void figur.offsetWidth; figur.classList.remove('st-direkt-vand');
  }
  function spela() {
    klockor.forEach(clearTimeout); klockor = []; figur.hidden = false; figur.classList.remove('ut'); nyttKort();
    if (stillsam.matches) return figur.classList.add('ut');
    sen(() => figur.classList.add('ut'), 250); sen(vand, 2400);
  }
  figur.onclick = () => {
    klockor.forEach(clearTimeout); klockor = []; if (!svaret) return vand();
    if (stillsam.matches) return nyttKort();
    figur.classList.remove('ut'); sen(nyttKort, 300); sen(() => figur.classList.add('ut'), 420);
  };

  const storlek = new ResizeObserver(() => RADER.forEach(markera)); RADER.forEach(r => storlek.observe(r));
  const banner = document.querySelector('.pt-banner'), rullat = () => { banner.classList.toggle('skrollad', scrollY > 2); if (!ruta.hidden) $('st-filterrad').classList.toggle('fast', $('st-filterrad').getBoundingClientRect().top < 59); };
  addEventListener('scroll', rullat, { passive: true });

  return {
    minns,
    /* Visar eller gömmer startsidan. Resten av sidorna ritas i #app. */
    visa(pa) {
      ruta.hidden = !pa; app.hidden = pa; if (pa) document.documentElement.dataset.vy = 'start'; else delete document.documentElement.dataset.vy;
      if (!pa) return;
      $('st-lekar').classList.remove('ut', 'byt'); const f = fortsatt(); $('st-fortsatt').replaceChildren(...(f ? [f] : []));
      ritaFilter(); ritaDirekt(); ritaKort(); spela(); rullat();
    }
  };
}
