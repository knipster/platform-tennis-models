// Puts any swing from site/js/play/strokes.js on the test player, whose arms are shorter than the court player's. The feet, hips and lean are
// taken from the court player making the same swing, and the paddle's path is drawn in toward the shoulders by the difference in reach. Then
// shots.js works out this player's own joints for it. No drawing code, so the test uses it too.
import { FPS, POSE, I } from '../../../site/js/play/motion.js';
import { SWINGS } from '../../../site/js/play/strokes.js';
import { oneSwing, heightOf, T } from '../../js/setup.js';
import { SHOTS, READY } from './shots.js';

export const SIZE = 0.95, REACH = 0.86, SHOULDER = 4.5; // the figure is drawn at this size. Its reach beside the court player's, and the height it is measured from
const OWN = { 'full-swing-forehand': 'forehand', 'two-handed-backhand': 'backhand', 'deep-knee-lob': 'lob', 'high-reach-overhead': 'overhead', 'step-in-volley': 'fvolley', 'step-across-volley': 'bvolley' }; // drawn for this player first, with footwork of their own, for one height of ball
export const ownLevel = { 'deep-knee-lob': 'low' }; // and which height that is, where it isn't the middle
const near = (p, k) => [p[0] * k, p[1] > SHOULDER ? SHOULDER + (p[1] - SHOULDER) * k : p[1], p[2] * k], sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const LEAD = 1.0, REST = 0.75; // seconds from the ready position into the first key, and from the last one back

export function shotFor(id, level) {
  if (OWN[id] && level === (ownLevel[id] || 'middle')) return SHOTS[OWN[id]];
  const d = SWINGS[id], h = heightOf(d.stroke, level), { b, x, z, at } = oneSwing(id, h), D = b.players[0].data, k = b.players[0].swings[0], root = (t) => { const s = d.step || 0; return s * (1 - sm((t + 0.62) / 0.58)); };
  const p0 = k.keys.find(q => q.t === 0).p, hit0 = [at[0] - x, at[1], -(at[2] - z)], miss = hit0.map((v, j) => v - p0[j]), t0 = LEAD - k.keys[0].t, start = T - t0; // start: the court player's time as this shot begins
  const n = [k.n[0], k.n[1], -k.n[2]].map(v => d.back ? -v : v), P = (q) => { const g = Math.exp(-((q.t / (q.t < 0 ? 0.24 : 0.2)) ** 2)); return near(q.p.map((v, j) => v + miss[j] * g - (j === 2 ? root(q.t) : 0)), REACH); };
  const swing = [[0, ...READY], ...k.keys.map(q => [t0 + q.t, P(q), q.a, q.t === 0 ? n : q.palm || null, q.turn, q.free && near(q.free, REACH), q.both || 0, q.elbow, q.like])], last = swing.at(-1)[0]; swing.push([last + REST, ...READY], [last + REST + 0.35, ...READY]);
  const length = last + REST + 0.35, F = (t) => Math.min(b.frames - 1, Math.max(0, Math.round((start + t) * FPS))) * POSE, body = []; for (let i = 0; i <= Math.ceil(length / 0.1); i++) { const t = Math.min(length, i * 0.1), o = F(t); body.push([t, D[o + I.pel] - x, D[o + I.pel + 1], -(D[o + I.pel + 2] - z), D[o + I.lean], -D[o + I.lean + 1]]); if (t === length) break; }
  const feetAt = (f, t) => { const o = F(t) + (f === 'R' ? I.footR : I.footL), a = D[o + 3] - Math.PI; return { x: -(D[o] - x), z: -(D[o + 2] - z), yaw: Math.atan2(Math.sin(a), Math.cos(a)), up: D[o + 1], pitch: D[o + 4] }; };
  // the ball follows the court player's, moved a little so that it meets this player's paddle
  const where = P(k.keys.find(q => q.t === 0)), ball = { to: [0, 5, 16], at(t, hit) { const u = t - t0, p = b.ballAt(Math.max(0, start + t)); if (!p) return null; const g = Math.exp(-((u / 0.35) ** 2)), q = [-(p[0] - x), p[1], -(p[2] - z)], m = [-hit0[0], hit0[1], hit0[2]]; return Math.hypot(q[0], q[2]) > 16 ? null : q.map((v, j) => v + (hit[j] - m[j]) * (d.stroke === 'serve' ? sm(1 + u / 0.9) * (u > 0 ? g : 1) : g)); } };
  return { name: id, grip: d.grip, back: d.back, over: d.kind === 'over' ? 1 : 0, length, hit: t0, swing, body, feetAt, ball, at: where };
}
