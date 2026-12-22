// Builds the demonstration point by playing the ball forward through real bounces, then writes it in the point format.
// node tools/compose.mjs            prints the point stroke by stroke and writes site/points/two-wires.js
import fs from 'fs';
import { flight, stepBall, R, COURT, BallPath } from '../site/js/play/path.js';
// how lively the deck and the screens are (estimates: the rules cap a 78 in drop at a 51 in bounce)
const DECK = { e: 0.74, f: 0.80 }, WIRE = { e: 0.62, f: 0.86 };
const r2 = (v) => Math.round(v * 1000) / 1000, P3 = (p) => p.map(r2);
const ev = []; let t = 0, p, v;
const apexOf = (a, b, T) => { const w = aimV(a, b, T); let y = -9; for (const q of flight(a, w, T).pts) y = Math.max(y, q[1]); return y; };
import { aim as aimV } from '../site/js/play/path.js';
function hit(o) { // o.to: where it lands or is met; o.T seconds or o.apex feet
  const b = o.to.length === 2 ? [o.to[0], R, o.to[1]] : o.to; let T = o.T;
  if (!T) { let a = 0.2, c = 4; for (let i = 0; i < 40; i++) { const m = (a + c) / 2; apexOf(p, b, m) < o.apex ? a = m : c = m; } T = (a + c) / 2; }
  v = aimV(p, b, T); ev.push({ t: r2(t), type: 'hit', by: o.by, stroke: o.stroke, at: P3(p), note: o.note });
  let net = null; const q = [...p], w = [...v]; for (let s = 0; s < T; s += 1 / 480) { const z = q[2]; stepBall(q, w, 1 / 480); if (z * q[2] <= 0 && z !== q[2]) net = q[1]; }
  console.log(`${t.toFixed(2)}s ${o.by} ${o.stroke.padEnd(16)} from ${P3(p)}  ${(Math.hypot(...v) * 0.6818).toFixed(0)} mph, flight ${T.toFixed(2)}s, apex ${apexOf(p, b, T).toFixed(1)} ft, crosses net at ${net?.toFixed(1)} ft`);
  const f = flight(p, v, T); p = f.end; v = f.vEnd; t += T; if (o.to.length === 2) bounce();
}
function bounce(type = 'bounce') { ev.push({ t: r2(t), type, at: P3(p) }); console.log(`      ${t.toFixed(2)}s bounce at ${P3(p)}`); v = [v[0] * DECK.f, -v[1] * DECK.e, v[2] * DECK.f]; }
// let it run after the bounce, off any screens, until stop(p, v, screens hit) says a player takes it
function run(stop) {
  let n = 0; for (let i = 0; i < 480 * 5; i++) {
    stepBall(p, v, 1 / 480); t += 1 / 480;
    for (const [k, lim] of [[0, COURT.sideX - R], [2, COURT.backZ - R]]) if (Math.abs(p[k]) > lim && p[k] * v[k] > 0) { p[k] = Math.sign(p[k]) * lim; ev.push({ t: r2(t), type: 'screen', at: P3(p) }); console.log(`      ${t.toFixed(2)}s ${k ? 'back' : 'side'} screen at ${P3(p)}`); v = v.map((q, j) => j === k ? -q * WIRE.e : q * WIRE.f); n++; }
    if (stop(p, v, n)) return; if (p[1] < R) { console.log('      SECOND BOUNCE at', P3(p)); return 'dead'; }
  }
}
// taken after n screens, on the way down at height y, once it has come d feet out from the back screen
const out = (y, n, d) => (q, w, k) => k >= n && w[1] < 0 && q[1] <= y && COURT.backZ - Math.abs(q[2]) >= d;

/* ---- the point. A and B serve from the near end, C and D receive ---- */
// serve to the deuce box
p = [2.9, 4.3, 21.6]; ev.push({ t: 1.3, type: 'toss', by: 'A', at: P3(p) }); t = 2.28; p = [3.1, 7.2, 21.4];
hit({ by: 'A', stroke: 'serve', to: [-5.6, -10.0], T: 0.58, note: 'Serve to the deuce court' }); run((q) => q[2] < -21.4);
// Cal drives the return at the server coming in
hit({ by: 'C', stroke: 'forehand', to: [4.3, 2.9, 10.2], T: 0.62, note: 'The return is driven at the server\'s feet' });
hit({ by: 'A', stroke: 'forehand-volley', to: [6.6, -20.5], apex: 8, note: 'Volley, deep to the corner' }); run(out(2.0, 1, 3.0));
hit({ by: 'D', stroke: 'backhand-lob', to: [4.6, 7.05, 12.0], apex: 27, note: 'Off the back screen, and lobbed' });
hit({ by: 'A', stroke: 'overhead', to: [-9.1, -16.6], T: 0.55, note: 'Overhead across the court' }); run(out(2.4, 2, 0));
hit({ by: 'C', stroke: 'forehand-lob', to: [-4.2, 7.45, 13.0], apex: 30, note: 'Side screen, back screen, lobbed again' });
hit({ by: 'B', stroke: 'overhead', to: [-0.6, -17.4], T: 0.62, note: 'Overhead up the middle. It sits up off the screen' }); run(out(3.0, 1, 7));
hit({ by: 'D', stroke: 'forehand', to: [-5.0, 1.8, 8.4], T: 0.64, note: 'Driven low, and the partner charges in behind it' });
hit({ by: 'B', stroke: 'backhand-volley', to: [-4.6, 6.1, -7.0], apex: 6.7, note: 'The low volley pops up' });
hit({ by: 'C', stroke: 'forehand-volley', to: [0.6, 13.4], T: 0.34, note: 'Put away through the middle' }); run(() => false);
ev.push({ t: r2(t), type: 'dead', at: P3([p[0], R, p[2]]), note: 'Second bounce. Point over' });

