// Petit moteur pixel art 320x180 sans dépendance : couleurs, formes, contours, lettres.
(function (G) {
  const W = 320, H = 180;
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
  let T = screen, M = [1, 0, 0, 1, 0, 0], only = 0, clip = null, box = [0, 0, 0, 0]; // box : zone touchée du calque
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
    let ax = max(0, floor(min(...X))), bx = min(T.w - 1, ceil(max(...X))), ay = max(0, floor(min(...Y))), by = min(T.h - 1, ceil(max(...Y)));
    if (clip) { ax = max(ax, clip[0]); ay = max(ay, clip[1]); bx = min(bx, clip[2]); by = min(by, clip[3]); }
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
    D: '11110100011000110001100011000111110', F: '11111100001000011110100001000010000', K: '10001100101010011000101001001010001', Q: '01110100011000110001101011001001101',
    W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', '?': '01110100010000100110001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000001100010001000', '-': '00000000000000011111000000000000000', '3': '11110000010000101110000010000111110',
    0: '01110100011001110101110011000101110', '/': '00001000100001000100010000100010000',
    '!': '00100001000010000100001000000000100', "'": '00100001000100000000000000000000000', ' ': '0'.repeat(35),
  };
  const ACC = { 'É': ['E', [3, -2, 2, -1]], 'Â': ['A', [2, -3, 1, -2, 3, -2]], 'Î': ['I', [2, -3, 1, -2, 3, -2]], 'À': ['A', [1, -3, 2, -2]], 'Ç': ['C', [2, 7, 1, 8]], 'È': ['E', [1, -3, 2, -2]], 'Ù': ['U', [1, -3, 2, -2]], 'Ê': ['E', [2, -3, 1, -2, 3, -2]] };
  function glyph(ch, x, y, s, c) {
    let m; if (ACC[ch]) [ch, m] = ACC[ch];
    const g = F[ch]; if (!g) return;
    for (let i = 0; i < 35; i++) if (g[i] === '1') R(x + i % 5 * s, y + floor(i / 5) * s, s, s, c);
    if (m) for (let i = 0; i < m.length; i += 2) R(x + m[i] * s, y + m[i + 1] * s, s, s, c);
  }
  const text = (str, x, y, s, c) => [...str].forEach((ch, i) => glyph(ch, x + i * 6 * s, y, s, c));
  G.PIX = { W, H, C, K, buf, screen, at, pt, abso, R, E, Q, L, shade, spr, sky, glyph, text, BAY, cl, seg, mix, out, back, rnd,
    into(b, fn) { const o = T; T = b; fn(); T = o; }, reset() { T = screen; M = [1, 0, 0, 1, 0, 0]; only = 0; },
    inBox(r, fn) { const [x, y] = pt(r[0], r[1]); clip = [round(x), round(y), round(x + r[2]) - 1, round(y + r[3]) - 1]; fn(); clip = null; },
    skew(k, fn) { const o = M; M = [o[0], o[1], o[2] + k * o[0], o[3] + k * o[1], o[4], o[5]]; fn(); M = o; }, px(x, y, c) { if (x >= 0 && y >= 0 && x < T.w && y < T.h) T.d[y * T.w + x] = c; } };
})(globalThis);
