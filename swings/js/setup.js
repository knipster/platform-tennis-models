// One swing by itself: a short point with a feed, the hit and where the ball goes next. The page and the players use it, and so do the tests.
import { bake, POSE, I } from '../../site/js/play/motion.js';
import { SWINGS, standFor } from '../../site/js/play/strokes.js';
import { R, COURT } from '../../site/js/play/path.js';
import { turning, clearing, lofted } from './spin.js';

export const BALL = { serve: [6.9, 7.2, 7.5], overhead: [5.6, 7.3, 8.4], forehand: [1.4, 3.0, 5.0], backhand: [1.4, 3.2, 5.2], 'forehand-lob': [1.2, 2.6, 4.8], 'backhand-lob': [1.2, 2.8, 5.0], 'forehand-volley': [2.2, 4.0, 5.8], 'backhand-volley': [2.2, 4.0, 5.8],
  cutter: [6.1, 6.7, 7.4], roller: [3.4, 4.9, 5.6], 'forehand-dropshot': [3.4, 4.3, 5.6], 'backhand-dropshot': [3.4, 4.3, 5.4], 'forehand-dink': [2.4, 3.7, 5.0], 'backhand-dink': [2.4, 3.7, 4.8], tweener: [0.75, 0.9, 1.05], 'push-overhead': [4.5, 5.0, 5.7] }; // how high the ball is met, in feet: low, middle, high
export const LEVELS = ['low', 'middle', 'high'], T = 1.7;
export const heightOf = (id, level) => (BALL[id] || BALL[SWINGS[id].stroke])[LEVELS.indexOf(level)];
// a swing made for a narrower range of balls has only those levels
export const suits = (id, level) => { const d = SWINGS[id], h = heightOf(id, level); return !d.heights || (h >= d.heights[0] - 0.05 && h <= d.heights[1] + 0.05); };

/* ---------- where each shot is played from and where it goes, for a player at the near end. All of it is our reading of the shots, not measured
   z  how far from the net it is met.  to  where it lands, [across, along].  take  seconds in the air, at least.  clear  how far over the net, at least.  back, kick  the ball's turning, see spin.js
   apex  for a lob, how high.  lob  the ball that came was a lob, that long in the air; otherwise it was hit at the player.  lands  the part of the far side it is meant for, from the net, which the test holds it to */
