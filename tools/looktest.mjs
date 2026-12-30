// Do the players in site/js/play/looks.js fit the swings? Makes every named swing with each of them, either hand, low to high, and fails on a joint past its range,
// a missed ball, or an arm or the paddle sunk into that player's own body and clothes. Then the same for short to tall and slender to heavy, which the test page can set.
// node tools/looktest.mjs [-v] [a player, or range]          Needs three, from npm install.
import { Matrix4, Vector3 } from 'three';
import { LOOKS } from '../site/js/play/looks.js'; import { Player } from '../site/js/play/player.js'; import { AT, dress, J } from '../site/js/play/body/person.js'; import { SWINGS, STROKES } from '../site/js/play/strokes.js'; import { POSE, FPS, I } from '../site/js/play/motion.js'; import { NAMES } from '../site/js/play/picks.js';
import { LEVELS, suits, heightOf, oneSwing } from '../swings/js/setup.js'; import { looksText } from '../swings/js/looks-file.js'; import { readFileSync } from 'node:fs'; import { look as joints } from './swingtest.mjs';
const EL = AT.E, WR = AT.W, ids = Object.keys(SWINGS).filter(id => STROKES.includes(SWINGS[id].stroke)), wordy = process.argv.includes('-v'), only = process.argv.slice(2).find(q => q[0] !== '-'), inv = new Matrix4(), p = new Vector3(), q = new Vector3();
// A thick top gives way under an arm, and a hand may brush the paddle.
// how far a point is under the clothes of the trunk, in feet, in the player's own resting space
function sunk(P, D, at) { let d = 9; for (const [j, keep] of [[J.chest, (y) => y > 3.9], [J.spine, (y) => y > 3.5 && y < 4.1], [J.pelvis, (y) => y < 3.7]]) { q.copy(at).applyMatrix4(inv.fromArray(P.bones.boneMatrices, j * 16).invert()); if (q.y < 4.95 && keep(q.y)) d = Math.min(d, D.trunk(q.x, q.y, q.z)); } return -d * P.s; }
export function tryAll(look, body = new Player(look, null, 0), step = 2) {
  const D = dress(look), soft = Math.max(0, D.T.ease - 0.035), out = {}, deep = {}; let n = 0; body.s = look.height / 5.8;
  for (const id of ids) for (const level of LEVELS) if (suits(id, level)) for (const hand of ['right', 'left']) {
    n++; const { b, at } = oneSwing(id, heightOf(SWINGS[id].stroke, level), hand, look.height), d = b.players[0].data, bad = {}, note = (w, v, t) => { if (!(bad[w]?.[0] >= v)) bad[w] = [v, t]; }; let last = null;
    for (let i = 0; i < b.frames; i++) {
      const pose = d.subarray(i * POSE, (i + 1) * POSE), t = i / FPS; for (const [w, v] of joints(pose, last, look.height / 5.8, 1 / FPS, SWINGS[id].open !== undefined).out) if (w !== 'free hand through the paddle' || v > 0.2) note(w, v, t); last = pose; if (i % step) continue; body.pose(pose, 0, t);
      for (const S of ['R', 'L']) { const who = (S === 'R') === (pose[I.side] > 0) ? 'paddle arm' : 'free arm', E = p.clone().fromArray(body.bones.boneMatrices, 0), side = S === 'R' ? -1 : 1, E0 = new Vector3(side * EL[0], EL[1], EL[2]), W0 = new Vector3(side * WR[0], WR[1], WR[2]); body.at(J['fore' + S], E0, E); const W = body.at(J['hand' + S], W0, new Vector3());
        for (const [w, u, lim] of [['elbow', 0, 0.10], ['forearm', 0.5, 0.08], ['wrist', 1, 0.06], ['hand', 1.22, 0.06]]) { const v = sunk(body, D, p.lerpVectors(E, W, u)); deep[`${who} ${w}`] = Math.max(deep[`${who} ${w}`] ?? -9, v); if (v > lim + soft) note(`${who} ${w} in the body`, v * 12, t); } }
      for (const u of [0.6, 0.86, 1.1, 1.35, 1.6]) { const v = sunk(body, D, p.set(0, u * 1, 0).applyMatrix4(inv.fromArray(body.bones.boneMatrices, J.paddle * 16))); deep.paddle = Math.max(deep.paddle ?? -9, v); if (v > 0.03) note('paddle in the body', v * 12, t); }
    }
    const g = d.subarray(Math.round(1.7 * FPS) * POSE), off = Math.hypot(g[17] - at[0], g[18] - at[1], g[19] - at[2]) * 12; if (off > 1.2) note('inches from the ball', off, 1.7);
    if (Object.keys(bad).length) out[`${NAMES[id]}, ${level}, ${hand}`] = Object.entries(bad).map(([w, [v, t]]) => `${w} ${v.toFixed(1)} (${t.toFixed(2)} s)`).join('; ');
  }
  return { n, out, deep };
}
if (process.argv[1]?.endsWith('looktest.mjs')) {
  if (looksText(LOOKS) !== readFileSync(new URL('../site/js/play/looks.js', import.meta.url), 'utf8')) { console.log('FAIL swings/js/looks-file.js no longer writes looks.js as it is in the repo'); process.exit(1); }
  let bad = 0, n = 0; const say = (name, r) => { n += r.n; const f = Object.entries(r.out); bad += f.length; console.log(f.length ? 'FAIL' : 'ok  ', name, `${r.n} swings`, f.map(([k, v]) => `\n       ${k}: ${v}`).join('')); if (wordy) console.log('       deepest, in inches: ' + Object.entries(r.deep).map(([k, v]) => `${k} ${(v * 12).toFixed(1)}`).join(', ')); };
  for (const k in LOOKS) if (!only || only === k) say(LOOKS[k].name, tryAll(LOOKS[k]));
  const range = only?.match(/^range(\d)?/); if (!only || range) { // every height the test page can set, a tenth of a foot at a time, on three very different builds. range0 to range3 does a quarter of them
    const base = new Player(LOOKS.grant, null, 0), builds = [['slender', 0, 0, 'woman', 'long-sleeve'], ['strong', 1, 0.3, 'man', 'hoodie'], ['heavy', 0.5, 1, 'man', 'vest'], ['heavy', 0.4, 1, 'woman', 'crew']];
    for (let i = 0; i <= 16; i++) if (!range?.[1] || i % 4 === +range[1]) { const height = 4.8 + i / 10, [word, muscle, weight, figure, style] = builds[(i + (i >> 2)) % 4]; say(`${height.toFixed(1)} feet, ${word} ${figure}, ${style}`, tryAll({ ...LOOKS.grant, top: { style }, height, muscle, weight, figure }, base, 3)); }
  }
  console.log(bad ? `${bad} of ${n} to fix` : `all ${n} fit`); process.exit(bad ? 1 : 0);
}
