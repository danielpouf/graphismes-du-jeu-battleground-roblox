// « Ça colle ! » : six cases de BD animées. COLLE.render(t) dessine l'image du temps t, COLLE.audio(rate) fabrique le son.
(function (G) {
  const { P: PP, head, prof, torso, arm, legs, INK, GO, GD, GL } = G.PERSO3; // 0 : le bouclé (voiture), 1 : la doudoune (stop), 2 : le costaud (camionnette)
  const { W, H, C, K, buf, screen, at, R, E, Q, L, shade, spr, sky, glyph, BAY, cl, seg, mix, out, back, rnd, into, reset, skew, px, inBox } = G.PIX;
  const { floor, ceil, min, max, abs, sin, cos, PI, hypot, round } = Math;
  const INS = .9, WAIT = 3.8, DUR = 55.2, SCENES = [[0, 'Le rétro'], [5.5, 'Avance !'], [11, 'Le compteur'], [15, 'Limité à 30'], [19.7, 'Le stop'], [25, 'Vrooumm !'], [36.3, 'Micky']];

  // ---------- Textes ----------
  const MW = { M: ['1100011', '1110111', '1111111', '1101011', '1100011', '1100011', '1100011'] }; MW.W = [...MW.M].reverse();
  const len = s => [...s].reduce((a, ch) => a + (MW[ch] ? 8 : 7), 0); // largeur en pixels, M et W sont plus larges
  function wide(s, x, y, c) { for (const ch of s) { if (MW[ch]) { MW[ch].forEach((g, j) => [...g].forEach((b, i) => { if (b === '1') R(x + i, y + j, 1, 1, c); })); x += 8; } else { for (const d of [0, 1]) glyph(ch, x + d, y, 1, c); x += 7; } } }
  function big(str, cx, y, s, t0, t, col = K.white, line = K.ink, step = .05) {
    const w = 6 * s, x = cx - str.length * w / 2;
    [...str].forEach((ch, i) => {
      const k = seg(t, t0 + i * step, t0 + i * step + .22); if (!k || ch === ' ') return;
      const z = back(k), j = round(sin(t * 7 + i * .7) * 1.3);
      spr(() => at(x + i * w + w / 2, y + 3.5 * s + j, () => glyph(ch, -2.5 * s, -3.5 * s, s, col), z, z), line, 2);
    });
  }
  function bubble(lines, x, y, tx, ty, t, a, b, col = K.ink) {
    const k = seg(t, a, a + .2) * (1 - seg(t, b, b + .12)); if (!k) return;
    const w = max(...lines.map(len)) + 15, h = lines.length * 12 + 11, z = back(k); x = round(cl(x, 3, W - w - 3));
    spr(() => at(x + w / 2, y + h / 2, () => {
      R(-w / 2 + 3, -h / 2, w - 6, h, K.white); R(-w / 2, -h / 2 + 3, w, h - 6, K.white); R(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, K.white);
      const bx = cl(tx - x - w / 2, -w / 2 + 12, w / 2 - 12); Q([bx - 5, h / 2 - 1, bx + 5, h / 2 - 1, tx - x - w / 2, ty - y - h / 2], K.white);
    }, z, z));
    if (k < 1) return;
    let n = floor((t - a - .2) * 34); // le texte se tape lettre par lettre
    lines.forEach((l, i) => { const q = l.slice(0, max(0, n)); n -= l.length; wide(q, x + round((w - len(l) + 1) / 2), y + 8 + i * 12, col); });
  }
  const LG = [[[0, 0, 9, 3], [0, 0, 3, 7], [0, 5, 9, 3], [6, 5, 3, 7], [0, 10, 9, 3]], [[0, 0, 10, 3], [3.5, 0, 3, 13]], [[0, 0, 3, 13]], [[0, 0, 3, 13], [7, 0, 3, 13], [0, 5, 10, 3]], [[0, 0, 3, 13], [0, 10, 9, 3]]];
  function stihl(x, y, s, c) { // logo : capitales grasses penchées, 48 unités de large
    at(x, y, () => skew(-.24, () => { let q = 3; LG.forEach((g, i) => { g.forEach(r => R(q + r[0], r[1], r[2], r[3], c)); q += [10.5, 11, 4.5, 11.5, 9][i]; }); }), s, s);
  }

  // ---------- Décor de rue (bandes qui défilent) ----------
  const BW = 480;
  const skyA = buf(W, H), hills = buf(BW, H), town = buf(BW, H), skyB = buf(W, H);
  const draw = into;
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
  let TG = 0; // temps réel ; les scènes 6 et 7 ignorent les INS et WAIT secondes ajoutées
  const mod = (a, n) => ((a % n) + n) % n;
  function strip(b, sc) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = b.d[y * BW + mod(x + sc, BW)]; if (v) screen.d[y * W + x] = v; } }
  function cloud(x, y, s) { const a = K.paper, b = C('#f7cfb8'); E(x, y, 16 * s, 5 * s, b); E(x - 6 * s, y - 3 * s, 8 * s, 6 * s, a); E(x + 5 * s, y - 4 * s, 9 * s, 7 * s, a); E(x, y - 1, 15 * s, 4 * s, a); }
  function street(cam, t) {
    screen.d.set(skyA.d);
    cloud(mod(210 - cam * .05 + t * 2, 380) - 30, 40, 1.1); cloud(mod(330 - cam * .05 + t * 1.4, 380) - 30, 62, .8); cloud(mod(110 - cam * .05 + t * 1.7, 380) - 30, 27, .9);
    strip(hills, floor(cam * .25)); strip(town, floor(cam));
  }

  // ---------- Effets ----------
  const puff = (x, y, r, a = K.paper, b = K.g1) => { if (r < .6) return; E(x, y, r, r, b); if (r > 1.6) E(x - r * .2, y - r * .25, r * .75, r * .72, a); };
  function speed(x, y0, y1, dir, t, n = 8) {
    for (let i = 0; i < n; i++) { const f = floor(t * 14), l = 18 + rnd(i + f * 3) * 42; R(dir > 0 ? x : x - l, floor(mix(y0, y1, (i + rnd(f + i)) / n)), floor(l), 1, i % 3 ? K.white : K.sky); }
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
  const put = b => screen.d.set(b.d);
  function glow(x, y, r, c) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = round(x + i), Y = round(y + j), q = hypot(i, j) / r; if (q < 1 && (1 - q) * 14 > BAY[(Y & 3) * 4 + (X & 3)]) px(X, Y, c); } }

  Object.entries({
    b1: '#ffe08a', b2: '#f2bd4e', b3: '#c98a30', b4: '#8f5a24', sk1: '#ffd2ac', sk2: '#f3b387', sk3: '#cf8460', tan1: '#eeb07c', tan2: '#d99260', tan3: '#a9643f', lip: '#b8433f',
    w1: '#f6f4ee', w2: '#cfd0d8', w3: '#9a9cac', w4: '#6a6c80', t1: '#4fc4b8', t2: '#2f9a96', t3: '#1f6d74', d1: '#4a4a5e', d2: '#34344a', d3: '#24243a', d4: '#17172a', glass: '#9fd4ea', glassD: '#5b8fb4',
    dst: '#d8bd92', dstD: '#b08f68', dstL: '#f0dcb8', o2: '#f47a20', o3: '#d95f12', hr: '#2c2230', hrL: '#4d3d52', top: '#e85d75', topD: '#b03a5c', gold: '#f2c84a', goldD: '#a87c22',
  }).forEach(([k, v]) => K[k] = C(v));
  const DG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
  const num = (n, cx, y, s, c) => [...String(n)].forEach((ch, i, a) => { const x = cx - a.length * 2 * s + s / 2 + i * 4 * s; [...DG[ch]].forEach((b, j) => { if (b === '1') R(round(x) + j % 3 * s, y + floor(j / 3) * s, s, s, c); }); });
  const road = (t, vx, vy, w0, w1, cx, sp) => { // route vue en perspective
    for (let y = vy; y < H; y++) { const v = (y - vy + 1) / (H - vy), z = 1 / (v + .03), b = mod(z * 1.5 + t * sp, 2) < 1, hw = mix(w0, w1, v), c = mix(vx, cx, v);
      for (let x = 0; x < W; x++) { const u = (x - c) / hw; px(x, y, abs(u) < 1 ? (abs(u) > .94 ? K.paper : abs(u) < .025 && b ? K.paper : b ? K.road : K.roadD) : b ? K.grass : K.grassD); } }
  };

  // ---------- Personnages : dessinés à part puis découpés dans une fenêtre ----------
  const gb = buf(W, H);
  function through(fn, ok) { gb.d.fill(0); into(gb, fn); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = gb.d[y * W + x]; if (c && ok(x, y)) px(x, y, c); } }
  const moving = t => floor(t * 9) % 2;

  // ---------- La camionnette et la voiture, de profil ----------
  const AL = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:;<=>?@[]^_{|}~', MK = {};
  for (const [k, v] of Object.entries({ ...G.MICKY, ...G.VEHICULES })) { const p = v.pal.map(C); MK[k] = { w: v.w, h: v.h, d: Uint32Array.from(v.d, c => c === ' ' ? 0 : p[AL.indexOf(c)]) }; }
  const stamp = (a, x, y, ok) => { x = round(x); y = round(y); for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) { const c = a.d[j * a.w + i]; if (c && (!ok || ok(i, j))) px(x + i, y + j, c); } };
  function double(a) { // Scale2x : agrandit sans gros blocs
    const w = a.w, h = a.h, d = new Uint32Array(w * h * 4), g = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a.d[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = g(x, y), B = g(x, y - 1), D = g(x - 1, y), F = g(x + 1, y), U = g(x, y + 1), o = B !== U && D !== F, i = y * 4 * w + x * 2; d[i] = o && D === B ? D : e; d[i + 1] = o && B === F ? F : e; d[i + 2 * w] = o && D === U ? D : e; d[i + 2 * w + 1] = o && U === F ? F : e; }
    return { w: w * 2, h: h * 2, d };
  }
  const LOGO2 = double(MK.logo);
  function hub(x, y, rx, ry, a, bg, fg, s = 1) { E(x, y, rx, ry, bg); shade(bg, () => { for (let i = 0; i < 5; i++) { const q = a + i * 1.257; L(x, y, x + cos(q) * rx, y + sin(q) * ry, 1.5 * s, fg); } }); E(x, y, 1.6 * s, 2 * s, K.d2); }
  const V = Object.fromEntries(Object.entries({ b: '#2462ab', bl: '#3f8fd8', bh: '#8fcdf2', bd: '#1b4582', be: '#123060', gl: '#232b3d', gh: '#4a5a78', wl: '#f7f7f5', wm: '#dcdfe6', wd: '#b9bccb', we: '#8d92a6', vg: '#3a474f', vh: '#8fa3a8', in: '#9cc3d6', cs: '#7fb0cf', ty: '#2f2f39', td: '#212129' }).map(([k, v]) => [k, C(v)]));
  function tyre(x, y, r, a, rim, spoke, s = 1) { E(x, y, r, r, V.ty); E(x, y, r - 2.5, r - 2.5, V.td); hub(x, y, r - 4.5, r - 4.5, a, rim, spoke, s); }
  // La camionnette de côté, l'avant à droite. Origine : bas de l'arrière. sc négatif : elle roule vers la gauche
  function van(x, y, t, talk, sc = 1) {
    const X = round(x), Y = round(y), j = round(sin(t * 31) * .9), p = PP[2], z = abs(sc), f = sc < 0 ? -1 : 1, th = z > 1.5 ? 2 : 1;
    at(X, Y, () => {
      spr(() => {
        at(0, j, () => {
          R(6, -32, 112, 13, V.td); R(70, -30, 24, 13, V.ty); R(72, -27, 20, 1.5, K.w4); R(0, -30, 10, 5, V.ty);
          R(1, -62, 111, 31, V.wm); shade(V.wm, () => { R(1, -62, 111, 3, V.wl); R(1, -36, 111, 6, V.wd); R(1, -57, 111, 1, V.we); for (const q of [3, 28, 109]) R(q, -56, 1, 20, V.we); R(1, -46, 0, 0, V.wl); }); R(1, -40, 4, 8, K.red);
          Q([113, -97, 116, -103, 121, -105, 154, -105, 160, -102, 178, -62, 184, -56, 187, -46, 187, -18, 113, -18], V.wl);
          shade(V.wl, () => { R(113, -40, 80, 30, V.wm); R(113, -23, 80, 8, V.wd); Q([113, -106, 118, -106, 118, -16, 113, -16], V.wd); R(113, -41, 60, 1, V.we); });
          Q([120, -99, 153, -99, 171, -57, 120, -57], V.td); Q([122, -97, 152, -97, 168, -59, 122, -59], V.in); // cadre et vitre
          Q([156, -100, 159, -99, 177, -61, 173, -61], V.vg); shade(V.vg, () => L(159, -96, 174, -63, 1.4, V.vh));
          R(120, -60, 1, 38, V.we); R(169, -60, 1, 22, V.we); R(123, -52, 8, 3, K.d2); // porte et poignée
          R(177, -50, 10, 12, V.wd); R(180, -49, 7, 10, K.white); R(180, -42, 7, 3, K.w3); R(171, -49, 6, 10, K.org); R(171, -49, 6, 2, K.orgL); // clignotant, phare
          R(174, -30, 15, 9, V.we); R(174, -30, 15, 2, V.wl); R(183, -36, 4, 4, K.d2);
          for (const q of [V.wm, V.wd, V.we]) shade(q, () => E(148, -18, 20, 20, V.wl)); E(148, -17, 17.5, 18, INK); E(38, -17, 18, 17, INK);
        });
        tyre(38, -15, 15, t * 26 * 1, K.w2, K.w4); tyre(148, -15, 15, t * 26, K.w2, K.w4);
      }, INK, th);
      spr(() => at(0, j, () => { R(171, -78, 6, 12, K.d2); R(172, -77, 2, 10, K.w4); L(172, -66, 168, -62, 2, K.d2); }), INK); // rétroviseur
    }, sc, z);
    through(() => at(X, Y, () => at(0, j, () => { // dans la cabine : siège, conducteur, volant, puis le reflet de la vitre par-dessus
      spr(() => { R(122, -90, 9, 40, K.d2); R(124, -84, 9, 30, K.d1); }, INK);
      at(140 + (talk ? 1.5 : 0), -80, () => prof(2, t, { talk, mad: true }), .64, .64, talk ? .07 : 0);
      spr(() => { Q([125, -50, 127, -62, 131, -67, 137, -65, 143, -64, 149, -61, 152, -50], p.t.a); shade(p.t.a, () => L(131, -66, 143, -63, 1.4, p.t.l)); }, INK);
      spr(() => { L(165, -70, 158, -55, 3, K.d2); L(143, -58, 154, -62, 5.5, p.t.a); L(152, -62, 160, -64, 4.5, p.s.a); E(161, -64, 3, 3.2, p.s.a); }, INK);
      L(125, -84, 129, -97, 1.6, K.white); L(125, -76, 131.5, -97, 1, K.white);
    }), sc, z), (a, b) => { const u = (a + .5 - X) / sc, v = (b + .5 - Y) / z - j; return u >= 122 && v >= -97 && v < -59 && u < 152 + (v + 97) * .42; });
    const lg = z > 1.5 ? LOGO2 : MK.logo, lx = X + f * 66 * z - lg.w / 2; stamp(lg, lx, Y + (j - 46) * z - lg.h / 2 - z);
  }
  function car(x, y, t, sc = 1) { // la petite voiture bleue de côté, l'avant à droite
    const X = round(x), Y = round(y), j = round(sin(t * 27 + 2)), z = abs(sc);
    at(X, Y, () => {
      spr(() => {
        at(0, j, () => {
          Q([3, -13, 1, -26, 2, -42, 7, -56, 15, -71, 24, -77, 44, -80, 66, -80, 82, -76, 94, -67, 112, -50, 132, -45, 145, -38, 151, -28, 152, -15, 148, -11, 6, -11], V.b);
          shade(V.b, () => { Q([15, -72, 24, -77.5, 44, -80.5, 66, -80.5, 82, -76.5, 80, -74, 64, -78, 44, -78, 26, -75], V.bl); Q([108, -50, 132, -45, 146, -37, 128, -40, 106, -45], V.bh); R(0, -30, 160, 13, V.bd); R(0, -17, 160, 8, V.be); Q([4, -43, 60, -40, 128, -38, 128, -36, 60, -38, 3, -40], V.bl); E(142, -26, 9, 6, V.bl); });
          Q([18, -53, 23, -70, 45, -73, 47, -73, 47, -50, 19, -50], V.gl); Q([52, -50, 52, -74, 66, -74, 79, -70, 101, -51, 101, -50], V.cs); Q([85, -72, 88, -71, 109, -51, 105, -51], V.gl); // vitres
          shade(V.gl, () => { Q([27, -75, 33, -75, 28, -48, 22, -48], V.gh); });
          R(49, -50, 1, 34, INK); R(50, -16, 53, 1, INK); L(103, -49, 101, -17, 1, INK); R(39, -43, 7, 2, K.white); R(55, -43, 7, 2, K.white); // portes, poignées
          Q([1, -45, 8, -48, 9, -38, 1, -36], K.red); R(3, -44, 3, 2, C('#ff9a8a')); Q([127, -42, 142, -38, 148, -31, 134, -33, 127, -37], K.w1); E(138, -36, 2.6, 2.4, K.white); Q([127, -42, 131, -41, 130, -36, 127, -37], K.org); // feux
          R(145, -27, 7, 7, V.td); E(143, -17, 3, 2.4, K.w3); R(-1, -20, 6, 5, V.be); R(146, -13, 6, 3, K.w4);
          E(29, -14, 17, 17, INK); E(121, -14, 17, 17, INK);
        });
        tyre(29, -14, 14, t * 30, K.d1, K.w3, 1.2); tyre(121, -14, 14, t * 30, K.d1, K.w3, 1.2);
      }, INK, z > 1.5 ? 2 : 1);
    }, sc, z);
    through(() => at(X, Y + j * z, () => { // le bouclé au volant, derrière la vitre
      spr(() => { R(52, -66, 7, 20, K.d2); }, INK); at(68, -62, () => prof(0, t, { mad: true }), .5, .5); spr(() => Q([55, -44, 58, -52, 63, -54, 70, -52, 76, -50, 80, -44], PP[0].t.a), INK);
      spr(() => L(90, -59, 85, -49, 2.4, K.d2), INK); L(54, -62, 57, -73, 1.4, K.white);
    }, sc, z), (a, b) => { const u = (a + .5 - X) / sc, v = (b + .5 - Y) / z - j; return u >= 52 && v >= -74 && v < -50 && u < (v < -70 ? 66 + (v + 74) * 3.25 : 79 + (v + 70) * 1.158); });
    at(X, Y + j * z, () => spr(() => { E(98, -50, 5.5, 4, K.d2); R(95, -52, 5, 1, K.w4); }, INK), sc, z); // rétroviseur
  }
  function vanFace(x, y, s, t, flash) { // la camionnette de face (dans le rétro), origine au sol
    const g = K.w2, d = C('#1f2a33');
    at(x, y, () => {
      R(-27, -9, 12, 11, K.d4); R(15, -9, 12, 11, K.d4); Q([-30, -42, -24, -76, -20, -79, 20, -79, 24, -76, 30, -42, 31, -6, -31, -6], K.w1); shade(K.w1, () => { R(-32, -10, 64, 5, g); R(-32, -43, 64, 1.5, g); });
      Q([-26, -48, -21, -74, 21, -74, 26, -48], d); Q([-22, -52, -18, -72, -9, -72, -12, -52], C('#8fa3a8')); E(9, -58, 12, 13, PP[2].h.d); E(9, -55, 8, 9, PP[2].s.a); Q([-3, -53, -2, -65, 7, -72, 17, -69, 21, -61, 20, -53, 17, -61, 13, -58, 11, -63, 7, -58, 5, -62, 1, -58], PP[2].h.a);
      for (const f of [-1, 1]) { R(9 + f * 4 - 3, -57, 6, 1.6, C('#2f4a90')); R(9 + f * 4 - 1.5, -55.4, 3, 2.4, K.white); R(9 + f * 4 - .6, -55.4, 1.4, 2.4, INK); } R(5, -51, 8, 3, K.white); R(4, -52, 10, 1, K.mouth); R(4, -48, 10, 1, K.mouth);
      R(-37, -58, 6, 11, K.d2); R(31, -58, 6, 11, K.d2);
      R(-30, -29, 60, 11, K.d2); R(-14, -26, 28, 1.5, K.w4); R(-14, -22, 28, 1.5, K.w4); R(-31, -29, 5, 11, K.org); R(26, -29, 5, 11, K.org); for (const f of [-1, 1]) { R(f * 20 - 6, -29, 12, 11, K.w3); E(f * 20, -23.5, 5.4, 5.4, flash ? K.white : K.yelL); }
      R(-12, -15, 24, 7, K.d2); R(-9, -12.5, 18, 2, K.white);
    }, s, s);
    if (s > .5) { const KI = { K: '101101110101101', I: '111010010010111', U: '101101101101111', Y: '101101010010010' }; [...'KIKUYU'].forEach((c, i) => [...KI[c]].forEach((b, j) => { if (b === '1') R(round(x) - 11 + i * 4 + j % 3, round(y - 40 * s) + floor(j / 3), 1, 1, C(['#a9c51f', '#7fb524', '#4a9e2b', '#2a8a34', '#167a3a'][floor(j / 3)])); })); }
  }

  // ---------- Case 1 : dans la voiture ----------
  function scene1(t) {
    put(skyA); strip(hills, floor(t * 3)); road(t, 176, 92, 5, 210, 176, 6);
    for (let i = 0; i < 6; i++) { const z = mod(i / 6 + t * .75, 1) ** 2.4, f = i % 2 ? 1 : -1, x = 176 + f * (14 + z * 260), s = .12 + z * 2.2; if (z > .004) at(x, 93 + z * 70, () => { R(-2, -30, 4, 30, K.trunk); E(0, -36, 14, 16, K.leafD); E(-2, -38, 11, 12, K.leaf); }, s, s); }
    const j = round(sin(t * 24) * .8);
    at(0, j, () => {
      // montants, toit, tableau de bord
      Q([0, -4, 320, -4, 320, 16, 262, 9, 40, 9, 0, 20], K.d2); Q([286, 0, 330, 0, 330, 190, 306, 190, 300, 118, 270, 9], K.d3); Q([300, 24, 316, 60, 324, 112, 312, 112], K.glass);
      Q([20, 122, 60, 112, 130, 108, 225, 108, 270, 112, 300, 122], C('#2462ab')); Q([70, 113, 130, 109, 210, 109, 150, 113], C('#3f8fd8'));
      Q([0, 124, 60, 117, 250, 117, 330, 126, 330, 190, 0, 190], K.d2); Q([0, 124, 60, 117, 250, 117, 330, 126, 330, 131, 0, 130], K.d1); R(140, 131, 62, 34, K.d3); R(145, 135, 52, 15, C('#1d5a4a')); R(148, 139, 3 + floor(t * 5) % 4 * 6, 2, K.t1); R(148, 143, 9 + floor(t * 7) % 5 * 6, 2, K.t1); for (const x of [150, 171, 192]) { E(x, 158, 4, 4, K.w4); R(x, 154, 1, 4, K.white); }
      Q([215, 180, 218, 152, 228, 145, 276, 145, 287, 152, 291, 180], K.d4); shade(K.d4, () => { for (let x = 222; x < 290; x += 6) R(x, 148, 2, 40, K.d3); });
    });
    // rétroviseur
    const k = seg(t, .6, 3.6), fl = floor(t * 6) % 3 === 0;
    spr(() => at(0, j, () => { R(203, 8, 7, 18, K.d1); rr2(148, 24, 118, 58, 6, K.d4); rr2(152, 28, 110, 50, 4, K.glass); shade(K.glass, () => {
      R(150, 28, 114, 24, C('#c9e8f2')); R(150, 52, 114, 30, K.road); Q([195, 52, 219, 52, 268, 82, 146, 82], K.roadL);
      const s = mix(.32, .86, out(k)) + sin(t * 9) * .02;
      for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + .1; L(207 + cos(a) * 34, 55 + sin(a) * 22, 207 + cos(a) * 70, 55 + sin(a) * 46, 1, K.white); }
      });
      inBox([152, 28, 110, 50], () => vanFace(207 + sin(t * 5) * 3, mix(62, 82, k), mix(.32, .74, out(k)), t, fl)); L(158, 72, 170, 32, 1.6, K.white);
    }));
    if (fl && k > .5) { glow(207 - 16, 67 + j, 9, K.white); glow(207 + 16, 67 + j, 9, K.white); }
    // volant et conducteur
    spr(() => at(0, j, () => {
      let p; for (let i = 0; i <= 30; i++) { const a = i / 30 * PI * 2, q = [104 + cos(a) * 25 + sin(a) * 5, 148 + sin(a) * 33]; if (p) L(...p, ...q, 6, K.d4); p = q; } L(104, 148, 84, 150, 6, K.d4); L(104, 148, 122, 140, 5, K.d4); E(103, 148, 9, 10, K.d1);
    }));
    const look = seg(t, .9, 1.2) * (1 - seg(t, 4.4, 4.7)), p0 = PP[0], talk = t > 1.3 && t < 4 && moving(t);
    spr(() => at(0, j, () => { // t-shirt gris
      Q([-4, 190, -2, 152, 14, 138, 38, 134, 62, 142, 72, 160, 74, 190], p0.t.a); shade(p0.t.a, () => { Q([-6, 150, 12, 140, 10, 190, -6, 190], p0.t.d); L(58, 156, 62, 186, 2, p0.t.d); for (let k = 0; k < 60; k++) R(floor(rnd(k) * 74), floor(136 + rnd(k + 50) * 44), 1, 1, k % 2 ? p0.t.l : p0.t.d); });
    }), INK);
    at(45 + look * 3, 92 + j, () => prof(0, t, { talk, mad: t > 1 }), 1.5, 1.5, look * -.05);
    spr(() => { for (let k = 0; k < 13; k++) { const u = k / 12; E(34 + u * 26 + look * 2, 136 + j + sin(u * PI) * 9 + u * 2, 1.7, 1.7, k % 2 ? GO : GD); } }, INK); // chaîne
    spr(() => at(round(look * 3), j, () => { // son bras sur le volant
      L(66, 164, 114, 128, 11, p0.s.a); shade(p0.s.a, () => L(70, 167, 116, 133, 4, p0.s.d)); L(34, 152, 64, 166, 19, p0.t.a); shade(p0.t.a, () => { L(32, 160, 62, 174, 5, p0.t.d); L(34, 145, 60, 157, 1.6, p0.t.l); }); E(117, 124, 7.5, 6.5, p0.s.l); for (let i = 0; i < 3; i++) R(113, 121 + i * 3, 9, 1, p0.s.d);
    }), INK);
    bubble(["QU'EST-CE QU'IL", 'ME COLLE, LUI !'], 6, 8, 70, 62, t, 1.2, 4.9);
  }
  function rr2(x, y, w, h, r, c) { R(x + r, y, w - 2 * r, h, c); R(x, y + r, w, h - 2 * r, c); for (const a of [x + r, x + w - r]) for (const b of [y + r, y + h - r]) E(a, b, r, r, c); }

  // ---------- Case 2 : pare-chocs contre pare-chocs ----------
  function scene2(t) {
    const a = t - 5.5; street(t * 420, t);
    const bump = [2.1, 3.1, 4].reduce((s, b) => s + max(0, 1 - abs(a - b) * 5), 0), vx = mix(-260, -38, back(seg(a, .1, 1.2))) + bump * 9, cx = 162 + sin(t * 3) * 3 + bump * 6;
    speed(W + 10, 20, 140, -1, t, 9); speed(150, 30, 120, -1, t + 3, 7);
    spr(() => { for (let i = 0; i < 14; i++) { const q = mod(t * 2.4 + i / 14, 1); puff(cx + 2 - q * 40, 160 - q * 9, 3 + q * 7, K.paper, K.g1); puff(vx + 2 - q * 50, 162 - q * 12, 4 + q * 8, K.paper, K.g1); } }, C('#8d87ab'));
    E(cx + 76, 169, 80, 4, K.roadD); E(vx + 94, 171, 98, 4, K.roadD); car(cx, 169, t); van(vx, 171, t, a > 1.3 && a < 4.6 && moving(t));
    if (bump > .3) for (let i = 0; i < 7; i++) { const q = -1.6 + i * .5; L(157 + cos(q) * 7, 126 + sin(q) * 8, 157 + cos(q) * 16, 126 + sin(q) * 18, 2, K.yel); }
    bubble(['AVANCE, LÀ !'], 40, 4, 107, 60, t, 6.7, 10.7, K.red);
    const bp = seg(a, 1.9, 2.1) * (floor((a - 1.9) * 2.2) % 2 ? .86 : 1); if (bp > 0 && a < 5.3) {
      const s = back(bp); spr(() => at(214, 36, () => { const p = []; for (let i = 0; i < 28; i++) { const q = i / 28 * PI * 2, r = i % 2 ? 24 : 36 + rnd(i + floor(t * 10)) * 5; p.push(cos(q) * r * 1.25, sin(q) * r * .8); } Q(p, K.yel); Q([-22, 14, -8, 20, -34, 48, -30, 32, -40, 30], K.yel); Q(p.map(v => v * .8), K.white); }, s, s), K.ink, 2);
      if (bp > .8) big('BIP!', 216, 26, 2.4, 7.45, t, K.red, K.white, 0);
    }
  }

  // ---------- Case 3 : le compteur ----------
  function scene3(t) {
    const a = t - 11, v = mix(30, 158, out(seg(a, .5, 2)) ) + (a > 1.8 ? sin(t * 37) * 3 : sin(t * 20)), X = 160, Y = 122, an = n => (128 + n / 240 * 284) * PI / 180;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(x, y, hypot(x - X, y - Y) / 190 * 14 > BAY[(y & 3) * 4 + (x & 3)] ? K.d4 : K.d3);
    const hot = seg(v, 110, 160);
    spr(() => { E(X, Y, 80, 80, K.w3); E(X, Y, 77, 77, K.d1); E(X, Y, 74, 74, K.w1); shade(K.w1, () => { for (let i = 0; i < 60; i++) { const q = an(130 + i * 1.9); L(X + cos(q) * 70, Y + sin(q) * 70, X + cos(q) * 74, Y + sin(q) * 74, 4, K.red); } Q([X - 70, Y - 50, X - 20, Y - 80, X + 20, Y - 80, X - 60, Y + 10], K.white); }); }, K.ink, 2);
    for (let n = 0; n <= 240; n += 10) { const q = an(n), m = n % 20 ? 5 : 9; L(X + cos(q) * 71, Y + sin(q) * 71, X + cos(q) * (71 - m), Y + sin(q) * (71 - m), n % 20 ? 1.2 : 2.2, K.ink); if (n && n % 20 === 0 && n < 240) num(n, round(X + cos(q) * (50 + 12 * abs(sin(q)) ** 2)), round(Y + sin(q) * 53 - 5), 2, n >= 140 ? K.red : K.ink); }
    spr(() => rr2(X - 21, Y + 30, 42, 17, 2, K.d4), K.w3); num(round(v), X, Y + 34, 2, hot > .5 && floor(t * 8) % 2 ? K.red : C('#7dffb0'));
    wideC('KM/H', X, Y + 17, K.w4);
    const q = an(v), nx = cos(q), ny = sin(q); spr(() => { Q([X - nx * 14 - ny * 4, Y - ny * 14 + nx * 4, X - nx * 14 + ny * 4, Y - ny * 14 - nx * 4, X + nx * 60 + ny * .8, Y + ny * 60 - nx * .8, X + nx * 60 - ny * .8, Y + ny * 60 + nx * .8], K.red); E(X, Y, 8, 8, K.d2); E(X - 2, Y - 2, 3, 3, K.w3); });
    if (a > 1.6) for (let i = 0; i < 3; i++) { const z = q - .16 - i * .09; L(X + cos(z) * 44, Y + sin(z) * 44, X + cos(z) * 58, Y + sin(z) * 58, 1.3, K.o2); }
    bubble(['IL EST FOU, CE MEC !'], 85, 6, 160, 45, t, 12.2, 14.9);
  }
  const wideC = (s, cx, y, c) => wide(s, round(cx - len(s) / 2), y, c);

  // ---------- Case 4 : le conducteur ----------
  function scene4(t) {
    const a = t - 15, j = round(sin(t * 28) * 1.2), z = 1 + .06 * out(seg(a, 0, .4)); street(-t * 300, t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y < 24 || y > 128 || x > 236 && x < 252 || x < 14 || x + y * .1 > 316 || (x > 88 && x < 104)) px(x, y, y < 24 ? K.d2 : x > 236 || x < 14 || y > 128 ? K.d3 : K.d2);
    R(0, 128, W, 3, K.d1); for (let i = 0; i < 9; i++) { const f = floor(t * 14), y = 34 + rnd(i + f) * 88; L(256 + rnd(i * 3 + f) * 20, y, 290 + rnd(i * 5 + f) * 20, y + 8, 1.2, K.white); }
    spr(() => { rr2(66, 66, 112, 130, 12, K.d1); }); // siège
    const X = 122 + round(sin(t * 5) * 1.5), Y = 80 + j, op = a > .5 && a < 3.7 && moving(t) ? 1 : 0, zz = 2 + .12 * out(seg(a, 0, .4)); // le bouclé, de face
    at(X, Y + 228, () => { torso(0); arm(0, -1, -19, -82, -27, -66, -24, -50); arm(0, 1, 19, -82, 27, -66, 24, -50); }, 2, 2);
    at(X, Y - op, () => head(0, t, false, { mad: true, grit: op }), zz, zz, sin(t * 6) * .025);
    if (a > .4) { const s = 1 + sin(t * 14) * .15; spr(() => at(66, 30 + j, () => { for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { L(x * 3, y * 8, x * 3, y * 3, 2.6, K.red); L(x * 3, y * 3, x * 8, y * 3, 2.6, K.red); } }, s, s), K.white); } // veine
    if (a > .4) spr(() => { for (let i = 0; i < 6; i++) { const q = mod(t * 2 + i / 6, 1); puff((i % 2 ? 62 : 184) + (i % 2 ? -1 : 1) * q * 26, 84 - q * 26, 9 * sin(q * PI), K.white, K.g1); } }, K.g3);
    bubble(["C'EST LIMITÉ", 'À 30, ENFOIRÉ !'], 206, 14, 148, 112, t, 15.4, 19.4, K.red);
  }

  // ---------- L'auto-stoppeur ----------
  const GX = 246, GY = 62, S = 1.5; // centre du visage, échelle
  function guy(t, o) { // la doudoune, bras tendu vers la route, pouce levé
    const jy = o.wave ? sin(t * 7) * 3 : (o.drop || 0) * 34, br = round(sin(t * 2.5) * .8), p = PP[1], sk = p.s.a, sd = p.s.d;
    at(GX, GY + 171 + br, () => arm(1, 1, 19, -82, 27, -66, 25, -48), S, S);
    spr(() => {
      L(224, 111 + br, 188, 119 + jy * .5, 18, p.t.a); shade(p.t.a, () => { L(224, 118 + br, 188, 126 + jy * .5, 6, p.t.d); L(226, 105 + br, 186, 113 + jy * .5, 1.8, K.org); });
      L(180, 120 + jy * .5, 140, 115 + jy, 12, sk); shade(sk, () => { L(182, 126 + jy * .5, 140, 121 + jy, 5, sd); for (let k = 0; k < 16; k++) R(floor(150 + rnd(k) * 28), floor(113 + rnd(k + 8) * 10), 1, 1, p.s.e); });
      E(148, 116 + jy, 4.4, 7.4, INK); R(144, 110 + jy, 8, 9, C('#5e6470')); R(145, 111 + jy, 3, 2, K.white);
      rr2(114, 105 + jy, 26, 20, 5, sk); L(128, 108 + jy, 127, 91 + jy, 7.5, sk); L(125.5, 90 + jy, 125.5, 100 + jy, 1.4, p.s.l); for (let i = 0; i < 3; i++) L(115, 111 + i * 5 + jy, 127, 111 + i * 5 + jy, 1.2, p.s.e); R(119, 111 + jy, 3, 5, GO);
    }, INK);
    if (!o.full) spr(() => { R(GX - 27, 162, 54, 30, p.b.a); shade(p.b.a, () => { R(GX + 12, 160, 20, 30, p.b.d); R(GX - 1, 160, 2, 30, p.b.d); }); }, INK); // short
    at(GX, GY + 171 + br, () => torso(1), S, S);
    at(GX, GY + br, () => head(1, t, o.talk && moving(t), { wide: o.wide, look: o.look, jaw: o.jaw, shut: o.shut }), S, S, o.talk ? sin(t * 5) * .03 : 0);
    spr(() => { for (let i = 0; i <= 15; i++) { const k = i / 15; E(GX - 18 + k * 36, 100 + br + sin(k * PI) * 13, 2.1, 2.1, i % 2 ? GO : GD); } }, INK); // la grosse chaîne du dessin
    stihl(GX - 21, 125 + br, .86, K.o2);
  }
  const sign = () => spr(() => { R(20, 74, 4, 57, K.g2); E(22, 70, 14, 14, K.red); E(22, 70, 10, 10, K.white); num(30, 22, 65, 2, K.ink); });
  function roadside(t) {
    put(skyA); strip(hills, 90); for (let i = 0; i < 9; i++) at(8 + i * 42, 128, () => { R(-2, -14, 4, 16, K.trunk); E(0, -22, 13 + rnd(i) * 5, 13 + rnd(i + 4) * 5, K.leafD); E(-2, -25, 11, 10, K.leaf); E(-5, -29, 4, 3, K.leafL); });
    road(0, 40, 126, 3, 170, 60, 0);
    sign();
  }

  // ---------- Case 5 : le stop ----------
  function scene5(t) {
    const a = t - 19.7; roadside(t);
    guy(t, { wave: a > 1, talk: a > .5 && a < 3.2 });
    bubble(['Y A LES COLLÈGUES,', 'VAS-Y, JE FAIS', 'DU STOP !'], 46, 6, 224, 80, t, 20.2, 24.2);
  }

  function dusty(fn, gx, on) { // recouvre de poussière ce que dessine fn
    gb.d.fill(0); into(gb, fn);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = gb.d[y * W + x]; if (!c) continue; let q = c; if (on && c !== K.ink && c !== K.mouth && c !== K.tongue && (c >> 16 & 255) < 215) { const g = ((c & 255) * 3 + (c >> 8 & 255) * 5 + (c >> 16 & 255)) / 9; q = g < 60 ? K.dstD : g < 150 ? K.dst : K.dstL; if (rnd(x + y * W) < .1) q = c; } px(x + gx, y, q); }
  }

  // ---------- Case 6 : VROOUMM ----------
  function scene6(t) {
    const a = t - 25; roadside(t); const VX = 41, VY = 127; // point de fuite de la route
    const v = 1.25 / (1 + 40 * seg(a, .5, 3.3) ** 1.5), hw = 3 + 167 * v, vx = 40 + 20 * v + hw * .45, vy = 126 + 54 * v, vs = hw * .38 / 28, th = seg(a, .1, .7) * (1 - seg(a, 4.7, 6.3));
    if (a > .5 && a < 4) for (let i = 0; i < 30; i++) { const q = i / 30 * PI * 2 + .05, r = 30 + rnd(i + floor(t * 12)) * 22; L(VX + cos(q) * r, VY + sin(q) * r, VX + cos(q) * (r + 70), VY + sin(q) * (r + 70), i % 3 ? 1.4 : 3, K.white); }
    sign();
    if (a > .5 && a < 4) { const v2 = v * .7, h2 = 3 + 167 * v2, s2 = h2 * .36 / 28; spr(() => at(40 + 20 * v2 + h2 * .3, 126 + 54 * v2, () => { // arrière de la voiture bleue
      R(-25, -9, 10, 11, K.d4); R(15, -9, 10, 11, K.d4); Q([-28, -8, -29, -34, -25, -44, -19, -66, -14, -69, 14, -69, 19, -66, 25, -44, 29, -34, 28, -8], V.b); shade(V.b, () => { R(-30, -20, 60, 14, V.bd); R(-15, -70, 30, 3, V.bl); }); Q([-20, -46, -15, -64, 15, -64, 20, -46], V.gl); R(-28, -42, 8, 12, K.red); R(20, -42, 8, 12, K.red); R(-9, -26, 18, 6, K.white);
    }, s2, s2)); }
    if (a > .5 && a < 4) { spr(() => at(vx, vy, () => { // arrière de la camionnette : cabine, plateau, feux
      R(-25, -9, 11, 11, K.d4); R(14, -9, 11, 11, K.d4); R(-22, -16, 44, 9, K.d2); Q([-24, -44, -21, -76, -17, -79, 17, -79, 21, -76, 24, -44], K.w1); shade(K.w1, () => R(12, -80, 14, 40, K.w2)); R(-17, -72, 34, 19, K.d2); shade(K.d2, () => { E(8, -58, 7, 9, PP[2].h.l); R(-2, -52, 20, 3, INK); }); Q([-14, -55, -8, -70, 0, -70, -6, -55], C('#8fa3a8'));
      R(-31, -46, 62, 31, K.w1); shade(K.w1, () => { R(-31, -46, 62, 3, K.white); R(-31, -20, 62, 5, K.w2); for (const q of [-20, 0, 20]) R(q - .7, -42, 1.4, 21, K.w3); R(-31, -34, 62, 1.5, K.w2); }); R(-31, -28, 5, 9, K.red); R(26, -28, 5, 9, K.red); R(-9, -15, 18, 6, K.white); }, vs, vs)); }
    // l'auto-stoppeur, couvert de poussière
    const gx = a < .45 ? 0 : round(sin(t * 40) * 2 * (1 - seg(a, .5, 1.4)));
    dusty(() => guy(TG, { wide: TG > 25.45 }), gx, a > .9);
    // nuage : du point de fuite vers la droite
    if (th > 0) {
      const col = [[K.dst, K.dstD], [K.dstL, K.dst]];
      spr(() => { for (let i = 0; i < 64; i++) { const k = i / 63, X = mix(vx + 28 * vs + 5, 330, k ** .9), sp = mix(3, 82, k), Y = mix(min(vy, 172) - 3, 112, k ** .8) + (rnd(i) - .5) * 2 * sp + sin(t * 2 + i) * 2 - (1 - th) * 30 * rnd(i + 3), r = mix(6, 42, k) * (.75 + rnd(i + 20) * .5) * cl(th * 1.6 - rnd(i + 60) * .6); if (r > 1 && a > .3 + (1 - k) * .5) puff(X, Y, r, ...col[i % 3 ? 0 : 1]); } }, K.dstD, 2);
      for (let i = 0; i < 16; i++) { const y = 60 + rnd(i) * 110, x = 150 + rnd(i + 9) * 110 + mod(t * 40 * (1 + rnd(i)), 40); if (th > .9) L(x, y, x + 20 + rnd(i + 2) * 30, y, 1.2, i % 2 ? K.dstD : K.dstL); }
      if (th > .8 && a > 1.5) { const bl = [2.4, 2.75, 3.9].some(b => a > b && a < b + .13), k = back(seg(a, 1.5, 1.75)); spr(() => { for (const f of [-1, 1]) at(GX + f * 14, GY - 2, () => { bl ? L(-11, 0, 11, 0, 3, K.ink) : (E(0, 0, 13, 14, K.white), E(a > 3.2 ? 0 : -5, 1, 3, 3.6, K.ink)); }, k, k); }, K.ink, 2); }
    }
    // passage éclair au premier plan
    if (a < .62) { // la voiture bleue passe, la camionnette collée derrière
      const x = 325 - 620 * (TG - 25); speed(340, 10, 170, -1, TG, 26); if (x > -300) car(x + 266, 194, TG, -1.75); if (x < 55) van(x + 266 + 10 + 327, 194, TG, true, -1.75);
    }
    if (a > .35 && a < 4.4) boomText('VROOUMM!', 34, 6, 5, 25.35, t, K.white, .06);
    if (a > 6 && a < 7.3) spr(() => { for (let i = 0; i < 6; i++) { const q = mod(t * 1.5 + i / 6, 1); puff(GX - 18 - q * 46, 84 + sin(i * 2) * 5 - q * 10, 3 + q * 6, K.dstL, K.dst); } }, K.dstD);
    if (a > 6) { big('KOF', 176, 62, 2, 31, t, K.white, K.dstD, .04); big('KOF', 158, 38, 2, 31.5, t, K.white, K.dstD, .04); }
  }

  // ---------- Case 7 : la lumière se rallume, Micky arrive avec son bolide ----------
  function micky(bx, by, t, ph, o) { // bx, by : coin du vélo ; ph : angle du pédalier
    const sk = C('#e8a583'), sd = C('#c67d5e'), se = C('#96543f'), sh = C('#2b3553'), shD = C('#1c2338'), shoe = C('#4a4a52'), b = round(sin(ph * 2) * .8 + sin(t * 3) * .5);
    const leg = (f, a) => { // cuisse, mollet, chaussure sur la pédale
      const hx = bx + 26 + f * 4, hy = by + 18 + b, fx = bx + 31 + cos(a) * 7, fy = by + 43 + sin(a) * 7, dx = fx - hx, dy = fy - hy, d = min(39, hypot(dx, dy)), h = Math.sqrt(400 - d * d / 4), kx = (hx + fx) / 2 + dy / d * h, ky = (hy + fy) / 2 - dx / d * h, u = f > 0;
      spr(() => { L(kx, ky, fx, fy - 2, 9, u ? sk : sd); shade(sk, () => { L(kx - 4, ky + 2, fx - 4, fy, 3, sd); for (let i = 0; i < 6; i++) R(floor(mix(kx, fx, rnd(i)) - 1 + rnd(i + 4) * 4), floor(mix(ky, fy, rnd(i))), 1, 1, sd); }); L(hx, hy, mix(hx, kx, .86), mix(hy, ky, .86), 14, u ? sh : shD); shade(sh, () => L(hx, hy + 6, kx, ky + 6, 4, shD)); E(fx - 1, fy - 1, 4.5, 5, shoe); E(fx + 4, fy + 1, 5.5, 3.4, shoe); shade(shoe, () => R(fx - 6, fy + 2, 18, 4, C('#86868f'))); R(fx + 1, fy - 3, 3, 1, K.g2); R(fx + 2, fy - 1, 3, 1, K.g2); }, INK);
    };
    leg(-1, ph + PI); stamp(MK.velo, bx, by);
    if (o.go > .02) for (const [x, y, r, rx] of [[56, 53, 11, 8], [18, 45, 8, 7]]) for (let i = 0; i < 3; i++) { const a = ph * 1.7 + i * PI / 3; L(bx + x - cos(a) * rx, by + y - sin(a) * r, bx + x + cos(a) * rx, by + y + sin(a) * r, 1, K.g1); }
    const X = bx - 30, Y = by - 99 + b; stamp(MK.buste, X, Y);
    if (mod(t, 2.3) < .12) for (const x of [44, 61]) { R(X + x, Y + 36, 9, 6, sk); R(X + x + 1, Y + 40, 7, 1, se); }
    if (o.talk) { spr(() => { Q([X + 47, Y + 52, X + 66, Y + 52, X + 63, Y + 61, X + 50, Y + 61], K.mouth); R(X + 48, Y + 52, 17, 3, K.white); shade(K.mouth, () => E(X + 56, Y + 61, 5, 3, K.tongue)); }, se); }
    stamp(MK.velo, bx, by, (i, j) => j <= 9 || i >= 38);
    leg(1, ph);
    const fore = (x0, y0, x1, y1, c, d) => spr(() => { L(x0, y0, x1, y1, 8, c); shade(c, () => L(x0, y0 + 4, x1, y1 + 4, 3, d)); E(x1, y1, 4.6, 4.6, c); R(x1 - 1, y1 - 1, 1, 4, d); R(x1 + 1, y1 - 1, 1, 4, d); }, INK);
    if (o.wave) { const w = sin(t * 11) * 4; const hx = bx + 69 + w, hy = Y + 66; fore(bx + 56, Y + 93, hx, hy, sd, se); spr(() => { E(hx, hy, 5.5, 5.5, sk); for (let i = 0; i < 4; i++) L(hx - 4 + i * 2.8, hy - 2, hx - 6 + i * 4 + w * .3, hy - 11 + abs(i - 1.5) * 1.4, 2.5, sk); L(hx - 3, hy + 1, hx - 9, hy - 3, 2.6, sk); shade(sk, () => E(hx + 1, hy + 2, 3, 2.4, sd)); }, INK); } else fore(bx + 56, Y + 93, bx + 61, by + 5, sd, se);
    fore(bx - 2, Y + 94, bx + 32, by + 5, sk, sd);
  }
  function scene7(t) {
    const a = t - 34;
    if (a < 1.2 || (a > 1.27 && a < 1.36)) { // dans le noir
      screen.d.fill(K.ink); const bl = a < .25 || (a > .6 && a < .72); for (const f of [-1, 1]) if (a > .12) bl ? R(GX + f * 11 - 7, GY - 2, 14, 2, K.white) : (E(GX + f * 11, GY - 1, 7, 7.6, K.white), E(GX + f * 11 + (a < .6 ? 0 : -3), GY - 1, 2.2, 2.6, K.ink));
      if (a > .85) big('CLIC!', 110, 74, 4, 34.85, t, K.yel, K.navy, 0); return;
    }
    if (a < 4) { // toujours plein de poussière
      const h = TG - 36.8, lk = a > 2.2 ? -2.4 : h > .5 && h < 1.2 ? -2.4 : h > 1.4 && h < 2.1 ? 2.4 : 0, shut = [.15, 1.27, 2.3, 2.55, 3.4].some(b => h > b && h < b + .12); roadside(t); dusty(() => guy(TG, { wide: true, look: lk, shut }), 0, true);
      bubble(['...'], 160, 30, 222, 82, TG, 39, 40.4);
      spr(() => { for (let i = 0; i < 9; i++) { const q = mod(TG * .8 + rnd(i), 1); puff(GX - 34 + rnd(i + 5) * 68, 40 + rnd(i + 9) * 60 + q * 70, 2.6 * (1 - q), K.dstL, K.dst); } }, K.dstD);
      if (a > 1.95) { big('DRING', 104, 26, 3, 35.95, t, K.yel, K.ink, .04); big('DRING!', 112, 54, 3, 36.7, t, K.yel, K.ink, .04); }
      if (a < 1.5) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((1.5 - a) * 50 > BAY[(y & 3) * 4 + (x & 3)] + 2) px(x, y, K.yelL); return; // éblouissement
    }
    if (a < 11.7) { // plan large : Micky arrive et propose de le déposer
      const go = 1 - seg(a, 4.2, 6.6), bx = 58 - 190 * go ** 2, ph = -12 * go ** 2 * 1.6 + .5, talk = a > 7.7 && a < 10 && moving(t), by = 102 + (go > .02 ? round(abs(sin(t * 16)) * 1.4) : 0); roadside(t);
      E(262, 175, 30, 4, K.grassD); dusty(() => { at(262, 174, () => legs(1, false, t)); at(262 - GX / S, 174 - (GY + 171) / S, () => guy(t, { wide: true, look: -2.4, full: true }), 1 / S, 1 / S); }, 0, true);
      E(bx + 36, 174, 42, 4, K.roadD);
      if (go > .02) spr(() => { for (let i = 0; i < 8; i++) { const q = mod(t * 2 + i / 8, 1); puff(bx + 4 - q * 34, 170 - q * 9, 2 + q * 4, K.paper, K.g1); } }, K.g3);
      micky(bx, by, t, ph, { go, talk, wave: a > 7.6 && a < 10.2 });
      if (a > 5.3 && a < 7.5) { big('MICKY', 181, 12, 3, 39.3, t, K.yel, K.ink); if (a > 5.8) { spr(() => wideC('ET SON BOLIDE !', 181, 42, K.white), K.ink, 1); } }
      bubble(['MONTE,', 'JE TE DÉPOSE !'], 121, 12, 108, 60, t, 41.6, 45.6); return;
    }
    const k = seg(a, 11.9, 12.3), z = 1 + .22 * back(k), f = floor(t * 10); // gros plan : sous le choc
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px(x, y, y / H * 16 > BAY[(y & 3) * 4 + (x & 3)] ? K.navy : K.blue);
    for (let i = 0; i < 44; i++) { const q = i / 44 * PI * 2 + rnd(i + f) * .1, r = 74 + rnd(i * 3 + f) * 26; Q([160 + cos(q) * r, 78 + sin(q) * r * .8, 160 + cos(q - .03) * 330, 78 + sin(q - .03) * 330, 160 + cos(q + .03) * 330, 78 + sin(q + .03) * 330], K.white); }
    const sh = k < 1 || a > 12.3 && a < 13 ? round(sin(t * 60) * 2) : 0;
    dusty(() => at(160 - GX * z, 80 - GY * z, () => guy(t, { wide: true, look: mod(a, 1.6) < .8 ? -2 : 0, jaw: k, drop: seg(a, 12.6, 13.6) }), z, z), sh, true);
    spr(() => { for (let i = 0; i < 10; i++) { const q = mod(t * .9 + rnd(i), 1); puff(120 + rnd(i + 5) * 80, 60 + rnd(i + 9) * 50 + q * 80, 3 * (1 - q), K.dstL, K.dst); } }, K.dstD);
    if (a > 12.1) { big('?!', 62, 40, 6, 46.1, t, K.yel, K.ink, .08); } if (a > 13.9) big('DRING!', 266, 34, 2, 47.9, t, K.yel, K.ink, .04);
  }

  const CUT = [5.5, 11, 15, 19.7, 38, 45.7], SC = [[5.5, scene1], [11, scene2], [15, scene3], [19.7, scene4], [25, scene5], [34, scene6], [99, scene7]];
  const tmp = new Uint32Array(W * H);
  function render(t) {
    TG = t = mod(t, DUR); if (t > 25) t = max(25, t - INS); if (t > 35.9) t = max(35.9, t - WAIT); const DUR0 = DUR - INS - WAIT; // WAIT : il attend tout seul avant Micky
    reset(); SC.find(s => t < s[0])[1](t);
    const d = screen.d; let k = 0; if (t > 7.5 && t < 7.7 || t > 8.5 && t < 8.7 || t > 9.4 && t < 9.6) k = 3; if (t > 12.8 && t < 15) k = 1.5; if (t > 15.4 && t < 18.8) k = 1.2; if (t > 24.3 && t < 25) k = 2; if (t >= 25 && t < 26.2) k = 6 * (1 - (t - 25) / 1.2); if (t > 45.9 && t < 46.4) k = 3;
    if (k) { const f = floor(TG * 24), sx = round((rnd(f) - .5) * 2 * k), sy = round((rnd(f + 99) - .5) * 2 * k); tmp.set(d); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = tmp[cl(y + sy, 0, H - 1) * W + cl(x + sx, 0, W - 1)]; }
    for (const c of CUT) { const q = 1 - abs(t - c) / .22; if (q > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (abs(mod(x + y, 32) - 16) < q * 17) d[y * W + x] = K.ink; }
    const r = t < .5 ? out(t / .5) * 200 : (t > 33 && t < 34) || t > DUR0 - 1 ? (u => u < .45 ? mix(230, 34, out(seg(u, 0, .4))) : mix(34, 0, seg(u, .6, .88)))(t < 35 ? t - 33 : t - DUR0 + 1) : 999, cx = t < 5 || t > 35 ? 160 : 246, cy = t < 5 ? 90 : t > 35 ? 82 : 60;
    if (r < 230) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hypot(x - cx, y - cy) > r) d[y * W + x] = K.ink;
    return d;
  }

  // ---------- Bande-son 8 bits ----------
  function audio(rate) {
    const o = new Float32Array(floor(DUR * rate)); let sd = 1; const noise = () => (sd = (sd * 16807) % 2147483647) / 1073741824 - 1;
    const sq = p => p % 1 < .5 ? 1 : -1, tri = p => abs((p % 1) * 4 - 2) - 1, saw = p => (p % 1) * 2 - 1, pul = p => p % 1 < .25 ? 1 : -1, N = m => 440 * 2 ** ((m - 69) / 12);
    let raw = false; const lag = x => raw ? x : x >= 35.9 ? x + INS + WAIT : x >= 25 ? x + INS : x; const tone = (t0, d, f, v, w = sq, dec = 1) => { let p = 0; const s = floor(lag(t0) * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { const k = i / n; p += (typeof f === 'function' ? f(i / rate, k) : f) / rate; o[s + i] += w(p) * (typeof v === 'function' ? v(k) : v * (1 - k) ** dec) * min(1, i / rate * 200); } };
    const hiss = (t0, d, v, lp) => { let y = 0; const s = floor(lag(t0) * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { y += (noise() - y) * lp; o[s + i] += y * v(i / n); } };
    const hit = (t, d, v, lp) => hiss(t, d, k => v * (1 - k) ** 2, lp), flat = v => k => v * min(1, k * 20, (1 - k) * 20);
    const speak = (a, b, f, v) => { for (let x = a, i = 0; x < b; x += .085, i++) if (i % 6 !== 5) tone(x, .06, f * (1 + rnd(i + a) * .35), v, pul, .5); };
    tone(0, 5.5, a => 78 + 4 * sin(a * 40), flat(.06), saw); tone(5.5, 5.5, a => 95 + a * 6 + 6 * sin(a * 60), flat(.11), saw); tone(11, 4, (a, k) => 90 + 190 * out(cl((a - .5) / 1.5)) + 4 * sin(a * 70), flat(.1), saw); tone(15, 4.7, a => 84 + 4 * sin(a * 50), flat(.05), saw); hiss(5.5, 5.5, flat(.16), .3);
    speak(1.4, 2.6, 230, .06); speak(6.9, 8, 170, .08); speak(12.4, 13.8, 240, .06); speak(15.6, 17.4, 255, .085); speak(20.4, 22.8, 190, .06);
    for (const [x, d] of [[2.6, .12], [2.8, .12], [3.7, .4], [7.4, .35], [7.9, .15], [8.1, .15], [8.6, .6], [9.6, .25], [9.95, .7], [22.9, .15], [23.1, .4]]) { const v = x > 7 && x < 12 ? .13 : .05; tone(x, d, 415, flat(v), sq); tone(x, d, 523, flat(v), sq); }
    [7.6, 8.6, 9.5].forEach(x => hit(x, .25, 1, .15));
    const bs = [45, 45, 48, 45, 50, 48, 45, 43], ml = [69, 0, 72, 71, 69, 0, 76, 74, 72, 0, 71, 69, 68, 71, 69, 0];
    for (let i = 0, x = .4; x < 19.6; i++, x += .15) { tone(x, .13, N(bs[(i >> 1) % 8] - 0 + (i % 2 ? 12 : 0)), .13, tri); if (x > 5.5 && ml[i % 16]) tone(x, .13, N(ml[i % 16]), .04); if (i % 4 === 0) hit(x, .09, .6, .08); if (i % 4 === 2) hit(x, .06, .2, .9); }
    [64, 67, 69, 71, 69, 67, 64, 62].forEach((m, i) => [0, 1].forEach(r => { const x = 19.9 + (i + r * 8) * .3; if (x < 24) { tone(x, .28, N(m + 12), .05, tri); if (i % 2 === 0) tone(x, .25, N(m - 24), .11, tri); } })); // petit air tranquille au bord de la route
    tone(21.5, 3.5, (a, k) => 100 + 150 * k, k => .16 * k * k, saw); hiss(22, 3, k => .5 * k * k * k, .3);
    tone(25, 3.4, (a, k) => 270 * (1 - k * .75) + 12 * sin(a * 80), k => .32 * (1 - k) ** 1.6, saw); hiss(25, 4.6, k => 1.1 * (1 - k) ** 2, .16); hit(25.1, .7, 1.5, .07);
    [27.4, 27.75, 28.9].forEach(x => { tone(x, .07, 900, .09, tri); }); for (let x = 29.2; x < 33.4; x += .75) for (let i = 0; i < 4; i++) tone(x + i * .05, .035, 3900, .03, tri); // silence, grillons
    [31, 31.5, 31.7].forEach(x => { hit(x, .16, .9, .25); tone(x, .12, (a, k) => 190 - 70 * k, .1, saw); }); [57, 56, 55, 54].forEach((m, i) => tone(32.1 + i * .3, i === 3 ? .8 : .28, a => N(m) * (1 + sin(a * 36) * .012), .1, sq)); 
    tone(24.99, .8, (a, k) => 230 * (1 - k * .45) + 6 * sin(a * 70), k => .2 * sin(PI * min(1, k + .15)), saw); hiss(24.99, .95, k => .6 * sin(PI * k), .2); [24.6, 24.985].forEach(x => { tone(x, .28, 415, flat(.09), sq); tone(x, .28, 523, flat(.09), sq); }); // la bleue passe, klaxonnée
    raw = true; for (let x = 36.6; x < 40.4; x += .75) for (let i = 0; i < 4; i++) tone(x + i * .05, .035, 3900, .035, tri); [39.2, 39.45, 39.7].forEach(x => tone(x, .1, 330, .06, tri)); raw = false; // seul avec les grillons
    // Micky : clic, sonnette, petit air de vélo, voix, choc
    hit(34.85, .05, 1.2, .8); tone(35.2, .12, 1300, .08, tri); const bell = x => { for (let i = 0; i < 9; i++) tone(x + i * .045, .09, i % 2 ? 2350 : 2790, .1, tri); }; [35.95, 36.7, 39.0, 47.9].forEach(bell);
    [60, 64, 67, 72, 71, 67, 64, 67, 65, 69, 72, 77, 76, 72, 67, 72].forEach((m, i) => { const x = 38.2 + i * .2; tone(x, .17, N(m + 12), .06, sq); tone(x, .15, N(i % 2 ? 55 : i < 8 ? 48 : 53), .13, tri); if (i % 2) hit(x, .05, .2, .9); });
    for (let x = 38.3; x < 40.2; x += .22) tone(x, .09, (a, k) => 1500 + 500 * k, .025, sq); tone(40.3, .35, (a, k) => 2100 - 300 * k, .05, sq); // roulettes, frein
    speak(41.8, 43.8, 165, .08); [[60, 64, 67], [65, 69, 72]].forEach((c, i) => c.forEach(m => tone(41.6 + i * 1.6, 1.4, N(m), .035, tri)));
    hit(45.95, .5, 1.5, .1); [48, 54, 57, 63].forEach(m => tone(45.95, 1.6, a => N(m) * (1 + sin(a * 45) * .01), .09, saw)); tone(46.6, .9, (a, k) => 700 - 420 * k, .06, tri); [55, 54, 53, 52].forEach((m, i) => tone(48.5 + i * .28, i === 3 ? .9 : .26, a => N(m) * (1 + sin(a * 36) * .012), .1, sq));
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.5) * .8;
    return o;
  }
  G.COLLE = { W, H, DUR, SCENES, render, audio };
})(globalThis);