const SHOTS = {
  serve: { z: 22.4, to: [-5, -10], take: 0.60, clear: 0.4 }, overhead: { z: 11, to: [3, -17], take: 0.50, clear: 0.6, lob: 2.0 },
  forehand: { z: 23.5, to: [3, -17], take: 0.75, clear: 0.4 }, backhand: { z: 23.5, to: [-3, -17], take: 0.75, clear: 0.4 }, 'forehand-lob': { z: 24, to: [2, -18], apex: 24 }, 'backhand-lob': { z: 24, to: [2, -18], apex: 24 },
  'forehand-volley': { z: 7.5, to: [4, -18], take: 0.62, clear: 0.6 }, 'backhand-volley': { z: 7.5, to: [-4, -18], take: 0.62, clear: 0.6 },
  'standard-cutter': { z: 3.4, to: [6, -4.2], take: 0.34, clear: 0.2, back: 230, kick: 130, lob: 1.8, lands: [2.5, 5] },
  'push-overhead': { z: 14, to: [1.5, -18], take: 0.95, clear: 1.5, back: 70, lob: 2.1, lands: [14, 21] },
  'light-slice-overhead': { z: 8, to: [7.5, -10], take: 0.50, clear: 0.4, back: 60, kick: 90, lob: 1.8, lands: [7, 13] },
  'brushed-roller': { z: 8, to: [1.5, -17], take: 0.42, clear: 0.35, back: -260, lob: 1.7, lands: [12, 21] },
  'still-dropshot': { z: 6, to: [1.6, -3.4], take: 0.50, clear: 0.25, back: 150, lands: [1.5, 5] }, 'still-backhand-dropshot': { z: 6, to: [-1.6, -3.4], take: 0.50, clear: 0.25, back: 150, lands: [1.5, 5] },
  'push-dink': { z: 7.5, to: [2, -11], take: 0.72, clear: 0.6, back: 30, lands: [8, 13] }, 'push-backhand-dink': { z: 7.5, to: [-2, -11], take: 0.72, clear: 0.6, back: 30, lands: [8, 13] },
  'turning-tweener': { z: 25.4, to: [1.5, -17], apex: 20, lands: [12, 21] },
};
export const SPECIAL = (id) => !!SHOTS[id]; // one of the swings that has a flight of its own, and so is always shown where it belongs on the court
export const shotOf = (id) => SHOTS[id] || SHOTS[SWINGS[id].stroke];
// the point around one of these shots, starting with the hit at T. A left-hander's is the same in a mirror
export function shotPoint(id, h, hand = 'right', height = 5.8, { out = 0, reach = 0 } = {}) {
  const d = SWINGS[id], stroke = d.stroke, o = shotOf(id), m = hand === 'left' ? -1 : 1, at = [0, h, o.z], picks = { [stroke]: id }, to = [o.to[0] * m + out, o.to[1]], spin = o.back || o.kick ? turning(o.back || 0, (o.kick || 0) * m) : null, r = clearing(at, to, o.apex ? lofted(h, o.apex) : o.take, spin, o.clear ?? 1);
  const l = Math.hypot(r.v[0], r.v[2]), w = Math.max(-0.6, Math.min(0.6, Math.atan2(-r.v[0], -r.v[2]))), f = [-Math.sin(w), -Math.cos(w)], [x, z] = l ? standFor(stroke, at, f, hand, picks) : [0, o.z], X = x + reach * m;
  const far = (t, y, z0) => ({ t, type: 'hit', by: 'B', stroke: y > 5 ? 'overhead' : 'forehand', at: [0.5 * m, y, z0] }), low = /volley|drop|dink/.test(stroke);
  const lead = stroke === 'serve' ? [{ t: T - 1.0, type: 'toss', by: 'A', at: [X - 0.42 * m, 4.3, z - 0.6] }] : stroke === 'tweener' ? [far(T - 1.62, 6.6, -9), { t: T - 0.99, type: 'bounce', at: [-0.1 * m, R, 21] }, { t: T - 0.44, type: 'screen', at: [0, 4.4 + (h - 1) * 0.5, 29.9] }] : o.lob ? [far(T - Math.min(T, o.lob), 2.6, -22)] : low ? [far(T - 0.85, 2.4, -21)] : [far(0, 3, -16), { t: T - 0.42, type: 'bounce', at: [0, R, o.z - 5] }];
  const step = d.step || 0, end = T + r.ev.at(-1).t, track = stroke === 'tweener' ? [[0, X + 1.7 * m, z - 1.6], [T - 1.15, X + 1.7 * m, z - 1.6], [T - 0.34, X, z], [T + 0.35, X, z], [T + 1.5, X + 0.3 * m, z - 2.2], [end + 1, X + 0.3 * m, z - 2.2]] : step ? [[0, X, z + step], [T - 0.62, X, z + step], [T - 0.04, X, z], [end + 1, X, z]] : [[0, X, z], [end + 1, X, z]];
  const point = { length: Math.max(T + 2.3, end + 0.3), players: [{ id: 'A', end: 'near', hand, height, swings: picks, track }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -20], [end + 1, 0, -20]] }], ball: [...lead, { t: T, type: 'hit', by: 'A', stroke, at }, ...r.ev.map(e => ({ ...e, t: T + e.t }))] };
  return { point, at, x: X, z, net: r.net, lands: r.ev[0], end };
}
// the swing on the standard court player, near end. x, z: where the player stands at the hit. court: from the place on the court the stroke belongs to, with the ball's whole flight. Otherwise straight ahead, by itself
export function oneSwing(id, h, hand = 'right', height = 5.8, court = SPECIAL(id)) {
  const d = SWINGS[id], stroke = d.stroke; if (court || SPECIAL(id)) { const q = shotPoint(id, h, hand, height); return { ...q, b: bake(q.point, 'A'), d, stroke }; }
  const at = [0, h, 6], picks = { [stroke]: id }, lob = /lob/.test(stroke), volley = /volley/.test(stroke), over = d.kind === 'over', end = lob ? -17 : over ? -10 : -16, [x, z] = standFor(stroke, at, [0, -1], hand, picks), side = hand === 'left' ? -1 : 1, feed = (t) => ({ t, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] });
  const lead = stroke === 'serve' ? [{ t: 0.7, type: 'toss', by: 'A', at: [-0.2 * side, 4.3, 5.4] }] : volley ? [feed(T - 0.62)] : over ? [feed(0)] : [feed(0), { t: T - 0.42, type: 'bounce', at: [0, 0.104, 1] }];
  const step = d.step || 0, track = step ? [[0, x, z + step], [T - 0.62, x, z + step], [T - 0.04, x, z], [4, x, z]] : [[0, x, z], [4, x, z]];
  const b = bake({ length: T + 2.3, players: [{ id: 'A', end: 'near', hand, height, swings: picks, track }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [4, 0, -18]] }], ball: [...lead, { t: T, type: 'hit', by: 'A', stroke, at }, { t: T + (lob ? 1.9 : over ? 0.36 : 0.55), type: 'bounce', at: [0, 0.104, end] }, { t: T + (lob ? 2.2 : 1.4), type: 'dead', at: [0, 0.104, end - 8] }] }, 'A');
  return { b, d, x, z, at, stroke, end: T + 1.4 };
}
// the part of it the page plays, in seconds: where it starts in the point, how long it lasts and when the hit is. court: until the ball has bounced twice
export const partOf = (q, court = false) => { const from = T - (q.stroke === 'tweener' ? 1.7 : 1.35); return { from, length: court ? Math.max(2.5, q.end - from + 0.35) : q.stroke === 'tweener' ? 3.1 : 2.5, hit: T - from }; };
// where the ball goes after the hit, for the court view, with times from the start of the part above: { x, z: the player's spot, way: [[t, [x, y, z]]...], lands, says }
export function flightOf(q) {
  const { from } = partOf(q, true), way = [], ev = q.point.ball.filter(e => e.t > T), lands = ev.find(e => e.type === 'bounce'), next = lands && ev[ev.indexOf(lands) + 1], side = next?.type === 'screen' && Math.abs(next.at[0]) > COURT.sideX - 0.3; for (let t = T + 0.03; t < q.end; t += 0.03) way.push([t - from, q.b.ballAt(t)]);
  const far = lands && Math.round(-lands.at[2]); return { x: q.x, z: q.z, way, lands: lands && { t: lands.t - from, at: lands.at }, says: lands ? `Lands ${far} ${far === 1 ? 'foot' : 'feet'} past the net${next?.type === 'screen' ? `, then into the ${side ? 'side' : 'back'} screen` : next && Math.abs(next.at[0]) > COURT.x ? ', then kicks toward the side screen' : ''}` : '' };
}
// a player waiting for a ball that never comes
export function waiting(hand = 'right', height = 5.8) {
  const L = 8, b = bake({ length: L, players: [{ id: 'A', end: 'near', hand, height, track: [[0, 0, 8], [L, 0, 8]] }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [L, 0, -18]] }], ball: [{ t: 0, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] }, { t: 5.9, type: 'bounce', at: [0, 0.104, 1] }, { t: 7, type: 'dead', at: [0, 0.104, 12] }] }, 'A'); for (let i = 0; i < b.frames; i++) { b.players[0].data[i * POSE + I.headP] = -0.05; b.players[0].data[i * POSE + I.headY] = Math.PI; } return { b, x: 0, z: 8 }; // eyes on the other side of the net
}
