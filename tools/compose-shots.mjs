// Writes the two points that show the shots for certain moments, by playing the ball forward with its spin: site/points/soft-hands.js and site/points/between-the-legs.js.
// node tools/compose-shots.mjs [-n: only say what would happen]
import fs from 'node:fs'; import { BallPath, flight, stepBall, aim, R, COURT } from '../site/js/play/path.js'; import { fly, send, lofted, netTop } from '../swings/js/spin.js'; import { standFor, swingOf } from '../site/js/play/strokes.js';
const r3 = (v) => Math.round(v * 1000) / 1000, P3 = (p) => p.map(r3), dry = process.argv.includes('-n');

// One point. hit() sends the ball off and lets it fly until somebody meets it; walk() says where a player is when they aren't hitting. A hit fixes where its player stands
function compose({ id, title, first, serve, length = 3.2, players }) {
  const ev = [{ t: first, type: 'toss', by: serve.by, at: serve.toss }], end = Object.fromEntries(players.map(p => [p.id, p.end])), ways = Object.fromEntries(players.map(p => [p.id, []])), hits = []; let t = serve.t, p = serve.at;
  // to: where it lands, [x, z], or is met in the air, [x, y, z].  T: seconds in the air, or apex: how high it goes.  back: backspin, less than nothing for topspin.  kick: sideways spin, to +x.  until: see spin.js
  const hit = (by, stroke, { to, T, apex, back = 0, kick = 0, until = null, note }) => {
    const e = end[by] === 'near' ? 1 : -1, spin = back || kick ? [back * e, 0, -kick] : null, low = to.length === 2, b = low ? [to[0], R, to[1]] : to; if (!T) { let a = 0.3, c = 4; const top = (T) => Math.max(...flight(p, aim(p, b, T), T).pts.map(q => q[1])); for (let i = 0; i < 40; i++) { const m = (a + c) / 2; top(m) < apex ? a = m : c = m; } T = (a + c) / 2; }
    let v; if (low) v = send(p, to, T, spin); else v = aim(p, b, T); let clock = 0; const f = fly(p, v, low ? spin : null, 8, low ? until : () => (clock += 1 / 240) >= T - 1e-6), h = { t: r3(t), type: 'hit', by, stroke, at: P3(p), note }; ev.push(h); hits.push(h);
    console.log(`${t.toFixed(2)} ${by} ${stroke.padEnd(18)} at ${P3(p)}  ${(Math.hypot(...v) * 0.6818).toFixed(0)} mph, ${T.toFixed(2)} s, over the net by ${f.net?.toFixed(2)}`); if (!(f.net > 0.08)) console.log('   CHECK: the net');
    for (const q of f.ev) { ev.push({ ...q, t: r3(t + q.t), at: P3(q.at) }); console.log(`     ${(t + q.t).toFixed(2)} ${q.type} ${P3(q.at)}`); } if (f.met) { t += f.met.t; p = f.met.at; } else { t += f.ev.at(-1).t; p = f.ev.at(-1).at; } return h;
  };
  const spot = (h) => { const o = new BallPath(ev).around(h.t).out, F = end[h.by] === 'near' ? Math.PI : 0, d = Math.atan2(o[0], o[2]) - F, w = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(d), Math.cos(d)))); return standFor(h.stroke, h.at, [Math.sin(F + w), Math.cos(F + w)]).map(r3); };
  const walk = (by, ...keys) => ways[by].push(...keys); // [t, x, z]
  const done = (note, rests, taps) => {
    ev.at(-1).note = note; const over = ev.at(-1).t; for (const h of hits) { const [x, z] = spot(h), k = swingOf(h.stroke, h.at[1]); ways[h.by].push([r3(h.t - (h.stroke === 'serve' ? 0.6 : 0.03)), x, z], [r3(h.t + (h.stroke === 'tweener' ? 0.2 : 0.14)), x, z]); }
    for (const q of players) { const w = ways[q.id].sort((a, b) => a[0] - b[0]).map(P3); for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1], w[i]], v = Math.hypot(b[1] - a[1], b[2] - a[2]) / (b[0] - a[0]); if (!(b[0] > a[0]) || v > 13.5) console.log('   CHECK', q.id, `runs from ${a} to ${b}: ${v.toFixed(1)} ft/s`); } }
    const at = (id) => ways[id].at(-1), mid = [(at(taps[0])[1] + at(taps[1])[1]) / 2, 4.6, (at(taps[0])[2] + at(taps[1])[2]) / 2];
    const point = { format: 'platform-tennis-point', version: 1, title, source: 'Composed for this project from ball physics with spin, not taken from a real match', units: { length: 'ft', time: 's' }, length: r3(over + length), players: players.map((q, i) => ({ ...q, rest: rests[i], track: ways[q.id].map(P3) })), ball: ev, gestures: [{ t: r3(over + length - 1.45), type: 'tap', by: taps, at: P3(mid) }] };
    console.log(ev.length, 'events,', point.length, 's\n'); if (!dry) fs.writeFileSync(new URL(`../site/points/${id}.js`, import.meta.url), '// Written by tools/compose-shots.mjs. Everything after "export default" is plain JSON in the format of docs/POINT_FORMAT.md\nexport default ' + JSON.stringify(point).replace(/("(?:title|source|players|ball|gestures)":)/g, '\n$1').replace(/(\{"(?:id|t)":)/g, '\n  $1') + ';\n'); return point;
  };
  return { hit, walk, done, spot, over: () => r3(t), now: () => p };
}
// ready-made answers to until: past z on the way out, after n screens and falling through height y, or before any bounce
const past = (z) => (p) => Math.abs(p[2]) > z, off = (n, y) => (p, v, b, s) => b && s >= n && v[1] < 0 && p[1] <= y, up = (y) => (p, v, b) => b === 1 && v[1] < 0 && p[1] <= y;
const four = (a, b, c, d) => [['A', 'near', 5.6, 'navy1'], ['B', 'near', 6.0, 'navy2'], ['C', 'far', 6.1, 'red1'], ['D', 'far', 5.6, 'red2']].map(([id, end, height, kit]) => ({ id, end, hand: 'right', height, kit }));

