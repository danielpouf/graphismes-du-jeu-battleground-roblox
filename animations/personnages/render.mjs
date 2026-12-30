// node render.mjs : planche.png, persos.gif, et par perso un PNG transparent + une feuille de sprites (3 poses x 8 images de 112x160).
// node render.mjs 5 out.png : une image de la scène.
import './moteur.js';
import './persos.js';
import { spawnSync } from 'node:child_process';
const { W, H, DUR, render, draw, buf } = globalThis.PERSO3, ff = (args, input) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...args], { input, stdio: ['pipe', 'inherit', 'inherit'], maxBuffer: 1e9 }); if (r.status) throw new Error('ffmpeg'); };
const B = d => Buffer.from(d.slice().buffer), png = (d, w, h, f, s) => ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `scale=iw*${s}:-1:flags=neighbor`, '-frames:v', '1', f], B(d));
if (process.argv[2]) png(render(+process.argv[2]), W, H, process.argv[3], 4);
else {
  const noms = ['boucle', 'doudoune', 'pot'], per = [2 * Math.PI / 2.6, 2 * Math.PI / 8, 1.5], FW = 112, FH = 160;
  noms.forEach((n, i) => {
    const sheet = new Uint32Array(FW * 8 * FH * 3), one = new Uint32Array(FW * FH);
    for (let p = 0; p < 3; p++) for (let f = 0; f < 8; f++) {
      const b = buf(W, H), period = p === 2 && i === 2 ? 2 * Math.PI / 4.8 : p === 2 && i === 1 ? 3 : per[p]; draw(i, p, .3 + f / 8 * period, 60, 158, b);
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const v = b.d[y * W + x + 4]; sheet[(p * FH + y) * FW * 8 + f * FW + x] = v; if (!p && !f) one[y * FW + x] = v; }
    }
    png(sheet, FW * 8, FH * 3, `${n}-sprites.png`, 1); png(one, FW, FH, `${n}.png`, 6);
  });
  // planche : les trois persos en grand, au repos puis en pose spéciale
  const pw = 3 * 104, big = new Uint32Array(pw * 2 * 164).fill(0xffd3e6f2);
  for (let p = 0; p < 2; p++) for (let i = 0; i < 3; i++) { const b = buf(W, H); draw(i, p * 2, p ? .75 : .3, 60, 158, b); for (let y = 0; y < 164; y++) for (let x = 0; x < 104; x++) { const v = b.d[y * W + x + 8]; if (v) big[y * pw * 2 + p * pw + i * 104 + x] = v; } }
  png(big, pw * 2, 164, 'planche.png', 3);
  const fr = []; for (let i = 0; i < DUR * 12.5; i++) fr.push(B(render(i / 12.5)));
  ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '12.5', '-i', '-', '-vf', 'scale=960:540:flags=neighbor,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none', '-loop', '0', 'persos.gif'], Buffer.concat(fr));
}
