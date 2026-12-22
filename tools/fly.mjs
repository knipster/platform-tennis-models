// node fly.mjs W H ss out from to step fps  -> raw rgb frames to ffmpeg, or stills when fps=0
import { THREE, makeRenderer, grab, savePng } from './render.mjs'; import { spawn } from 'child_process'; import { once } from 'events';
const { View } = await import('../site/js/view.js'); const [w0, h0, ss, out, a, b, step, fps] = process.argv.slice(2).map((v, i) => i === 3 ? v : +v); const w = w0 * ss, h = h0 * ss;
const r = makeRenderer(w, h), v = new View(r, { shadow: 3072 }); v.sky.envStep = 0.004; v.load('four'); v.size(w, h); r.shadowMap.autoUpdate = false;
let ff; if (fps) ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', '-vf', `vflip,scale=${w0}:${h0}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now(); let n = 0; for (let t = a; t < b - 1e-6; t += step) { v.fly(t); v.tick(0, 5 + t); r.shadowMap.needsUpdate = true; v.render(); const px = grab(r, w, h); if (ff) { if (!ff.stdin.write(px)) await once(ff.stdin, 'drain'); } else savePng(px, w, h, `${out}/fly-${String(Math.round(t * 10)).padStart(4, '0')}.jpg`, ss); n++; }
console.log(n, 'frames', ((Date.now() - t0) / n | 0) + ' ms each'); if (ff) { ff.stdin.end(); await once(ff, 'close'); } process.exit(0);
