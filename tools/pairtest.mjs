// Can each player on the swing test page make every named swing? Tries each one, with a low, a middle and a high ball where the swing is meant for them,
// and fails on what a person's arms couldn't do or on a missed ball. The page reads what this finds from swings/results.js and doesn't play a swing that failed.
// node tools/pairtest.mjs [-v]            check, and that swings/results.js is up to date
// node tools/pairtest.mjs --write         write swings/results.js
// Needs three, from npm install.
import { readFileSync, writeFileSync } from 'node:fs';
import { SWINGS, STROKES } from '../site/js/play/strokes.js'; import { LOOKS } from '../site/js/play/looks.js'; import { NAMES, PICKS } from '../site/js/play/picks.js';
import { LEVELS, suits, heightOf, oneSwing } from '../swings/js/setup.js'; import { look } from './swingtest.mjs'; import { fileText } from '../swings/js/picks-file.js'; import { POSE } from '../site/js/play/motion.js';
import { shotFor } from '../swings/players/test-player/fit.js'; import { bake, FPS, SHOTS } from '../swings/players/test-player/shots.js'; import * as A from '../swings/players/test-player/arm.js';
const FILE = new URL('../swings/results.js', import.meta.url), wordy = process.argv.includes('-v'), found = {}, ids = Object.keys(SWINGS).filter(id => STROKES.includes(SWINGS[id].stroke)); let n = 0;
const FAST = { over: [1500, 2400, 1800, 1900, 1900], ground: [1200, 1100, 900, 1200, 1000] }, JOINT = ['raising the arm', 'turning the upper arm', 'bending the elbow', 'turning the forearm', 'bending the wrist'], o = new Float64Array(A.F.N);
const rates = (q, p) => { const v = (j) => Math.abs(q[j] - p[j]) / A.D * FPS; return [Math.hypot(v(0), v(1)), v(2), v(3), v(4), Math.hypot(v(5), v(6))]; };
const note = (list) => (what, much, t) => { if (!(list[what]?.[0] >= much)) list[what] = [much, t]; };

function court(id, level, hand, height = 5.8) {
  const { b, d, at } = oneSwing(id, heightOf(SWINGS[id].stroke, level), hand, height), D = b.players[0].data, out = {}, bad = note(out), lim = FAST[d.kind === 'over' ? 'over' : 'ground']; let last = null;
  for (let i = 0; i < b.frames; i++) { const p = D.subarray(i * POSE, (i + 1) * POSE), t = (i / FPS).toFixed(2); for (const [w, v] of look(p, last, height / 5.8).out) bad(w, v, t); if (last) for (const k of [33, 41]) rates(p.subarray(k, k + 8), last.subarray(k, k + 8)).forEach((v, j) => { if (v > lim[j]) bad(JOINT[j] + ' too fast', v, t); }); last = p; }
  const p = D.subarray(Math.round(1.7 * FPS) * POSE), off = Math.hypot(p[17] - at[0], p[18] - at[1], p[19] - at[2]) * 12; if (off > 1.2) bad('inches from the ball', off, 1.7); return out;
}
function glbJoints() { const d = readFileSync(new URL('../swings/players/test-player/character.glb', import.meta.url)); return JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString()).asset.extras.joints; }
const J = glbJoints();
export function tester(shot) {
  const r = bake(shot, J), out = {}, bad = note(out), lim = FAST[shot.over ? 'over' : 'ground'];
  for (const [who, L] of [['paddle arm', r.arms.arm], ['free arm', r.arms.free]]) L.forEach((q, i) => {
    const t = (i / FPS).toFixed(2); for (const [j, e] of A.strain(q)) bad(`${who} ${j}`, e, t); A.place(q, 1, o); for (const [w, k] of [['elbow', 3], ['wrist', 6]]) { const d = A.inside(o[k], o[k + 1], o[k + 2], 1, 0) * 12; if (d > 0.5) bad(`${who} ${w} in the body`, d, t); }
    if (who === 'paddle arm') for (const u of [0.45, 0.80, 1.15]) { const d = A.inside(o[9] + o[15] * u, o[10] + o[16] * u, o[11] + o[17] * u, 1, 0) * 12; if (d > 0.3) bad('paddle in the body', d, t); }
    if (i) rates(q, L[i - 1]).forEach((v, j) => { if (v > lim[j]) bad(`${who}: ${JOINT[j]} too fast`, v, t); }); });
  if (shot.over) for (let i = Math.round((shot.hit - 0.45) * FPS); i < (shot.hit - 0.12) * FPS; i++) { A.place(r.arms.arm[i], 1, o); if (o[A.F.P + 2] > 0.7) bad('feet the paddle is in front of the chest while it gets ready', o[A.F.P + 2], (i / FPS).toFixed(2)); }
  if (r.worst * 12 > 1.2) bad('inches from the ball', r.worst * 12, shot.hit); return out;
}
const see = (who, id, level, out, tag = '') => { n++; const f = Object.entries(out); if (f.length) ((found[who] ||= {})[id] ||= []).includes(level) || found[who][id].push(level); if (f.length || wordy) console.log(f.length ? 'FAIL' : 'ok  ', who, NAMES[id] || id, level + tag, f.map(([w, [v, t]]) => `\n       ${w} ${v.toFixed(1)} (at ${t} s)`).join('')); };
for (const id of ids) for (const level of LEVELS) if (suits(id, level)) { for (const hand of ['right', 'left']) { see('court', id, level, court(id, level, hand), ', ' + hand); for (const who in LOOKS) see(who, id, level, court(id, level, hand, LOOKS[who].height), ', ' + hand); } see('test-player', id, level, tester(shotFor(id, level))); }
for (const k of ['pose', 'hand']) see('test-player', k, 'middle', tester(SHOTS[k]));
if (fileText(NAMES, PICKS) !== readFileSync(new URL('../site/js/play/picks.js', import.meta.url), 'utf8')) { console.log('FAIL swings/js/picks-file.js no longer writes picks.js as it is in the repo'); process.exit(1); }
const text = `// Written by tools/pairtest.mjs --write: the swings a player can't make, and with which balls. The page shows these as not fitting and doesn't play them.\nexport const MISFITS = ${JSON.stringify(found, null, 2)};\n`, bad = Object.values(found).reduce((a, q) => a + Object.values(q).reduce((s, l) => s + l.length, 0), 0);
if (process.argv.includes('--write')) writeFileSync(FILE, text); else if (readFileSync(FILE, 'utf8') !== text) { console.log('FAIL swings/results.js is out of date: run this again with --write'); process.exit(1); }
console.log(`${n} tried, ${bad ? bad + ' that don\u2019t fit, listed in swings/results.js' : 'all fit'}`);
