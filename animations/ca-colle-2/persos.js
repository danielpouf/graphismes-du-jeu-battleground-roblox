// Trois personnages pixel art. PERSOS.draw(i, pose, t, x, y) dessine le perso i, pieds en (x, y), dans la cible courante.
(function (G) {
  const { W, H, C, K, buf, screen, at, R, E, Q, L, shade, spr, rnd, BAY, into, reset, skew, px } = G.PIX;
  const { floor, max, min, abs, sin, cos, PI, round, hypot } = Math, mod = (a, n) => ((a % n) + n) % n;
  const DUR = 9, POSES = ['repos', 'marche', 'special'], c = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, C(v)]));
  const INK = C('#17141f'), CREAM = C('#f4eedd'), GO = C('#efc34a'), GD = C('#a57823'), GL = C('#fff0a8');
  const P = [
    { nom: 'Le bouclé', special: 'Selfie', desc: 'Lunettes noires, chaînes en or',
      s: c({ a: '#dba070', l: '#efbb8c', d: '#b87a50', e: '#8d5638', lip: '#b56a60' }), h: c({ a: '#26212a', l: '#4b434e', m: '#38313c', d: '#141018' }), t: c({ a: '#b9bbbf', l: '#d3d5d8', d: '#8d9097', e: '#74777f' }), b: c({ a: '#3b4a6b', l: '#53658c', d: '#28344f' }), sh: c({ a: '#e9e7e2', d: '#a9a7ad', sole: '#ffffff' }) },
    { nom: 'La doudoune', special: 'Mains sur les hanches', desc: 'Moustache, créoles en or',
      s: c({ a: '#efb893', l: '#ffd2b2', d: '#cc8c6a', e: '#96604a', lip: '#c0685e' }), h: c({ a: '#231c20', l: '#463a40', m: '#332a2f', d: '#120d11' }), t: c({ a: '#24242c', l: '#3a3a46', d: '#17171d', e: '#101015' }), b: c({ a: '#262833', l: '#393c4a', d: '#181a22' }), sh: c({ a: '#24222a', d: '#141318', sole: '#5b5962' }) },
    { nom: 'Le costaud au pot', special: 'Porte le pot', desc: 'Grand sourire, cutter à la poche',
      s: c({ a: '#e8a681', l: '#fac4a0', d: '#c47c5c', e: '#8f5440', lip: '#b85a50' }), h: c({ a: '#3a2822', l: '#6b4a3a', m: '#4e362c', d: '#231713' }), t: c({ a: '#22222a', l: '#363641', d: '#16161c', e: '#0f0f14' }), b: c({ a: '#2a3350', l: '#3e4a6e', d: '#1b2238' }), sh: c({ a: '#4a4a52', d: '#2f2f36', sole: '#7f7f88' }) },
  ];

  // ---------- Morceaux communs ----------
  function legs(i, walk, t) {
    const p = P[i], ph = t * 8;
    for (const f of [-1, 1]) {
      const u = walk ? max(0, sin(ph) * f) : 0, x = f * 8.5, kx = x + f * .8, ky = -27 - u * 3, fy = -4 - u * 8, short = i > 0, sk = f > 0 ? p.s.d : p.s.a;
      spr(() => {
        if (short) {
          L(kx, ky, kx + f * .4, fy - 4, 9, sk); shade(sk, () => { R(kx + 2, ky, 4, 40, f > 0 ? p.s.e : p.s.d); for (let k = 0; k < 14; k++) R(floor(kx - 4 + rnd(k + i * 9) * 8), floor(ky + 4 + rnd(k + 40) * 14), 1, 1, p.s.e); });
          R(kx - 4.5, fy - 7, 9, i === 1 ? 7 : 5, i === 1 ? K.white : p.b.d); if (i === 1) { R(kx + 2, fy - 7, 3, 7, K.g1); R(kx - 4, fy - 5, 8, 1, K.g1); }
        } else { L(x, -46, kx, ky, 13, p.b.a); L(kx, ky, kx, fy - 3, 11, p.b.a); shade(p.b.a, () => { R(kx + 2, -60, 8, 70, p.b.d); R(kx - 4, -44, 1, 38, p.b.l); L(kx - 5, ky, kx + 1, ky + 2, 1.2, p.b.d); R(kx - 7, fy - 5, 14, 2, p.b.d); }); }
        E(kx + f * 1.5, fy, 7.6, 5, p.sh.a); shade(p.sh.a, () => { R(kx + f * 1.5 + 3, fy - 6, 8, 12, p.sh.d); }); R(kx + f * 1.5 - 7.5, fy + 2, 15, 3, p.sh.sole); for (let k = 0; k < 3; k++) R(kx + f * 1.5 - 2, fy - 4 + k * 2, 4, 1, i ? K.g3 : K.g2);
      }, INK);
      if (short) spr(() => { // short
        const r = -50, h = i === 1 ? -21 : -24, w = i === 1 ? 7.5 : 8.5; Q([x - 9, r, x + 9, r, kx + w, h - u * 3, kx - w, h - u * 3], p.b.a); shade(p.b.a, () => { R(x + 4, r, 9, 50, p.b.d); L(x - 5, r, x - 6, h, 1.2, p.b.l); R(kx - 12, h - u * 3 - 2, 24, 1, p.b.d); });
        if (i === 2) { R(kx - 5 + f * 2, -36, 9, 9, p.b.l); R(kx - 5 + f * 2, -36, 9, 3, p.b.a); R(kx - 5 + f * 2, -33, 9, 1, p.b.d); if (f < 0) { at(x - 5, -45, () => { R(0, 0, 3, 10, K.g2); R(0, 0, 3, 3, K.g1); R(1, 9, 1, 3, K.g3); }, 1, 1, -.12); } }
      }, INK);
    }
  }
  function arm(i, f, sx, sy, ex, ey, hx, hy) { // manche courte, avant-bras, main
    const p = P[i], sk = f > 0 ? p.s.d : p.s.a;
    spr(() => {
      L(ex, ey, hx, hy, 7, sk); L((sx + ex) / 2, (sy + ey) / 2, ex, ey, 8, sk); shade(sk, () => { L(ex + 3, ey, hx + 3, hy, 2, f > 0 ? p.s.e : p.s.d); if (i) for (let k = 0; k < 9; k++) { const q = rnd(k + 5); R(floor(ex + (hx - ex) * q - 3 + rnd(k) * 5), floor(ey + (hy - ey) * q), 1, 1, p.s.e); } });
      E(hx, hy, 4.8, 5, sk); R(round(hx) - 1, round(hy) + 1, 1, 4, p.s.e); R(round(hx) + 1, round(hy) + 1, 1, 4, p.s.e);
      const mx = sx + (ex - sx) * .72, my = sy + (ey - sy) * .72; L(sx, sy, mx, my, 12, p.t.a); shade(p.t.a, () => { L(sx + 4, sy + 2, mx + 4, my + 2, 4, p.t.d); L(sx - 3, sy, mx - 3, my, 1.4, p.t.l); if (i === 1) L(sx - f * -4, sy - 5, mx + f * 4, my + 6, 1.5, K.org); });
      const wx = hx + (ex - hx) * .32, wy = hy + (ey - hy) * .32;
      if (i === 1 && f < 0) { E(wx, wy, 4.4, 3.4, INK); R(round(wx) - 2, round(wy) - 2, 5, 4, C('#5e6470')); R(round(wx) - 1, round(wy) - 1, 2, 1, K.white); }
      if (i === 1 && f > 0) for (let k = -2; k < 3; k++) R(round(wx) + k * 2 - 1, round(wy) + (k % 2 ? 0 : 1), 2, 2, k % 2 ? GD : GO);
      if (i === 1) R(round(hx) - 1, round(hy), 2, 2, GO); if (i === 0 && f > 0) R(round(wx) - 4, round(wy), 8, 2, INK);
    }, INK);
  }
  function torso(i, br) {
    const p = P[i];
    spr(() => {
      R(-6, -98, 12, 14, p.s.d); // cou
      Q([-10, -90, 10, -90, 21, -85, 21, -74, 17, -62, 17, -44, -17, -44, -17, -62, -21, -74, -21, -85], p.t.a);
      shade(p.t.a, () => { Q([9, -92, 24, -92, 24, -40, 11, -40, 13, -66], p.t.d); L(-17, -83, -14, -48, 1.6, p.t.l); L(-7, -58, 2, -52, 1.2, p.t.d); L(-11, -51, -3, -47, 1.2, p.t.d); L(5, -70, 9, -62, 1.2, p.t.d); });
      if (i === 0) { // t-shirt gris chiné, col en V, chaînes, cordon
        shade(p.t.a, () => { for (let k = 0; k < 70; k++) R(floor(-20 + rnd(k) * 38), floor(-88 + rnd(k + 99) * 42), 1, 1, k % 2 ? p.t.l : p.t.d); });
        Q([-9, -92, 9, -92, 1, -78, -1, -78], p.s.a); shade(p.s.a, () => R(1, -94, 10, 20, p.s.d)); R(-5, -92, 10, 3, p.s.e); L(-10, -91, 0, -76, 1.6, p.t.e); L(10, -91, 0, -76, 1.6, p.t.e);
        for (const [r, d, n] of [[8, 14, 15], [10.5, 21, 21]]) for (let k = 0; k <= n; k++) { const u = k / n, x = -r + u * 2 * r, y = -90 + sin(u * PI) ** .8 * d; R(round(x) - (d > 20 ? 1 : 0), round(y), d > 20 ? 2 : 1, d > 20 ? 2 : 1, k % 2 ? GO : k % 4 ? GD : GL); }
        L(-7, -90, 1, -74, 1, INK); L(7, -90, 1, -74, 1, INK); E(1, -72, 1.6, 2.6, C('#b7b83c'));
        const g = C('#2fa458'); E(11, -70, 3.4, 3.4, g); E(11, -70, 2.2, 2.2, p.t.l); R(10, -72, 1, 4, g); px2(11, -70, g); px2(12, -72, g); px2(12, -69, g); R(15, -72, 1, 4, g);
      } else if (i === 1) { // doudoune sans manches matelassée
        const v = C('#5d6264'), vl = C('#7b8183'), vd = C('#43484b'), ve = C('#2e3235');
        Q([-9, -97, 9, -97, 11, -91, 19, -86, 18, -72, 19, -41, -19, -41, -18, -72, -19, -86, -11, -91], v);
        shade(v, () => { Q([8, -99, 24, -99, 24, -38, 11, -38], vd); for (let y = -80; y < -41; y += 4) { for (let x = -20; x < 21; x++) { const q = round(sin(x * .9 + y) * .6); R(x, y + q, 1, 1, ve); if (x < 9) R(x, y + 1 + q, 1, 1, vl); } } });
        L(-11, -91, -18, -78, 1.2, vd); L(11, -91, 18, -78, 1.2, ve); R(-9, -97, 18, 1, vl); R(-1, -96, 2, 55, INK); R(0, -96, 1, 55, C('#6d6a75')); R(-1, -88, 2, 4, K.g2); Q([-4, -98, 4, -98, 0, -92], p.s.e);
        L(-14, -55, -15, -45, 1.2, ve); L(14, -55, 15, -45, 1.2, ve); R(-14, -76, 8, 1, ve); R(-14, -74, 7, 1, ve); R(7, -76, 7, 1, ve); R(6, -74, 8, 1, ve); R(-19, -42, 38, 1, ve);
      } else { // t-shirt noir, liseré orange, collier
        E(0, -91, 8, 4, p.s.d); for (let k = 0; k <= 10; k++) R(round(-7 + k * 1.4), round(-91 + sin(k / 10 * PI) * 5), 1, 2, k % 2 ? K.g3 : INK); R(-17, -45, 34, 1, K.org);
      }
    }, INK);
  }
  const px2 = (x, y, q) => R(x, y, 1, 1, q);
  function eyes(i, x, y, w, blink, look = 0, o = {}) {
    const p = P[i]; for (const f of [-1, 1]) { const X = f * x; if (o.wide) { if (o.shut) { E(X, y, 5, 5.4, p.s.d); R(X - 5, y, 10, 1.4, K.ink); continue; } E(X, y, 5, 5.4, INK); E(X, y, 4.2, 4.6, K.white); E(X + look, y, 1.6, 1.9, K.ink); continue; } if (blink) { R(X - w, y, w * 2, 1, p.s.e); continue; }
      R(X - w, y - 1, w * 2, 3, K.white); R(X - 1 + look, y - 1, 3, 3, i === 2 ? C('#4a6a8a') : C('#4a2c20')); R(X + look, y - 1, 1, 2, INK); R(X - w, y - 2, w * 2, 1, INK); R(X - w, y + 2, w * 2, 1, p.s.d); if (o.mad) { Q([X - f * 4, y - 3, X + f * 4, y - 3, X - f * 4, y + 1], p.s.d); L(X - f * 3, y + .2, X + f * 3, y - 1.6, 1, INK); } }
  }
  const strand = (pts, w, q) => { for (let k = 0; k < pts.length - 2; k += 2) L(pts[k], pts[k + 1], pts[k + 2], pts[k + 3], w, q); };
  function jaw(i, hw, chin) {
    const p = P[i]; for (const f of [-1, 1]) { E(f * hw, 2, 3, 5, f > 0 ? p.s.d : p.s.a); R(f * hw - 1, 0, 2, 4, p.s.e); }
    Q([-hw, -18, hw, -18, hw, 5, hw - 3, 14, 6, chin, -6, chin, 3 - hw, 14, -hw, 5], p.s.a);
    shade(p.s.a, () => { Q([hw - 5, -20, hw + 4, -20, hw + 4, 20, 2, chin + 2, 9, 12, hw - 6, 4], p.s.d); R(-hw - 2, -20, 2 * hw + 4, 6, p.s.d); E(-6, -9, 7, 3, p.s.l); E(-9, 8, 3, 2, p.s.l); });
    L(1, 0, 2, 6, 1.4, p.s.d); R(-2, 7, 5, 1, p.s.e); R(-1, 5, 1, 2, p.s.l);
  }

  // ---------- Les trois têtes (centre du visage en 0,0) ----------
  function head(i, t, talk, o = {}) { // o : mad (colère), grit (0 à 1, dents serrées), wide (yeux écarquillés)
    const p = P[i], b = mod(t + i * .8, 2.6) < .13, h = p.h;
    if (i === 0) {
      spr(() => { // masse de boucles derrière
        Q([-20, -26, 0, -31, 20, -26, 24, -8, 22, 8, 17, 14, -17, 14, -22, 8, -24, -8], h.d); for (const [x, y, r] of [[-22, -13, 5], [-23, -3, 5], [-21, 6, 5], [-17, 13, 4], [22, -14, 5], [23, -4, 5], [21, 5, 5], [18, 12, 4]]) { E(x, y, r, r, h.a); E(x - 1.5, y - 2, r * .5, r * .35, h.m); }
      }, INK);
      spr(() => { jaw(0, 16, 23);
        for (const f of [-1, 1]) o.mad ? L(f * 3, -7, f * 13, -11.5, 2.8, h.a) : L(f * 4, -8, f * 12, -9, 2.2, h.a);
        eyes(0, 8, 0, 3, b && !o.mad, 0, o); for (const f of [-1, 1]) { const q = INK; R(f * 8 - 7, -6, 14, 2, q); R(f * 8 - 7, 6, 13, 1, q); R(f * 8 - 7, -5, 1, 11, q); R(f * 8 + 6, -5, 1, 11, q); R(f * 8 - 5, 4, 2, 1, p.s.l); R(f * 8 + 3, -4, 2, 1, K.white); R(f * 8 + 2, -3, 1, 1, K.white); }
        R(-1, -5, 2, 2, INK); R(-17, -5, 2, 2, INK); R(15, -5, 2, 2, INK);
        L(-7, 12, -2, 10, 1.8, C('#6b4030')); L(7, 12, 2, 10, 1.8, C('#5a3428')); // moustache légère
        if (o.grit !== undefined) { const g = 15.5 + o.grit * 2.5; Q([-7, 12.5, 7, 12.5, 9, 14.5, 7.5, g + 2.5, -7.5, g + 2.5, -9, 14.5], p.s.lip); Q([-6.5, 13.5, 6.5, 13.5, 8, 14.5, 6.5, g + 1.5, -6.5, g + 1.5, -8, 14.5], K.white); shade(K.white, () => { R(-9, (13 + g + 2) / 2 - .5 - o.grit * .5, 18, 1 + o.grit, K.mouth); for (let k = -6; k < 8; k += 3) R(k - .25, 12, .5, 9, K.g2); }); L(-11, 11, -9.5, 16, 1, p.s.e); L(11, 11, 9.5, 16, 1, p.s.e); }
        else if (talk) { E(0, 15, 4, 2.6, K.mouth); R(-3, 13, 6, 1, K.white); } else { R(-5, 14, 10, 1, p.s.e); R(-4, 15, 8, 2, p.s.lip); px2(-6, 15, p.s.e); px2(5, 15, p.s.e); } R(-2, 19, 4, 1, p.s.d);
      }, INK);
      spr(() => { // rideau, raie au milieu
        Q([1, -21, -6, -17, -12, -11, -16, -4, -19, 3, -23, 2, -25, -7, -23, -19, -15, -28, 0, -31, 2, -26], h.a); Q([0, -21, 5, -18, 9, -12, 15, -8, 17, 2, 22, 3, 25, -6, 24, -19, 15, -28, 1, -31], h.a);
        for (const [x, y, r] of [[-19, -20, 6], [20, -20, 6], [-10, -27, 6], [11, -27, 6], [-22, -1, 4], [22, -1, 4]]) E(x, y, r, r, h.a);
        shade(h.a, () => { for (const f of [-1, 1]) { strand([f * 2, -28, f * 10, -25, f * 16, -17, f * 17, -8, f * 21, 0, f * 20, 8], 1.5, h.l); strand([f * 5, -31, f * 15, -27, f * 21, -18, f * 21, -10, f * 25, -3], 1.4, h.m); strand([f * 2, -23, f * 9, -19, f * 13, -11, f * 16, -3, f * 18, 5], 1.6, h.d); strand([f * 7, -27, f * 14, -21, f * 19, -13, f * 20, -5], 1, h.d); } R(0, -32, 1, 12, h.d); });
      }, INK);
    } else if (i === 1) {
      spr(() => { jaw(1, 15, 22);
        shade(p.s.a, () => { R(-16, -14, 2, 13, h.l); }); shade(p.s.d, () => { R(14, -14, 3, 13, h.m); });
        for (const f of [-1, 1]) { L(f * 3.5, -6, f * 9, -8, 2.6, h.a); L(f * 9, -8, f * 12, -6, 1.6, h.a); }
        eyes(1, 7, -1, 3, b, o.look || 0, o); if (!b && !o.wide) for (const f of [-1, 1]) R(f * 7 - 3, -2, 6, 1, p.s.d);
        Q([-7, 11, -2, 9, 2, 9, 7, 11, 7, 13, 2, 12, -2, 12, -7, 13], h.a); if (talk) { E(0, 14, 4, 2.4, K.mouth); R(-3, 12, 6, 1, K.white); } else { R(-4, 13, 8, 1, p.s.e); R(-3, 14, 6, 1, p.s.lip); }
        if (o.jaw) { const g = o.jaw * 9; Q([-10, 16, 10, 16, 7, 21 + g, -7, 21 + g], p.s.d); Q([-8, 12, 8, 12, 9, 18, 6, 19 + g, -6, 19 + g, -9, 18], p.s.a); E(0, 13 + g / 2, 5.5, 2.5 + g / 2, K.mouth); R(-4, 12, 8, 1.6, K.white); shade(K.mouth, () => E(0, 15 + g, 4, 3, K.tongue)); } at(0, (o.jaw || 0) * 8, () => Q([-3, 18, 3, 18, 2, 22, -2, 22], h.a)); shade(p.s.a, () => { for (let k = 0; k < 22; k++) R(floor(-12 + rnd(k) * 20), floor(14 + rnd(k + 9) * 8), 1, 1, p.s.d); });
        for (const f of [-1, 1]) { R(f * 15 - (f < 0 ? 2 : 0), 7, 3, 5, GO); R(f * 15 - (f < 0 ? 1 : -1), 8, 1, 2, GD); px2(f * 15 - (f < 0 ? 2 : 0), 7, GL); }
      }, INK);
      spr(() => { // dégradé sur les côtés, volume au-dessus
        Q([-16, -5, -17, -18, -14, -27, -5, -31, 7, -32, 15, -28, 18, -18, 16, -5, 14, -13, 10, -17, 0, -16, -8, -18, -13, -13], h.a);
        shade(h.a, () => { strand([-12, -19, -7, -25, 2, -28, 12, -27], 1.6, h.l); strand([-14, -22, -8, -28, 3, -31], 1.3, h.m); strand([-5, -19, 1, -23, 9, -24, 15, -21], 1.4, h.m); strand([3, -18, 8, -20, 14, -17], 1.2, h.l); R(-18, -14, 4, 10, h.m); R(14, -14, 4, 10, h.d); });
      }, INK);
    } else {
      spr(() => { Q([-19, -20, 0, -31, 19, -20, 21, -2, 18, 12, 13, 15, -14, 15, -19, 11, -22, -2], h.d); for (const [x, y] of [[-19, 8], [-20, -3], [18, 8], [20, -3]]) E(x, y, 4, 5, h.a); }, INK);
      spr(() => { jaw(2, 16, 22); shade(p.s.a, () => { E(-9, 6, 4, 2.4, C('#f0957c')); E(10, 6, 3, 2, C('#d9785f')); });
        for (const f of [-1, 1]) L(f * 4, -8, f * 11, -9, 2, h.m); eyes(2, 7.5, -1, 3, b, 0);
        for (const f of [-1, 1]) { R(f * 7.5 - 6.5, -5, 13, 2, C('#22284a')); R(f * 7.5 - 6, -5, 4, 1, C('#4f7fd0')); R(f * 7.5 - 6, -3, 1, 7, K.g2); R(f * 7.5 + 5, -3, 1, 7, K.g2); R(f * 7.5 - 5, 4, 10, 1, K.g2); R(f * 7.5 + 2, -2, 1, 2, K.white); } R(-1, -4, 2, 1, K.g2);
        for (let k = 0; k < 34; k++) { const x = floor(-11 + rnd(k) * 22), y = floor(10 + rnd(k + 70) * 10); if (abs(x) < 13 - (y - 8) * .7) px2(x, y, p.s.d); }
        { const o = talk ? 2 : 0; Q([-9, 9, 9, 9, 7, 14 + o, 3, 16 + o, -3, 16 + o, -7, 14 + o], K.mouth); shade(K.mouth, () => { R(-10, 10, 20, 4, K.white); if (!talk) R(-10, 14, 20, 3, C('#f3efe6')); for (let k = -7; k < 8; k += 3) R(k, 9, 1, 8, C('#cfc6c0')); R(-9, talk ? 14 : 12, 18, 1, C('#8a5a52')); }); px2(-10, 9, p.s.e); px2(9, 9, p.s.e); }
        E(-17, 8, 1.4, 1.4, GO);
      }, INK);
      spr(() => { // mèches en bataille
        Q([-18, 4, -22, -4, -21, -18, -14, -28, -3, -32, 9, -31, 18, -24, 22, -12, 20, 3, 16, -5, 14, -13, 9, -9, 7, -16, 2, -10, -2, -17, -7, -8, -9, -15, -14, -8, -16, -2], h.a); E(-8, -28, 7, 4, h.a); E(6, -29, 8, 4, h.a);
        shade(h.a, () => { strand([-1, -29, -10, -25, -16, -16, -19, -6], 1.6, h.l); strand([0, -27, -5, -20, -7, -10], 1.4, h.l); strand([3, -29, 11, -25, 16, -16, 19, -6], 1.5, h.m); strand([2, -26, 6, -19, 8, -12], 1.4, h.l); strand([-5, -28, -12, -20, -14, -10], 1.2, h.d); strand([7, -28, 13, -19, 15, -11], 1.2, h.d); });
      }, INK);
    }
  }
  // ---------- Têtes de profil, tournées vers la droite (0 : le bouclé, 2 : le costaud) ----------
  function prof(i, t, o = {}) {
    const p = P[i], h = p.h, b = mod(t + i, 2.7) < .12, br = C('#5a3428');
    spr(() => { // nuque
      Q([-11, 10, 5, 14, 6, 34, -13, 34], p.s.d);
      if (i === 0) { Q([-2, -30, 6, -26, 2, 4, -4, 15, -16, 16, -23, 4, -24, -14, -15, -27], h.d); for (const [x, y, r] of [[-22, -14, 5.5], [-24, -4, 5.5], [-22, 6, 5.5], [-16, 14, 5], [-8, 15, 4], [-15, -24, 6]]) { E(x, y, r, r, h.a); E(x - 1.5, y - 2, r * .5, r * .35, h.m); } }
      else { Q([-2, -30, 6, -26, 2, 4, -6, 14, -17, 14, -21, 2, -22, -14, -14, -27], h.d); E(-18, 8, 4.5, 5, h.a); E(-13, 13, 4, 3.5, h.a); }
    }, INK);
    spr(() => {
      const top = [-9, -20, 11, -20, 13, -8, 13, -4, 19, 5, 18, 8, 14, 8, 16, 11];
      Q(o.talk ? [...top, 15, 13, 8, 14, 14, 20, 12, 22, 12, 26, 7, 28, -2, 20, -9, 8] : [...top, 15.5, 13, 14, 14, 15.5, 16, 13, 18, 13, 22, 8, 25, -2, 19, -9, 8], p.s.a);
      shade(p.s.a, () => { Q([-9, 6, -2, 13, 8, 19, 14, 20, 14, 30, -10, 30], p.s.d); R(-10, -20, 24, 6, p.s.d); E(6, 8, 4, 2.4, i ? C('#f0957c') : p.s.l); E(15, 4, 2, 2, p.s.l); });
      if (o.talk) { Q([15.5, 13, 5, 12, 7, 20, 14, 20], K.mouth); R(7, 13, 8, 2, K.white); R(8, 18, 5, 1.6, K.white); L(6, 12.4, 15, 12.4, 1, p.s.lip); } else L(10, 14.4, 15, 14, 1.4, p.s.lip);
      E(-5, 3, 3.6, 5, p.s.a); E(-4.6, 3, 1.8, 3, p.s.e);
      R(7, -2, 6, 4, K.white); R(10, -2, 3, 4, i ? C('#4a6a8a') : C('#4a2c20')); R(11, -1, 2, 2, INK); if (b) R(7, -2, 6, 4, p.s.d); R(6, -3, 7, 1.2, INK);
      if (o.mad) L(4.5, -11, 13, -7.4, 2.4, h.a); else L(5, -9, 12, -10, 2.2, h.a);
      const f = i ? K.g2 : INK, q = i ? C('#2f4a90') : INK; R(5, -6, 10, 2, q); R(5, -5, 1.2, 11, f); R(14, -5, 1.2, 11, f); R(5, 6, 10, 1.2, f); R(-6, -5, 11, i ? 1.4 : 2, q); R(6.6, 3, 2, 1, p.s.l);
      if (i === 0) L(11, 11, 15.6, 10.4, 1.8, br); else { for (let k = 0; k < 22; k++) R(floor(1 + rnd(k) * 12), floor(14 + rnd(k + 70) * 9), 1, 1, p.s.e); E(-5, 9, 1.5, 1.7, GO); }
    }, INK);
    spr(() => {
      if (i === 0) {
        Q([13, -18, 9, -14, 5, -8, 0, -3, -6, -4, -9, 8, -15, 13, -21, 8, -24, -4, -23, -18, -14, -29, 0, -32, 10, -29, 16, -22], h.a); for (const [x, y, r] of [[10, -24, 6], [0, -28, 6], [-11, -26, 6], [-19, -17, 6], [2, -7, 4], [-21, 1, 5], [-14, 10, 4.5]]) E(x, y, r, r, h.a);
        shade(h.a, () => { strand([13, -24, 4, -27, -6, -24, -13, -16, -15, -6], 1.6, h.l); strand([10, -20, 2, -20, -6, -14, -9, -5], 1.6, h.l); strand([4, -30, -8, -29, -18, -20, -20, -8], 1.4, h.m); strand([8, -17, 0, -14, -5, -7], 1.4, h.d); strand([8, -26, -3, -24, -11, -15, -12, -2], 1.3, h.d); strand([-16, -12, -19, -2, -16, 7], 1.4, h.l); strand([-10, 0, -13, 8], 1.4, h.m); });
      } else {
        Q([16, -15, 13, -9, 11, -14, 8, -8, 4, -13, 1, -5, -3, -3, -7, -2, -9, 9, -15, 13, -20, 7, -22, -5, -20, -18, -12, -28, 0, -32, 10, -30, 17, -22], h.a);
        shade(h.a, () => { strand([-2, -30, 8, -26, 14, -18], 1.6, h.l); strand([-6, -27, 3, -21, 7, -11], 1.5, h.l); strand([-10, -25, -7, -14, -9, -3, -13, 6], 1.5, h.l); strand([-15, -22, -16, -10, -18, 3], 1.4, h.m); strand([-3, -26, 1, -17, 2, -8], 1.3, h.d); strand([4, -29, 12, -23, 14, -14], 1.2, h.d); });
      }
    }, INK);
  }
  function pot(x, y, r) { // le grand pot en terre cuite
    const a = C('#e39a72'), l = C('#f3b893'), d = C('#bd7450'), e = C('#87492f');
    spr(() => at(x, y, () => { Q([-20, -34, 20, -34, 17, 34, -17, 34], a); E(0, 34, 17, 4.5, a); shade(a, () => { Q([9, -40, 24, -40, 24, 42, 8, 42], d); Q([-15, -40, -10, -40, -9, 42, -13, 42], l); for (let k = 0; k < 40; k++) R(floor(-18 + rnd(k) * 34), floor(-28 + rnd(k + 30) * 60), 1, 1, k % 2 ? d : l); }); E(0, -34, 20, 6, l); E(0, -34, 17, 4.2, e); shade(e, () => E(0, -31, 15, 3.5, C('#a45f41'))); }, 1, 1, r), INK);
  }

  // ---------- Assemblage ----------
  function body(i, pose, t) {
    const walk = pose === 1, sp = pose === 2, ph = t * 8, bob = walk ? -abs(cos(ph)) * 2 : sin(t * 2.6 + i) * .7, sw = walk ? sin(ph) * 6 : 0, B = round(bob);
    const lean = i === 2 && sp ? -.05 + sin(t * 3) * .03 : 0;
    legs(i, walk || (i === 2 && sp), i === 2 && sp ? t * .6 : t);
    at(0, B, () => at(0, -46, () => at(0, 46, () => {
      if (i === 0 && sp) { // selfie, bras tendu vers le haut
        arm(0, 1, 19, -82, 26, -66, 23, -50); torso(0); at(-1, -114, () => head(0, t, false), 1, 1, -.05); arm(0, -1, -19, -82, -34, -76, -38, -97);
        spr(() => at(-39, -104, () => { R(-5, -9, 10, 18, C('#22222c')); R(-4, -8, 8, 15, C('#3b4456')); R(-3, -7, 3, 3, INK); px2(-2, -6, K.sky); R(1, -7, 2, 2, K.white); }, 1, 1, .12), INK); spr(() => { E(-37, -97, 3, 4, P[0].s.a); }, INK);
        const f = mod(t, 1.5); if (f < .22) { const r = 5 + f * 60; for (const q of [0, 1, 2, 3, 4, 5, 6, 7]) L(-37 + cos(q * PI / 4) * 3, -112 + sin(q * PI / 4) * 3, -37 + cos(q * PI / 4) * (q % 2 ? r * .55 : r), -112 + sin(q * PI / 4) * (q % 2 ? r * .55 : r), 1.6, K.white); E(-37, -112, 4, 4, K.yelL); }
      } else if (i === 1 && sp) {
        torso(1); for (const f of [-1, 1]) arm(1, f, f * 19, -82, f * 34, -66 + sin(t * 3) * .8, f * 20, -53); at(0, -114, () => head(1, t, mod(t, 3) > 1.4 && floor(t * 8) % 2), 1, 1, mod(t, 3) > 1.4 ? .05 : -.02);
      } else if (i === 2 && sp) {
        torso(2); at(-5, -115, () => head(2, t, false), 1, 1, -.1); pot(9, -57, -.13); arm(2, 1, 20, -80, 37, -66, 22, -57); arm(2, -1, -19, -80, -23, -60, 13, -55); spr(() => { for (let k = 0; k < 3; k++) { const a = mod(t * 1.3 + k / 3, 1); E(-28 - a * 9, -128 + a * a * 20 - k * 3, 1.4, 2, K.sky); } }, INK);
      } else {
        arm(i, 1, 19, -82, 26 - abs(sw) * .3, -66, 24 - abs(sw) * .5, -50 + sw * .8); arm(i, -1, -19, -82, -26 + abs(sw) * .3, -66, -24 + abs(sw) * .5, -50 - sw * .8); torso(i); at(0, -114, () => head(i, t, false), 1, 1, walk ? sin(ph) * .03 : 0);
      }
    }), 1, 1, lean));
  }
  const tmp = buf(W, H);
  function draw(i, pose, t, x, y, target) { // avec le liseré clair, comme dans la vidéo
    tmp.d.fill(0); into(tmp, () => at(x, y, () => body(i, pose, t)));
    const s = tmp.d, d = target.d; for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const k = Y * W + X; if (s[k]) d[k] = s[k]; else if ((X && s[k - 1]) || (X < W - 1 && s[k + 1]) || (Y && s[k - W]) || (Y < H - 1 && s[k + W])) d[k] = CREAM; }
  }

  // ---------- Décor : le magasin ----------
  const shop = buf(W, H);
  into(shop, () => {
    R(0, 0, W, H, C('#c3ccd4')); for (let y = 4; y < 134; y += 5) for (let x = 2; x < W; x += 5) R(x, y, 1, 1, C('#9aa6b2'));
    const box = (x, y, w, h, k) => { R(x, y, w, h, C('#7d828c')); R(x + 1, y + 1, w - 2, h - 1, k ? C('#e8e6e0') : C('#adb1b8')); R(x + w - 5, y + 1, 4, h - 1, k ? C('#cbc8c4') : C('#969aa3')); R(x + w - 14, y + 3, 9, 4, K.org); R(x + 4, y + h - 7, 8, 4, K.white); R(x + 5, y + h - 6, 1, 2, INK); R(x + 7, y + h - 6, 2, 2, INK); };
    for (const [y, h] of [[46, 34], [92, 32], [134, 30]]) { let x = -4, k = y; while (x < W) { const w = 20 + floor(rnd(k++) * 22), hh = h - floor(rnd(k + 5) * 12); box(x, y - hh, w, hh, rnd(k + 8) > .7); x += w + 1; } R(0, y, W, 5, C('#e2602a')); R(0, y, W, 1, C('#ff8a55')); R(0, y + 4, W, 1, C('#a83f1c')); }
    for (const x of [106, 209]) { R(x, 0, 7, 142, C('#26365e')); R(x, 0, 1, 142, C('#40558a')); for (let y = 4; y < 138; y += 9) R(x + 3, y, 2, 4, C('#141d38')); }
    R(0, 139, W, 41, C('#e6d9bf')); R(0, 139, W, 2, C('#9c8f80')); for (let x = -8; x < 9; x++) L(160 + x * 26, 141, 160 + x * 52, 182, 1, C('#b9ab95')); for (const y of [149, 161, 176]) R(0, y, W, 1, C('#b9ab95'));
    for (let y = 0; y < 139; y++) for (let x = 0; x < W; x++) if (BAY[(y & 3) * 4 + (x & 3)] < 5) px(x, y, C('#6d7488')); // fond assourdi pour détacher les persos
  });
  const XS = [60, 160, 260];
  function render(t, sel) { // sel : une pose par perso, sinon elles s'enchaînent
    t = mod(t, DUR * 2); reset(); screen.d.set(shop.d); const p = floor(mod(t, DUR) / 3);
    XS.forEach((x, i) => { for (let j = -4; j <= 4; j++) for (let k = -26; k <= 26; k++) if ((k / 26) ** 2 + (j / 4) ** 2 < 1) screen.d[(171 + j) * W + x + k] = C('#a89a86'); });
    XS.forEach((x, i) => draw(i, sel ? sel[i] : [0, 1, 2][p], t, x, 172, screen)); return screen.d;
  }
  G.PERSO3 = { W, H, DUR, POSES, P, render, draw, buf, head, prof, torso, arm, legs, INK, GO, GD, GL };
})(globalThis);