/* ---------- Soft hands: the team at the net wins it with a roller, a dink, a cutter and a dropshot */
{
  const q = compose({ id: 'soft-hands', title: 'Soft hands', first: 1.3, serve: { by: 'A', t: 2.28, toss: [2.9, 4.3, 21.6], at: [3.1, 7.2, 21.4] }, players: four() });
  const serve = q.hit('A', 'serve', { to: [-5.6, -10.0], T: 0.58, until: past(21.4), note: 'Serve to the deuce court' });
  const ret = q.hit('C', 'forehand', { to: [4.3, 2.9, 10.2], T: 0.66, note: 'The return comes back low' });
  const vol = q.hit('A', 'forehand-volley', { to: [6.4, -20], apex: 7.5, until: off(1, 2.4), note: 'Volley, deep to the corner' });
  const lob = q.hit('D', 'backhand-lob', { to: [-3.0, 4.9, 8.2], apex: 17, note: 'Off the back screen, but the lob is short' });
  const roll = q.hit('B', 'roller', { to: [-7.4, -17.5], T: 0.46, back: -260, until: off(1, 3.0), note: 'The roller: brushed up the back, so it dips and jumps' });
  const drive = q.hit('C', 'forehand', { to: [3.9, 3.7, 7.6], T: 0.60, note: 'Dug off the screen and driven at the net' });
  const dink = q.hit('A', 'forehand-dink', { to: [-3.4, -10.5], T: 0.74, back: 30, until: up(2.2), note: 'The dink: soft, to bring them in' });
  const scoop = q.hit('C', 'forehand-lob', { to: [-1.6, 6.7, 4.4], apex: 14, note: 'Scooped up, and it sits' });
  const cut = q.hit('B', 'cutter', { to: [6.6, -4.4], T: 0.36, back: 230, kick: 130, until: off(1, 1.7), note: 'The cutter: short, and off to the side screen' });
  const dig = q.hit('D', 'backhand-lob', { to: [4.4, 4.5, 6.2], apex: 9, note: 'Only just reached' });
  const drop = q.hit('A', 'forehand-dropshot', { to: [-3.4, -3.6], T: 0.68, back: 150, note: 'The dropshot, to the side they left' }), over = q.over();
  const w = (h, dt, x, z) => [h.t + dt, x, z];
  q.walk('A', [0, 2.5, 22.9], w(vol, 0.9, 4.2, 8.0), w(lob, 0.3, 4.2, 8.0), w(roll, 0, 3.2, 8.8), w(cut, -0.5, 3.4, 8.8), w(cut, 0.2, 3.4, 8.4), [over + 0.4, 3.0, 8.6], [over + 1.4, 1.1, 9.0], [over + 3, 1.1, 9.0]);
  q.walk('B', [0, -4.4, 7.6], w(ret, 0, -3.8, 7.8), w(vol, 0.8, -3.4, 8.2), w(lob, 0.2, -4.0, 8.4), w(drive, 0, -3.6, 8.0), w(dink, 0.2, -3.0, 8.2), w(dig, 0, -3.2, 7.8), w(drop, 0, -2.6, 8.0), [over + 0.4, -2.4, 8.4], [over + 1.4, -1.3, 9.0], [over + 3, -1.3, 9.0]);
  q.walk('C', [0, -6.4, -23.2], w(serve, 0, -6.4, -23.2), w(vol, 0.6, -4.2, -23.2), w(lob, 0.4, -4.2, -23.0), w(cut, 0, -4.4, -17.2), w(dig, 0.1, -2.6, -19.2), w(drop, 0.1, -2.6, -19.2), w(drop, 1.1, -2.9, -11.5), [over + 1.4, -3.4, -9.8], [over + 3, -3.4, -9.8]);
  q.walk('D', [0, 5.2, -22.8], w(ret, 0.2, 5.0, -23.0), w(roll, -0.1, 4.6, -23.0), w(drive, 0, 3.6, -22.6), w(scoop, 0, 4.2, -18.5), w(cut, 0, 6.0, -14.8), w(drop, 0, 7.4, -10.6), [over + 0.3, 5.0, -9.8], [over + 3, 4.6, -10.0]);
  q.done('Twice down, and nobody near it. The team at the net takes it', [215, 120, 20, -20], ['A', 'B']);
}

