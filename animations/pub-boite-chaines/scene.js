// Pub « La boîte à chaînes » : PUB.render(t) dessine l'image du temps t, PUB.audio(rate) fabrique le son.
(function (G) {
  const { W, H, C, K, buf, screen, at, pt, abso, R, E, Q, L, shade, spr, glyph, text, BAY, cl, seg, mix, out, back, rnd, into, reset, skew, px } = G.PIX;
  const { floor, min, max, abs, sin, cos, PI, hypot, round } = Math, mod = (a, n) => ((a % n) + n) % n;
  const DUR = 36, SCENES = [[0, 'Le client'], [7.6, 'Snif'], [13.4, 'La solution'], [18.6, 'La boîte'], [27.4, 'Merci !'], [32, 'Fin']];
  Object.entries({
    o1: '#ffa24a', o2: '#f47a20', o3: '#d95f12', o4: '#b34a10', o5: '#8a360c', tab: '#f6d9bd', tabD: '#d9ae8a', st1: '#e8edf2', st2: '#b4bcc8', st3: '#7a8292', st4: '#4b5162',
    beard: '#b8562a', beardD: '#8a3a20', beardL: '#d9783c', chk: '#c8323a', chkD: '#8f1f33', chkL: '#e8615c', ov: '#3f6b4f', ovD: '#2a4b3d', ovL: '#5b8c66', boot: '#5b3a2a', bootD: '#3b2520',
    hat: '#f0cf7e', hatD: '#c99a4a', hatL: '#ffe9a8', tear: '#6fc4f2', gold: '#e6b93c', goldD: '#9a7a24', goldL: '#fff0a0', pin: '#2f7a3f', gr: '#9b9ca3', grD: '#7d7e87', blk: '#26252e', cream: '#f4eedd', sh: '#2f6b35',
  }).forEach(([k, v]) => K[k] = C(v));

  // ---------- Sprites repris de la vidéo ----------
  const AL = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:;<=>?@[]^_{|}~', S = {};
  for (const [k, v] of Object.entries(G.SPRITES)) { const p = v.pal.map(C); S[k] = { w: v.w, h: v.h, d: Uint32Array.from(v.d, c => c === ' ' ? 0 : p[AL.indexOf(c)]) }; }
  const put = (s, x, y, y0 = 0, h = s.h, x0 = 0, w = s.w, bot = H) => { for (let j = 0; j < h; j++) if (y + j < bot) for (let i = 0; i < w; i++) { const c = s.d[(y0 + j) * s.w + x0 + i]; if (c) px(x + i, y + j, c); } };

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
  function caption(s, t, a, b) {
    const k = seg(t, a, a + .3) * (1 - seg(t, b, b + .3)); if (!k) return; const w = len(s) + 14, x = round(mix(-w - 4, 5, out(k)));
    spr(() => R(x, 160, w, 15, K.yel)); wide(s, x + 7, 164, K.ink);
  }
  const LG = [[[0, 0, 9, 3], [0, 0, 3, 7], [0, 5, 9, 3], [6, 5, 3, 7], [0, 10, 9, 3]], [[0, 0, 10, 3], [3.5, 0, 3, 13]], [[0, 0, 3, 13]], [[0, 0, 3, 13], [7, 0, 3, 13], [0, 5, 10, 3]], [[0, 0, 3, 13], [0, 10, 9, 3]]];
  function stihl(x, y, s, c) { // logo : capitales grasses penchées, 48 unités de large
    at(x, y, () => skew(-.24, () => { let q = 3; LG.forEach((g, i) => { g.forEach(r => R(q + r[0], r[1], r[2], r[3], c)); q += [10.5, 11, 4.5, 11.5, 9][i]; }); }), s, s);
  }

  // ---------- Chaînes de tronçonneuse ----------
  function chain(f, n, s = 1) { // f(k) -> [x,y] ; maillons gris, un sur deux porte une gouge
    let p = f(0);
    for (let i = 1; i <= n; i++) {
      const q = f(i / n), dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      L(p[0], p[1], q[0], q[1], 2.6 * s, i % 2 ? K.st2 : K.st3);
      if (i % 3 === 0) Q([mx - dx * .5, my - dy * .5, mx + dx * .6, my + dy * .6, mx + dx * .5 + nx * 3.4 * s, my + dy * .5 + ny * 3.4 * s], K.st1);
      if (i % 3 === 1) E(mx - nx * 1.6 * s, my - ny * 1.6 * s, 1.1 * s, 1.1 * s, K.st4);
      p = q;
    }
  }
  const coil = (x, y, rx, ry, a = 0, turns = 2.3) => k => { const q = a + k * PI * 2 * turns, z = 1 - k * .62; return [x + cos(q) * rx * z, y + sin(q) * ry * z]; };
  function tangle(x, y, t, sw) { // tas emmêlé porté dans les bras
    for (let i = 0; i < 4; i++) { const a = i * 1.7; chain(k => { const q = k * PI * 2; return [x + cos(q + a) * (13 - i) + sin(q * 3 + a) * 2, y + sin(q) * (6 + i) - i * 2 + cos(q * 2 + a) * 2]; }, 22, .9); }
    for (let i = 0; i < 4; i++) chain(k => [x - 11 + i * 7 + sin(t * 5 + i * 2 + k * 2) * sw * k * 3 + sin(k * PI) * 3 * (i % 2 ? 1 : -1), y + 3 + k * (17 + (i * 7) % 13)], 9, .9);
  }

  // ---------- La boîte (repère : 150 x 100, centre du corps en 0,0) ----------
  const rr = (x, y, w, h, r, c) => { R(x + r, y, w - 2 * r, h, c); R(x, y + r, w, h - 2 * r, c); for (const a of [x + r, x + w - r]) for (const b of [y + r, y + h - r]) E(a, b, r, r, c); };
  function gouge(x, y, s, c) { // maillon en relief, en bas à gauche du couvercle
    at(x, y, () => { const P = [0, 3, 6, 3, 8, -4, 15, -4, 16, 0, 20, 0, 22, -3, 26, 3, 36, 4, 34, 10, 26, 9, 22, 13, 17, 9, 10, 13, 6, 9, 0, 9]; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; L(P[i], P[i + 1], P[j], P[j + 1], 1, c); } for (const q of [5, 11, 18, 24, 31]) E(q, 6, 1.7, 1.7, c); }, s, s);
  }
  function tab() { // languette pour l'accrocher
    rr(75, -4, 5, 14, 1, K.tabD); rr(78, -14, 18, 34, 7, K.tab); shade(K.tab, () => { R(92, -14, 5, 34, K.tabD); });
    rr(82, -9, 9, 24, 4, 0); R(88, 0, 5, 6, 0);
  }
  function lid(inside, t) { // y monte depuis la charnière (0) ; dedans, tout est vu à l'envers
    rr(-75, -100, 150, 100, 5, K.o2); rr(-73, -98, 146, 96, 4, inside ? K.o3 : K.o1); rr(-64, -89, 128, 78, 5, K.o4); rr(-63, -88, 126, 76, 4, inside ? K.o3 : K.o2);
    for (let i = 1; i < 8; i++) { R(-73 + i * 18.2, -98, 1, 9, K.o4); R(-73 + i * 18.2, -11, 1, 9, K.o4); }
    for (const y of [-74, -50, -26]) { R(-73, y, 9, 1, K.o4); R(64, y, 9, 1, K.o4); }
    if (inside) { at(0, 0, () => { Q([-63, -88, -38, -88, -52, -40, -34, -18, -63, -12], K.o1); Q([-60, -85, -46, -85, -56, -50, -60, -40], C('#ffd0a0')); }); for (const f of [-1, 1]) R(f * 44 - 7, -103, 14, 5, K.o2); }
    at(0, 0, () => { stihl(8, -20, 1, inside ? K.o1 : C('#ffe2c8')); gouge(-58, -80 + 57 - 1 - 22 + 0, 0, K.o1); }, 1, 1);
  }
  function lidOut(t, full) { // couvercle vu de dessus, repère centré
    rr(-75, -50, 150, 100, 5, K.o3); rr(-74, -49, 148, 96, 4, K.o1); rr(-65, -39, 130, 78, 5, K.o4); rr(-64, -38, 128, 76, 4, K.o2);
    if (full) { for (const [x, rx] of DIV) shade(K.o2, () => { let p; for (let i = 0; i <= 26; i++) { const q = coil(x, 2, rx, rx * 1.05, 0, 2)(i / 26); if (p) L(...p, ...q, 3, K.o3); p = q; } }); }
    for (let i = 1; i < 8; i++) { R(-74 + i * 18.5, -48, 1, 8, K.o2); R(-74 + i * 18.5, 40, 1, 7, K.o2); }
    for (const y of [-24, 0, 24]) { R(-74, y, 9, 1, K.o2); R(65, y, 9, 1, K.o2); }
    const c = C('#fff0dc'); stihl(8, -33, 1.08, K.o4); stihl(7, -34, 1.08, c); gouge(-60, 18, 1.35, C('#ffc48c'));
    const s = mod(t * .45, 1.6) * 200 - 110; // reflet qui passe
    for (const col of [K.o2]) shade(col, () => Q([s, -50, s + 13, -50, s - 21, 50, s - 34, 50], C('#ff9a48'))); shade(K.o1, () => Q([s, -50, s + 13, -50, s - 21, 50, s - 34, 50], C('#ffd3a0')));
    R(-68, -47, 40, 1, K.white); R(-71, -44, 1, 14, K.white);
  }
  const DIV = [[-52, 12], [1, 23], [53, 12]];
  function tray() { // le bac et ses 3 cases
    rr(-75, -50, 150, 100, 5, K.o1); rr(-72, -47, 144, 94, 4, K.o4); rr(-68, -40, 136, 84, 3, K.o3);
    shade(K.o3, () => { R(-70, -42, 142, 8, K.o4); Q([-20, -40, 6, -40, -16, 46, -30, 46], C('#e36d1c')); });
    for (const x of [-34, 32]) { R(x, -48, 4, 96, K.o1); R(x + 4, -46, 2, 92, K.o5); R(x, -48, 1, 96, C('#ffc890')); }
    for (const [x, y, a, b] of [[-62, -30, 1, 1], [-62, 34, 1, -1], [62, -30, -1, 1], [62, 34, -1, -1]]) { R(min(x, x + a * 9), y, 9, 1, K.o1); R(x, min(y, y + b * 11), 1, 11, K.o1); }
  }
  function boxClosed(x, y, s, rot, t, full) { spr(() => at(x, y, () => { tab(); lidOut(t, full); }, s, s, rot), K.ink, s > .6 ? 2 : 1); }

  // ---------- Le comptoir de la photo ----------
  const counter = buf(W, H);
  into(counter, () => {
    spr(() => { // caisson gris, plateau noir
      R(166, 122, 46, 50, K.gr); R(166, 122, 12, 50, C('#b3b4ba')); R(177, 122, 1, 50, K.grD); R(166, 162, 46, 10, K.blk); R(163, 117, 52, 5, K.blk); R(163, 117, 52, 1, K.g3);
    });
    spr(() => { // mur végétal
      R(276, 121, 48, 50, K.leafD); for (let i = 0; i < 330; i++) { const x = 276 + rnd(i) * 44, y = 122 + rnd(i + 400) * 46; R(floor(x), floor(y), 2, 1 + i % 2, [K.leaf, K.leafL, K.pin, K.leafD][i % 4]); }
      for (let i = 0; i < 7; i++) L(303, 156, 294 + i * 3.2, 145 + abs(i - 3) * 2.4, 1.1, K.hatL); for (let i = 0; i < 5; i++) L(290, 140, 285 + i * 2.6, 131 + abs(i - 2) * 2, 1.1, K.chkD);
      R(272, 116, 52, 5, K.blk); R(272, 116, 52, 1, K.g3);
    });
    spr(() => { // panneau orange bombé
      for (let x = 208; x < 280; x++) { const u = (x - 244) / 36, b = round(4 * (1 - u * u)), y0 = 112 + round(b * .3); R(x, y0, 1, 56 + b - round(b * .3), K.o2); R(x, 166 + b, 1, 5, K.blk); }
      shade(K.o2, () => { R(208, 108, 7, 66, K.o1); R(268, 108, 14, 66, K.o3); for (let y = 108; y < 176; y++) for (let x = 262; x < 268; x++) if ((x + y) % 2) R(x, y, 1, 1, K.o3); R(208, 110, 74, 3, C('#ffc48a')); });
    });
    spr(() => { // guirlande dorée
      const g = (x, y, i) => { E(x, y, 2.6, 2.6, i % 3 ? K.gold : K.goldD); }; for (let i = 0; i <= 44; i++) { const k = i / 44; g(210 + k * 52, 114 + sin(k * PI) * 41, i); } for (let i = 0; i <= 20; i++) { const k = i / 20; g(262 + k * 15, 114 + sin(k * PI) * 15, i); }
    }, K.goldD);
    for (let i = 0; i < 70; i++) { const k = i / 70, x = 210 + k * 52 + (rnd(i) - .5) * 5, y = 114 + sin(k * PI) * 41 + (rnd(i + 80) - .5) * 5; px(round(x), round(y), i % 2 ? K.goldL : K.pin); }
    spr(() => stihl(218, 125, 1.05, K.white), K.o4); // le logo reste lisible devant la guirlande
    for (let i = 0; i < 4; i++) spr(() => { const x = 169 + [0, 1, 0, 2][i], y = 112 - i * 6; R(x, y, 31, 5, K.white); R(x, y, 31, 2, K.o2); R(x + 20, y + 2, 8, 2, K.g1); });
    spr(() => { // écran et casse-noisette
      R(284, 87, 34, 22, K.blk); R(285, 88, 32, 1, K.g4); R(298, 109, 6, 6, K.g4); R(292, 114, 18, 2, K.g4);
    });
    spr(() => { R(269, 96, 7, 16, K.red); R(269, 104, 7, 1, K.yel); R(270, 91, 5, 6, K.skin); R(270, 95, 5, 2, K.white); R(269, 86, 7, 5, K.redD); R(270, 85, 5, 1, K.yel); R(272, 105, 1, 8, K.ink); R(271, 92, 1, 1, K.ink); R(273, 92, 1, 1, K.ink); });
  });

  // ---------- Le vendeur ----------
  const HX = 212, HY = 54;
  function hero(t, mood, talk, dy = 0) {
    const s = S.perso, y = HY + round(dy + (dy ? 0 : sin(t * 2.4) * .8)), bot = 150;
    put(s, HX, y, mood === 'choc' ? 117 : 0, 117, 0, 44, bot);
    if (mood === 'choc') return;
    const sk = C('#f0ac7c'), o = (a, b) => [HX + a, y + b], q = (a, b, w, h, c) => { const [X, Y] = o(a, b); if (Y < bot) R(X, Y, w, h, c); };
    if (talk && floor(t * 9) % 2) put(s, HX + 8, y + 25, 117 + 25, 8, 8, 9, bot);
    else if (mood === 'joie') { q(9, 25, 7, 6, sk); q(8, 26, 1, 1, K.ink); q(9, 27, 6, 1, C('#5a1a20')); q(9, 28, 5, 2, K.white); q(10, 30, 4, 1, C('#5a1a20')); q(15, 26, 1, 1, C('#5a1a20')); }
    if (mod(t, 2.7) < .12) { q(15, 20, 6, 5, sk); q(15, 22, 6, 1, K.ink); }
  }
  function heroArms(y, bx, by) { // bras levés qui tiennent la boîte
    spr(() => { for (const f of [-1, 1]) { const sx = HX + 22 + f * 11, x = bx + f * 19; L(sx, y + 42, HX + 22 + f * 21, y + 26, 7, C('#2a2d38')); L(HX + 22 + f * 21, y + 26, x, by + 11, 5.5, C('#f0ac7c')); E(x, by + 9, 3.6, 3.6, C('#f7bd90')); } }, C('#15131f'));
  }

  // ---------- Le client ----------
  function client(x, t, o) { // o : {walk, joie, talk, box}
    const ph = t * 6.5, w = o.walk ? 1 : 0, hop = o.joie ? -abs(sin(t * 7)) * 9 : 0, bob = w ? -abs(cos(ph)) * 2 : sin(t * 2.6) * .6, y = 171 + hop + bob;
    E(x, 172, 19 + hop * .5, 3, K.sh);
    const body = () => {
      for (const f of [1, -1]) { // jambes
        const a = w ? sin(ph + (f > 0 ? 0 : PI)) * .5 : f * .1, kx = -1 + sin(a) * 15 + f * 3, k = w ? max(0, cos(ph + (f > 0 ? 0 : PI))) * .7 : 0, fx = kx + sin(a - k) * 14, fy = -34 + cos(a) * 15 + cos(a - k) * 14, c = f > 0 ? K.ovD : K.ov;
        L(f * 3 - 1, -36, kx, -34 + cos(a) * 15, 12, c); L(kx, -34 + cos(a) * 15, fx, fy, 10, c); Q([fx - 6, fy - 4, fx + 5, fy - 4, fx + 12, fy + 2, fx + 12, fy + 6, fx - 6, fy + 6], f > 0 ? K.bootD : K.boot); R(fx - 6, fy + 4, 18, 2, K.ink);
      }
      Q([-15, -66, -8, -73, 9, -73, 15, -64, 17, -46, 13, -32, -13, -32, -17, -48], K.chk); // chemise à carreaux
      shade(K.chk, () => { for (let i = -18; i < 18; i += 6) R(i, -76, 2, 46, K.chkD); for (let j = -74; j < -30; j += 6) R(-20, j, 40, 2, K.chkL); R(-20, -76, 6, 50, K.chkD); });
      Q([-13, -52, 13, -52, 16, -32, -15, -32], K.ov); L(-6, -72, -8, -50, 4, K.ov); L(9, -72, 9, -50, 4, K.ov); R(-8, -53, 3, 3, K.yel); R(8, -53, 3, 3, K.yel); shade(K.ov, () => { R(-20, -56, 8, 30, K.ovD); R(0, -47, 10, 1, K.ovL); R(0, -47, 1, 8, K.ovL); R(10, -47, 1, 8, K.ovL); });
      const hd = o.joie ? 0 : 2 + (o.talk ? sin(t * 16) : 0); // tête
      at(3, -88 + hd, () => {
        E(-1, 0, 16, 16, K.skin); shade(K.skin, () => { E(-13, 3, 7, 16, K.skinD); }); E(-7, 2, 3.4, 4.6, K.skinD); E(-6.5, 2, 1.8, 2.8, K.skin);
        Q([-13, 2, -9, 7, 0, 8, 14, 6, 16, 11, 11, 20, 1, 23, -9, 18], K.beard); shade(K.beard, () => { for (let i = 0; i < 26; i++) R(-13 + floor(rnd(i) * 28), 4 + floor(rnd(i + 50) * 18), 2, 1, i % 2 ? K.beardD : K.beardL); });
        if (o.joie) { E(8, 12, 5, 4.4, K.mouth); R(4, 9, 9, 2, K.white); E(9, 15, 3, 1.6, K.tongue); } else if (o.talk && floor(t * 9) % 2) { E(9, 13, 4, 3.4, K.mouth); } else { L(5, 14, 8, 12, 1.4, K.mouth); L(8, 12, 12, 14, 1.4, K.mouth); }
        Q([3, 6, 9, 4, 16, 6, 17, 9, 9, 8, 3, 10], K.beardL); E(15, 3, 4.4, 3.8, C('#f09a78')); E(16, 2, 1.4, 1.2, C('#ffd0b8'));
        if (o.joie) { for (const e of [3, 10]) { L(e - 2, 0, e, -3, 1.6, K.ink); L(e, -3, e + 2, 0, 1.6, K.ink); } E(1, 5, 2.6, 1.6, C('#f58a78')); } else {
          for (const e of [3, 10]) { E(e, -2, 3, 3.4, K.white); R(e, -1, 2, 2, K.ink); R(e - 3, -5, 6, 2, K.skinD); R(e - 2, 1, 4, 1, K.tear); }
          L(-1, -5, 4, -9, 2.2, K.beardD); L(9, -9, 14, -6, 2.2, K.beardD);
        }
        Q([-13, -10, -11, -22, -4, -26, 7, -26, 12, -21, 13, -10], K.hat); shade(K.hat, () => { R(-14, -15, 30, 4, K.chkD); R(-14, -26, 6, 20, K.hatD); for (let i = 0; i < 12; i++) R(-10 + i * 2, -24 + (i % 4) * 2, 1, 1, K.hatD); R(-2, -25, 7, 1, K.hatL); });
        E(0, -10, 23, 4, K.hat); shade(K.hat, () => { E(0, -7, 23, 3, K.hatD); });
      }, 1, 1, o.joie ? sin(t * 7) * .05 : .06);
      if (o.box) { // la boîte brandie
        L(11, -62, 26, -46, 8, K.chkD);
      } else { tangle(17, -50, t, w ? 1.4 : .5); L(-7, -63, -4, -48, 9, K.chkL); L(-4, -48, 12, -43, 7, K.chk); E(14, -43, 4.6, 4.2, K.skin); R(13, -44, 5, 1, K.skinD); }
    };
    spr(() => at(round(x), round(y), body)); 
    if (o.box) { const by = y - 58; boxClosed(x + 24, by, .3, sin(t * 7) * .06, t, true); spr(() => at(round(x), round(y), () => { L(-7, -62, -8, -49, 9, K.chkL); L(-8, -49, 2, -43, 7, K.chk); E(6, -42, 4.6, 4, K.skin); R(6, -43, 5, 1, K.skinD); E(38, -42, 4.4, 3.6, K.skin); })); }
    if (!o.joie) for (let i = 0; i < (o.talk ? 10 : 4); i++) { // larmes
      const a = mod(t * 1.6 + i / (o.talk ? 10 : 4), 1), f = i % 2 ? 1 : -1, X = x + 10 + f * (o.talk ? 5 + a * 15 : 3 + a * 3), Y = y - 84 - (o.talk ? sin(a * PI) * 9 : 0) + a * a * 38; R(round(X), round(Y), 2, 3, K.tear); px(round(X), round(Y), K.white);
    }
  }
  function gloom(x, y, t, k) { // petit nuage de pluie personnel
    if (k <= 0) return; const g = C('#8d93a8'), d = C('#666c84');
    for (let i = 0; i < 9; i++) { const a = mod(t * 2 + i * .37, 1); R(round(x - 15 + i * 4 - a * 2), round(y + 7 + a * 15), 1, 3, K.tear); }
    spr(() => at(x, y + sin(t * 3), () => { E(0, 2, 20, 6, d); E(-9, -2, 9, 7, g); E(3, -5, 11, 9, g); E(12, 0, 8, 6, g); E(0, 1, 17, 4, g); R(-9, 0, 3, 1, K.ink); R(3, 0, 3, 1, K.ink); L(-4, 4, 0, 3, 1, K.ink); }, k, k));
  }
  const spark = (x, y, r, c = K.white) => { x = round(x); y = round(y); r = round(r); if (r < 1) return; R(x - r, y, 2 * r + 1, 1, c); R(x, y - r, 1, 2 * r + 1, c); if (r > 2) R(x - 1, y - 1, 3, 3, c); };

  // ---------- Le magasin ----------
  function shop(t, open) {
    put(S.fond, 0, 0);
    if (open > 0) { // la porte vitrée coulisse
      const s = round(open * 18);
      for (let y = 5; y < 132; y++) for (let x = 1; x < 21; x++) { let c; if (x < 21 - s) c = S.fond.d[y * W + x + s]; else { const u = hypot(x - 14, y - 26); c = u < 6 ? K.hatL : y > 104 + sin(x) * 2 ? ((x * 3 + y * 5) % 7 < 3 ? K.leafL : K.leaf) : (y / 100 * 16 > BAY[(y & 3) * 4 + (x & 3)] ? C('#d9f3ff') : C('#aee0fa')); } px(x, y, c); }
    }
  }
  const cx = t => mix(-34, 128, seg(t, 2.1, 6.4));
  const drop = coil(70, 170, 11, 3, 0, 1.7);
  function sceneShop(t) {
    shop(t, seg(t, 1.5, 1.9) * (1 - seg(t, 4.2, 4.7)));
    const duck = seg(t, 15.9, 16.2) * (1 - seg(t, 16.9, 17.15)), up = t > 16.9, mood = t > 6.4 && t < 7.5 || t > 12.6 && t < 13.6 ? 'choc' : t >= 13.6 ? 'joie' : '';
    const talk = t > 7.5 && t < 8 ? 0 : (t > 6.5 && t < 7.4) || (t > 13.8 && t < 15.2);
    if (up) { const k = out(seg(t, 16.9, 17.5)); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + t * .6, b = a + .19, X = HX + 22, Y = 38; for (let r = 14; r < 150 * k; r += 1) for (let q = a; q < b; q += .7 / r) { const x = round(X + cos(q) * r), y = round(Y + sin(q) * r); if ((1 - r / 150) * 13 > BAY[(y & 3) * 4 + (x & 3)]) px(x, y, K.yelL); } } }
    const by = 38 + sin(t * 5) * 1.2 + (1 - back(seg(t, 16.9, 17.3))) * 80;
    if (up) heroArms(HY, HX + 22, by);
    hero(t, mood, talk, duck * 66);
    if (up) { boxClosed(HX + 21, by, .36, sin(t * 5) * .04, t); }
    put(counter, 0, 0);
    if (duck > .8) spr(() => { for (let i = 0; i < 6; i++) { const a = mod(t * 3 + i / 6, 1); R(round(HX + 22 + cos(i * 2) * 26 * a), round(110 - sin(a * PI) * 24), 3, 3, [K.o1, K.white, K.g2][i % 3]); } });
    if (t > 4.2) spr(() => { const k = seg(t, 4.2, 4.6), o = (1 - k * k) * 40; chain(q => { const p = drop(q); return [p[0], p[1] - o]; }, 24, .9); });
    if (t > 4.6 && t < 5.1) for (let i = 0; i < 5; i++) spark(70 + cos(i * 1.4) * 16, 164 + sin(i * 1.4) * 6, 3 * (1 - seg(t, 4.6, 5.1)));
    const x = cx(t); if (t > 2) { client(x, t, { walk: t < 6.4, talk: t > 7.9 && t < 13 }); gloom(x + 2, 38, t, back(seg(t, 2.1, 2.5)) * (1 - seg(t, 16.9, 17.2))); }
    caption('AU MAGASIN...', t, .4, 2.6);
    if (t > 1.5 && t < 2.9) big('DING DONG !', 90, 26, 2, 1.55, t, K.yel, K.ink, .04);
    bubble(['BONJOUR !', 'OH... ÇA VA PAS ?'], 178, 14, HX + 12, 62, t, 6.4, 8);
    bubble(['SNIF... MES CHAÎNES', 'DE TRONÇONNEUSE...'], 150, 8, 146, 74, t, 8.2, 10.5);
    bubble(['JE SAIS PLUS', 'OÙ LES RANGER !!'], 150, 8, 146, 74, t, 10.7, 13.2, K.red);
    bubble(['BOUGEZ PAS...', "J'AI CE QU'IL VOUS FAUT !"], 130, 10, HX + 12, 62, t, 13.6, 15.8);
    if (up) big('TADAAA !', 76, 10, 3, 17, t, K.yel, K.o5);
  }
  function rays(t, a, b, x = 160, y = 100) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = Math.atan2(j - y, i - x) / PI * 9 + t * .7; px(i, j, mod(q, 2) < 1 ? a : b); } }
  function confetti(t, n = 26) { for (let i = 0; i < n; i++) { const y = mod(rnd(i) * 200 + t * (26 + rnd(i + 5) * 34), 200) - 10; R(round(rnd(i + 9) * W + sin(t * 3 + i) * 6), round(y), 2 + (i % 2), 2 + (floor(t * 6 + i) % 2), [K.white, K.yel, K.st1, K.yelL][i % 4]); } }
  function tag(lines, x, y, k) { if (!k) return; const w = 113, h = lines.length * 11 + 9, z = back(k); spr(() => at(x + w / 2, y + h / 2, () => { R(-w / 2, -h / 2, w, h, K.white); R(-w / 2, -h / 2, 5, h, K.ink); }, z, z)); if (k >= 1) lines.forEach((l, i) => wide(l, x + 10, y + 6 + i * 11, i ? K.o4 : K.ink)); }

  function sceneAd(t) {
    const a = t - 18.6; rays(t, C('#ffb347'), C('#ff9a2e'), 160, 104);
    const mv = out(seg(t, 20.5, 21)), op = seg(t, 20.8, 21.4), cs = seg(t, 25.1, 25.5), o = op * (1 - cs);
    if (t < 20.6 || t > 25.5) { // boîte fermée
      const f = t > 25.5, z = f ? mix(1.12, 1, out(seg(t, 25.5, 25.9))) : back(seg(a, 0, .5)), r = f ? sin(t * 2) * .03 : (1 - out(seg(a, 0, .6))) * -5 + sin(t * 2) * .03;
      E(160, 168, 74 * z, 5, C('#d9741a')); boxClosed(f ? 150 : 152, 106 + sin(t * 2.4) * 2, z, r, t, f);
      if (f) { big('FINI LE BAZAR !', 160, 14, 3, 25.6, t, K.white, K.o5, .03); } else big('LA BOÎTE À CHAÎNES', 160, 20, 2, 19, t, K.white, K.o5, .035);
      for (let i = 0; i < 6; i++) { const b = mod(t * .9 + i / 6, 1); spark(60 + rnd(i + floor(t * .9 + i / 6)) * 200, 52 + rnd(i * 3 + floor(t * .9 + i / 6)) * 100, sin(b * PI) * 6); }
      if (f && t < 25.8) for (let i = 0; i < 14; i++) { const q = i / 14 * PI * 2, r = 92 + seg(t, 25.5, 25.8) * 40; L(150 + cos(q) * r, 106 + sin(q) * r * .7, 150 + cos(q) * (r + 14), 106 + sin(q) * (r + 14) * .7, 2, K.white); }
      return;
    }
    const X = mix(152, 92, mv) + (cs ? mix(0, 58, cs) : 0), Y = mix(106, 134, op) - 28 * cs, Z = mix(1, .82, op) + .18 * cs, f = -cos(o * PI);
    spr(() => at(X, Y, () => { tab(); tray(); }, Z, Z), K.ink, 2);
    DIV.forEach(([x, r], i) => { // les chaînes volent et s'enroulent dans leur case
      const k = seg(t, 21.5 + i * .55, 22.1 + i * .55); if (!k) return; const e = out(k), q = coil(x, 2, r, r * 1.35, i, 2.2);
      spr(() => at(X, Y, () => chain(u => { const p = q(u), s = [mix(260, 0, e) + sin(u * 9 + t * 8) * 26 * (1 - e), (1 - e) * (u * 150 - 130)]; return [p[0] + s[0], p[1] + s[1]]; }, 46, 1.1), Z, Z));
      const d = t - 22.1 - i * .55; if (d > 0 && d < .35) for (let j = 0; j < 6; j++) spark(X + x * Z + cos(j) * (10 + d * 60), Y + sin(j) * (10 + d * 60), 4 * (1 - d / .35));
    });
    if (abs(f) > .02) spr(() => at(X, Y - 51 * Z, () => { // couvercle : f=-1 fermé (vu de dessus), f=1 ouvert
      if (f > 0) lid(true, t); else at(0, -50, () => lidOut(t, cs > 0), 1, -1);
    }, Z, Z * f), K.ink, 2);
    tag(['3 CASES', 'BIEN SÉPARÉES'], 201, 18, seg(t, 23.3, 23.5) * (1 - seg(t, 25, 25.1)));
    tag(['ON VOIT TOUT', 'À TRAVERS'], 201, 54, seg(t, 23.7, 23.9) * (1 - seg(t, 25, 25.1)));
    tag(["ON L'ACCROCHE", 'AU MUR !'], 201, 90, seg(t, 24.1, 24.3) * (1 - seg(t, 25, 25.1)));
  }
  function sceneHappy(t) {
    shop(t, 0); hero(t, 'joie', t > 29.8 && t < 31); put(counter, 0, 0);
    client(118, t, { joie: true, box: true }); confetti(t, 34);
    for (let i = 0; i < 5; i++) { const a = mod(t * .7 + i / 5, 1), x = 96 + i * 11 + sin(t * 4 + i) * 4, y = 62 - a * 44; if (a < .9 && y > 48) spr(() => { E(x - 2, y, 2.4, 2.4, K.red); E(x + 2, y, 2.4, 2.4, K.red); Q([x - 4.5, y + 1, x + 4.5, y + 1, x, y + 6], K.red); }); }
    bubble(['MERCI !!', 'TOUT EST RANGÉ !'], 14, 8, 122, 52, t, 27.7, 31.7); bubble(['ET VOILÀ !'], 210, 22, HX + 12, 58, t, 29.7, 31.7);
  }
  function sceneEnd(t) {
    rays(t, K.o2, C('#f0701a')); R(0, 134, W, 46, K.ink); R(0, 132, W, 2, K.white);
    const k = back(seg(t, 32.2, 32.6)); boxClosed(212, 76 + sin(t * 2.4) * 2, .92 * k, -.07 + sin(t * 1.7) * .02, t, true);
    const l = out(seg(t, 32.4, 32.8)); spr(() => stihl(mix(-130, 16, l), 40, 2.1, K.white), K.o5, 2);
    if (t > 32.8) { wide('LA BOÎTE', 24, 80, K.white); wide('À CHAÎNES', 24, 94, K.white); }
    big('CHAÎNES RANGÉES,', 160, 142, 2, 33, t, K.white, K.ink, .02); big('CLIENT SOULAGÉ !', 160, 163, 2, 33.4, t, K.yel, K.ink, .02);
    for (let i = 0; i < 5; i++) { const b = mod(t * .9 + i / 5, 1), n = i * 7 + floor(t * .9 + i / 5); spark(140 + rnd(n) * 150, 20 + rnd(n + 3) * 104, sin(b * PI) * 6); }
  }
  const CUT = [18.6, 27.4, 32], ink = K.ink;
  function render(t) {
    t = mod(t, DUR); reset();
    (t < 18.6 ? sceneShop : t < 27.4 ? sceneAd : t < 32 ? sceneHappy : sceneEnd)(t);
    const d = screen.d;
    for (const c of CUT) { const k = 1 - abs(t - c) / .26; if (k > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (abs(mod(x + y, 32) - 16) < k * 17) d[y * W + x] = c === 18.6 ? K.white : K.o2; }
    const r = t < .5 ? out(t / .5) * 200 : t > 35.4 ? (1 - seg(t, 35.4, 35.9)) * 200 : 999;
    if (r < 200) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hypot(x - 160, y - 90) > r) d[y * W + x] = ink;
    return d;
  }

  // ---------- Bande-son 8 bits ----------
  function audio(rate) {
    const o = new Float32Array(floor(DUR * rate)); let sd = 1; const noise = () => (sd = (sd * 16807) % 2147483647) / 1073741824 - 1;
    const sq = p => p % 1 < .5 ? 1 : -1, tri = p => abs((p % 1) * 4 - 2) - 1, pul = p => p % 1 < .25 ? 1 : -1;
    const tone = (t0, d, f, v, w = sq, dec = 1) => { let p = 0; const s = floor(t0 * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { const k = i / n; p += (typeof f === 'function' ? f(i / rate, k) : f) / rate; o[s + i] += w(p) * v * min(1, i / rate * 200) * (1 - k) ** dec; } };
    const hit = (t0, d, v, lp) => { let y = 0; const s = floor(t0 * rate), n = floor(d * rate); for (let i = 0; i < n && s + i < o.length; i++) { y += (noise() - y) * lp; o[s + i] += y * v * (1 - i / n) ** 2; } };
    const clink = t => [2100, 3150, 4200].forEach((f, i) => tone(t + i * .025, .16, f, .05, tri, 2)), N = m => 440 * 2 ** ((m - 69) / 12);
    const speak = (a, b, f, v) => { for (let x = a, i = 0; x < b; x += .085, i++) if (i % 6 !== 5) tone(x, .06, f * (1 + rnd(i + a) * .3), v, pul, .5); };
    tone(1.55, .8, 659, .16, tri); tone(2, 1, 523, .16, tri); // ding dong
    [69, 72, 76, 72, 67, 71, 74, 71, 65, 69, 72, 69, 64, 68, 71, 68].forEach((m, i) => { for (const r of [0, 1]) { const x = 2.6 + (i + r * 16) * .34; if (x < 13.3) tone(x, .5, N(m - 5), .055, tri); } }); // thème triste
    [81, 80, 76, 74, 72, 71, 69, 68].forEach((m, i) => tone(2.6 + i * 1.36, 1.3, a => N(m - 5) * (1 + sin(a * 34) * .008), .05, sq, .8));
    for (let x = 2.5; x < 6.4; x += .483) { hit(x, .1, .5, .15); if (floor(x * 3) % 2) clink(x + .05); } clink(4.6); clink(4.68);
    speak(6.6, 7.6, 250, .05); speak(8.4, 9.8, 170, .06); speak(10.9, 12.3, 185, .07); [12.4, 12.7, 13].forEach(x => tone(x, .26, (a, k) => 420 - 150 * k + sin(a * 60) * 20, .07, tri));
    speak(13.8, 15.3, 260, .05); tone(15.9, .3, (a, k) => 600 - 400 * k, .1); [16.2, 16.4, 16.62].forEach(x => hit(x, .12, .6, .3)); tone(16.9, .3, (a, k) => 250 + 700 * k, .1);
    [[60, 64, 67], [65, 69, 72], [67, 72, 76, 79]].forEach((c, i) => c.forEach(m => tone(17.1 + i * .16, i < 2 ? .15 : 1.1, N(m), .06, sq)));
    const bs = [48, 48, 53, 53, 55, 55, 48, 55], ml = [72, 76, 79, 76, 77, 81, 84, 81, 79, 83, 86, 83, 84, 79, 76, 79]; // jingle
    for (let i = 0, x = 18.8; x < 35.2; i++, x += .15) { const h = x > 27.4 && x < 32 ? .7 : 1; tone(x, .14, N(bs[(i >> 2) % 8] + (i % 2 ? 12 : 0) - 12), .15 * h, tri); if (i % 2 === 0 || i % 8 === 5) tone(x, .16, N(ml[(i >> 1) % 16]), .055 * h, pul); if (i % 4 === 0) { hit(x, .1, .7 * h, .08); } if (i % 4 === 2) hit(x, .07, .22 * h, .9); }
    tone(18.6, .5, (a, k) => 200 + 900 * k, .08); tone(20.8, .5, (a, k) => 300 + 500 * k, .07); [0, 1, 2].forEach(i => { tone(21.5 + i * .55, .5, (a, k) => 1400 - 700 * k, .04, tri); clink(22.1 + i * .55); clink(22.16 + i * .55); });
    [23.3, 23.7, 24.1].forEach((x, i) => tone(x, .14, N(79 + i * 4), .09)); hit(25.5, .35, 1.3, .18); tone(25.5, .2, 110, .25, tri);
    speak(27.9, 29.2, 230, .05); speak(29.9, 30.6, 270, .05); [72, 76, 79, 84].forEach((m, i) => tone(32.4 + i * .07, .5, N(m), .06)); 
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.6) * .8;
    return o;
  }
  G.PUB = { W, H, DUR, SCENES, render, audio };
})(globalThis);
