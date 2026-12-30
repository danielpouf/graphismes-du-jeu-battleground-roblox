// node render.mjs            -> ca-colle-2.mp4 et ca-colle-2.gif (ffmpeg requis)
// node render.mjs mp4 | gif   -> un seul des deux
// node render.mjs 5.2 out.png -> une seule image
import './moteur.js';
import './persos.js';
import './micky.js';
import './vehicules.js';
import './scene.js';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { W, H, DUR, render, audio } = globalThis.COLLE, dir = dirname(fileURLToPath(import.meta.url));
const raw = r => ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(r), '-i', '-'];
const bytes = t => Buffer.from(render(t).slice().buffer);
async function pipe(args, fps) {
  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < DUR * fps; i++) if (!p.stdin.write(bytes(i / fps))) await once(p.stdin, 'drain');
  p.stdin.end(); const [code] = await once(p, 'close'); if (code) throw new Error('ffmpeg ' + code);
}
const only = process.argv[2];
if (only && !['mp4', 'gif'].includes(only)) {
  spawnSync('ffmpeg', [...raw(1), '-vf', 'scale=iw*3:-1:flags=neighbor', '-frames:v', '1', process.argv[3]], { input: bytes(+process.argv[2]), stdio: ['pipe', 'inherit', 'inherit'] });
}
if (!only || only === 'mp4') {
  const pcm = join(dir, 'son.f32'); writeFileSync(pcm, Buffer.from(audio(44100).buffer));
  await pipe([...raw(24), '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', pcm, '-vf', 'scale=1920:1080:flags=neighbor', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-shortest', join(dir, 'ca-colle-2.mp4')], 24);
  rmSync(pcm);
}
if (!only || only === 'gif') {
  await pipe([...raw(12.5), '-vf', 'scale=640:360:flags=neighbor,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', join(dir, 'ca-colle-2.gif')], 12.5);
}
