/* Figurer till standardlistorna, ritade som svg så att de är skarpa även på tavlan.
   I listan skrivs { bild: FIGURER.kvadrat } i stället för text.

   Regler: ljus yta och mörka linjer. Rosa bara för det eleven ska titta på.
   Lika långa sidor har lika många streck, räta vinklar en hake och parallella sidor en pil. */
const FIGURER = (() => {
  const LINJE = '#3D3A4B', YTA = '#E5F5F5', ROSA = '#EC6095', n = x => +x.toFixed(1);
  const svg = inre => 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="750" height="550" viewBox="0 0 300 220"><g fill="none" stroke="' + LINJE + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + inre + '</g></svg>');
  const vag = (punkter, slag = '') => '<path d="M' + punkter.map(p => p.map(n).join(' ')).join('L') + '"' + slag + '/>';
  const yta = p => vag([...p, p[0]], ' fill="' + YTA + '"');
  const mot = (a, b, langd) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d * langd, (b[1] - a[1]) / d * langd]; };
  const plus = (p, ...v) => v.reduce((s, x) => [s[0] + x[0], s[1] + x[1]], p);

  /* Streck mitt på en sida, eller en pil när antal är 'pil' */
  function marke(a, b, antal) {
    const mitt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [x, y] = mot(a, b, 1);
    if (antal === 'pil') return vag([plus(mitt, [-x * 6 - y * 7, -y * 6 + x * 7]), plus(mitt, [x * 5, y * 5]), plus(mitt, [-x * 6 + y * 7, -y * 6 - x * 7])]);
    return Array.from({ length: antal }, (_, i) => { const s = (i - (antal - 1) / 2) * 7, m = plus(mitt, [x * s, y * s]); return vag([plus(m, [-y * 8, x * 8]), plus(m, [y * 8, -x * 8])]); }).join('');
  }
  const hake = (h, a, b, s = 16, slag) => { const u = mot(h, a, s), v = mot(h, b, s); return vag([plus(h, u), plus(h, u, v), plus(h, v)], slag); };
  /* p = hörnen, streck = märken per sida, rata = nummer på hörn med rät vinkel */
  const horn = (p, streck = [], rata = []) => svg(yta(p)
    + streck.map((s, i) => s ? marke(p[i], p[(i + 1) % p.length], s) : '').join('') + rata.map(i => hake(p[i], p[(i + 1) % p.length], p[(i + p.length - 1) % p.length])).join(''));
  const regelbunden = (antal, r) => horn(Array.from({ length: antal }, (_, i) => { const v = -Math.PI / 2 + (i + (antal % 2 ? 0 : .5)) * 2 * Math.PI / antal; return [150 + r * Math.cos(v), (antal % 2 ? 118 : 110) + r * Math.sin(v)]; }));

  /* Vinklar i grader, moturs från höger */
  const vid = (h, grader, r) => [h[0] + r * Math.cos(grader * Math.PI / 180), h[1] - r * Math.sin(grader * Math.PI / 180)];
  const bage = (h, fran, till, r) => { const a = vid(h, fran, r), b = vid(h, till, r); return '<path stroke="' + ROSA + '" stroke-width="5" d="M' + a.map(n).join(' ') + 'A' + r + ' ' + r + ' 0 0 0 ' + b.map(n).join(' ') + '"/>'; };
  const punkt = p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + LINJE + '" stroke="none"/>';
  const vinkel = (h, grader, r) => svg(bage(h, 0, grader, r) + vag([vid(h, 0, 130), h, vid(h, grader, 130)]) + punkt(h));
  const M = [150, 110], S = [150, 150];

  return {
    ratvinklig: horn([[60, 185], [240, 185], [60, 45]], [], [0]),
    likbent: horn([[90, 190], [210, 190], [150, 30]], [0, 1, 1]),
    liksidig: horn([[60, 188], [240, 188], [150, 32]], [1, 1, 1]),
    kvadrat: horn([[75, 185], [225, 185], [225, 35], [75, 35]], [1, 1, 1, 1], [0, 1, 2, 3]),
    rektangel: horn([[40, 165], [260, 165], [260, 55], [40, 55]], [1, 2, 1, 2], [0, 1, 2, 3]),
    parallellogram: horn([[30, 165], [210, 165], [270, 55], [90, 55]], [1, 2, 1, 2]),
    romb: horn([[52, 170], [189, 170], [248, 46.4], [111, 46.4]], [1, 1, 1, 1]),
    parallelltrapets: svg(yta([[35, 170], [265, 170], [195, 55], [85, 55]]) + marke([35, 170], [265, 170], 'pil') + marke([85, 55], [195, 55], 'pil')),
    femhorning: regelbunden(5, 95),
    sexhorning: regelbunden(6, 98),
    cirkel: svg('<circle cx="150" cy="110" r="88" fill="' + YTA + '"/>' + punkt(M)),

    spetsig: vinkel([85, 165], 48, 48),
    rat: svg(hake([95, 170], [225, 170], [95, 40], 30, ' stroke="' + ROSA + '" stroke-width="5"') + vag([[230, 170], [95, 170], [95, 35]]) + punkt([95, 170])),
    trubbig: vinkel([135, 160], 128, 40),
    rak: svg(bage(M, 0, 180, 42) + vag([[20, 110], [280, 110]]) + punkt(M)),
    vertikal: svg(bage(M, -25, 25, 48) + bage(M, 155, 205, 48) + vag([vid(M, 25, 125), vid(M, 205, 125)]) + vag([vid(M, -25, 125), vid(M, 155, 125)]) + punkt(M)),
    sido: svg(bage(S, 0, 60, 36) + bage(S, 60, 180, 50) + vag([[20, 150], [280, 150]]) + vag([S, vid(S, 60, 130)]) + punkt(S))
  };
})();