/* ---- where the four of them run. A shot fixes where its player must stand; the rest is court sense */
import { standFor } from '../site/js/play/strokes.js';
const path = new BallPath(ev), hits = ev.filter(e => e.type === 'hit'), H = (by, n) => hits.filter(e => e.by === by)[n];
const spot = (e, end) => { const o = path.around(e.t).out, F0 = end === 'near' ? Math.PI : 0, d = Math.atan2(o[0], o[2]) - F0, w = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(d), Math.cos(d)))), y = F0 + w; return standFor(e.stroke, e.at, [Math.sin(y), Math.cos(y)]).map(r2); };
const at = (e, end) => [e.t, ...spot(e, end)], when = (e, dt, x, z) => [r2(e.t + dt), x, z], h = hits.map(e => e.t);
const [serve, ret, volley, lob1, over1, lob2, over2, drive, dig, win] = hits, over = ev.at(-1).t;
const A = [[0, 2.5, 22.9], [1.7, 2.5, 22.9], [serve.t, ...spot(serve, 'near')], at(volley, 'near'), when(volley, 1.1, 4.4, 8.6), when(lob1, 0.35, 4.7, 8.4), when(over1, -0.35, spot(over1, 'near')[0], spot(over1, 'near')[1] + 0.4), at(over1, 'near'), when(over1, 1.1, 1.9, 8.6), when(lob2, 0.6, 1.6, 8.4), when(over2, 0, 3.0, 8.8), when(drive, 0, 3.4, 8.2), when(dig, 0, 2.6, 8.4), when(win, 0.1, 3.0, 9.0), when(win, 0.9, 3.6, 12.6), [over + 2.6, 1.6, 12.0]];
const B = [[0, -4.5, 7.6], [serve.t, -4.4, 7.6], when(ret, 0, -3.6, 7.9), when(volley, 0.9, -2.3, 8.3), when(lob1, 0.8, -1.9, 8.2), when(over1, 0, -2.8, 8.8), when(over1, 0.9, -4.9, 8.2), when(lob2, 0.35, -5.2, 8.2), when(over2, -0.35, spot(over2, 'near')[0], spot(over2, 'near')[1] + 0.4), at(over2, 'near'), at(dig, 'near'), when(win, 0.1, -3.0, 9.6), when(win, 0.9, -2.0, 12.2), [over + 2.6, -1.6, 11.2]];
const C = [[0, -6.4, -23.2], [serve.t, -6.4, -23.2], at(ret, 'far'), when(ret, 1.0, -4.6, -23.0), when(volley, 1.1, -3.2, -23.2), when(over1, 0, -4.0, -23.2), when(over1, 0.72, -9.9, -25.2), at(lob2, 'far'), when(lob2, 1.4, -5.2, -22.8), when(over2, 0.2, -4.8, -22.8), when(drive, 0, -4.4, -21.4), at(win, 'far'), when(win, 0.6, -2.6, -7.2), [over + 0.9, -0.3, -8.4], [over + 2.6, -0.3, -8.4]];
const D = [[0, 5.2, -22.8], [serve.t, 5.2, -22.6], when(ret, 0.3, 4.4, -22.8), when(volley, 1.2, 5.4, -25.6), at(lob1, 'far'), when(lob1, 1.3, 4.6, -23.2), when(over1, 0, 4.2, -23.2), when(over1, 0.8, 1.6, -23.4), when(lob2, 1.4, 4.0, -23.0), when(over2, 0.1, 3.8, -23.0), at(drive, 'far'), when(dig, 0, 5.2, -18.5), when(win, 0.2, 5.0, -14.5), [over + 0.9, 2.8, -9.6], [over + 2.6, 2.8, -9.6]];
const mid = [(C.at(-1)[1] + D.at(-1)[1]) / 2, 4.6, (C.at(-1)[2] + D.at(-1)[2]) / 2];
const point = {
  format: 'platform-tennis-point', version: 1, title: 'Two off the wires', source: 'Composed for this project from ball physics, not taken from a real match', units: { length: 'ft', time: 's' }, length: r2(over + 3.2),
  players: [
    { id: 'A', end: 'near', hand: 'right', height: 5.6, kit: 'navy1', rest: 215, track: A }, { id: 'B', end: 'near', hand: 'right', height: 6.0, kit: 'navy2', rest: 120, track: B },
    { id: 'C', end: 'far', hand: 'right', height: 6.1, kit: 'red1', track: C }, { id: 'D', end: 'far', hand: 'right', height: 5.6, kit: 'red2', track: D }],
  ball: ev, gestures: [{ t: r2(over + 1.75), type: 'tap', by: ['C', 'D'], at: mid.map(r2) }],
};
fs.writeFileSync(new URL('../site/points/two-wires.js', import.meta.url), '// Written by tools/compose.mjs. Everything after "export default" is plain JSON in the format of docs/POINT_FORMAT.md\nexport default ' + JSON.stringify(point).replace(/("(?:title|source|players|ball|gestures)":)/g, '\n$1').replace(/(\{"(?:id|t)":)/g, '\n  $1') + ';\n');
for (const pl of point.players) for (let i = 1; i < pl.track.length; i++) { const [t0, x0, z0] = pl.track[i - 1], [t1, x1, z1] = pl.track[i], v = Math.hypot(x1 - x0, z1 - z0) / (t1 - t0); if (!(t1 > t0) || v > 13) console.log('CHECK', pl.id, 'at', t0, 'to', t1, v.toFixed(1), 'ft/s'); }
console.log(ev.length, 'events,', point.length, 's');
