// Moving about with the keyboard in explore mode: the arrow keys turn the view where you stand, W A S D fly the way you look. No page code, so it can be tested on its own.
// The mouse turns round a point (the orbit's target). That point stays straight ahead of the camera here, so a drag straight after a key does not jump.
import * as THREE from 'three';
import { Walker } from './walk.js';

export const LEVEL = 1.52; // how far down the mouse may bring the camera: a little above the point it turns round
const EYE = 5, UP = 1.2, DOWN = 1.5, TURN = 1.25, TILT = 0.85; // feet, and radians (a second)
const KEYS = { ArrowLeft: ['turn', 1], ArrowRight: ['turn', -1], ArrowUp: ['tilt', 1], ArrowDown: ['tilt', -1], KeyW: ['ahead', 1], KeyS: ['ahead', -1], KeyD: ['side', 1], KeyA: ['side', -1] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), _v = new THREE.Vector3(), _w = new THREE.Vector3();

export class Explorer {
  constructor(site, { reach = 300, glide = true } = {}) {
    this.site = site; this.most = reach; this.glide = glide; this.held = new Set(); this.v = { turn: 0, tilt: 0, ahead: 0, side: 0 };
    this.reach = Math.max(reach, ...site.cams.map(c => 1.25 * Math.hypot(...c.p.map((v, i) => v - site.target.getComponent(i))))); // how far from the middle of the place: past its furthest view
    // what is under you: anything a step up, but a floor you can walk beneath only once you are above it
    const s = { hf: site.hf, floors: site.floors.filter(f => !f[6]), ramps: site.ramps }; this.under = (x, y, z) => Math.max(Walker.prototype.floorAt.call({ s }, x, z, y), Walker.prototype.floorAt.call({ s: site }, x, z, y - 2.1));
  }
  static knows(code) { return code in KEYS; }
  press(code) { this.held.add(code); }
  lift(code) { this.held.delete(code); }
  stop() { this.held.clear(); for (const k in this.v) this.v[k] = 0; }
  get moving() { return Object.values(this.v).some(v => v !== 0) || [...this.held].some(c => KEYS[c]); }
  // feet a second: a brisk walk beside a court, faster the higher you are
  speed(p) { return clamp(12 + 0.55 * (p.y - this.under(p.x, p.y, p.z) - EYE), 12, 95) * (this.held.has('ShiftLeft') || this.held.has('ShiftRight') ? 2 : 1); }
  // one frame. Moves the camera's place `p` and the point `t` it looks at
  step(p, t, dt) {
    const want = { turn: 0, tilt: 0, ahead: 0, side: 0 }, v = this.v, k = this.glide ? 1 - Math.exp(-dt * 11) : 1; for (const c of this.held) if (KEYS[c]) want[KEYS[c][0]] += KEYS[c][1];
    for (const a in v) { v[a] += (want[a] - v[a]) * k; if (!want[a] && Math.abs(v[a]) < 0.01) v[a] = 0; }
    const d = _v.subVectors(t, p); let yaw = Math.atan2(-d.x, -d.z), tilt = Math.atan2(d.y, Math.hypot(d.x, d.z));
    if (v.turn) yaw += v.turn * TURN * dt; if (v.tilt) tilt = clamp(tilt + v.tilt * TILT * dt, Math.min(-DOWN, tilt), Math.max(UP, tilt));
    const look = _v.set(-Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), -Math.cos(yaw) * Math.cos(tilt));
    if (v.ahead || v.side) {
      const h = this.speed(p) * dt / Math.max(1, Math.hypot(v.ahead, v.side)), to = _w.copy(p).addScaledVector(look, v.ahead * h); to.x += Math.cos(yaw) * v.side * h; to.z -= Math.sin(yaw) * v.side * h;
      // at the edge you go along it
      const c = this.site.target, d0 = p.distanceTo(c), far = d0 > this.reach + 5 ? d0 : this.reach; if (to.distanceTo(c) > far) to.sub(c).setLength(far).add(c);
      // and never below eye height. Over a deck, or on rising ground, you come up to it softly
      const low = this.under(to.x, p.y, to.z) + EYE; if (to.y < low) to.y = p.y >= low ? low : Math.max(Math.min(low, Math.max(to.y, p.y) + (low - p.y) * Math.min(1, dt * 6)), this.site.hf(to.x, to.z) + 2);
      p.copy(to);
    }
    // the point to turn round: what you look at on the ground, or a little way ahead when you look level or up
    const g = Math.max(1, p.y - this.under(p.x, p.y, p.z)), most = clamp(g * 2.5, 30, this.most * 0.95), hit = look.y < -0.02 ? g / -look.y : most; t.copy(p).addScaledVector(look, clamp(hit, 6, most));
  }
}
// how far down the mouse may take the camera now. After looking up with the keys that is as low as it already is, until the drag has brought it back
export const lowest = (p, t) => Math.max(LEVEL, Math.acos(clamp((p.y - t.y) / (p.distanceTo(t) || 1), -1, 1)) + 1e-6);
