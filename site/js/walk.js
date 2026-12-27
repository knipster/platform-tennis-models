// First person walking: floors, steps, screens and doorways. No page code, so it can be tested on its own.
export const EYE = 5.6;
export class Walker {
  constructor(site) { this.s = site; this.reset(); }
  reset() { const [x, z, yaw] = this.s.walk; this.x = x; this.z = z; this.yaw = yaw; this.pitch = 0; this.floor = this.floorAt(x, z, 99); this.y = this.floor; }
  // highest thing to stand on that is within one tall step of where you are
  floorAt(x, z, from) {
    let best = this.s.hf(x, z); if (best > from + 1.1) best = from;
    for (const f of this.s.floors) if (x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3] && f[4] <= from + 1.1 && f[4] > best) best = f[4];
    for (const r of this.s.ramps) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) { const t = r[4] === 'x' ? (x - r[0]) / (r[2] - r[0]) : (z - r[1]) / (r[3] - r[1]), y = r[5] + (r[6] - r[5]) * t; if (y <= from + 1.1 && y > best) best = y; }
    return best;
  }
  blocked(x, z, from) { // a raised deck edge you would have to climb
    for (const f of this.s.floors) if (x >= f[0] - 0.4 && x <= f[2] + 0.4 && z >= f[1] - 0.4 && z <= f[3] + 0.4 && f[4] > from + 1.1) return !this.s.ramps.some(r => x >= r[0] - 0.2 && x <= r[2] + 0.2 && z >= r[1] - 0.2 && z <= r[3] + 0.2);
    return false;
  }
  push() { const R = 0.8; for (let k = 0; k < 2; k++) for (const [a, b, c, d] of this.s.walls) { const dx = c - a, dz = d - b, t = Math.min(1, Math.max(0, ((this.x - a) * dx + (this.z - b) * dz) / (dx * dx + dz * dz))), px = this.x - a - dx * t, pz = this.z - b - dz * t, l = Math.hypot(px, pz); if (l < R && l > 1e-5) { this.x += px / l * (R - l); this.z += pz / l * (R - l); } } }
  move(fwd, side, dt, speed = 9) {
    const L = Math.hypot(fwd, side); if (L > 1) { fwd /= L; side /= L; }
    const n = Math.max(1, Math.ceil(speed * dt / 0.35)), h = speed * dt / n, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    for (let i = 0; i < n; i++) { const dx = (-s * fwd + c * side) * h, dz = (-c * fwd - s * side) * h; for (const [ax, az] of [[dx, dz], [dx, 0], [0, dz]]) { const x = this.x, z = this.z; this.x += ax; this.z += az; this.push(); if (this.blocked(this.x, this.z, this.floor) || Math.hypot(this.x, this.z) > (this.s.roam ?? 235)) { this.x = x; this.z = z; continue; } this.floor = this.floorAt(this.x, this.z, this.floor); break; } }
    this.y += (this.floor - this.y) * Math.min(1, dt * 11);
  }
  place(cam) { cam.position.set(this.x, this.y + EYE, this.z); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
}
