// Someone who only stands and watches, hands on hips: the same fifty numbers as motion.js, with arms worked out for how wide this player is.
import { I, POSE } from './motion.js';
import { D, F, JOINTS, place, solve, within } from './arm.js';
import { dress, AT } from './body/person.js';
const PRIOR = new Float64Array([-22 * D, 48 * D, -48 * D, 105 * D, -5 * D, -20 * D, 0, 0]), LAM = new Float64Array([0.10, 0.10, 0.10, 0.05, 0.08, 0.16, 0.20, 1]);
export function hipArm(look) { // the hand lies on the side of the waist, fingers forward and the elbow out
  const d = dress(look), s = (look.height || 5.8) / 5.8, y = 3.50, q = new Float64Array(JOINTS); let x = 1; for (let i = 0; i < 40; i++) x -= Math.max(0, d.trunk(x, y, 0.02)) * 0.8;
  const at = [x + 0.075, y - AT.C[1] + 0.03, -0.10].map(v => v * s), n = [-0.96, 0.10, -0.12], h = [-0.16, -0.42, 0.89]; q.set(PRIOR); solve(q, s, [[F.W, ...at, 14], [F.h, ...h, 2.2], [F.n, ...n, 2.2]], PRIOR, LAM, { hit: 0, tries: 80 }); return within(q);
}
// between points: one hand up, the paddle hanging from the other
const DOWN = [6 * D, 15 * D, -6 * D, 24 * D, -4 * D, 0, 0, 0], UP = [128 * D, 44 * D, 20 * D, 22 * D, 6 * D, -14 * D, 0, 0];
export function handUp(look, t = 0, o = new Float64Array(POSE), left = false) { const m = left ? -1 : 1, w = Math.sin(t * 2.6); handsOnHips(look, t, o, DOWN); o.set(UP, I.free); o[I.free + 1] += 0.10 * w; o[I.free + 4] += 0.12 * w; o[I.side] = m; o[I.headP] = 0.10; return o; }
// t in seconds: shifts a little from foot to foot and looks about
export function handsOnHips(look, t = 0, o = new Float64Array(POSE), arm = hipArm(look)) {
  const s = (look.height || 5.8) / 5.8, w = Math.sin(t * 0.55), k = t / 3.4, i = Math.floor(k), u = Math.min(1, Math.max(0, (k - i - 0.62) / 0.3)), TURN = [0.42, -0.30, 0.10, 0.46, -0.22], e = u * u * (3 - 2 * u), a = TURN[i % 5], b = TURN[(i + 1) % 5], yaw = Math.PI; o.fill(0);
  o[I.pel] = 0.030 * w * s; o[I.pel + 1] = (3.272 - 0.012 * w * w) * s; o[I.hip] = yaw; o[I.chest] = yaw + 0.04 * w; o[I.lean + 1] = 0.0; o.set([-0.34 * s, 0, -0.02 * s, yaw + 0.26, 0], I.footL); o.set([0.34 * s, 0, 0.03 * s, yaw - 0.26, 0], I.footR);
  o[I.headY] = yaw + a + (b - a) * e; o[I.headP] = 0.02; o.set(arm, I.arm); o.set(arm, I.free); o[I.ax + 1] = 1; o[I.face + 2] = 1; return o;
}
