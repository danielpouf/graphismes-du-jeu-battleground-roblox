// « Ça colle ! » : six cases de BD animées. COLLE.render(t) dessine l'image du temps t, COLLE.audio(rate) fabrique le son.
(function (G) {
  const { W, H, C, K, buf, screen, at, R, E, Q, L, shade, spr, sky, glyph, BAY, cl, seg, mix, out, back, rnd, into, reset, skew, px, inBox } = G.PIX;
  const { floor, ceil, min, max, abs, sin, cos, PI, hypot, round } = Math;
  const DUR = 34, SCENES = [[0, 'Le rétro'], [5.5, 'Avance !'], [11, 'Le compteur'], [15, 'Limité à 30'], [19.7, 'Le stop'], [25, 'Vrooumm !']];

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

  // ---------- La camionnette et la voiture, de profil ----------
  function wheel2(x, y, r, a) { E(x, y, r, r, K.d4); E(x, y, r * .62, r * .62, K.w3); E(x, y, r * .5, r * .5, K.w2); for (let i = 0; i < 5; i++) L(x, y, x + cos(a + i * 1.257) * r * .5, y + sin(a + i * 1.257) * r * .5, 1.4, K.w4); E(x, y, 2, 2, K.d2); }
  function driver(x, y, talk) { // le conducteur qui râle, regard à droite
    Q([x - 16, y + 26, x - 10, y + 13, x + 8, y + 13, x + 14, y + 26], K.o2); R(x - 4, y + 7, 9, 8, K.tan2); E(x, y, 12, 13, K.tan1); shade(K.tan1, () => E(x - 10, y + 4, 6, 14, K.tan2)); Q([x + 10, y - 2, x + 17, y + 4, x + 10, y + 5], K.tan1);
    Q([x - 14, y + 5, x - 16, y - 8, x - 12, y - 17, x - 6, y - 14, x - 2, y - 20, x + 3, y - 14, x + 9, y - 17, x + 10, y - 9, x + 2, y - 7, x - 4, y - 4, x - 6, y + 5], K.hr); L(x - 8, y - 12, x + 2, y - 13, 1.4, K.hrL);
    E(x - 4, y + 2, 2.4, 3.4, K.tan2); R(x + 5, y - 4, 5, 4, K.white); R(x + 8, y - 3, 2, 3, K.ink); L(x + 3, y - 8, x + 11, y - 5, 2, K.ink);
    if (talk) { E(x + 8, y + 8, 4, 4.4, K.mouth); R(x + 5, y + 5, 7, 2, K.white); } else L(x + 5, y + 9, x + 11, y + 8, 1.6, K.mouth);
  }
  function van(x, y, t, talk) {
    const j = round(sin(t * 31) * .9);
    spr(() => at(round(x), y, () => {
      at(0, j, () => {
        Q([-90, -106, 90, -106, 104, -102, 132, -66, 146, -56, 149, -38, 149, -13, -90, -13], K.w1);
        shade(K.w1, () => { R(-90, -30, 250, 20, K.w2); R(-90, -106, 200, 3, K.white); R(-90, -44, 250, 6, K.o2); Q([134, -66, 150, -56, 150, -46, 136, -56], K.w2); });
        Q([60, -97, 93, -97, 119, -64, 119, -57, 60, -57], K.d3); Q([63, -94, 91, -94, 114, -64, 114, -60, 63, -60], K.glass); 
        const dx = 84, dy = -78; inBox([63, -96, 48, 37], () => driver2(dx, dy, talk)); L(68, -66, 74, -92, 2, K.white);
        Q([99, -99, 105, -97, 131, -65, 124, -63], K.glassD); L(104, -94, 126, -67, 1.4, K.white);
        R(56, -100, 1, 86, K.w3); R(124, -56, 1, 26, K.w3); R(62, -49, 9, 3, K.w4); Q([119, -72, 127, -76, 129, -62, 121, -61], K.d2);
        R(138, -50, 10, 11, K.yelL); R(138, -50, 10, 2, K.white); R(128, -19, 24, 7, K.d1); R(142, -34, 7, 9, K.d2); for (const q of [-32, -29]) R(143, q, 6, 1, K.w3);
        E(110, -14, 20, 19, K.d3); E(-20, -14, 20, 19, K.d3);
      });
      wheel2(110, -14, 16, t * 26); wheel2(-20, -14, 16, t * 26);
    }));
  }
  function driver2(x, y, talk) { at(x, y, () => driver(0, 0, talk)); }
  function car(x, y, t, sc = 1) {
    const j = round(sin(t * 27 + 2));
    spr(() => at(round(x), y, () => {
      at(0, j, () => {
        Q([0, -20, 3, -36, 14, -41, 30, -62, 78, -62, 100, -41, 124, -34, 129, -20, 127, -10, 2, -10], K.t1); shade(K.t1, () => { R(0, -20, 130, 12, K.t2); R(0, -13, 130, 5, K.t3); R(28, -62, 52, 2, K.white); });
        Q([15, -40, 30, -59, 37, -59, 27, -40], K.d2); Q([31, -40, 40, -58, 56, -58, 56, -40], K.glassD); Q([59, -40, 59, -58, 76, -58, 94, -40], K.glassD);
        shade(K.glassD, () => { L(86, -40, 92, -56, 2, K.glass); L(34, -40, 42, -56, 2, K.glass); });
        inBox([59, -57, 34, 17], () => { E(72, -46, 7, 8, K.sk1); R(78, -46, 2, 3, K.sk2); Q([60, -38, 60, -52, 65, -57, 74, -57, 77, -52, 71, -51, 69, -44, 70, -38], K.b2); L(63, -52, 62, -40, 1.4, K.b3); R(74, -48, 3, 3, K.ink); R(70, -47, 4, 1, K.ink); R(75, -42, 3, 1, K.lip); });
        R(57, -40, 1, 28, K.t3); R(62, -34, 7, 2, K.t3); R(1, -34, 6, 9, K.red); R(1, -34, 6, 2, C('#ff9a8a')); R(121, -31, 7, 7, K.yelL); R(-3, -17, 10, 6, K.d1); R(121, -17, 10, 6, K.d1); R(-4, -9, 8, 3, K.w4);
        E(26, -11, 14, 13, K.d3); E(100, -11, 14, 13, K.d3);
      });
      wheel2(26, -10, 11, t * 30); wheel2(100, -10, 11, t * 30);
    }, sc, sc));
  }
  function vanFace(x, y, s, t, flash) { // vue de face (dans le rétro), origine au sol
    at(x, y, () => {
      R(-27, -8, 13, 10, K.d4); R(14, -8, 13, 10, K.d4); Q([-29, -40, -25, -72, 25, -72, 29, -40, 30, -6, -30, -6], K.w1); shade(K.w1, () => { R(-32, -14, 64, 9, K.w2); R(-32, -30, 64, 4, K.o2); });
      Q([-25, -42, -21, -67, 21, -67, 25, -42], K.d2); E(9, -50, 8, 9, K.tan1); Q([0, -53, 1, -62, 9, -66, 17, -61, 18, -53, 9, -57], K.hr); L(3, -54, 8, -51, 1.6, K.ink); L(11, -51, 16, -54, 1.6, K.ink); E(9, -45, 3, 2.4, K.mouth);
      R(-37, -46, 7, 11, K.d2); R(30, -46, 7, 11, K.d2); R(-13, -25, 26, 11, K.d3); for (let i = 0; i < 3; i++) R(-11, -23 + i * 3, 22, 1, K.w3);
      E(-21, -20, 6, 5, flash ? K.white : K.yelL); E(21, -20, 6, 5, flash ? K.white : K.yelL);
    }, s, s);
  }

  // ---------- Case 1 : dans la voiture ----------
  function scene1(t) {
    put(skyA); strip(hills, floor(t * 3)); road(t, 176, 92, 5, 210, 176, 6);
    for (let i = 0; i < 6; i++) { const z = mod(i / 6 + t * .75, 1) ** 2.4, f = i % 2 ? 1 : -1, x = 176 + f * (14 + z * 260), s = .12 + z * 2.2; if (z > .004) at(x, 93 + z * 70, () => { R(-2, -30, 4, 30, K.trunk); E(0, -36, 14, 16, K.leafD); E(-2, -38, 11, 12, K.leaf); }, s, s); }
    const j = round(sin(t * 24) * .8);
    at(0, j, () => {
      // montants, toit, tableau de bord
      Q([0, -4, 320, -4, 320, 16, 262, 9, 40, 9, 0, 20], K.d2); Q([286, 0, 330, 0, 330, 190, 306, 190, 300, 118, 270, 9], K.d3); Q([300, 24, 316, 60, 324, 112, 312, 112], K.glass);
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
    // volant et conductrice de dos
    spr(() => at(0, j, () => {
      let p; for (let i = 0; i <= 30; i++) { const a = i / 30 * PI * 2, q = [104 + cos(a) * 25 + sin(a) * 5, 148 + sin(a) * 33]; if (p) L(...p, ...q, 6, K.d4); p = q; } L(104, 148, 84, 150, 6, K.d4); L(104, 148, 122, 140, 5, K.d4); E(103, 148, 9, 10, K.d1);
    }));
    const look = seg(t, .9, 1.2) * (1 - seg(t, 4.4, 4.7));
    spr(() => at(round(look * 3), j, () => {
      Q([-10, 190, -6, 150, 20, 136, 60, 138, 80, 152, 84, 190], K.top); shade(K.top, () => Q([-10, 190, -10, 140, 14, 140, 18, 190], K.topD));
      L(68, 154, 92, 160, 15, K.top); L(92, 160, 116, 124, 9, K.sk2); E(118, 121, 7, 6, K.sk1); for (let i = 0; i < 3; i++) R(114, 118 + i * 3, 9, 1, K.sk3);
      E(52, 98, 26, 28, K.sk2); Q([72, 92, 80 + look * 3, 101, 74, 106], K.sk2); // profil
      L(70, 90, 82, 91, 1.6, K.ink); L(66, 91, 72, 90, 2, K.ink); E(75, 92, 3, 3.6, K.ink); E(75, 92, 1.8, 2.4, K.white); L(68, 84, 78, 88, 2, K.b4); L(68, 112, 76, 111 + (floor(t * 9) % 2 && t > 1.3 && t < 4 ? 3 : 0), 2, K.lip);
      Q([10, 164, 12, 90, 22, 74, 40, 66, 60, 68, 74, 80, 67, 84, 62, 100, 62, 126, 66, 158, 52, 168, 44, 160, 34, 170, 24, 160], K.b2);
      shade(K.b2, () => { for (let i = 0; i < 9; i++) L(20 + i * 5, 74 + abs(i - 5) * 3, 14 + i * 6, 168, 1.6, i % 3 ? K.b3 : K.b1); E(42, 78, 17, 4, K.b1); Q([8, 170, 8, 90, 16, 80, 19, 170], K.b3); });
    }));
    bubble(["QUES CE QU'IL", 'ME COLLE LUI !'], 6, 12, 66, 66, t, 1.2, 4.9);
  }
  function rr2(x, y, w, h, r, c) { R(x + r, y, w - 2 * r, h, c); R(x, y + r, w, h - 2 * r, c); for (const a of [x + r, x + w - r]) for (const b of [y + r, y + h - r]) E(a, b, r, r, c); }

  // ---------- Case 2 : pare-chocs contre pare-chocs ----------
  function scene2(t) {
    const a = t - 5.5; street(t * 420, t);
    const bump = [2.1, 3.1, 4].reduce((s, b) => s + max(0, 1 - abs(a - b) * 5), 0), vx = mix(-190, 18, back(seg(a, .1, 1.2))) + bump * 10, cx = 188 + sin(t * 3) * 3 + bump * 6;
    speed(W + 10, 20, 140, -1, t, 9); speed(150, 30, 120, -1, t + 3, 7);
    spr(() => { for (let i = 0; i < 14; i++) { const q = mod(t * 2.4 + i / 14, 1); puff(cx - 6 - q * 60, 160 - q * 10, 3 + q * 7, K.paper, K.g1); puff(vx - 70 - q * 50, 164 - q * 12, 4 + q * 8, K.paper, K.g1); } }, C('#8d87ab'));
    car(cx, 165, t); van(vx, 170, t, a > 1.3 && a < 4.6 && floor(t * 9) % 2);
    if (bump > .3) for (let i = 0; i < 7; i++) { const q = -1.6 + i * .5; L(170 + cos(q) * 8, 128 + sin(q) * 8, 170 + cos(q) * 18, 128 + sin(q) * 18, 2, K.yel); }
    bubble(['AVANCE LAA !'], 40, 12, 92, 66, t, 6.7, 10.7, K.red);
    const bp = seg(a, 1.9, 2.1) * (floor((a - 1.9) * 2.2) % 2 ? .86 : 1); if (bp > 0 && a < 5.3) {
      const s = back(bp); spr(() => at(206, 60, () => { const p = []; for (let i = 0; i < 28; i++) { const q = i / 28 * PI * 2, r = i % 2 ? 24 : 36 + rnd(i + floor(t * 10)) * 5; p.push(cos(q) * r * 1.25, sin(q) * r * .8); } Q(p, K.yel); Q([-22, 14, -8, 20, -34, 48, -30, 32, -40, 30], K.yel); Q(p.map(v => v * .8), K.white); }, s, s), K.ink, 2);
      if (bp > .8) big('BIP!', 208, 50, 2.4, 7.45, t, K.red, K.white, 0);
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
    bubble(['IL EST FOU CE MEC !'], 85, 6, 160, 45, t, 12.2, 14.9);
  }
  const wideC = (s, cx, y, c) => wide(s, round(cx - len(s) / 2), y, c);

  // ---------- Case 4 : la conductrice ----------
  function scene4(t) {
    const a = t - 15, j = round(sin(t * 28) * 1.2), z = 1 + .06 * out(seg(a, 0, .4)); street(-t * 300, t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y < 24 || y > 128 || x > 236 && x < 252 || x < 14 || x + y * .1 > 316 || (x > 88 && x < 104)) px(x, y, y < 24 ? K.d2 : x > 236 || x < 14 || y > 128 ? K.d3 : K.d2);
    R(0, 128, W, 3, K.d1); for (let i = 0; i < 9; i++) { const f = floor(t * 14), y = 34 + rnd(i + f) * 88; L(256 + rnd(i * 3 + f) * 20, y, 290 + rnd(i * 5 + f) * 20, y + 8, 1.2, K.white); }
    spr(() => { rr2(82, 58, 30, 130, 9, K.d1); rr2(156, 58, 30, 130, 9, K.d1); }); // siège
    const open = a > .5 && a < 3.7 ? (floor(t * 9) % 2 ? 1 : .45) : .35;
    spr(() => at(134, 100 + j, () => {
      Q([-52, -20, -46, -58, -20, -78, 22, -78, 48, -56, 54, -18, 56, 30, 44, 44, 34, 36, -36, 36, -46, 46, -56, 30], K.b3); // cheveux derrière
      R(-13, 34, 26, 30, K.sk3); Q([-62, 90, -56, 66, -30, 57, -13, 54, 0, 62, 13, 54, 30, 57, 58, 66, 64, 90], K.top); shade(K.top, () => { Q([30, 50, 70, 60, 70, 90, 38, 90], K.topD); }); Q([-13, 50, 0, 63, 13, 50], K.sk2);
      Q([-38, -30, -34, -52, 0, -64, 34, -52, 38, -30, 37, 8, 27, 32, 10, 48, 0, 50, -10, 48, -27, 32, -37, 8], K.sk1); shade(K.sk1, () => { Q([22, -60, 44, -60, 44, 40, 6, 52, 24, 28, 31, 0], K.sk2); Q([-40, -60, 40, -60, 40, -36, 0, -44, -40, -36], K.sk2); E(-24, 13, 9, 5, C('#ff9f8a')); E(23, 13, 8, 5, C('#ff8f7a')); });
      // sourcils, yeux mi-clos, lunettes
      L(-34, -27, -8, -16, 4, K.b4); L(34, -27, 8, -16, 4, K.b4); L(-3, -22, -2, -15, 1.4, K.sk3); L(3, -22, 2, -15, 1.4, K.sk3);
      for (const f of [-1, 1]) {
        rr2(f * 19 - 16, -14, 32, 24, 7, K.d4); rr2(f * 19 - 14, -12, 28, 20, 6, C('#fff3e6')); shade(C('#fff3e6'), () => { rr2(f * 19 - 14, -12, 28, 20, 6, f > 0 ? K.sk2 : K.sk1); });
        E(f * 19, 0, 10, 5.5, K.white); E(f * 19 + (a > 2 ? 2 : 0), 0, 4.6, 5, C('#3f7fc0')); E(f * 19 + (a > 2 ? 2 : 0), 0, 2.4, 3, K.ink); R(f * 19 - 11, -7, 22, 5, f > 0 ? K.sk2 : K.sk1); L(f * 19 - 11, -2, f * 19 + 11, -2, 2, K.ink); L(f * 19 - 9, 6, f * 19 - 3, -9, 1.3, K.white);
      }
      L(-4, -5, 4, -5, 2.4, K.d4); L(-35, -5, -40, -8, 2.4, K.d4); L(35, -5, 40, -8, 2.4, K.d4);
      L(-3, 15, -1, 17, 1.6, K.sk3); L(3, 15, 1, 17, 1.6, K.sk3);
      { const h = 5 + open * 8, y = 31; Q([-15, y - h * .6, -8, y - h * .8, 8, y - h * .8, 15, y - h * .6, 17, y + h * .8, 10, y + h, -10, y + h, -17, y + h * .8], K.lip); Q([-13, y - h * .5, 13, y - h * .5, 14, y + h * .7, -14, y + h * .7], K.mouth); shade(K.mouth, () => { R(-14, y - h * .5, 28, min(5, h * .6), K.white); R(-14, y + h * .7 - min(4, h * .5), 28, 5, K.white); for (let i = -10; i < 12; i += 5) R(i, y - h, 1, h * 2, K.g2); }); }
      // mèches de devant, raie au milieu
      Q([2, -72, -10, -60, -26, -40, -36, -12, -40, 22, -52, 36, -56, 8, -54, -30, -44, -60, -22, -80], K.b2); Q([-2, -72, 12, -60, 28, -40, 36, -12, 40, 20, 52, 36, 58, 8, 54, -30, 46, -58, 24, -80], K.b2); Q([-24, -78, 0, -86, 26, -78, 4, -68, -4, -68], K.b2);
      shade(K.b2, () => { for (let i = 0; i < 6; i++) { L(-4 - i * 5, -74 + i * 2, -42 - i * 2.4, 26 - i * 4, 1.4, i % 2 ? K.b1 : K.b3); L(4 + i * 5, -74 + i * 2, 42 + i * 2.4, 26 - i * 4, 1.4, i % 2 ? K.b3 : K.b1); } });
    }, z, z));
    if (a > .4) { const s = 1 + sin(t * 14) * .15; spr(() => at(170, 42 + j, () => { for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { L(x * 3, y * 8, x * 3, y * 3, 2.6, K.red); L(x * 3, y * 3, x * 8, y * 3, 2.6, K.red); } }, s, s), K.white); } // veine
    if (a > .4) spr(() => { for (let i = 0; i < 6; i++) { const q = mod(t * 2 + i / 6, 1); puff((i % 2 ? 74 : 194) + (i % 2 ? -1 : 1) * q * 26, 84 - q * 26, 9 * sin(q * PI), K.white, K.g1); } }, K.g3);
    bubble(["C'EST LIMITÉ", 'À 30 ENFOIRÉ !'], 206, 26, 158, 124, t, 15.4, 19.4, K.red);
  }

  // ---------- L'auto-stoppeur ----------
  const gb = buf(W, H);
  function guy(t, o) { // buste, bras tendu vers la gauche, pouce levé
    const jy = o.wave ? sin(t * 7) * 3 : 0, hx = 236, br = sin(t * 2.5) * .8;
    L(222, 118 + br, 178, 122 + jy * .5, 17, K.d3); L(182, 122 + jy * .5, 140, 116 + jy, 11, K.tan1); shade(K.tan1, () => { L(186, 128 + jy * .5, 140, 122 + jy, 5, K.tan2); });
    rr2(118, 107 + jy, 23, 19, 5, K.tan1); L(131, 109 + jy, 130, 94 + jy, 7, K.tan1); for (let i = 0; i < 3; i++) L(119, 112 + i * 5 + jy, 130, 112 + i * 5 + jy, 1.2, K.tan3); E(142, 118 + jy, 3, 6.5, K.goldD); E(142, 117 + jy, 2, 5, K.gold);
    at(0, br, () => {
      Q([196, 190, 202, 122, 212, 110, 232, 104, 244, 104, 264, 110, 276, 122, 284, 190], K.d2); shade(K.d2, () => { Q([256, 100, 290, 100, 290, 190, 264, 190], K.d4); L(214, 112, 206, 132, 2, K.d1); });
      L(273, 126, 284, 156, 17, K.d3); L(284, 158, 280, 186, 11, K.tan2); R(228, 86, 17, 22, K.tan3); Q([226, 104, 247, 104, 237, 113], K.tan2);
      for (let i = 0; i <= 12; i++) { const k = i / 12, x = 222 + k * 30, y = 106 + sin(k * PI) * 15; E(x, y, 2.4, 2.4, i % 2 ? K.gold : K.goldD); }
      stihl(209, 134, 1.15, K.o2);
      const h = o.turn || 0; // tête
      E(hx - 23 + h, 68, 5, 8, K.tan2); E(hx + 23 + h, 68, 5, 8, K.tan3); E(hx + 24, 76, 1.6, 1.6, K.gold);
      Q([hx - 22, 46, hx + 22, 46, hx + 23, 70, hx + 16, 88, hx + 5, 97, hx - 5, 97, hx - 16, 88, hx - 23, 70], K.tan1); shade(K.tan1, () => { Q([hx + 12, 40, hx + 30, 40, hx + 30, 92, hx + 2, 98, hx + 14, 80], K.tan2); R(hx - 25, 44, 50, 6, K.tan2); });
      Q([hx - 24, 60, hx - 26, 42, hx - 19, 31, hx - 13, 33, hx - 9, 26, hx - 2, 31, hx + 5, 25, hx + 10, 31, hx + 18, 29, hx + 20, 36, hx + 27, 42, hx + 24, 60, hx + 20, 49, hx + 4, 46, hx - 8, 49, hx - 19, 49], K.hr); shade(K.hr, () => { for (let i = 0; i < 9; i++) L(hx - 20 + i * 5, 46, hx - 16 + i * 5, 34, 1.4, K.hrL); });
      for (const f of [-1, 1]) { const x = hx + f * 10 + h; L(x - 6, 57 + (o.sad ? f * 1.5 : 0), x + 6, 57 - (o.sad ? f * 1.5 : 0), 2.4, K.hr); E(x, 65, 5.4, o.wide ? 5.4 : 3.6, K.white); E(x + (o.look || 0), 65, 2.4, 2.8, K.ink); if (!o.wide) { R(x - 6, 60, 12, 3, K.tan1); L(x - 5, 63, x + 5, 63, 1.6, K.ink); } if (mod(t, 2.9) < .13) { E(x, 65, 5.6, 5.6, K.tan1); L(x - 5, 65, x + 5, 65, 1.6, K.ink); } }
      L(hx - 1 + h, 68, hx - 4 + h, 76, 1.6, K.tan3); L(hx - 4 + h, 76, hx + 2 + h, 77, 1.6, K.tan3); Q([hx - 11 + h, 84, hx - 4 + h, 79, hx + 5 + h, 79, hx + 12 + h, 84, hx + 5 + h, 83, hx - 4 + h, 83], K.hr);
      if (o.talk && floor(t * 9) % 2) E(hx + h, 88, 5, 3.4, K.mouth); else L(hx - 4 + h, 87, hx + 5 + h, o.sad ? 88 : 86, 1.6, K.tan3); Q([hx - 5, 92, hx + 5, 92, hx + 3, 97, hx - 3, 97], K.hr);
    });
  }
  function roadside(t) {
    put(skyA); strip(hills, 90); for (let i = 0; i < 9; i++) at(8 + i * 42, 128, () => { R(-2, -14, 4, 16, K.trunk); E(0, -22, 13 + rnd(i) * 5, 13 + rnd(i + 4) * 5, K.leafD); E(-2, -25, 11, 10, K.leaf); E(-5, -29, 4, 3, K.leafL); });
    road(0, 40, 126, 3, 170, 60, 0);
    spr(() => { R(20, 74, 4, 62, K.g2); E(22, 70, 14, 14, K.red); E(22, 70, 10, 10, K.white); num(30, 22, 65, 2, K.ink); });
  }

  // ---------- Case 5 : le stop ----------
  function scene5(t) {
    const a = t - 19.7; roadside(t); const far = seg(a, 1.6, 4.8);
    if (far > 0) { const s = .08 + far * .4, y = 129 + far * 12, x = 42 + far * 26 + (floor(t * 12) % 2 ? .6 : 0); spr(() => { for (let i = 0; i < 9; i++) { const q = mod(t * 1.8 + i / 9, 1); puff(x + (i % 2 ? 1 : -1) * q * 26 * s * 2.4, y - 4 - q * 26 * s, (4 + q * 12) * s * 1.8, K.dstL, K.dst); } }, K.dstD); spr(() => vanFace(x, y, s, t, floor(t * 5) % 2)); if (floor(t * 5) % 2 && far > .3) glow(x, y - 20 * s, 8 + far * 8, K.white); }
    spr(() => guy(t, { wave: a > 1, talk: a > .5 && a < 3.2, look: a > 3.4 || a < .5 ? -2 : 0 }));
    bubble(['YA LES COLLÈGUES', 'VASY JE FAIS', 'DU STOP'], 56, 8, 214, 78, t, 20.2, 24.2);
  }

  // ---------- Case 6 : VROOUMM ----------
  function scene6(t) {
    const a = t - 25; roadside(t); const VX = 62, VY = 100;
    const far = out(seg(a, .5, 3.2)), th = seg(a, .1, .7) * (1 - seg(a, 4.7, 6.3)), dusty = a > .5;
    if (a > .5 && a < 4) for (let i = 0; i < 30; i++) { const q = i / 30 * PI * 2 + .05, r = 30 + rnd(i + floor(t * 12)) * 22; L(VX + cos(q) * r, VY + sin(q) * r, VX + cos(q) * (r + 70), VY + sin(q) * (r + 70), i % 3 ? 1.4 : 3, K.white); }
    if (a > .5 && a < 4) { const s = mix(1.4, .1, far), x = mix(-20, VX, far), y = mix(190, VY + 6, far); spr(() => at(x, y, () => { R(-26, -8, 13, 10, K.d4); R(13, -8, 13, 10, K.d4); R(-28, -74, 56, 68, K.w1); shade(K.w1, () => { R(-28, -30, 56, 5, K.o2); R(-28, -14, 56, 9, K.w3); R(-1, -74, 2, 60, K.w3); }); R(-23, -66, 19, 20, K.d2); R(4, -66, 19, 20, K.d2); R(-28, -28, 6, 12, K.red); R(22, -28, 6, 12, K.red); R(-8, -22, 16, 6, K.white); }, s, s)); }
    // l'auto-stoppeur, couvert de poussière
    into(gb, () => { gb.d.fill(0); }); into(gb, () => spr(() => guy(t, { sad: dusty, wide: dusty, look: a < 5 ? -2 : 0, talk: a > 6 && a < 7.2 })));
    const gx = a < .45 ? 0 : round(sin(t * 40) * 2 * (1 - seg(a, .5, 1.4)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = gb.d[y * W + x]; if (!c) continue; let q = c; if (dusty && c !== K.ink && c !== K.white) { const g = ((c & 255) * 3 + (c >> 8 & 255) * 5 + (c >> 16 & 255)) / 9; q = g < 60 ? K.dstD : g < 150 ? K.dst : K.dstL; if (rnd(x + y * W) < .1) q = c; } px(x + gx, y, q); }
    // nuage : du point de fuite vers la droite
    if (th > 0) {
      const col = [[K.dst, K.dstD], [K.dstL, K.dst]];
      spr(() => { for (let i = 0; i < 64; i++) { const k = i / 63, X = mix(VX + 14, 330, k ** .9), sp = mix(3, 82, k), Y = mix(VY + 2, 112, k) + (rnd(i) - .5) * 2 * sp + sin(t * 2 + i) * 2 - (1 - th) * 30 * rnd(i + 3), r = mix(6, 42, k) * (.75 + rnd(i + 20) * .5) * cl(th * 1.6 - rnd(i + 60) * .6); if (r > 1 && a > .3 + (1 - k) * .5) puff(X, Y, r, ...col[i % 3 ? 0 : 1]); } }, K.dstD, 2);
      for (let i = 0; i < 16; i++) { const y = 60 + rnd(i) * 110, x = 150 + rnd(i + 9) * 110 + mod(t * 40 * (1 + rnd(i)), 40); if (th > .9) L(x, y, x + 20 + rnd(i + 2) * 30, y, 1.2, i % 2 ? K.dstD : K.dstL); }
      if (th > .8 && a > 1.5) { const bl = [2.4, 2.75, 3.9].some(b => a > b && a < b + .13), k = back(seg(a, 1.5, 1.75)); spr(() => { for (const f of [-1, 1]) at(236 + f * 14, 66, () => { bl ? L(-11, 0, 11, 0, 3, K.ink) : (E(0, 0, 13, 14, K.white), E(a > 3.2 ? 0 : -5, 1, 3, 3.6, K.ink)); }, k, k); }, K.ink, 2); }
    }
    // passage éclair au premier plan
    if (a < .62) { const x = mix(420, -420, seg(a, 0, .6)); speed(340, 10, 170, -1, t, 26); spr(() => at(x, 210, () => { Q([-110, -170, -70, -190, 330, -190, 330, -20, -130, -20, -130, -90], K.w1); shade(K.w1, () => { R(-140, -80, 480, 14, K.o2); R(-140, -50, 480, 40, K.w2); }); Q([-98, -160, -66, -176, -10, -176, -10, -110, -112, -110], K.d2); wheel2(-60, -26, 32, -t * 30); wheel2(240, -26, 32, -t * 30); })); }
    if (a > .35 && a < 4.4) boomText('VROOUMM!', 34, 14, 5, 25.35, t, K.white, .06);
    if (a > 6 && a < 7.3) spr(() => { for (let i = 0; i < 6; i++) { const q = mod(t * 1.5 + i / 6, 1); puff(228 - q * 46, 88 + sin(i * 2) * 5 - q * 10, 3 + q * 6, K.dstL, K.dst); } }, K.dstD);
    if (a > 6) { big('KOF', 180, 58, 2, 31, t, K.white, K.dstD, .04); big('KOF', 164, 38, 2, 31.5, t, K.white, K.dstD, .04); }
  }

  const CUT = [5.5, 11, 15, 19.7], SC = [[5.5, scene1], [11, scene2], [15, scene3], [19.7, scene4], [25, scene5], [99, scene6]];
  const tmp = new Uint32Array(W * H);
  function render(t) {
    t = mod(t, DUR); reset(); SC.find(s => t < s[0])[1](t);
    const d = screen.d; let k = 0; if (t > 7.5 && t < 7.7 || t > 8.5 && t < 8.7 || t > 9.4 && t < 9.6) k = 3; if (t > 12.8 && t < 15) k = 1.5; if (t > 15.4 && t < 18.8) k = 1.2; if (t > 24.3 && t < 25) k = 2; if (t >= 25 && t < 26.2) k = 6 * (1 - (t - 25) / 1.2);
    if (k) { const f = floor(t * 24), sx = round((rnd(f) - .5) * 2 * k), sy = round((rnd(f + 99) - .5) * 2 * k); tmp.set(d); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = tmp[cl(y + sy, 0, H - 1) * W + cl(x + sx, 0, W - 1)]; }
    for (const c of CUT) { const q = 1 - abs(t - c) / .22; if (q > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (abs(mod(x + y, 32) - 16) < q * 17) d[y * W + x] = K.ink; }
    const r = t < .5 ? out(t / .5) * 200 : t > DUR - 1 ? (t < DUR - .55 ? mix(230, 34, out(seg(t, DUR - 1, DUR - .6))) : mix(34, 0, seg(t, DUR - .4, DUR - .12))) : 999, cx = t < 5 ? 160 : 236, cy = t < 5 ? 90 : 70;
    if (r < 230) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hypot(x - cx, y - cy) > r) d[y * W + x] = K.ink;
    return d;
  }

  // ---------- Bande-son 8 bits ----------
  function audio(rate) {
    const o = new Float32Array(floor(DUR * rate)); let sd = 1; const noise = () => (sd = (sd * 16807) % 2147483647) / 1073741824 - 1;
    const sq = p => p % 1 < .5 ? 1 : -1, tri = p => abs((p % 1) * 4 - 2) - 1, saw = p => (p % 1) * 2 - 1, pul = p => p % 1 < .25 ? 1 : -1, N = m => 440 * 2 ** ((m - 69) / 12);
    const tone = (t0, d, f, v, w = sq, dec = 1) => { let p = 0; const s = floor(t0 * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { const k = i / n; p += (typeof f === 'function' ? f(i / rate, k) : f) / rate; o[s + i] += w(p) * (typeof v === 'function' ? v(k) : v * (1 - k) ** dec) * min(1, i / rate * 200); } };
    const hiss = (t0, d, v, lp) => { let y = 0; const s = floor(t0 * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { y += (noise() - y) * lp; o[s + i] += y * v(i / n); } };
    const hit = (t, d, v, lp) => hiss(t, d, k => v * (1 - k) ** 2, lp), flat = v => k => v * min(1, k * 20, (1 - k) * 20);
    const speak = (a, b, f, v) => { for (let x = a, i = 0; x < b; x += .085, i++) if (i % 6 !== 5) tone(x, .06, f * (1 + rnd(i + a) * .35), v, pul, .5); };
    tone(0, 5.5, a => 78 + 4 * sin(a * 40), flat(.06), saw); tone(5.5, 5.5, a => 95 + a * 6 + 6 * sin(a * 60), flat(.11), saw); tone(11, 4, (a, k) => 90 + 190 * out(cl((a - .5) / 1.5)) + 4 * sin(a * 70), flat(.1), saw); tone(15, 4.7, a => 84 + 4 * sin(a * 50), flat(.05), saw); hiss(5.5, 5.5, flat(.16), .3);
    speak(1.4, 2.6, 330, .06); speak(6.9, 8, 170, .08); speak(12.4, 13.8, 340, .06); speak(15.6, 17.4, 360, .085); speak(20.4, 22.8, 210, .06);
    for (const [x, d] of [[2.6, .12], [2.8, .12], [3.7, .4], [7.4, .35], [7.9, .15], [8.1, .15], [8.6, .6], [9.6, .25], [9.95, .7], [22.9, .15], [23.1, .4]]) { const v = x > 7 && x < 12 ? .13 : .05; tone(x, d, 415, flat(v), sq); tone(x, d, 523, flat(v), sq); }
    [7.6, 8.6, 9.5].forEach(x => hit(x, .25, 1, .15));
    const bs = [45, 45, 48, 45, 50, 48, 45, 43], ml = [69, 0, 72, 71, 69, 0, 76, 74, 72, 0, 71, 69, 68, 71, 69, 0];
    for (let i = 0, x = .4; x < 19.6; i++, x += .15) { tone(x, .13, N(bs[(i >> 1) % 8] - 0 + (i % 2 ? 12 : 0)), .13, tri); if (x > 5.5 && ml[i % 16]) tone(x, .13, N(ml[i % 16]), .04); if (i % 4 === 0) hit(x, .09, .6, .08); if (i % 4 === 2) hit(x, .06, .2, .9); }
    [64, 67, 69, 71, 69, 67, 64, 62].forEach((m, i) => [0, 1].forEach(r => { const x = 19.9 + (i + r * 8) * .3; if (x < 24) { tone(x, .28, N(m + 12), .05, tri); if (i % 2 === 0) tone(x, .25, N(m - 24), .11, tri); } })); // petit air tranquille au bord de la route
    tone(21.5, 3.5, (a, k) => 100 + 150 * k, k => .16 * k * k, saw); hiss(22, 3, k => .5 * k * k * k, .3);
    tone(25, 3.4, (a, k) => 270 * (1 - k * .75) + 12 * sin(a * 80), k => .32 * (1 - k) ** 1.6, saw); hiss(25, 4.6, k => 1.1 * (1 - k) ** 2, .16); hit(25.1, .7, 1.5, .07);
    [27.4, 27.75, 28.9].forEach(x => { tone(x, .07, 900, .09, tri); }); for (let x = 29.2; x < 33.4; x += .75) for (let i = 0; i < 4; i++) tone(x + i * .05, .035, 3900, .03, tri); // silence, grillons
    [31, 31.5, 31.7].forEach(x => { hit(x, .16, .9, .25); tone(x, .12, (a, k) => 190 - 70 * k, .1, saw); }); [57, 56, 55, 54].forEach((m, i) => tone(32.1 + i * .3, i === 3 ? .8 : .28, a => N(m) * (1 + sin(a * 36) * .012), .1, sq)); 
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.5) * .8;
    return o;
  }
  G.COLLE = { W, H, DUR, SCENES, render, audio };
})(globalThis);
