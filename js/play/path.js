// The flight of the ball. Feet and seconds, origin at the middle of the net on the deck.
// x runs across the court, y up, z along it. No drawing code, so tools can use it too.
export const G = 32.17;              // ft/s2
export const DRAG = 0.0048;          // per ft: a 2.5 in, 2.5 oz ball in cold air, drag coefficient about 0.55
export const R = 1.25 / 12;          // ball radius
export const COURT = { x: 10, z: 22, service: 12, sideX: 15, backZ: 30, wall: 12 };

const H = 1 / 240;
export function stepBall(p, v, h) {  // midpoint rule with drag along the path
  const x = v[0], y = v[1], z = v[2], s = Math.sqrt(x * x + y * y + z * z) * DRAG, k = h / 2, X = x - s * x * k, Y = y + (-G - s * y) * k, Z = z - s * z * k, S = Math.sqrt(X * X + Y * Y + Z * Z) * DRAG;
  p[0] += X * h; p[1] += Y * h; p[2] += Z * h; v[0] = x - S * X * h; v[1] = y + (-G - S * Y) * h; v[2] = z - S * Z * h;
}
export function flight(p0, v0, T, keep = true) { const n = Math.max(1, Math.ceil(T / H)), h = T / n, p = [...p0], v = [...v0], out = keep ? [[...p]] : null; for (let i = 0; i < n; i++) { stepBall(p, v, h); if (keep) out.push([...p]); } return { h, pts: out, end: p, vEnd: v }; }
// launch velocity that carries the ball from p0 to p1 in exactly T seconds
export function aim(p0, p1, T) { const v = [0, 1, 2].map(i => (p1[i] - p0[i]) / T + (i === 1 ? G * T / 2 : 0)); for (let k = 0; k < 14; k++) { const e = flight(p0, v, T, false).end; for (let i = 0; i < 3; i++) v[i] += (p1[i] - e[i]) / T; } return v; }

// The whole path from a list of timed events, each { t, type, at }.
// Between two events the ball flies freely, so times and places are all that has to be known.
export class BallPath {
  constructor(events) {
    this.ev = events.filter(e => e.at).sort((a, b) => a.t - b.t); this.seg = [];
    for (let i = 0; i < this.ev.length - 1; i++) { const a = this.ev[i], b = this.ev[i + 1], T = b.t - a.t; if (!(T > 0)) throw new Error('Two ball events share the time ' + a.t); const v = aim(a.at, b.at, T), f = flight(a.at, v, T); this.seg.push({ a: a.t, b: b.t, v0: v, v1: f.vEnd, h: f.h, pts: f.pts }); }
  }
  index(t) { let i = 0; while (i < this.seg.length - 1 && t >= this.seg[i].b) i++; return i; }
  at(t, out = [0, 0, 0]) {
    const s = this.seg[this.index(t)], u = Math.min(s.pts.length - 1.0001, Math.max(0, (t - s.a) / s.h)), i = Math.floor(u), k = u - i, a = s.pts[i], b = s.pts[i + 1];
    for (let j = 0; j < 3; j++) out[j] = a[j] + (b[j] - a[j]) * k; return out;
  }
  // velocity just before and just after an event
  around(t) { let i = this.seg.findIndex(s => Math.abs(s.a - t) < 1e-6); if (i < 0) i = this.index(t); return { into: this.seg[i - 1]?.v1, out: this.seg[i].v0 }; }
  get start() { return this.seg[0].a; } get end() { return this.seg.at(-1).b; }
}
