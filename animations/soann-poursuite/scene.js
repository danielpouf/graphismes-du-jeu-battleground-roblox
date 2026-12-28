// Soann, la poursuite : moteur pixel art 320x180 sans dépendance.
// SOANN.render(t) dessine l'image du temps t (secondes) ; SOANN.audio(rate) fabrique la bande-son.
// Utilisé tel quel par index.html (navigateur) et render.mjs (Node).
(function (G) {
  const W = 320, H = 180, DUR = 30, GY = 152; // GY : hauteur du sol
  const SCENES = [
    [0, 'Vrrooouumm !'], [4.5, 'Boum'], [8, 'Jamais !'],
    [12.6, 'Les gars'], [15.5, 'Pin-pon'], [21, 'Gozilla'],
  ];

  // ---------- Couleurs (ABGR, prêtes pour ImageData) ----------
  const C = h => (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  const K = {};
  Object.entries({
    ink: '#1b1a4b', navy: '#2b2f8f', blue: '#4657c9', sky: '#a9dcf5', white: '#ffffff', paper: '#fff6e0',
    org: '#ff8a24', orgD: '#d95f16', orgL: '#ffb45a', red: '#e2303c', redD: '#a81f3a', yel: '#ffd23e', yelD: '#e09a22', yelL: '#fff0a0',
    skin: '#f5bd8c', skinD: '#cf8a62', jean: '#5a6fb0', jeanD: '#3d4a86', shoe: '#33294a',
    g1: '#d9d4dc', g2: '#a7a2b4', g3: '#716c86', g4: '#484462', road: '#5c587a', roadD: '#4d4969', roadL: '#6d6989',
    grass: '#6fb04a', grassD: '#4a8a43', leaf: '#3d8a4c', leafD: '#2a6647', leafL: '#79bb52', trunk: '#7a4a3a',
    cop: '#2f4f9e', copD: '#213673', tank: '#7c8a4a', tankD: '#566336', tankL: '#a3ae66',
    kai: '#2f8a68', kaiD: '#1e5f57', kaiL: '#58b573', belly: '#d3d98c', bellyD: '#a3ad68', cyan: '#5ff0ff', mouth: '#5a1238', tongue: '#d6485f',
  }).forEach(([k, v]) => K[k] = C(v));

  // ---------- Rastériseur ----------
  const buf = (w, h) => ({ w, h, d: new Uint32Array(w * h) });
  const screen = buf(W, H), layer = buf(W, H);
  let T = screen, M = [1, 0, 0, 1, 0, 0], only = 0, box = [0, 0, 0, 0]; // box : zone touchée du calque
  const { floor, ceil, min, max, abs, sin, cos, PI, hypot, round } = Math;
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const mix = (a, b, k) => a + (b - a) * k;
  const out = k => 1 - (1 - k) ** 3, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
  const rnd = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

  function at(x, y, fn, sx = 1, sy = 1, rot = 0) {
    const o = M, c = cos(rot), s = sin(rot), a = c * sx, b = s * sx, e = -s * sy, f = c * sy;
    M = [o[0] * a + o[2] * b, o[1] * a + o[3] * b, o[0] * e + o[2] * f, o[1] * e + o[3] * f, o[0] * x + o[2] * y + o[4], o[1] * x + o[3] * y + o[5]];
    fn(); M = o;
  }
  const pt = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  function abso(fn) { const o = M; M = [1, 0, 0, 1, 0, 0]; fn(); M = o; }
  function shape(x0, y0, x1, y1, test, c) {
    const p = [pt(x0, y0), pt(x1, y0), pt(x0, y1), pt(x1, y1)], X = p.map(q => q[0]), Y = p.map(q => q[1]);
    const ax = max(0, floor(min(...X))), bx = min(T.w - 1, ceil(max(...X))), ay = max(0, floor(min(...Y))), by = min(T.h - 1, ceil(max(...Y)));
    const D = M[0] * M[3] - M[1] * M[2]; if (!D) return;
    if (T === layer) box = [min(box[0], ax), min(box[1], ay), max(box[2], bx), max(box[3], by)];
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
      const i = y * T.w + x;
      if (only && T.d[i] !== only) continue;
      const u = x + .5 - M[4], v = y + .5 - M[5];
      if (test((M[3] * u - M[2] * v) / D, (M[0] * v - M[1] * u) / D)) T.d[i] = c;
    }
  }
  const R = (x, y, w, h, c) => shape(x, y, x + w, y + h, (u, v) => u >= x && u < x + w && v >= y && v < y + h, c);
  const E = (x, y, rx, ry, c) => shape(x - rx, y - ry, x + rx, y + ry, (u, v) => ((u - x) / rx) ** 2 + ((v - y) / ry) ** 2 <= 1, c);
  function Q(p, c) { // polygone [x,y,x,y...]
    let a = 1e9, b = 1e9, e = -1e9, f = -1e9; const n = p.length;
    for (let i = 0; i < n; i += 2) { a = min(a, p[i]); e = max(e, p[i]); b = min(b, p[i + 1]); f = max(f, p[i + 1]); }
    shape(a, b, e, f, (u, v) => {
      let r = false;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2)
        if ((p[i + 1] > v) !== (p[j + 1] > v) && u < (p[j] - p[i]) * (v - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r;
      return r;
    }, c);
  }
  function L(x0, y0, x1, y1, th, c) { // trait épais arrondi
    const r = th / 2, dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
    shape(min(x0, x1) - r, min(y0, y1) - r, max(x0, x1) + r, max(y0, y1) + r, (u, v) => {
      const k = cl(((u - x0) * dx + (v - y0) * dy) / l); return hypot(u - x0 - k * dx, v - y0 - k * dy) <= r;
    }, c);
  }
  const shade = (c, fn) => { only = c; fn(); only = 0; };
  // Dessine un sprite dans un calque puis le pose avec un contour d'encre
  function spr(fn, line = K.ink, thick = 1) {
    for (let y = max(0, box[1]); y <= box[3]; y++) layer.d.fill(0, y * W + max(0, box[0]), y * W + box[2] + 1);
    box = [W, H, -1, -1]; const o = T; T = layer; fn(); T = o;
    const s = layer.d, d = o.d, x1 = min(W - 1, box[2] + thick), y1 = min(H - 1, box[3] + thick);
    for (let y = max(0, box[1] - thick); y <= y1; y++) for (let x = max(0, box[0] - thick); x <= x1; x++) {
      const i = y * W + x;
      if (s[i]) { d[i] = s[i]; continue; }
      if (!line) continue;
      let hit = (x && s[i - 1]) || (x < W - 1 && s[i + 1]) || (y && s[i - W]) || (y < H - 1 && s[i + W]);
      if (!hit && thick > 1) for (let a = -thick; a <= thick && !hit; a++) for (let b = -thick; b <= thick; b++)
        if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && s[i + a + b * W]) { hit = 1; break; }
      if (hit) d[i] = line;
    }
  }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function sky(b, cols, h) {
    for (let y = 0; y < h; y++) for (let x = 0; x < b.w; x++) {
      const v = y / h * (cols.length - 1), i = floor(v);
      b.d[y * b.w + x] = cols[min(cols.length - 1, i + (v - i > (BAY[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 0))];
    }
  }

  // ---------- Lettres ----------
  const F = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111', E: '11111100001000011110100001000011111',
    G: '01111100001000010111100011000101111', H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111', J: '00111000100001000010000101001001100',
    L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110',
    P: '11110100011000111110100001000010000', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
    U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
    '!': '00100001000010000100001000000000100', "'": '00100001000100000000000000000000000', ' ': '0'.repeat(35),
  };
  const ACC = { 'É': ['E', [3, -2, 2, -1]], 'Â': ['A', [2, -3, 1, -2, 3, -2]] };
  const S5 = { S: ['111', '100', '111', '001', '111'], O: ['111', '101', '101', '101', '111'], A: ['010', '101', '111', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'], C: ['111', '100', '100', '100', '111'], T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], R: ['110', '101', '110', '101', '101'], P: ['111', '101', '111', '100', '100'], L: ['100', '100', '100', '100', '111'], I: ['1', '1', '1', '1', '1'], 3: ['111', '001', '111', '001', '111'], 0: ['111', '101', '101', '101', '111'] };
  function glyph(ch, x, y, s, c) {
    let m; if (ACC[ch]) [ch, m] = ACC[ch];
    const g = F[ch]; if (!g) return;
    for (let i = 0; i < 35; i++) if (g[i] === '1') R(x + i % 5 * s, y + floor(i / 5) * s, s, s, c);
    if (m) for (let i = 0; i < m.length; i += 2) R(x + m[i] * s, y + m[i + 1] * s, s, s, c);
  }
  const text = (str, x, y, s, c) => [...str].forEach((ch, i) => glyph(ch, x + i * 6 * s, y, s, c));
  function tiny(str, x, y, c, up) { // petite police ; up : écrit de bas en haut, comme sur le dessin
    let k = 0;
    for (const ch of str) {
      const g = S5[ch];
      g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') up ? R(x + j, y - k - i, 1, 1, c) : R(x + k + i, y + j, 1, 1, c); }));
      k += g[0].length + 1;
    }
  }
  // Onomatopée : lettres bulles blanches qui apparaissent une par une
  function boomText(str, x, y, s, t0, t, col = K.white, step = .09, dy = 0) {
    [...str].forEach((ch, i) => {
      const k = seg(t, t0 + i * step, t0 + i * step + .2); if (!k) return;
      const z = back(k), j = round(sin(t * 22 + i * 2) * 1.2), w = 5 * s;
      spr(() => {
        at(x + i * (w + s * 1.2) + w / 2, y + i * dy + 3.5 * s + j, () => { glyph(ch, -w / 2, -3.5 * s, s, col); }, z, z, (rnd(i + 3) - .5) * .22);
      }, K.navy, 2);
    });
  }
  function bubble(lines, x, y, tx, ty, k) {
    if (k <= 0) return;
    const w = max(...lines.map(l => l.length)) * 12 + 12, h = lines.length * 19 + 13;
    x = round(cl(x, 4, W - w - 4)); y = round(y);
    const z = back(k);
    spr(() => at(x + w / 2, y + h / 2, () => {
      const a = -w / 2, b = -h / 2;
      R(a + 4, b, w - 8, h, K.white); R(a, b + 4, w, h - 8, K.white); R(a + 1, b + 1.5, w - 2, h - 3, K.white);
      const bx = cl(tx - x - w / 2, a + 14, -a - 14); Q([bx - 6, -b - 2, bx + 6, -b - 2, tx - x - w / 2, ty - y - h / 2], K.white);
    }, z, z));
    if (k >= 1) lines.forEach((l, i) => text(l, x + round((w - l.length * 12 + 2) / 2), y + 9 + i * 19, 2, K.navy));
  }
  function caption(str, k) {
    if (k <= 0) return;
    const w = str.length * 6 + 9, x = round(mix(-w - 6, 5, out(k)));
    spr(() => R(x, 5, w, 14, K.yel)); shade(K.yel, () => R(x, 17, w, 2, K.yelD)); text(str, x + 5, 8, 1, K.ink);
  }

  // ---------- Décor de rue (bandes qui défilent) ----------
  const BW = 480;
  const skyA = buf(W, H), hills = buf(BW, H), town = buf(BW, H), skyB = buf(W, H);
  const draw = (b, fn) => { const o = T; T = b; fn(); T = o; };
  function wrap(fn) { for (const o of [-BW, 0, BW]) at(o, 0, fn); }
  sky(skyA, ['#4a8fd0', '#74b6e2', '#a8d8ea', '#ffe6b8', '#ffc58a', '#ffa978'].map(C), 126);
  draw(skyA, () => { E(62, 84, 17, 17, C('#ffe9a6')); E(62, 84, 13, 13, C('#fffbe0')); });
  draw(hills, () => wrap(() => {
    const a = C('#a99bc9'), b = C('#8f86bd'), c = C('#7fa58c'), d = C('#6b9180');
    E(70, 140, 90, 52, a); E(230, 145, 110, 68, a); E(400, 140, 100, 47, a);
    shade(a, () => { E(110, 160, 95, 56, b); E(270, 166, 112, 74, b); E(430, 158, 95, 50, b); });
    E(0, 148, 90, 36, c); E(160, 150, 100, 34, c); E(330, 148, 110, 38, c); E(480, 148, 90, 36, c);
    shade(c, () => { E(20, 162, 96, 38, d); E(180, 164, 104, 36, d); E(350, 164, 112, 40, d); E(500, 162, 96, 38, d); });
  }));
  function tree(x, s) {
    R(x - 2, 112, 4, 24, K.trunk); E(x, 106, 13 * s, 14 * s, K.leafD); E(x - 2, 103, 11 * s, 11 * s, K.leaf); E(x - 5, 98, 5 * s, 4 * s, K.leafL);
  }
  function house(x, w, h, wall, side, roof, roofD, n) {
    const b = 136, y = b - h;
    R(x, y, w, h, wall); R(x + w - 5, y, 5, h, side); R(x, b - 3, w, 3, side);
    Q([x - 4, y + 1, x + 7, y - 15, x + w - 7, y - 15, x + w + 4, y + 1], roof);
    shade(roof, () => { for (let i = 3; i < 16; i += 4) R(x - 4, y - i, w + 8, 1, roofD); });
    R(x - 4, y, w + 8, 2, roofD); R(x + w - 18, y - 20, 6, 9, side); R(x + w - 19, y - 21, 8, 2, roofD);
    const door = n % 2 ? x + 6 : x + w - 19;
    R(door, b - 19, 11, 19, K.ink); R(door + 1, b - 18, 9, 18, n % 2 ? K.redD : K.jean); R(door + 7, b - 9, 1, 2, K.yel);
    for (let i = 0; i < n; i++) for (let j = 0; j < (h > 40 ? 2 : 1); j++) {
      const wx = x + 6 + i * (w - 20) / max(1, n - 1), wy = y + 6 + j * 19;
      if (wy > b - 32 && abs(wx - door) < 13) continue;
      R(wx - 3, wy, 15, 10, roofD); R(wx, wy, 9, 10, K.ink); R(wx + 1, wy + 1, 7, 8, C('#8fc9e8')); R(wx + 1, wy + 1, 3, 3, K.white); R(wx + 4, wy, 1, 10, K.paper);
    }
  }
  draw(town, () => {
    wrap(() => {
      tree(8, 1); tree(92, .8);
      house(20, 62, 34, C('#fbe3bd'), C('#dcae8c'), C('#d9614a'), C('#a8433f'), 3);
      house(104, 54, 48, C('#f3b7a0'), C('#cc8478'), C('#7c6ea8'), C('#59508a'), 2);
      tree(172, 1.05);
      house(188, 70, 33, C('#cfe3d6'), C('#98b8b0'), C('#d98a3f'), C('#aa6236'), 3);
      tree(276, .9); tree(296, 1.1);
      house(316, 58, 46, C('#fff0cf'), C('#d9b795'), C('#c9504a'), C('#963a43'), 3);
      tree(388, .85);
      house(402, 60, 34, C('#bcd3ee'), C('#8aa4cc'), C('#8b5a4c'), C('#664040'), 3);
    });
    for (let x = 0; x < BW; x++) { // haie, trottoir, bordure
      const h = 127 + round(sin(x * PI / 6) * 1.2 + sin(x * PI / 16));
      R(x, h, 1, 11, K.leaf); R(x, h, 1, 2, K.leafL); R(x, 134, 1, 4, K.leafD);
    }
    R(0, 138, BW, 5, C('#d8c8c4')); R(0, 143, BW, 2, C('#a596ab')); for (let x = 0; x < BW; x += 20) R(x, 138, 1, 5, C('#b7a6b2'));
    R(0, 145, BW, 35, K.road); R(0, 145, BW, 2, K.roadD);
    for (let i = 0; i < 170; i++) R(floor(rnd(i) * BW), 148 + floor(rnd(i + 500) * 31), 1 + floor(rnd(i + 9) * 3), 1, i % 2 ? K.roadD : K.roadL);
    for (let x = 0; x < BW; x += 48) { R(x + 6, 167, 26, 3, K.paper); R(x + 6, 170, 26, 1, K.g2); }
  });
  const mod = (a, n) => ((a % n) + n) % n;
  function strip(b, sc) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = b.d[y * BW + mod(x + sc, BW)]; if (v) T.d[y * W + x] = v; } }
  function cloud(x, y, s) { const a = K.paper, b = C('#f7cfb8'); E(x, y, 16 * s, 5 * s, b); E(x - 6 * s, y - 3 * s, 8 * s, 6 * s, a); E(x + 5 * s, y - 4 * s, 9 * s, 7 * s, a); E(x, y - 1, 15 * s, 4 * s, a); }
  function street(cam, t) {
    T.d.set(skyA.d);
    cloud(mod(210 - cam * .05 + t * 2, 380) - 30, 40, 1.1); cloud(mod(330 - cam * .05 + t * 1.4, 380) - 30, 62, .8); cloud(mod(110 - cam * .05 + t * 1.7, 380) - 30, 27, .9);
    strip(hills, floor(cam * .25)); strip(town, floor(cam));
  }

  // ---------- Effets ----------
  const puff = (x, y, r, a = K.paper, b = K.g1) => { if (r < .6) return; E(x, y, r, r, b); if (r > 1.6) E(x - r * .2, y - r * .25, r * .75, r * .72, a); };
  // Poussière : xOf(temps) donne la position monde de l'émetteur
  function dust(t, t0, t1, xOf, y, cam, rate = 16, dir = 0, big = 7) {
    spr(() => {
      for (let i = floor((t - .75) * rate); i <= t * rate; i++) {
        const b = i / rate; if (b < t0 || b > t1 || b > t) continue;
        const a = (t - b) / .75; if (a > 1) continue;
        puff(xOf(b) - cam + dir * a * 16 + (rnd(i) - .5) * 6, y - a * 12 * rnd(i + 7) - 2, big * sin(PI * min(1, a * .85 + .15)) * (.6 + .5 * rnd(i + 2)));
      }
    }, C('#8d87ab'));
  }
  function speed(x, y0, y1, dir, t, n = 8) {
    for (let i = 0; i < n; i++) { const f = floor(t * 14), l = 18 + rnd(i + f * 3) * 42; R(dir > 0 ? x : x - l, floor(mix(y0, y1, (i + rnd(f + i)) / n)), floor(l), 1, i % 3 ? K.white : K.sky); }
  }
  function sweat(x, y, t, dir) {
    spr(() => { for (let i = 0; i < 3; i++) { const a = mod(t * 2.2 + i / 3, 1); E(x + dir * (6 + a * 14), y - 8 * sin(a * PI) - i * 4 + a * 6, 1.6, 2, K.sky); } });
  }
  function sign(x, y, rot) { // disque du panneau 30
    at(x, y, () => { E(0, 0, 14, 14, K.red); E(0, 0, 10, 10, K.white); shade(K.red, () => { }); }, 1, 1, rot);
    at(x, y, () => { const d = (g, ox) => g.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') R(ox + i * 2, -5 + j * 2, 2, 2, K.ink); })); d(S5[3], -7); d(S5[0], 1); }, 1, 1, rot);
  }
  function post(x, bent, wob = 0) {
    spr(() => {
      if (!bent) { R(x - 2, 88, 4, 62, K.g2); R(x + 1, 88, 1, 62, K.g3); sign(x, 80, 0); return; }
      pole(x, 150, wob); sign(x - 42, 100 + wob, -PI / 2);
    });
  }
  function pole(x, y, wob) {
    let px = x, py = y;
    for (let i = 1; i <= 12; i++) { const k = i / 12, u = 1 - k, qx = u * u * x + 2 * u * k * (x - 2) + k * k * (x - 34), qy = u * u * y + 2 * u * k * (y - 52) + k * k * (y - 50 + wob); L(px, py, qx, qy, 4, K.g2); px = qx; py = qy; }
  }

  // ---------- Personnages (de profil, regard à droite ; sx=-1 pour la gauche) ----------
  function leg(ph, hx, hy, c, shoe) {
    const a = sin(ph) * .95 + .1, k = .25 + 1.35 * max(0, cos(ph)), kx = hx + sin(a) * 13, ky = hy + cos(a) * 13, b = a - k, fx = kx + sin(b) * 12, fy = ky + cos(b) * 12;
    L(hx, hy, kx, ky, 7, c); L(kx, ky, fx, fy, 6, c); at(fx, fy, () => { E(2, 2, 6, 3.2, shoe); R(-4, 3.4, 12, 1.4, K.white); }, 1, 1, -b * .7);
  }
  function arm(ph, sx, sy, sleeve, c, mid) {
    const a = sin(ph) * 1.05, ex = sx + sin(a) * 9, ey = sy + cos(a) * 9, b = a + 1.5, hx = ex + sin(b) * 9, hy = ey + cos(b) * 9;
    if (mid) { L(sx, sy, ex, ey, 6.4, sleeve); mid(); }
    L(ex, ey, hx, hy, 4.4, c); if (!mid) L(sx, sy, ex, ey, 6.4, sleeve); E(hx, hy, 3.4, 3.4, c);
  }
  function helmet(x, y, r = 11) {
    E(x, y, r, r, K.navy); shade(K.navy, () => { E(x - r * .15, y - r * .5, r * .6, r * .32, K.blue); });
    Q([x + r * .05, y - r * .3, x + r * 1.05, y - r * .35, x + r * 1.05, y + r * .32, x + r * .2, y + r * .38], K.sky);
    R(x + r * .45, y - r * .2, r * .3, 2, K.white); L(x - r * .5, y + r * .72, x + r * .7, y + r * .72, 2, K.ink);
  }
  function soannRun(x, t, dir) {
    const ph = t * 15, bob = -abs(cos(ph)) * 4;
    spr(() => at(round(x), GY + round(bob), () => {
      arm(ph, 0, -46, K.orgD, K.skinD); leg(ph + PI, 0, -25, K.jeanD, K.shoe); leg(ph, 0, -25, K.jean, K.shoe);
      Q([-7, -51, 7, -51, 8, -44, 7, -24, -7, -24, -8, -44], K.org); shade(K.org, () => { R(-8, -52, 3, 28, K.orgD); });
      const [px, py] = pt(0, -26);
      arm(ph + PI, 0, -46, K.org, K.skin, () => abso(() => tiny('SOANN', round(px) - 2, round(py), K.ink, 1))); helmet(2, -62);
    }, dir, 1));
  }
  function cap(hx, hy) { // tête du policier : gros nez, moustache, casquette
    E(hx, hy, 9, 9.5, K.skin); shade(K.skin, () => R(hx - 10, hy - 10, 5, 22, K.skinD));
    E(hx + 9, hy + 1, 4, 3, K.skin); Q([hx + 2, hy + 4, hx + 11, hy + 4, hx + 12, hy + 7, hx + 1, hy + 7], K.trunk);
    R(hx + 4, hy - 3, 2, 3, K.ink); L(hx + 2, hy - 5, hx + 8, hy - 4, 1.4, K.trunk); E(hx - 3, hy + 1, 2, 3, K.skinD);
    Q([hx - 10, hy - 5, hx - 11, hy - 14, hx + 4, hy - 17, hx + 10, hy - 11, hx + 9, hy - 5], K.cop); shade(K.cop, () => R(hx - 12, hy - 8, 24, 3, K.white));
    Q([hx + 4, hy - 6, hx + 15, hy - 4, hx + 14, hy - 2, hx + 4, hy - 3], K.ink); R(hx + 4, hy - 14, 3, 4, K.yel);
  }
  function copBody() {
    Q([-8, -50, 8, -50, 10, -40, 9, -23, -8, -23, -9, -40], K.cop); shade(K.cop, () => R(-10, -52, 4, 30, K.copD));
    R(-9, -27, 18, 3, K.ink); R(3, -27, 4, 3, K.yel); R(3, -45, 4, 5, K.yel);
  }
  function copStand(x, t, say, pull) {
    const j = say ? round(sin(t * 20)) : 0;
    spr(() => at(round(x), GY, () => {
      R(-6, -25, 6, 22, K.copD); R(1, -25, 6, 22, K.cop); E(-1, -2, 6, 3, K.ink); E(6, -2, 6, 3, K.ink); copBody();
      L(0, -45, 9, -38 + j, 6, K.cop); L(9, -38 + j, 19 - pull, -34, 5, K.cop); E(20 - pull, -34, 4, 4, K.skin); cap(1, -58 + j);
      if (say && j > 0) R(5, -50 + j, 5, 3, K.mouth);
    }, -1, 1, -pull * .02));
  }
  function copRun(x, t) {
    const ph = t * 15, bob = -abs(cos(ph)) * 4, w = sin(ph) * .06;
    spr(() => at(round(x), GY + round(bob), () => {
      leg(ph + PI, 0, -25, K.copD, K.ink); leg(ph, 0, -25, K.cop, K.ink); copBody(); cap(1, -58);
      at(0, -78, () => { // panneau tordu brandi au-dessus de la tête
        let p = [-24, 10]; for (const q of [[-20, 3], [-10, -1], [4, -2], [22, -2]]) { L(...p, ...q, 4, K.g2); p = q; }
        Q([-26, 9, -20, 9, -22, 17, -25, 13, -29, 17], K.g3);
      }, 1, 1, w);
      L(-3, -46, -9, -62, 5.5, K.copD); L(-9, -62, -8, -77, 5, K.copD); E(-8, -78, 3.6, 3.6, K.skin);
      L(4, -46, 13, -61, 5.5, K.cop); L(13, -61, 12, -78, 5, K.cop); E(12, -79, 3.6, 3.6, K.skin);
      const [sx, sy] = pt(34, -80); abso(() => sign(round(sx), round(sy + sin(ph) * 2), -PI / 2));
    }, -1, 1));
  }

  // ---------- Véhicules ----------
  function wheel(x, y, r, a, c = K.g1) { E(x, y, r, r, K.ink); E(x, y, r * .82, r * .82, K.g4); E(x, y, r * .55, r * .55, c); for (let i = 0; i < 4; i++) E(x + cos(a + i * PI / 2) * r * .32, y + sin(a + i * PI / 2) * r * .32, 1, 1, K.ink); }
  function scooter(x, t, rot) {
    const j = round(sin(t * 40) * .7);
    spr(() => at(round(x), GY + j, () => {
      wheel(0, -8, 9, t * 30); wheel(64, -8, 9, t * 30);
      L(52, -42, 64, -9, 4, K.g2); L(-12, -12, -3, -12, 5, K.g3); // fourche, pot
      Q([-12, -20, -6, -31, 30, -31, 34, -16, 34, -9, 10, -9, 8, -15, -4, -18], K.yel); R(28, -13, 24, 5, K.yelD);
      Q([42, -44, 49, -44, 60, -14, 50, -9, 47, -14], K.yel); shade(K.yel, () => { Q([-12, -18, 34, -13, 34, -8, -12, -8], K.yelD); L(43, -43, 50, -14, 2, K.yelL); });
      E(58, -24, 6, 5, K.yelD); Q([50, -24, 58, -31, 69, -20, 66, -17], K.yel);
      Q([-9, -35, 26, -35, 28, -30, -8, -30], K.ink); E(55, -36, 4, 4, K.yelL); L(46, -46, 53, -50, 3, K.g4); R(-14, -26, 4, 4, K.red);
      L(12, -36, 35, -34, 9, K.jean); L(35, -34, 34, -17, 7, K.jean); E(37, -14, 7, 3.4, K.shoe);
      Q([0, -38, 3, -46, 23, -63, 34, -58, 33, -48, 16, -33], K.org); shade(K.org, () => { Q([0, -36, 34, -47, 34, -30, 0, -30], K.orgD); });
      L(28, -54, 38, -44, 6.5, K.org);
      [...'SOANN'].forEach((ch, i) => { const [px, py] = pt(5 + i * 4.9, -43 - i * 2.4); abso(() => tiny(ch, round(px), round(py), K.ink)); });
      L(38, -44, 48, -47, 5, K.skin); E(49, -47, 3.5, 3.5, K.ink); helmet(40, -70, 12);
      const [bx, by] = pt(0, -26); abso(() => tiny('SCOOTER', round(bx), round(by), K.ink));
    }, 1, 1, rot));
  }
  const blink = t => floor(t * 7) % 2;
  function glow(x, y, r, c) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = hypot(i, j) / r, X = round(x + i), Y = round(y + j); if (q < 1 && X >= 0 && X < W && Y >= 0 && Y < H && (1 - q) * 12 > BAY[(Y & 3) * 4 + (X & 3)] + 1) T.d[Y * W + X] = c; } }
  function carSide(x, t) {
    const j = round(sin(t * 26)), on = blink(t); if (on) glow(x + 40, 107 + j, 17, K.sky);
    spr(() => at(round(x), GY + 8, () => {
      at(0, j, () => {
        R(33, -53, 14, 4, on ? K.cyan : K.navy); R(35, -56, 10, 4, on ? K.white : K.blue); R(31, -49, 18, 2, K.g3);
        Q([18, -30, 29, -47, 60, -47, 72, -30], K.white); Q([23, -31, 31, -44, 43, -44, 43, -31], C('#8fc9e8')); Q([46, -44, 58, -44, 66, -31, 46, -31], C('#8fc9e8'));
        L(28, -33, 34, -42, 1.6, K.white); L(51, -33, 56, -42, 1.6, K.white); E(35, -35, 3.5, 4, K.skin); E(35, -39, 4.5, 2.5, K.cop);
        Q([0, -26, 6, -31, 82, -31, 88, -26, 88, -9, 0, -9], K.white); shade(K.white, () => { R(0, -14, 90, 6, K.g1); R(0, -26, 90, 12, K.cop); R(0, -28, 90, 1, K.red); });
        E(3, -24, 3, 3, K.yelL); R(85, -25, 3, 5, K.red); R(-2, -13, 8, 4, K.g3); R(82, -13, 8, 4, K.g3); R(44, -31, 1, 20, K.g3); text('POLICE', 27, -24, 1, K.white);
      });
      wheel(18, -8, 9, -t * 25); wheel(70, -8, 9, -t * 25);
    }));
  }
  function tankSide(x, t) {
    const j = round(sin(t * 18) * .8);
    spr(() => at(round(x), GY - 2, () => {
      at(0, j, () => {
        R(-30, -52, 44, 5, K.tank); R(-30, -48, 44, 1, K.tankD); R(-36, -54, 9, 9, K.tankD); R(-34, -52, 2, 5, K.ink);
        Q([8, -39, 14, -58, 24, -62, 54, -62, 64, -50, 62, -39], K.tank); shade(K.tank, () => { Q([8, -46, 64, -46, 64, -38, 8, -38], K.tankD); R(16, -62, 34, 3, K.tankL); });
        R(28, -66, 14, 4, K.tankD); L(58, -60, 64, -82, 1.4, K.g3);
        Q([-8, -30, 6, -40, 84, -40, 92, -30, 90, -20, -4, -20], K.tank); shade(K.tank, () => { Q([0, -36, 88, -38, 88, -40, 4, -40], K.tankL); R(-8, -25, 100, 6, K.tankD); });
        E(42, -51, 6, 6, K.red); E(42, -51, 4, 4, K.white); E(42, -51, 2, 2, K.cop);
      });
      Q([-8, -20, -2, -25, 86, -25, 94, -19, 86, -2, 2, -2], K.g4);
      for (let i = 0; i < 6; i++) { const x = 8 + i * 15; E(x, -11, 7, 7, K.ink); E(x, -11, 5.6, 5.6, K.tankD); E(x, -11, 4, 4, K.tankL); E(x, -11, 1.5, 1.5, K.ink); }
      for (let i = 0; i < 15; i++) R(mod(i * 6 - t * 60, 90), -3, 3, 2, K.g2);
    }));
  }
  function heliSide(x, y, t) {
    spr(() => at(round(x), round(y + sin(t * 4) * 3), () => {
      Q([30, -4, 76, -7, 78, -3, 32, 8], K.cop); Q([70, -6, 75, -19, 82, -19, 79, -3], K.navy); R(-2, -21, 4, 8, K.g3);
      E(4, 0, 32, 15, K.cop); shade(K.cop, () => { R(-30, 3, 70, 4, K.white); R(-30, 7, 70, 10, K.copD); });
      Q([-26, 1, -23, -7, -12, -13, -5, -13, -5, 1], K.sky); R(0, -9, 10, 9, K.sky); L(-21, -1, -13, -10, 1.6, K.white);
      R(-8, 14, 2, 7, K.g3); R(16, 14, 2, 7, K.g3); L(-22, 21, 30, 21, 2.4, K.g2);
    }, 1, 1, -.07));
    const b = round(y + sin(t * 4) * 3) - 21, w = abs(cos(t * 34)) * 26 + 24;
    R(round(x - w), b, round(w * 2), 2, K.g1); R(round(x - w * .6), b, round(w * 1.2), 1, K.white);
    const a = t * 40, tx = round(x + 77), ty = b + 5; L(tx - cos(a) * 9, ty - sin(a) * 9, tx + cos(a) * 9, ty + sin(a) * 9, 1.6, K.g1);
  }

  // ---------- Scène finale (vue de face) ----------
  sky(skyB, ['#241a52', '#4c2470', '#8e2f70', '#d2464f', '#ff8238', '#ffc65c'].map(C), 112);
  draw(skyB, () => {
    E(160, 96, 62, 58, C('#ffd76e')); E(160, 96, 54, 50, C('#fff0a6'));
    const c = C('#5a2560'), d = C('#7d2f63'); let x = 0, i = 0;
    while (x < W) { const w = 9 + floor(rnd(i) * 14), h = 16 + floor(rnd(i + 40) * 26); R(x, 100 - h, w, h + 25, i % 2 ? c : d); for (let k = 0; k < 6; k++) if (rnd(i * 9 + k) > .4) R(x + 2 + (k % 2) * 4, 104 - h + floor(k / 2) * 6, 2, 3, K.yel); x += w; i++; }
  });
  const crest = x => 95 + (x - 160) ** 2 * .0009;
  function hillRoad(t) {
    const g = [C('#5d6b3a'), C('#525f38')], r = [K.road, C('#565272')];
    for (let x = 0; x < W; x++) for (let y = floor(crest(x)); y < H; y++) {
      if (y < 0) continue;
      const v = (y - crest(x) + 7) / 90, z = 1 / v, b = mod(z * 2.2 + t * 3.4, 2) < 1 ? 0 : 1, hw = mix(62, 172, cl(v)), dx = (x - 160) / hw;
      let c = g[b];
      if (abs(dx) < 1) { c = r[b]; if (abs(dx) > .95) c = K.paper; else if (abs(abs(dx) - .36) < .02 && b) c = K.paper; }
      T.d[y * W + x] = y - crest(x) < 1.2 ? K.ink : c;
    }
  }
  function kaiju(x, y, t, roar) {
    const s = sin(t * 5), hot = roar > .1 || floor(t * 6) % 5 === 0;
    if (roar > .1) glow(x, y - 62, 84, C('#ffb04a'));
    spr(() => at(round(x), round(y), () => {
      const p = hot ? K.cyan : C('#3f8fb0'); // plaques dorsales
      for (const f of [-1, 1]) at(0, 0, () => { Q([14, -92, 34, -100, 26, -78], p); Q([22, -78, 48, -84, 34, -60], p); Q([32, -62, 58, -62, 42, -42], p); }, f, 1);
      Q([-19, -80, 19, -80, 26, -62, 46, -48, 50, -20, 44, 14, -44, 14, -50, -20, -46, -48, -26, -62], K.kai);
      shade(K.kai, () => { Q([20, -80, 60, -60, 60, 14, 30, 14, 36, -40], K.kaiD); Q([-60, 14, -34, 14, -40, -36, -60, -40], K.kaiD); E(-24, -50, 12, 4, K.kaiL); });
      E(0, -8, 29, 40, K.belly); shade(K.belly, () => { for (let i = 0; i < 5; i++) L(-22, -34 + i * 13, 0, -30 + i * 13, 1.6, K.bellyD), L(0, -30 + i * 13, 22, -34 + i * 13, 1.6, K.bellyD); R(15, -50, 20, 90, K.bellyD); });
      for (const f of [-1, 1]) at(0, 0, () => { // bras et griffes
        const q = s * f * 5; L(43, -42, 53, -18 + q, 17, f > 0 ? K.kaiD : K.kai); L(53, -18 + q, 40, 2 + q, 13, f > 0 ? K.kaiD : K.kai);
        for (let i = 0; i < 3; i++) Q([33 + i * 5, 5 + q, 37 + i * 5, 5 + q, 33 + i * 5, 14 + q], K.paper);
        E(50, -30, 3, 2, K.kaiL); E(45, -20 + q, 2, 2, K.kaiL);
      }, f, 1);
      at(0, round(s * 1.5 - roar * 4), () => { // tête, trois pointes, grand sourire
        Q([-13, -104, -9, -121, -4, -106], p); Q([-5, -106, 0, -127, 5, -106], p); Q([4, -106, 9, -121, 13, -104], p);
        E(0, -86, 26, 23, K.kai); Q([-25, -82, 25, -82, 20, -60 + roar * 7, 9, -53 + roar * 10, -9, -53 + roar * 10, -20, -60 + roar * 7], K.kai);
        shade(K.kai, () => { E(17, -72, 13, 40, K.kaiD); }); shade(K.kai, () => { E(-7, -101, 12, 4, K.kaiL); });
        const m = roar * 11; Q([-20, -78, -10, -73, 10, -73, 20, -78, 16, -66 + m, 7, -60 + m, -7, -60 + m, -16, -66 + m], K.mouth);
        shade(K.mouth, () => {
          E(0, -58 + m, 9, 5, K.tongue);
          for (let i = -4; i < 4; i++) { Q([i * 5, -79, i * 5 + 5, -79, i * 5 + 2.5, -68 + abs(i + .5) * -.8], K.white); Q([i * 4.4, -57 + m, i * 4.4 + 4.4, -57 + m, i * 4.4 + 2.2, -66 + m - abs(i + .5) * .9], K.white); }
        });
        R(-5, -82, 2, 2, K.ink); R(3, -82, 2, 2, K.ink);
        for (const f of [-1, 1]) at(0, 0, () => { Q([5, -88, 18, -97, 18, -86, 7, -85], K.yelL); R(9, -91, 4, 5, K.red); R(10, -90, 2, 4, K.ink); L(3, -89, 19, -99, 2.6, K.ink); }, f, 1);
      });
    }));
  }
  function carFront(x, w, h, c, d, t, i, tag) {
    const y = crest(x) + 3 + round(sin(t * 24 + i * 2)), on = (floor(t * 7) + i) % 2, k = w / 2;
    if (on) glow(x, y - h - 4, 15, K.cyan);
    spr(() => at(round(x), round(y), () => {
      R(-k + 2, -6, 9, 7, K.ink); R(k - 11, -6, 9, 7, K.ink);
      R(-10, -h - 5, 10, 5, on ? K.cyan : K.navy); R(0, -h - 5, 10, 5, on ? K.navy : K.cyan);
      Q([-k + 5, -h * .5, -k + 9, -h, k - 9, -h, k - 5, -h * .5], c); Q([-k + 9, -h * .55, -k + 12, -h + 3, k - 12, -h + 3, k - 9, -h * .55], C('#8fc9e8')); L(-k + 14, -h * .6, -k + 19, -h + 4, 2, K.white);
      R(-k - 3, -h * .62, 5, 5, d); R(k - 2, -h * .62, 5, 5, d);
      Q([-k, -h * .4, -k + 4, -h * .53, k - 4, -h * .53, k, -h * .4, k, -4, -k, -4], c); R(-k, -8, w, 4, d);
      R(-8, -h * .42, 16, h * .26, K.ink); for (let q = -6; q < 8; q += 4) R(q, -h * .42 + 1, 2, h * .26 - 2, K.g1);
      E(-k + 6, -h * .33, 4, 3, K.yelL); E(k - 6, -h * .33, 4, 3, K.yelL); if (tag) R(-7, -7, 14, 3, K.white);
    }));
  }
  function tankFront(x, t) {
    const y = crest(x) + 2 + round(sin(t * 17));
    spr(() => at(round(x), y, () => {
      E(0, -28, 21, 18, K.tank); shade(K.tank, () => { E(9, -20, 17, 18, K.tankD); E(-7, -41, 9, 3, K.tankL); });
      R(-26, -25, 52, 14, K.tank); shade(K.tank, () => R(-26, -25, 52, 3, K.tankL)); R(-29, -20, 12, 21, K.g4); R(17, -20, 12, 21, K.g4);
      for (let i = 0; i < 4; i++) { const q = -19 + mod(i * 5 + t * 30, 20); R(-29, q, 12, 2, K.g2); R(17, q, 12, 2, K.g2); }
      R(-10, -36, 20, 12, K.tankD); E(0, -30, 5, 5, K.tankL); E(0, -30, 3, 3, K.ink);
    }));
  }
  function heliFront(x, y, t) {
    spr(() => at(round(x), round(y), () => { R(-2, -22, 4, 8, K.g3); E(0, 0, 17, 15, K.cop); shade(K.cop, () => R(-18, 7, 36, 9, K.copD)); Q([-13, -7, 13, -7, 11, 3, -11, 3], K.sky); L(-8, 1, -3, -6, 2, K.white); L(-10, 13, -15, 21, 2, K.g3); L(10, 13, 15, 21, 2, K.g3); R(-19, 20, 8, 2, K.g2); R(11, 20, 8, 2, K.g2); E(0, 10, 3, 2.4, K.yelL); }, 1, 1, sin(t * 2) * .1));
    const w = round(abs(cos(t * 34)) * 18 + 22); R(round(x - w), round(y - 23), w * 2, 2, K.g1);
  }
  function soannFront(x, y, t) {
    const s = sin(t * 13), b = -abs(s) * 5;
    E(x, y + 1, 24, 3, K.roadD);
    spr(() => at(round(x), round(y + b), () => {
      for (const f of [-1, 1]) { // jambes : une levée vers nous, l'autre derrière
        const up = cl(.5 + s * f * .8), kx = f * (9 + up * 2), ky = mix(-20, -27, up);
        if (up > .5) { L(f * 7, -31, kx, ky, 13, K.jean); L(kx, ky, kx, ky + 11, 10, K.jean); E(kx, ky + 15, 8, 7, K.shoe); E(kx, ky + 15, 5.5, 4.6, K.g3); R(kx - 4, ky + 14, 8, 1, K.shoe); }
        else { L(f * 7, -31, f * 8, -14, 11, K.jeanD); L(f * 8, -14, f * 7, -5, 9, K.jeanD); E(f * 8, -2 - b * .6, 8, 4, K.shoe); }
      }
      for (const f of [-1, 1]) if (s * f > 0) { L(f * 15, -59, f * 24, -48, 8, K.orgD); L(f * 24, -48, f * 22, -37, 7, K.skinD); E(f * 22, -35, 5, 5, K.skinD); }
      Q([-16, -65, 16, -65, 18, -57, 13, -28, -13, -28, -18, -57], K.org); shade(K.org, () => { Q([8, -66, 20, -66, 20, -28, 9, -28], K.orgD); R(-14, -58, 2, 20, K.orgL); });
      at(-3, -31, () => text('SOANN', 0, 0, 1, K.ink), 1, 1, -PI / 2);
      for (const f of [-1, 1]) if (s * f <= 0) { L(f * 16, -59, f * 26, -51, 9, K.org); L(f * 26, -51, f * 20, -62, 8, K.skin); E(f * 19, -65, 6.4, 6, K.skin); for (let i = 0; i < 3; i++) R(f * 19 - 4, -68 + i * 3, 7, 1, K.skinD); }
      E(0, -80, 19, 18, K.navy); shade(K.navy, () => { E(-7, -92, 9, 4, K.blue); R(12, -100, 10, 40, K.ink); });
      Q([-18, -85, 18, -85, 17, -73, -17, -73], K.sky); Q([-12, -74, -5, -84, 0, -84, -7, -74], K.white); R(8, -84, 8, 10, C('#7fb9dc'));
      R(-9, -68, 18, 2, K.ink);
    }));
    spr(() => { for (let i = 0; i < 4; i++) { const a = mod(t * 1.8 + i * .27, 1), f = i % 2 ? 1 : -1; E(x + f * (12 + a * 20 + i * 2), y - 94 - sin(a * PI) * 14 + a * 8, 2, 2.8, K.sky); } });
  }

  // ---------- Déroulé ----------
  const cam1 = t => t < 4 ? -130 * (4 - t) ** 1.5 : 0;
  const cam5 = t => t < 15.8 ? 0 : -(t < 17 ? 70 * (t - 15.8) ** 2 : 100.8 + 168 * (t - 17));
  const scootX = t => t < .7 ? mix(-90, 78, out(t / .7)) : t < 3.3 ? 78 + sin(t * 3) * 6 : mix(78 + sin(9.9) * 6, 218, seg(t, 3.3, 4.5) ** 2);
  const runX = t => 292 - 74 * (t - 7.9);
  const copX = t => mix(300, 82, seg(t, 15.4, 17.2) ** 1.3) + (t > 17.2 ? sin((t - 17.2) * 2) * 5 : 0);

  function sceneStreet(t) {
    const cam = t < 5 ? cam1(t) : cam5(t);
    street(cam, t);
    if (t < 4.5) {
      const x = scootX(t);
      boomText('VRROOUUMM!', 20, 27, 4, .7, t);
      post(280 - cam, false);
      speed(x - 22, 92, 142, -1, t, 11);
      dust(t, 0, 4.5, b => scootX(b) + cam1(b) - 10, GY, cam, 22, -1, 8);
      scooter(x, t, -.09 - .05 * sin(t * 7) - seg(t, 3.3, 4) * .06);
      caption('LE MATIN', seg(t, .1, .5) * (1 - seg(t, 3.9, 4.3)));
      return;
    }
    if (t < 15.4) post(280, true, t < 7 ? sin(t * 30) * 8 * (1 - seg(t, 4.5, 6.6)) : t > 14.6 ? sin(t * 45) * 2 : 0);
    if (t < 8.6) blast(t - 4.5, t);
    if (t > 7.9 && t < 13) {
      const x = runX(t);
      speed(x + 12, 96, 140, 1, t, 9); dust(t, 7.9, 13, runX, GY, 0, 14, 1, 7);
      soannRun(x, t, -1); sweat(x + 6, 90, t, 1);
      bubble(["VOUS M'AUREZ", 'JAMAIS !'], x + 8, 18, x + 10, 84, seg(t, 8.5, 8.75) * (1 - seg(t, 12, 12.15)));
    }
    if (t > 12.6 && t < 15.4) {
      const x = mix(345, 303, out(seg(t, 12.6, 13.1)));
      copStand(x, t, t > 13.2 && t < 14.6, seg(t, 14.6, 15.4) * 5);
      bubble(['CHAPPÉ LE', 'LES GARS'], 200, 14, 296, 82, seg(t, 13.1, 13.35) * (1 - seg(t, 14.7, 14.85)));
    }
    if (t >= 15.4) {
      const x = copX(t), a = out(seg(t, 17.4, 19)), z = 1 - seg(t, 20.5, 21);
      if (t < 16.2) spr(() => { const a = (t - 15.4) / .8; for (let i = 0; i < 9; i++) E(280 - cam + (rnd(i) - .5) * 60 * a, 150 - sin(a * PI) * 30 * rnd(i + 4), 2.5, 2.5, K.trunk); });
      heliSide(mix(420, 236, out(seg(t, 17.9, 19.4))), 40, t);
      tankSide(mix(400, 226, out(seg(t, 18, 19.6))), t);
      if (t > 17) speed(x + 14, 92, 142, 1, t, 9);
      dust(t, 15.4, 21, b => copX(b) + cam5(b) + 6, GY, cam, 16, 1, 6);
      carSide(mix(350, 146, a) + sin(t * 2.3) * 4, t);
      copRun(x, t); sweat(x + 4, 92, t, 1);
      bubble(['LÂCHEZ', 'GOZILLA !'], 5, 5, x - 6, 66, seg(t, 17.3, 17.55));
      if (t > 18.6) { const p = floor((t - 18.6) / .5) % 2; boomText('PIN', 134, 12, 3, 18.6, t, p ? K.white : K.cyan, .05); if (t > 19.1) boomText('PON', 146, 42, 3, 19.1, t, p ? K.cyan : K.white, .05); }
    }
    if (t > 4.6 && t < 8) caption('EN TCHOULAY', seg(t, 4.8, 5.2) * (1 - seg(t, 7.4, 7.8)));
  }

  function blast(a, t) {
    const X = 276, Y = 112;
    if (a < .55) spr(() => { const r = 20 + out(a / .55) * 75, p = []; for (let i = 0; i < 26; i++) { const q = i / 26 * PI * 2, k = r * (i % 2 ? .55 : 1) * (.8 + .4 * rnd(i + floor(t * 12))); p.push(X + cos(q) * k, Y + sin(q) * k); } Q(p, K.org); at(X, Y, () => Q(p.map((v, i) => v - (i % 2 ? Y : X)), K.yelL), .66, .66); }, K.redD);
    const cs = a < .35 ? [K.yelL, K.yel] : a < .7 ? [K.yel, K.org] : a < 1.1 ? [K.orgL, K.redD] : [K.paper, K.g2];
    spr(() => {
      for (let i = 0; i < 22; i++) {
        const q = rnd(i) * PI * 2, d = (12 + rnd(i + 30) * 42) * out(cl(a / .8)), life = 1.9 + rnd(i + 60) * 1.7, r = (9 + rnd(i + 90) * 10) * min(1, a * 5) * (1 - seg(a, life - 1, life));
        puff(X + cos(q) * d * 1.1, Y + sin(q) * d * .75 - a * 7 * rnd(i + 5), r, ...cs);
      }
    }, a < 1.1 ? K.redD : K.g3);
    // débris, roue, chaussure
    spr(() => {
      for (let i = 0; i < 14; i++) { const vx = -40 - rnd(i) * 200, vy = -60 - rnd(i + 11) * 130, y = Y + vy * a + 130 * a * a; if (y < GY + 10) at(X + vx * a, y, () => Q([-3, 3, 0, -4, 4, 2], [K.yel, K.g2, K.yelD][i % 3]), 1.2, 1.2, a * 9 + i); }
      at(X - 105 * a, min(GY - 3, Y - 70 * a + 62 * a * a), () => { Q([-6, -8, 1, -8, 2, 0, 9, 2, 10, 6, -6, 6], K.shoe); R(-6, 5, 16, 2, K.white); }, 1, 1, min(a, 1.35) * -9.3);
    });
    const wx = b => X - 95 * b, wy = b => { const g = GY - 12, y = Y - 95 * b + 75 * b * b; if (b < 1.62) return min(g, y); const c = b - 1.62; return g - abs(sin(c * 5)) * 24 * max(0, 1 - c * .8); };
    spr(() => { for (let i = 1; i < 12; i++) { const b = a - i * .055; if (b > 0) puff(wx(b) + sin(i + t * 9) * 2, wy(b), 6.5 - i * .5, K.g1, K.g3); } }, K.g4);
    spr(() => wheel(wx(a), wy(a), 12, -a * 9));
    if (a < 2.6) boomText('BOUM', 106, 48, 6, .02, a, K.yel, .06, -5);
  }

  function sceneHill(t) {
    const a = t - 21; T.d.set(skyB.d);
    const roar = seg(t, 25.8, 26.2) * (1 - seg(t, 28, 28.5));
    const st = abs(sin(t * 5));
    spr(() => { for (let i = 0; i < 9; i++) { const q = mod(t * .12 + i / 9, 1); puff(28 + q * 26 + sin(i) * 4, 84 - q * 70, 4 + q * 9, C('#6e3468'), C('#4a2358')); puff(296 - q * 20, 88 - q * 62, 3 + q * 8, C('#6e3468'), C('#4a2358')); } }, 0);
    kaiju(160 + sin(t * 2.5) * 6, mix(230, 124, out(seg(a, .3, 2))) + st * 3, t, roar);
    heliFront(mix(-40, 46, out(seg(a, .6, 2))) + sin(t * 1.7) * 8, 44 + sin(t * 3) * 5, t);
    const up = k => 60 * (1 - out(seg(a, k, k + 1)));
    const saved = M; const lift = (k, fn) => at(0, round(up(k)), fn);
    lift(.5, () => tankFront(264, t)); lift(0, () => carFront(62, 46, 31, K.white, K.cop, t, 0, 1)); lift(.2, () => carFront(222, 54, 39, K.cop, K.copD, t, 1, 1)); lift(.7, () => carFront(303, 44, 27, K.white, K.cop, t, 2, 1));
    M = saved; hillRoad(t);
    dust(t, 21, 30, b => 160 + sin(b * 6.5) * 16, 172, 0, 12, 0, 6);
    soannFront(160 + sin(t * 1.9) * 9, 175 + round(mix(70, 0, out(seg(a, .1, 1)))), t);
    if (roar > .2) for (let i = 0; i < 26; i++) { const q = i / 26 * 6.283 + rnd(floor(t * 12) + i) * .1, r = 135 + rnd(i + floor(t * 12)) * 25; L(160 + cos(q) * r, 60 + sin(q) * r, 160 + cos(q) * 260, 60 + sin(q) * 260, 2, K.paper); }
  }

  function shake(t) {
    let a = 0; if (t > 4.5 && t < 5.6) a = 6 * (1 - (t - 4.5) / 1.1); if (t > 20.2 && t < 21) a = 2; if (t > 21.3 && t < 23) a = 3; if (t > 25.9 && t < 28.2) a = 3;
    const f = floor(t * 24); return a ? [round((rnd(f) - .5) * 2 * a), round((rnd(f + 99) - .5) * 2 * a)] : [0, 0];
  }
  const tmp = new Uint32Array(W * H);
  function render(t) {
    t = mod(t, DUR); T = screen; M = [1, 0, 0, 1, 0, 0]; only = 0;
    t < 21 ? sceneStreet(t) : sceneHill(t);
    const [sx, sy] = shake(t), d = screen.d;
    if (sx || sy) { tmp.set(d); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = tmp[cl(y + sy, 0, H - 1) * W + cl(x + sx, 0, W - 1)]; }
    if (t >= 4.5 && t < 4.6) d.fill(K.white);
    const wipe = t > 20.7 && t < 21.3 ? 1 - abs(t - 21) / .3 : 0; // volets
    if (wipe) for (let x = 0; x < W; x++) if (x % 20 < wipe * 21) for (let y = 0; y < H; y++) d[y * W + x] = K.ink;
    const r = t < .5 ? out(t / .5) * 190 : t > 28.9 ? (t < 29.5 ? mix(190, 26, out(seg(t, 28.9, 29.4))) : mix(26, 0, seg(t, 29.6, 29.85))) : 999; // iris
    if (r < 190) { const cx = t > 15 ? 160 + sin(t * 1.9) * 9 : 80, cy = t > 15 ? 94 : 96; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hypot(x - cx, y - cy) > r) d[y * W + x] = K.ink; }
    return d;
  }

  // ---------- Bande-son 8 bits ----------
  function audio(rate) {
    const o = new Float32Array(floor(DUR * rate)); let seed = 1;
    const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
    const sq = p => p % 1 < .5 ? 1 : -1, saw = p => (p % 1) * 2 - 1, tri = p => abs((p % 1) * 4 - 2) - 1;
    const add = (t0, d, fn) => { const s = floor(t0 * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) o[s + i] += fn(i / rate, i / n); };
    const tone = (t0, d, f, v, w = sq) => { let p = 0; add(t0, d, (a, k) => { p += (typeof f === 'function' ? f(a, k) : f) / rate; return w(p) * v * min(1, k * 40) * (1 - k) ** .5; }); };
    const thud = (t0, d, v, lp) => { let y = 0; add(t0, d, (a, k) => { y += (noise() - y) * lp * (1 - k * .8); return y * v * (1 - k) ** 2; }); };
    { let p = 0; add(0, 4.5, (a, k) => { p += (70 + 90 * mod(a, 1.5) / 1.5 + k * 80 + 6 * sin(a * 90)) / rate; return (saw(p) * .6 + sq(p * .5) * .4) * .13 * min(1, a * 3); }); }
    thud(4.5, 2.4, 1.5, .12); tone(4.5, .9, (a, k) => 120 * (1 - k) + 28, .3, tri); [6.1, 6.75, 7.3].forEach((x, i) => tone(x, .12, 300 - i * 40, .12));
    for (let x = 7.9, i = 0; x < 12.6; x += .209, i++) thud(x, .07, .4, .4);
    [330, 392, 330, 494].forEach((f, i) => tone(8.5 + i * .11, .1, f, .09)); [262, 220, 262].forEach((f, i) => tone(13.1 + i * .16, .13, f, .1)); tone(15.3, .25, a => 200 + a * 2200, .12);
    for (let x = 15.5; x < 21; x += .209) thud(x, .07, .3, .4);
    for (let x = 17.6, i = 0; x < 29; x += .5, i++) tone(x, .49, i % 2 ? 580 : 435, x < 18.6 ? .045 : x < 21 ? .085 : .04);
    { let y = 0; add(18, 11, (a, k) => { y += (noise() - y) * .1; return y * .5 * (.5 + .5 * sin(a * 78)) * min(1, a) * min(1, (1 - k) * 9); }); }
    const bass = [110, 110, 131, 110, 147, 131, 110, 98], mel = [440, 0, 523, 494, 440, 0, 659, 587, 523, 0, 494, 440, 415, 494, 440, 0]; // musique de poursuite
    for (let i = 0, x = 15.5; x < 28.9; i++, x += .15) { tone(x, .13, bass[(i >> 1) % 8] * (i % 2 ? 2 : 1), .13, tri); if (x > 21 && mel[i % 16]) tone(x, .14, mel[i % 16], .05); if (i % 4 === 2) thud(x, .06, .22, .9); }
    for (let i = 0; i < 12; i++) { const x = 21.4 + i * PI / 5; if (x < 28.8) { thud(x, .5, .9, .06); tone(x, .3, (a, k) => 70 - 35 * k, .22, tri); } }
    { let p = 0, y = 0; add(25.8, 2.6, (a, k) => { const f = 210 * (1 - k * .65) + 60 * sin(PI * min(1, k * 2)); p += (f + 25 * sin(a * 140) + noise() * 40) / rate; y += (noise() - y) * .3; return (saw(p) * .28 + saw(p * 1.51) * .16 + y * .25) * sin(PI * k ** .5); }); }
    tone(29.4, .22, (a, k) => 700 - 500 * k, .12);
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.3) * .8;
    return o;
  }
  G.SOANN = { W, H, DUR, SCENES, render, audio };
})(globalThis);
