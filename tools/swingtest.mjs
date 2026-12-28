// Are these arms a person could have? Runs every stroke with either hand, over the heights the ball is met at, and fails on a joint past its range,
// a joint that turns faster than people's do, a hand or paddle through the body, an overhead or serve got ready with the paddle out in front, a paddle in the wrong hand, or a ball that isn't met.
// Then the same for every player in every point.  node tools/swingtest.mjs [-v]
// Needs nothing installed: neither the page nor a renderer.
import { bake, FPS, POSE, I } from '../site/js/play/motion.js'; import { STROKES, standFor } from '../site/js/play/strokes.js'; import { D, F, RANGE, place, strain, shoulders, toWorld, heading, inside } from '../site/js/play/arm.js'; import { POINTS } from '../site/points/list.js';
// Fastest turning allowed, degrees a second. Measured peaks in tennis serves are about 2400 for the upper arm, 1500 for the elbow and 1900 for the wrist
export const FAST = { over: { raise: 1500, turn: 2400, elbow: 1800, roll: 1900, wrist: 1900 }, ground: { raise: 1200, turn: 1100, elbow: 900, roll: 1200, wrist: 1000 } };
const deg = (v) => v / D, A = new Float64Array(8), B = new Float64Array(8), O = new Float64Array(F.N), P = new Float64Array(F.N), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const apart = (a, b, c, d) => { let m = 9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const p = a.map((v, k) => v + (b[k] - v) * i / 8), q = c.map((v, k) => v + (d[k] - v) * j / 8); m = Math.min(m, len(p, q)); } return m; };
// one frame of one player: the faults, as [what, how much, limit]
export function look(pose, before, s, dt = 1 / FPS) {
  const out = [], side = pose[I.side], T = shoulders(pose[0], pose[1], pose[2], pose[I.lean], pose[I.lean + 1], pose[I.chest], pose[I.tip], s, side), bad = (n, v, lim) => out.push([n, v, lim]), places = [];
  for (const [n, at] of [['paddle arm', I.arm], ['free arm', I.free]]) {
    for (let j = 0; j < 8; j++) A[j] = pose[at + j]; for (const [j, e] of strain(A)) bad(n + ' ' + j, e, 0); const o = n === 'free arm' ? P : O; place(A, s, o); places.push(o);
    const mid = [0, 1, 2].map(j => (o[F.E + j] + o[F.W + j]) / 2); for (const [w, p, r] of [['elbow', [o[3], o[4], o[5]], 0], ['forearm', mid, 0.04], ['wrist', [o[6], o[7], o[8]], 0.02], ['hand', [o[9], o[10], o[11]], 0.02]]) { const d = inside(...p, s, r); if (d > 0.042) bad(`${n} ${w} in the body`, d * 12, 0.5); }
  }
  for (const u of [-0.24, 0.45, 0.86, 1.25]) { const d = inside(O[9] + O[15] * u, O[10] + O[16] * u, O[11] + O[17] * u, s, 0); if (d > 0) bad('paddle in the body', d * 12, 0); }
  const w = (o, i, e) => toWorld(T, o, i, e), clear = apart(w(O, F.E, 1), w(O, F.W, 1), w(P, F.E, -1), w(P, F.W, -1)); if (clear < 0.24 * s) bad('one forearm in the other', (0.24 * s - clear) * 12, 0);
  // the free hand may rest on the paddle, not go through it
  const pad = [0, 1, 2].map(j => pose[I.pad + j]), f = [0, 1, 2].map(j => pose[I.face + j]), a = [0, 1, 2].map(j => pose[I.ax + j]), palm = [0, 1, 2].map(j => P[F.G + j] - P[F.n + j] * 0.085 * s), g = toWorld(T, palm, 0, -1).map((v, j) => v - pad[j]), up = g[0] * a[0] + g[1] * a[1] + g[2] * a[2], off = g[0] * f[0] + g[1] * f[1] + g[2] * f[2], across = Math.sqrt(Math.max(0, len(g, [0, 0, 0]) ** 2 - up * up - off * off)); if (up > -0.45 && up < 0.45 && across < 0.45 && Math.abs(off) < 0.04) bad('free hand through the paddle', (0.04 - Math.abs(off)) * 12, 0);
  let rate = null; if (before) { rate = {}; for (const at of [I.arm, I.free]) { const v = (j) => Math.abs(deg(pose[at + j] - before[at + j])) / dt, r = { raise: Math.hypot(v(0), v(1)), turn: v(2), elbow: v(3), roll: v(4), wrist: Math.hypot(v(5), v(6)) }; for (const k in r) rate[k] = Math.max(rate[k] || 0, r[k]); } }
  return { out, rate, places };
}
export const HEIGHTS = { serve: [6.9, 7.5], overhead: [5.2, 8.4], forehand: [1.0, 6.0], backhand: [1.0, 6.4], 'forehand-lob': [0.8, 6.2], 'backhand-lob': [0.8, 6.4], 'forehand-volley': [1.7, 6.2], 'backhand-volley': [1.7, 6.2] };
// a point with one shot in it
export function oneShot(stroke, h, hand, { height = 5.8, out = 0, reach = 0 } = {}) {
  const T = 1.7, at = [0, h, 6], lob = /lob/.test(stroke), volley = /volley/.test(stroke), over = /serve|overhead/.test(stroke), land = [out, 0.104, lob ? -17 : over ? -10 : -16], l = Math.hypot(out, 6 - land[2]), d = [out / l, (land[2] - 6) / l], [x, z] = standFor(stroke, at, d, hand), side = hand === 'left' ? -1 : 1, feed = (t) => ({ t, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] });
  const lead = stroke === 'serve' ? [{ t: 0.7, type: 'toss', by: 'A', at: [(reach - 0.2) * side, 4.3, 5.4] }] : volley ? [feed(T - 0.62)] : over ? [feed(0)] : [feed(0), { t: T - 0.42, type: 'bounce', at: [0, 0.104, 1] }];
  return { length: 4, players: [{ id: 'A', end: 'near', hand, height, track: [[0, x + reach * side, z], [4, x + reach * side, z]] }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [4, 0, -18]] }], ball: [...lead, { t: T, type: 'hit', by: 'A', stroke, at }, { t: T + (lob ? 1.9 : over ? 0.36 : 0.55), type: 'bounce', at: land }, { t: T + (lob ? 2.6 : 1.4), type: 'dead', at: [out * 1.3, 0.104, land[2] - 8] }] };
}
export function watch(point, id = null) { // every frame of a point's players
  const b = bake(point, id), worst = {}, fast = {}, met = []; for (const p of b.players) {
    let last = null; for (let i = 0; i < b.frames; i++) {
      const pose = p.data.subarray(i * POSE, (i + 1) * POSE), t = i / FPS, k = p.swings.find(q => t > q.t + q.a - 0.35 && t < q.t + q.b + 0.45), r = look(pose, last, p.scale); last = pose;
      for (const [n, v] of r.out) if (!(worst[n]?.[0] > v)) worst[n] = [v, `${p.id} ${t.toFixed(2)}${k ? ` ${(t - k.t).toFixed(2)} from contact` : ''}`]; const kind = p.swings.some(q => q.d.kind === 'over' && t > q.t + q.a - 0.35 && t < q.t + q.b + 0.45) ? 'over' : 'ground'; if (r.rate) for (const j in r.rate) if (!(fast[kind + ' ' + j]?.[0] > r.rate[j])) fast[kind + ' ' + j] = [r.rate[j], `${p.id} ${t.toFixed(2)}${k ? ` ${(t - k.t).toFixed(2)} from contact` : ''}`];
    }
    for (const k of p.swings) if (k.hit) { const u = Math.min(b.frames - 1.001, k.t * FPS), i = Math.floor(u), f = u - i, g = (j) => p.data[i * POSE + j] * (1 - f) + p.data[(i + 1) * POSE + j] * f, face = [0, 1, 2].map(j => g(I.face + j)), dot = face[0] * k.n[0] + face[1] * k.n[1] + face[2] * k.n[2]; for (let j = 0; j < 8; j++) A[j] = g(I.arm + j); place(A, p.scale, O); let front = 0; if (k.d.kind === 'over') for (let j = Math.round((k.t - 0.42) * FPS); j < (k.t - 0.15) * FPS; j++) { if (j < 0) continue; for (let m = 0; m < 8; m++) B[m] = p.data[j * POSE + I.arm + m]; place(B, 1, P); front = Math.max(front, P[F.P + 2]); } met.push({ id: p.id, front, wing: k.d.kind === 'fore' && O[F.up] < -0.4 && O[F.up + 1] > -0.5, stroke: Object.keys(STROKES).find(n => STROKES[n] === k.d), t: k.t, off: len(k.at, [g(I.pad), g(I.pad + 1), g(I.pad + 2)]) * 12, tilt: deg(Math.acos(Math.min(1, Math.abs(dot)))), palm: Math.sign(dot) === (k.d.back ? -1 : 1), side: g(I.side) === (p.hand === 'left' ? -1 : 1) }); }
  } return { worst, fast, met, b };
}
if (process.argv[1]?.endsWith('swingtest.mjs')) {
  const wordy = process.argv.includes('-v'); let bad = 0; const check = (name, r) => {
    const f = [...Object.entries(r.worst).map(([n, [v, at]]) => `${n} ${v.toFixed(1)} (${at})`), ...Object.entries(r.fast).flatMap(([n, [v, at]]) => { const [k, j] = n.split(' '); return v > FAST[k][j] ? [`${j} at ${v.toFixed(0)} degrees a second (${at})`] : []; }), ...r.met.flatMap(m => [...(m.off > 1.2 ? [`ball ${m.off.toFixed(1)} in off the middle (${m.id} ${m.t})`] : []), ...(m.tilt > (/serve|overhead/.test(m.stroke) ? 40 : 30) ? [`face ${m.tilt.toFixed(0)} degrees off (${m.stroke}, ${m.id} ${m.t})`] : []), ...(m.palm ? [] : [`hit with the wrong side (${m.id} ${m.t})`]), ...(m.wing ? [`elbow swung across the chest (${m.id} ${m.t})`] : []), ...(m.front > 0.75 ? [`paddle ${m.front.toFixed(1)} ft in front of the chest while it gets ready (${m.stroke}, ${m.id} ${m.t})`] : []), ...(m.side ? [] : ['paddle in the wrong hand'])])];
    if (f.length) bad++; const off = Math.max(...r.met.map(m => m.off)), tilt = Math.max(...r.met.map(m => m.tilt)); if (f.length || wordy) console.log(f.length ? 'FAIL' : 'ok  ', name, `ball ${off.toFixed(1)} in, face ${tilt.toFixed(0)} degrees`, f.length ? '\n       ' + f.join('\n       ') : ''); };
  let n = 0; for (const [stroke, [lo, hi]] of Object.entries(HEIGHTS)) for (const hand of ['right', 'left']) for (let i = 0; i <= 8; i++) for (const o of i % 4 ? [{}] : [{}, { out: 7 }, { out: -7 }, { height: 5.4 }, { height: 6.3 }, { reach: 0.7 }, { reach: -0.7 }]) { const h = lo + (hi - lo) * i / 8; n++; check(`${stroke}, ${hand}, met at ${h.toFixed(1)} ft ${Object.entries(o).map(([k, v]) => `${k} ${v}`).join()}`, watch(oneShot(stroke, h, hand, o), 'A')); }
  console.log(bad ? `${bad} of ${n} swings to fix` : `ok   ${n} swings: every stroke, either hand, low to high`); const was = bad;
  // a left-hander is the same player in a mirror
  let mirror = 0; for (const [stroke, [lo, hi]] of Object.entries(HEIGHTS)) { const d = ['right', 'left'].map(h => watch(oneShot(stroke, (lo + hi) / 2, h), 'A').b.players[0].data); for (let i = 0; i < d[0].length; i += POSE) for (let j = I.arm; j < POSE; j++) mirror = Math.max(mirror, Math.abs(deg(d[0][i + j] - d[1][i + j]))); } if (mirror > 1) bad++; console.log(mirror > 1 ? 'FAIL' : 'ok  ', `left-handers mirror right-handers, within ${mirror.toFixed(2)} degrees`);
  for (const p of POINTS) check('point ' + p.id, watch(p.point)); console.log(bad ? `${bad} to fix` : `ok   every player in ${POINTS.length} points\nall good`); process.exit(bad ? 1 : 0);
}
