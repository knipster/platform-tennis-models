// The flight of a ball that may be turning, played forward off the deck, the screens and the net until its second bounce. No drawing code.
// The swing test page and the tools use it to show where a shot goes. The courts don't: their points say when and where the ball came off everything.
import { stepBall, aim, R, COURT, G, DRAG } from '../../site/js/play/path.js';
export const STEP = 1 / 240;
// speed kept straight on (e) and along the surface (f), as in tools/compose.mjs. A ball that comes down hard keeps a little less
const DECK = { e: 0.74, f: 0.80 }, WIRE = { e: 0.62, f: 0.86 }, lively = (v) => DECK.e - 0.0045 * Math.min(34, Math.max(0, v - 14));
// Spin is [x, y, z] in radians a second. In the air it bends the flight a little. Where the ball lands or meets the wire the gritty surface grips it, and it
// kicks the way it is turning. Somewhat stronger than life, so that it can be seen. None of these numbers were measured
const SPIN = { lift: 0.0004, grip: 0.42, wire: 0.26, keep: 0.5, dull: 0.8 };
export const netTop = (x) => 34 / 12 + (3 / 12) * Math.min(1, Math.abs(x) / 11.5);
function turningStep(p, v, w, h) { // stepBall with the push of the spin added, at right angles to the flight
  const f = (u) => { const s = Math.hypot(...u) * DRAG, k = SPIN.lift; return [-s * u[0] + k * (w[1] * u[2] - w[2] * u[1]), -G - s * u[1] + k * (w[2] * u[0] - w[0] * u[2]), -s * u[2] + k * (w[0] * u[1] - w[1] * u[0])]; };
  const a = f(v), m = v.map((q, i) => q + a[i] * h / 2), b = f(m); for (let i = 0; i < 3; i++) { p[i] += m[i] * h; v[i] += b[i] * h; }
}
const step = (p, v, w, h) => w ? turningStep(p, v, w, h) : stepBall(p, v, h);
const skin = (w, n, e) => { const r = [0, 0, 0]; r[n] = e * R; return [w[1] * r[2] - w[2] * r[1], w[2] * r[0] - w[0] * r[2], w[0] * r[1] - w[1] * r[0]]; }; // how fast the ball's skin moves where it touches. n: the axis the surface faces, e: the side of the ball that touches
// every bounce and screen until the second bounce, as events of the point format, with t from 0. net: how far over the net it goes, in feet
// until(p, v, bounces, screens): stop as soon as it says so, because somebody hits the ball there. Then met is { t, at }
export function fly(p0, v0, spin = null, maxT = 8, until = null) {
  const p = [...p0], v = [...v0], w = spin && [...spin], X = COURT.sideX - R, Z = COURT.backZ - R, ev = [], add = (type) => ev.push({ t: Math.max(t, (ev.at(-1)?.t ?? 0) + 0.001), type, at: [...p] }); let t = 0, bounces = 0, screens = 0, net = null; // two things at once, as in a corner, are kept a moment apart
  const rub = (n, e, f, grip) => { const u = w && skin(w, n, e); for (let j = 0; j < 3; j++) if (j !== n) v[j] = w ? v[j] - grip * (v[j] + u[j]) : v[j] * f; if (w) for (let j = 0; j < 3; j++) w[j] *= SPIN.keep; };
  while (t < maxT) {
    const y0 = p[1], x0 = p[0], z0 = p[2]; step(p, v, w, STEP); t += STEP;
    if (z0 * p[2] <= 0 && z0 !== p[2]) { const k = z0 / (z0 - p[2]), y = y0 + (p[1] - y0) * k, x = x0 + (p[0] - x0) * k, over = y - R - netTop(x); net ??= over; if (over < 0) { p[2] = Math.sign(z0) * 0.12; v[2] *= -0.08; v[0] *= 0.3; v[1] *= 0.3; add('net'); } }
    for (const i of [0, 2]) { const lim = i ? Z : X; if (Math.abs(p[i]) > lim && p[i] * v[i] > 0 && p[1] < COURT.wall) { const e = Math.sign(p[i]); p[i] = e * lim; rub(i, e, WIRE.f, SPIN.wire); v[i] *= -WIRE.e; screens++; add('screen'); } }
    if (p[1] < R && v[1] < 0) { p[1] = R; bounces++; if (bounces === 2) { add('dead'); break; } add('bounce'); const e = lively(-v[1]) * (w ? SPIN.dull : 1); rub(1, -1, DECK.f, SPIN.grip); v[1] *= -e; }
    if (until?.(p, v, bounces, screens)) return { ev, net, met: { t, at: [...p] } };
  }
  if (bounces < 2) add('dead'); return { ev, net };
}
// back: how fast it turns against its way, or with it when less than nothing. kick: where across the court the spin takes it after it lands. For a shot from the near end
export const turning = (back, kick = 0) => [back, 0, -kick];
// the way to send it from p so that it lands at [x, z] after T seconds
export function send(p, to, T, spin = null) {
  const b = [to[0], R, to[1]], v = aim(p, b, T), n = Math.ceil(T / STEP); if (!spin) return v;
  for (let k = 0; k < 8; k++) { const q = [...p], u = [...v]; for (let j = 0; j < n; j++) step(q, u, spin, T / n); for (let j = 0; j < 3; j++) v[j] += (b[j] - q[j]) / T; } return v;
}
// as quick as it can be and still clear the net by `clear` feet, starting from T seconds
export function clearing(p, to, T, spin, clear) { let v, f; for (let i = 0; i < 40; i++) { v = send(p, to, T, spin); f = fly(p, v, spin); if (f.net !== null && f.net >= clear) break; T *= 1.045; } return { v, T, ...f }; }
// how long a ball is up that rises to `apex` feet on its way from height y to the deck
export const lofted = (y, apex) => (Math.sqrt(2 * Math.max(0.3, apex - y) / G) + Math.sqrt(2 * apex / G)) * 1.03;
