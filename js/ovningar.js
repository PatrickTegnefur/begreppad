/* Övningarna. Var och en får en ruta att rita i och en lista med ord: { id, t: begrepp, f: förklaring } */
const OVNINGAR = {};
{
const blanda = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Samma regel överallt: siffror och é följer med, mellanslag och bindestreck tas bort */
const rena = t => t.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const bredd = ruta => ruta.clientWidth - 2 * parseFloat(getComputedStyle(ruta).paddingLeft);

/* ---------- Korsord ---------- */
function byggKorsord(ord) {
  let bast = null;
  for (let v = 0; v < 80; v++) {
    const rut = new Map(), lagda = [], n = (x, y) => x + ',' + y;
    const passar = (s, x, y, h) => {
      const dx = h ? 1 : 0, dy = h ? 0 : 1; let kors = 0;
      if (rut.has(n(x - dx, y - dy)) || rut.has(n(x + dx * s.length, y + dy * s.length))) return -1;
      for (let i = 0; i < s.length; i++) { const cx = x + dx * i, cy = y + dy * i, b = rut.get(n(cx, cy)); if (b) { if (b !== s[i]) return -1; kors++; } else if (rut.has(n(cx + dy, cy + dx)) || rut.has(n(cx - dy, cy - dx))) return -1; }
      return kors;
    };
    const lagg = (o, x, y, h) => { [...o.s].forEach((b, i) => rut.set(n(x + (h ? i : 0), y + (h ? 0 : i)), b)); lagda.push({ ...o, x, y, h }); };
    let ko = blanda(ord); ko.sort((a, b) => b.s.length - a.s.length + (Math.random() - .5) * 6);
    lagg(ko.shift(), 0, 0, true);
    for (let varv = 0; varv < 3 && ko.length; varv++) ko = ko.filter(o => {
      let val = null, xs = [...rut.keys()].map(k => +k.split(',')[0]), ys = [...rut.keys()].map(k => +k.split(',')[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (const [k, b] of rut) { const [gx, gy] = k.split(',').map(Number); [...o.s].forEach((c, i) => { if (c !== b) return; for (const h of [true, false]) { const x = h ? gx - i : gx, y = h ? gy : gy - i, kors = passar(o.s, x, y, h); if (kors < 1) continue;
        const w = Math.max(x1, h ? x + o.s.length - 1 : x) - Math.min(x0, x) + 1, he = Math.max(y1, h ? y : y + o.s.length - 1) - Math.min(y0, y) + 1, p = kors * 12 - w * 1.4 - he + Math.random() * 2; if (!val || p > val.p) val = { x, y, h, p }; } }); }
      if (!val) return true; lagg(o, val.x, val.y, val.h); return false;
    });
    const xs = lagda.flatMap(o => [o.x, o.h ? o.x + o.s.length - 1 : o.x]), ys = lagda.flatMap(o => [o.y, o.h ? o.y : o.y + o.s.length - 1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, p = -ko.length * 1000 - w * h - Math.max(0, w - 13) * 25;
    if (!bast || p > bast.p) bast = { p, w, h, ute: ko, lagda: lagda.map(o => ({ ...o, x: o.x - x0, y: o.y - y0 })) };
  }
  return bast;
}
OVNINGAR.korsord = (ruta, ord, el, knapp) => {
  const k = byggKorsord(ord.map(o => ({ ...o, s: rena(o.t) })).filter(o => o.s.length > 1)), celler = {}, nr = {};
  k.lagda.sort((a, b) => a.y - b.y || a.x - b.x).forEach(o => { const p = o.x + ',' + o.y; nr[p] = nr[p] || Object.keys(nr).length + 1; o.nr = nr[p]; [...o.s].forEach((b, i) => { const q = (o.x + (o.h ? i : 0)) + ',' + (o.y + (o.h ? 0 : i)); (celler[q] = celler[q] || { b, ord: [] }).ord.push([o, i]); }); });
  let nu = null, sist = null;
  const fraga = el('div', { className: 'fraga' }, 'Tryck på en ruta för att se förklaringen här.'), nat = el('div', { className: 'krys' });
  const cell = (o, i) => celler[(o.x + (o.h ? i : 0)) + ',' + (o.y + (o.h ? 0 : i))];
  const visa = (o, i) => { nu = o; Object.values(celler).forEach(c => c.div.classList.toggle('m', c.ord.some(x => x[0] === o))); fraga.textContent = o.nr + (o.h ? ' vågrätt: ' : ' lodrätt: ') + o.f; cell(o, i).inp.focus(); };
  const c = Math.min(38, Math.floor((bredd(ruta) - 4) / k.w)); nat.style.setProperty('--c', c + 'px'); nat.style.gridTemplateColumns = 'repeat(' + k.w + ',' + c + 'px)';
  for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) {
    const q = x + ',' + y, r = celler[q]; if (!r) { nat.append(el('div')); continue; }
    r.inp = el('input', { maxLength: 2, autocomplete: 'off', 'aria-label': 'Rad ' + (y + 1) + ', kolumn ' + (x + 1) });
    r.div = el('div', { className: 'r' }, r.inp, nr[q] ? el('small', {}, nr[q]) : null);
    r.inp.onclick = () => { const byt = sist === r && r.ord.length > 1, v = byt ? r.ord.find(z => z[0] !== nu) : r.ord.find(z => z[0] === nu) || r.ord[0]; sist = r; visa(...v); };
    r.inp.oninput = () => { r.inp.value = r.inp.value.slice(-1).toUpperCase(); r.div.classList.remove('ok', 'fel'); const [o, i] = r.ord.find(z => z[0] === nu) || r.ord[0]; if (r.inp.value && i + 1 < o.s.length) { sist = cell(o, i + 1); visa(o, i + 1); } klart(); };
    r.inp.onkeydown = e => { const [o, i] = r.ord.find(z => z[0] === nu) || r.ord[0]; if (e.key === 'Backspace' && !r.inp.value && i) { e.preventDefault(); visa(o, i - 1); } const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], g = d && celler[(x + d[0]) + ',' + (y + d[1])]; if (g) { e.preventDefault(); sist = g; visa(...(g.ord.find(z => z[0].h === !!d[0]) || g.ord[0])); } };
    nat.append(r.div);
  }
  const alla = Object.values(celler), svar = el('p', { className: 'pt-feedback', role: 'status' });
  const klart = () => { if (alla.every(r => r.inp.value === r.b)) { svar.className = 'pt-feedback ar-ratt'; svar.textContent = 'Klart! Hela korsordet är rätt.'; } };
  const led = h => el('div', {}, el('h4', {}, h ? 'Vågrätt' : 'Lodrätt'), el('ol', {}, k.lagda.filter(o => o.h === h).map(o => el('li', { value: o.nr }, o.f))));
  ruta.replaceChildren(fraga, nat, el('div', { className: 'pt-knapprad' },
    knapp('Rätta', () => { let f = 0; alla.forEach(r => { r.div.classList.toggle('ok', r.inp.value === r.b); const fel = !!r.inp.value && r.inp.value !== r.b; r.div.classList.toggle('fel', fel); f += fel; }); svar.className = 'pt-feedback'; svar.textContent = f ? f + ' bokstäver behöver ändras.' : 'Inga fel än så länge.'; klart(); }),
    knapp('Ledtråd', () => { const r = sist && sist.inp.value !== sist.b ? sist : alla.find(z => z.inp.value !== z.b); if (r) { r.inp.value = r.b; r.div.classList.remove('fel'); r.div.classList.add('ok'); klart(); } }, 'pt-knapp--sekundar')), svar,
    k.ute.length ? el('p', { className: 'liten' }, 'Fick inte plats: ' + k.ute.map(o => o.t).join(', ') + '. Prova en ny variant eller lägg till fler begrepp.') : '', el('div', { className: 'led' }, led(true), led(false)));
};

/* ---------- Ordgömma ---------- */
OVNINGAR.ordgomma = (ruta, ord, el) => {
  const o2 = ord.map(o => ({ ...o, s: rena(o.t) })).sort((a, b) => b.s.length - a.s.length), RIKT = [[1, 0], [0, 1], [1, 1]];
  let N = Math.max(o2[0].s.length, Math.ceil(Math.sqrt(o2.reduce((s, o) => s + o.s.length, 0) * 1.7))), g;
  for (let forsok = 0; ; forsok++) {
    if (forsok && forsok % 30 === 0) N++;
    g = Array.from({ length: N }, () => Array(N).fill(''));
    if (o2.every(o => { for (let t = 0; t < 200; t++) { const [dx, dy] = RIKT[Math.random() * 3 | 0], x = Math.random() * (N - dx * (o.s.length - 1)) | 0, y = Math.random() * (N - dy * (o.s.length - 1)) | 0; if (N < o.s.length) return false; if ([...o.s].every((b, i) => !g[y + dy * i][x + dx * i] || g[y + dy * i][x + dx * i] === b)) { [...o.s].forEach((b, i) => g[y + dy * i][x + dx * i] = b); return true; } } return false; })) break;
  }
  const c = Math.min(42, Math.floor(bredd(ruta) / N)), nat = el('div', { className: 'gom' }), rutor = [], klara = new Set();
  nat.style.setProperty('--c', c + 'px'); nat.style.gridTemplateColumns = 'repeat(' + N + ',' + c + 'px)';
  g.forEach((r, y) => r.forEach((b, x) => { const s = el('span', {}, b || 'AAEEINRSTLDOKMGÅÄÖ'[Math.random() * 18 | 0]); rutor.push(s); nat.append(s); }));
  const rubrik = el('h4', { style: 'margin-top:20px' }), chips = o2.map(o => el('span', { className: 'pt-badge' }, o.t));
  const rakna = () => rubrik.textContent = klara.size === o2.length ? 'Klart! Du hittade alla ord.' : 'Hittade ' + klara.size + ' av ' + o2.length; rakna();
  let fran = null, linje = [];
  const plats = e => { const r = nat.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / c), y = Math.floor((e.clientY - r.top) / c); return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null; };
  const dra = p => { const dx = p[0] - fran[0], dy = p[1] - fran[1], v = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, sx = Math.round(Math.cos(v)), sy = Math.round(Math.sin(v)), n = Math.max(Math.abs(dx), Math.abs(dy)); linje.forEach(i => rutor[i].classList.remove('v')); linje = []; for (let i = 0; i <= n; i++) { const x = fran[0] + sx * i, y = fran[1] + sy * i; if (x < 0 || y < 0 || x >= N || y >= N) break; linje.push(y * N + x); } linje.forEach(i => rutor[i].classList.add('v')); };
  nat.onpointerdown = e => { fran = plats(e); if (fran) { nat.setPointerCapture(e.pointerId); dra(fran); } };
  nat.onpointermove = e => { const p = fran && plats(e); if (p) dra(p); };
  nat.onpointerup = nat.onpointercancel = () => { if (!fran) return; const s = linje.map(i => rutor[i].textContent).join(''), bak = [...s].reverse().join(''), i = o2.findIndex((o, j) => !klara.has(j) && (o.s === s || o.s === bak)); linje.forEach(j => { rutor[j].classList.remove('v'); if (i >= 0) rutor[j].classList.add('h'); }); if (i >= 0) { klara.add(i); chips[i].classList.add('klar'); rakna(); } fran = null; linje = []; };
  ruta.replaceChildren(nat, rubrik, el('p', { className: 'liten' }, 'Dra över bokstäverna. Orden ligger åt höger, nedåt eller snett nedåt.'), el('div', { className: 'ordlista' }, chips));
};

/* ---------- Flashcards med självskattning ---------- */
OVNINGAR.flashcards = (ruta, ord, el, knapp) => {
  const skatt = {}, NAMN = ['Kan inte', 'Osäker', 'Kan']; let ko = blanda(ord), i = 0, vand = false, forst = 'f';
  const rita = () => {
    const lage = el('div', { className: 'lage' }, [2, 1, 0].map(n => el('span', { className: 's' + n }, NAMN[n] + ': ' + ord.filter(o => skatt[o.id] === n).length)));
    if (i >= ko.length) {
      const kvar = ord.filter(o => skatt[o.id] !== 2);
      ruta.replaceChildren(lage, el('h3', {}, kvar.length ? 'Bra jobbat! Några kort är värda en gång till.' : 'Du kan alla begrepp!'), el('p', {}, kvar.map(o => o.t).join(', ')), el('div', { className: 'pt-knapprad' }, kvar.length ? knapp('Öva på de ' + kvar.length + ' kvar', () => { ko = blanda(kvar); i = 0; vand = false; rita(); }) : null, knapp('Alla kort igen', () => { ko = blanda(ord); i = 0; vand = false; rita(); }, 'pt-knapp--sekundar'))); return;
    }
    const o = ko[i], sida = (forst === 'f') !== vand ? 'f' : 't';
    ruta.replaceChildren(lage, el('p', { className: 'liten' }, 'Kort ' + (i + 1) + ' av ' + ko.length),
      el('button', { className: 'kortet' + (sida === 't' ? ' begrepp' : ''), type: 'button', onclick: () => { vand = !vand; rita(); ruta.querySelector('.kortet').focus(); } }, sida === 't' ? el('b', {}, o.t) : el('span', {}, o.f), el('small', {}, vand ? 'Hur gick det?' : 'Tänk efter och tryck för att vända')),
      vand ? el('div', { className: 'skatta' }, NAMN.map((n, s) => el('button', { className: 's' + s, type: 'button', onclick: () => { skatt[o.id] = s; i++; vand = false; rita(); } }, n))) : el('div', { className: 'pt-knapprad' }, knapp(forst === 'f' ? 'Visa begreppet först' : 'Visa förklaringen först', () => { forst = forst === 'f' ? 't' : 'f'; rita(); }, 'pt-knapp--diskret pt-knapp--liten')));
  };
  rita();
};

/* ---------- Quiz ---------- */
OVNINGAR.quiz = (ruta, ord, el, knapp) => {
  const ko = blanda(ord), missar = []; let i = 0;
  const rita = () => {
    if (i >= ko.length) return ruta.replaceChildren(el('h3', {}, 'Klart! ' + (ko.length - missar.length) + ' av ' + ko.length + ' rätt'), missar.length ? el('p', {}, 'Öva mer på: ' + missar.map(o => o.t).join(', ')) : '', knapp('Ny omgång', () => OVNINGAR.quiz(ruta, ord, el, knapp)));
    const o = ko[i], svar = el('p', { className: 'pt-feedback', role: 'status' }), rad = el('div', { className: 'pt-knapprad' });
    const val = blanda([o, ...blanda(ord.filter(x => x !== o)).slice(0, 3)]).map(x => el('button', { type: 'button', onclick: () => { if (rad.firstChild) return; const ratt = x === o; val.forEach((b, j) => { if (b.textContent === o.t) b.className = 'ok'; }); if (!ratt) { val.find(b => b.textContent === x.t).className = 'fel'; missar.push(o); } svar.className = 'pt-feedback ' + (ratt ? 'ar-ratt' : 'ar-fel'); svar.textContent = ratt ? 'Rätt!' : 'Rätt svar är ' + o.t + '.'; rad.append(knapp(i + 1 < ko.length ? 'Nästa fråga' : 'Se resultat', () => { i++; rita(); })); rad.firstChild.focus(); } }, x.t));
    ruta.replaceChildren(el('p', { className: 'liten' }, 'Fråga ' + (i + 1) + ' av ' + ko.length), el('p', { className: 'stor' }, o.f), el('div', { className: 'svar' }, val), svar, rad);
  };
  rita();
};

/* ---------- Bokstavsmix ---------- */
OVNINGAR.bokstavsmix = (ruta, ord, el, knapp) => {
  const ko = blanda(ord); let i = 0;
  const rita = () => {
    const o = ko[i % ko.length], s = rena(o.t); let mix = s; for (let n = 0; n < 20 && mix === s; n++) mix = blanda([...s]).join('');
    const falt = el('input', { className: 'falt', autocomplete: 'off', 'aria-label': 'Skriv ordet', placeholder: 'Skriv ordet' }), svar = el('p', { className: 'pt-feedback', role: 'status' });
    const nasta = () => { i++; rita(); };
    const kolla = () => { if (!falt.value.trim()) return; const r = rena(falt.value) === s; svar.className = 'pt-feedback ' + (r ? 'ar-ratt' : 'ar-fel'); svar.textContent = r ? 'Rätt!' : 'Inte riktigt, prova igen.'; };
    falt.onkeydown = e => { if (e.key === 'Enter') kolla(); };
    ruta.replaceChildren(el('p', { className: 'liten' }, 'Ord ' + (i % ko.length + 1) + ' av ' + ko.length), el('p', { className: 'stor' }, o.f), el('div', { className: 'brickor' }, [...mix].map(b => el('span', {}, b))), falt, svar, el('div', { className: 'pt-knapprad' }, knapp('Rätta', kolla), knapp('Nästa ord', nasta, 'pt-knapp--sekundar'), knapp('Ledtråd', () => { svar.className = 'pt-feedback'; svar.textContent = 'Ordet börjar på ' + s[0] + '.'; }, 'pt-knapp--diskret')));
  };
  rita();
};

/* ---------- Memory ---------- */
OVNINGAR.memory = (ruta, ord, el) => {
  const par = blanda(ord).slice(0, 6), kort = blanda(par.flatMap(o => [{ o, t: true }, { o, t: false }])), rubrik = el('p', { className: 'liten', role: 'status' }); let uppe = [], drag = 0, klara = 0;
  const text = () => rubrik.textContent = klara === par.length ? 'Klart! Alla par på ' + drag + ' drag.' : 'Par: ' + klara + ' av ' + par.length + '. Drag: ' + drag + '.'; text();
  kort.forEach((k, n) => { k.b = el('button', { type: 'button', 'aria-label': 'Kort ' + (n + 1) + ', nedvänt', onclick: () => { if (k.klar || uppe.includes(k) || uppe.length === 2) return; visa(k, true); uppe.push(k); if (uppe.length < 2) return; drag++; const [a, b] = uppe; if (a.o === b.o) { a.klar = b.klar = true; a.b.classList.add('ok'); b.b.classList.add('ok'); klara++; uppe = []; } else setTimeout(() => { visa(a, false); visa(b, false); uppe = []; }, 1500); text(); } }); });
  const visa = (k, pa) => { k.b.textContent = pa ? (k.t ? k.o.t : k.o.f) : ''; k.b.className = pa ? 'upp' + (k.t ? ' t' : '') : ''; if (pa) k.b.removeAttribute('aria-label'); else k.b.setAttribute('aria-label', 'Nedvänt kort'); };
  ruta.replaceChildren(rubrik, el('div', { className: 'mem' }, kort.map(k => k.b)));
};
}