/* ---------- Between the legs: a rescue off the back screen by whoever on court has the shot, and it lands in */
{
  const q = compose({ id: 'between-the-legs', title: 'Between the legs', first: 1.3, serve: { by: 'D', t: 2.28, toss: [-2.9, 4.3, -21.6], at: [-3.1, 7.2, -21.4] }, players: four() });
  const serve = q.hit('D', 'serve', { to: [5.6, 10.0], T: 0.58, until: past(21.4), note: 'Serve to the deuce court' });
  const ret = q.hit('A', 'forehand-lob', { to: [4.0, 7.2, -11.5], apex: 22, note: 'Lobbed back, to get them off the net' });
  const over1 = q.hit('C', 'overhead', { to: [-9.0, 15.8], T: 0.58, until: off(2, 2.6), note: 'Overhead to the corner' });
  const lob = q.hit('B', 'backhand-lob', { to: [-3.6, 7.0, -11.0], apex: 21, note: 'Off the side and the back, and up again' });
  const over2 = q.hit('D', 'overhead', { to: [2.4, 20.6], T: 0.66, until: off(1, 0.88), note: 'Hard and deep, and it skids back off the screen' });
  const tw = q.hit('A', 'tweener', { to: [-2.0, -21.2], apex: 19, note: 'Back to the net, no time to turn: between the legs!' }), over = q.over();
  const w = (h, dt, x, z) => [h.t + dt, x, z]; const [tx, tz] = q.spot(tw);
  q.walk('A', [0, 6.4, 23.2], w(serve, 0, 6.4, 23.2), w(ret, 1.2, 4.6, 22.4), w(over1, 0, 4.2, 22.6), w(lob, 0.3, 3.4, 21.4), w(over2, -0.2, 5.0, 15.2), w(over2, 0.18, 5.0, 15.2), w(tw, -0.32, tx, tz), w(tw, 1.6, tx - 0.6, tz - 1.6), [over + 0.3, 5.4, 17.6], [over + 1.4, 1.2, 14.6], [over + 3, 1.2, 14.6]);
  q.walk('B', [0, -4.8, 22.8], w(ret, 0, -4.8, 22.8), w(over1, 0, -4.6, 22.9), w(lob, 1.5, -5.4, 20.6), w(over2, 0.1, -5.4, 20.4), w(tw, 0, -4.6, 20.2), w(tw, 1.6, -4.0, 18.6), [over + 0.3, -3.4, 17.0], [over + 1.4, -1.2, 14.6], [over + 3, -1.2, 14.6]);
  q.walk('C', [0, 4.4, -7.6], w(ret, 0.2, 4.4, -7.8), w(lob, 0, 4.0, -9.2), w(over2, 0, 4.2, -9.4), w(tw, 0.2, 3.8, -8.8), w(tw, 1.5, 3.4, -12.8), [over - 0.9, 3.4, -12.8], [over + 0.3, 2.8, -13.4], [over + 3, 2.6, -13.0]);
  q.walk('D', w(serve, 0.1, ...q.spot(serve)), w(ret, 0.7, -4.0, -9.6), w(over1, 0, -4.0, -8.8), w(lob, 0.3, -4.2, -8.8), w(tw, 0.2, -3.6, -9.0), w(tw, 1.7, -2.8, -16.4), [over - 0.9, -2.8, -16.4], [over + 0.2, -3.6, -18.2], [over + 3, -3.2, -17.6]);
  q.done('In by nine inches. They had let it go', [165, 200, -10, -160], ['A', 'B']);
}
