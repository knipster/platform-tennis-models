// The places. Each returns what the viewer needs: objects, cameras, walk limits.
import * as THREE from 'three';
import { Batch, meshes, U, DECK_H, MAX_COURTS } from './kit.js';
import { createCourt, SPEC } from './court.js';
import { createCottage, createPavilion } from './hut.js';
import * as N from './nature.js';
import * as P from './props.js';
import { roxbury } from './roxbury.js';
import { foxmeadow } from './foxmeadow.js';
import { tennaqua } from './tennaqua.js';
import { indiantrail } from './indiantrail.js';
import { braeburn } from './braeburn.js';
import { foxchapel } from './foxchapel.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), H = DECK_H;

export class Site {
  constructor() { this.root = new THREE.Group(); this.courts = []; this.lampPts = []; this.warmPts = []; this.b = new Batch(); this.solids = []; this.paths = []; this.floors = []; this.ramps = []; this.walls = []; this.smokes = []; U.uCourts.value.forEach(v => v.set(0, 0, 0, 0)); U.uTurn.value.forEach(v => v.set(1, 0)); U.uHut.value.set(0, 0, 0, 0); U.uFire.value.set(0, -999, 0); }
  // turn: lengthwise along x, its own +x side towards -z. yaw: any other angle, as rotation.y. rise: feet above the usual deck height, or below it
  court(x, z, o = {}) {
    const c = createCourt(o), y = H + (o.rise || 0), T = !!(o.turn || o.yaw), yaw = o.turn ? Math.PI / 2 : o.yaw || 0, cs = o.turn ? 0 : Math.cos(yaw), sn = o.turn ? 1 : Math.sin(yaw), at = (u, v) => T ? [x + u * cs + v * sn, z - u * sn + v * cs] : [x + u, z + v], seg = (a, b, p, q) => this.walls.push([...at(a, b), ...at(p, q)]), hw = 15.3 * Math.abs(cs) + 30.3 * Math.abs(sn), hd = 15.3 * Math.abs(sn) + 30.3 * Math.abs(cs);
    c.group.position.set(x, y, z); if (T) c.group.rotation.y = yaw; this.root.add(c.group); c.group.updateMatrixWorld(true); this.courts.push(c); Object.assign(c, { x, z, y, yaw, turn: T }); const lit = this.courts.filter(q => q.lamps.length).length; if (c.lamps.length && lit <= MAX_COURTS) U.uTurn.value[lit - 1].set(cs, sn), U.uCourts.value[lit - 1].set(x, z, T ? 1 : 0, 100 + y - H);
    c.lamps.forEach(p => this.lampPts.push(c.group.localToWorld(p.clone()))); this.solids.push([x, z, hw, hd]); this.floors.push(o.yaw ? [-15.4, -30.4, 15.4, 30.4, y, { x, z, c: cs, s: sn }] : [x - hw - 0.1, z - hd - 0.1, x + hw + 0.1, z + hd + 0.1, y]);
    // walls for walking: screens with a gap at each door, and the net
    for (const s of [-1, 1]) { seg(-15.2, s * 30.2, 15.2, s * 30.2); const X = s * 15.2; if ((o.doors || ['+x', '-x']).includes(s > 0 ? '+x' : '-x')) { seg(X, -30.2, X, -1.8); seg(X, 1.8, X, 30.2); } else seg(X, -30.2, X, 30.2); }
    seg(-11.5, 0, 11.5, 0);
    for (const s of o.stairs || []) { const e = s === '+x' ? 1 : -1; this.ramps.push([x + e * 15.3, z - 1.8, x + e * 19.9, z + 1.8, 'x', H, 0]); for (const k of [-1.9, 1.9]) this.walls.push([x + e * 15.3, z + k, x + e * 19.7, z + k]); }
    return c;
  }
  hut(h, x, y, z, ry = 0, glow = true) { h.group.position.set(x, y, z); h.group.rotation.y = ry; this.root.add(h.group); h.group.updateMatrixWorld(true); const t = Math.abs(Math.sin(ry)) > 0.5, hw = t ? h.half[1] : h.half[0], hd = t ? h.half[0] : h.half[1]; if (glow) U.uHut.value.set(x, z, hw, hd); h.halos.forEach(p => this.warmPts.push(p.clone().applyMatrix4(h.group.matrixWorld))); if (h.smoke) this.smokes.push(h.smoke.clone().applyMatrix4(h.group.matrixWorld)); this.solids.push([x, z, hw, hd]); this.walls.push([x - hw, z - hd, x + hw, z - hd], [x + hw, z - hd, x + hw, z + hd], [x + hw, z + hd, x - hw, z + hd], [x - hw, z + hd, x - hw, z - hd]); return h; }
  deck(rects, y, o) { this.root.add(P.decking(rects, y, o)); for (const r of rects) { this.floors.push([...r, y]); this.solids.push([(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2]); } }
  rail(pts, y, o) { P.railing(this.b, pts, y, o); for (let i = 0; i < pts.length - 1; i++) this.walls.push([...pts[i], ...pts[i + 1]]); }
  steps(x, z, ry, w, y, n = 6) { P.steps(this.b, x, z, ry, w, y, { n }); const L = 1.05 * (n - 1) + 0.3, dx = Math.round(Math.sin(ry)), dz = Math.round(Math.cos(ry)); if (dz) { this.ramps.push([x - w / 2, Math.min(z, z + dz * L), x + w / 2, Math.max(z, z + dz * L), 'z', dz > 0 ? y : 0, dz > 0 ? 0 : y]); } else this.ramps.push([Math.min(x, x + dx * L), z - w / 2, Math.max(x, x + dx * L), z + w / 2, 'x', dx > 0 ? y : 0, dx > 0 ? 0 : y]); this.solids.push([x + dx * L / 2, z + dz * L / 2, dz ? w / 2 : L / 2, dz ? L / 2 : w / 2]); }
  finish({ flat = 110, trees = {}, fire, res } = {}) {
    // ramps on court stairs were given high-to-low; put them low x first
    this.ramps = this.ramps.map(r => r[4] === 'x' && r[0] > r[2] ? [r[2], r[1], r[0], r[3], 'x', r[6], r[5]] : r);
    const site = { solids: this.solids, paths: this.paths, flat }, hf = this.hf = N.groundHeight(site); this.root.add(this.ground = N.createGround(site, hf, res));
    const near = (x, z, m) => this.solids.some(r => Math.abs(x - r[0]) < r[2] + m && Math.abs(z - r[1]) < r[3] + m) || this.paths.some(s => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < s[4] / 2 + m * 0.7; });
    // keep trees out of every saved view, and off the fly-by route
    const sight = (this.cams || []).filter(c => c.p[1] < 75 && Math.hypot(c.p[0], c.p[2]) > 1).map(c => [c.p[0] + (c.p[0] - c.t[0]) * (Math.hypot(c.p[0] - c.t[0], c.p[2] - c.t[2]) > 34 ? 0.66 : 0.12), c.p[2] + (c.p[2] - c.t[2]) * (Math.hypot(c.p[0] - c.t[0], c.p[2] - c.t[2]) > 34 ? 0.66 : 0.12), c.t[0], c.t[2], 11 + c.p[1] * 0.12, Math.min(46, Math.hypot(c.p[0] - c.t[0], c.p[2] - c.t[2]) * 0.38)]);
    if (this.fly) for (let i = 1; i < FLY.keys.length; i++) sight.push([FLY.keys[i - 1][1][0], FLY.keys[i - 1][1][2], FLY.keys[i][1][0], FLY.keys[i][1][2], 17]);
    if (this.fly) for (const k of FLY.keys) if (k[0] < 13 || k[0] >= 41) sight.push([k[1][0], k[1][2], k[2][0], k[2][2], 20, 52]);
    const clear = (x, z) => sight.every(s => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) > s[4] + (1 - t) * 4 + t * (s[5] ?? 6); });
    this.root.add(N.createTrees({ hf, ...trees, ok: (x, z) => !near(x, z, trees.clear || 15) && !(trees.skip?.(x, z)) && clear(x, z), plant: (trees.plant || []).filter(p => clear(p[0], p[1])) }));
    this.root.add(meshes(this.b.geometries())); this.halos = []; if (this.lampPts.length) { const h = N.createHalos(this.lampPts, { size: 9 }); h.userData.lamp = 1; this.halos.push(h); this.root.add(h); } if (this.warmPts.length) { const h = N.createHalos(this.warmPts, { color: '#ffb861', size: 3.2, strength: 0.8 }); this.halos.push(h); this.root.add(h); }
    if (fire) this.root.add(this.fire = N.createFire(fire)); this.smokes = this.smokes.map(p => { const s = N.createSmoke(p); this.root.add(s); return s; }); return this;
  }
}
const cam = (name, p, t, fov) => ({ name, p, t, fov });
const W3 = [{ t: 'win', u: 5, w: 5, h: 4.4, y: 2.7, cols: 4, rows: 3 }];

/* 1. the reference court: one court to regulation size */
function court() {
  const s = new Site(); s.court(0, 0, { scheme: 'blue', stairs: ['+x', '-x'], number: 1, open: 0.9 });
  s.paths.push([20, 0, 34, 0, 5], [34, 0, 60, 26, 5], [-20, 0, -30, 0, 4.5]); P.shovel(s.b, 16.2, 0, 6.6, Math.PI / 2, 0.16);
  const b = new Batch(); P.ball(b, 3.1, H, 9.4); P.paddle(b, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.32, 0.5, 0.0)).setPosition(11.35, H + 0.02, 0.55), '#23262b'); s.root.add(s.loose = meshes(b.geometries())); // left lying about when nobody is playing
  s.cams = [cam('Corner', [52, 27, 58], [0, 5, 0]), cam('Baseline', [0, H + 5.6, 27], [0, H + 2.4, -6], 62), cam('Through the wire', [18.6, H + 5.2, 20], [4, H + 2, 2], 56), cam('Net and door', [-4.5, H + 5, 9], [14.5, H + 3, -1], 58), cam('Straight down', [0, 92, 0.1], [0, 0, 0], 45), cam('Lights', [27, 19, -33], [10, 21, -14], 50)];
  s.finish({ trees: { near: 60, far: 150, rIn: 64, maples: 12, clear: 18 } });
  s.walk = [0, 24, 0]; s.target = V(0, 5, 0); s.reach = 48; s.dims = true;
  return s;
}
/* 2. shingled hut */
function shingle() {
  const s = new Site(), h = createCottage({ w: 32, d: 20, front: [{ t: 'win', u: 6.2, w: 6, h: 4.6, y: 2.6, cols: 4, rows: 3 }, { t: 'door', u: 16, w: 3.4, h: 7 }, { t: 'win', u: 25.8, w: 6, h: 4.6, y: 2.6, cols: 4, rows: 3 }], back: [{ t: 'win', u: 8, w: 4.4, h: 4, y: 3, cols: 3, rows: 3 }, { t: 'win', u: 24, w: 4.4, h: 4, y: 3, cols: 3, rows: 3 }], right: [{ t: 'win', u: 5.4, w: 4, h: 4.6, y: 2.6, cols: 3, rows: 3 }, { t: 'win', u: 14.6, w: 4, h: 4.6, y: 2.6, cols: 3, rows: 3 }] });
  s.hut(h, 0, 1.2, 0); const b = s.b; s.floors.push([-11.5, 10, 11.5, 17.4, 1.2]); s.solids.push([0, 13.6, 11.7, 3.8]); s.steps(0, 17.3, 0, 6, 1.2, 3); s.paths.push([0, 19, 0, 34, 5], [0, 34, 30, 52, 5]);
  P.bench(b, 6.4, 1.2, 11.4, 0, 6); P.woodpile(b, -7.2, 1.2, 11.6, 0, 5.4, 5); P.shovel(b, 2.9, 1.2, 10.75, 0, 0.12); for (const e of [-1, 1]) P.bollard(b, e * 3.8, 0.1, 27, s.warmPts);
  const M = (x, y, z, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.25, 0, rz)).setPosition(x, y, z); P.paddle(b, M(4.6, 2.78, 11.2, 0.12), '#b3372a'); P.paddle(b, M(5.7, 2.78, 11.2, -0.1), '#1f4f8c'); P.ball(b, 6.7, 2.76, 11.5); P.ball(b, 7.0, 2.76, 11.7);
  s.cams = [cam('Front', [21, 9, 45], [0, 7, 0], 44), cam('Porch', [9.5, 6.4, 22], [-2, 5, 9], 58), cam('Chimney side', [-42, 13, 24], [0, 7, 0], 44), cam('Back', [22, 12, -38], [0, 7, 0], 46), cam('Window', [6, 6.6, 15.6], [2, 5, 0], 62)];
  s.finish({ trees: { near: 80, far: 150, rIn: 36, maples: 10, clear: 13, skip: (x, z) => z > 18 && Math.abs(x) < 34 && z < 110, plant: [[-34, -12, 46], [-29, 14, 34], [31, -18, 50], [36, 4, 38], [14, -33, 52], [-13, -31, 44]] } });
  s.walk = [0, 32, 0]; s.target = V(0, 7, 2); s.reach = 44; return s;
}
/* 3. timber and glass hut */
function glass() {
  const s = new Site(), h = createPavilion(); s.hut(h, 0, 1.5, 0); const b = s.b, y = 1.5; s.deck([[-24, 9.4, 24, 25]], y, { dir: 1 }); s.steps(0, 25, 0, 14, y, 3); s.paths.push([0, 27, 0, 40, 9], [0, 40, -34, 58, 6]);
  P.firepit(b, 13, y, 19, 2.1); const fire = V(13, y + 1.05, 19); for (const a of [-2.3, -1.15, 0.1, 1.3, 2.5]) P.adirondack(b, 13 + Math.sin(a) * 5.4, y, 19 + Math.cos(a) * 5.0, a + Math.PI, a > 0 ? '#c9d1cc' : '#2f5a49');
  P.bench(b, -12, y, 11.2, 0, 7); P.highTable(b, -17.5, y, 19); P.highTable(b, -9.5, y, 20.5); s.rail([[-24, 9.6], [-24, 24.8], [-7.2, 24.8]], y, {}); s.rail([[7.2, 24.8], [24, 24.8], [24, 9.6]], y, {}); P.planter(b, -22.2, y, 11.6); P.planter(b, 22.2, y, 11.6);
  s.cams = [cam('Front', [-24, 9.5, 48], [1, 7, 0], 46), cam('Fireside', [21.5, 6.4, 26.5], [3, 6, 2], 60), cam('Side', [46, 12, 22], [0, 7, 4], 44), cam('From above', [-18, 38, 44], [0, 5, 2], 44), cam('Inside', [-15, 7, 7.4], [6, 4.6, -5], 66)];
  s.finish({ fire, trees: { near: 80, far: 150, rIn: 40, maples: 12, clear: 14, skip: (x, z) => z > 20 && Math.abs(x) < 38 && z < 120, plant: [[-34, -16, 52], [34, -14, 48], [6, -30, 56], [-14, -29, 46], [38, 14, 36]] } });
  s.walk = [0, 36, 0]; s.target = V(0, 6, 4); s.reach = 46; return s;
}
/* 4. two courts and a cottage */
function pair() {
  const s = new Site(), b = s.b; s.court(-21, 0, { scheme: 'green', doors: ['+x'], struts: ['-x'], number: 1 }); s.court(21, 0, { scheme: 'green', doors: ['-x'], struts: ['+x'], number: 2 });
  s.deck([[-5.6, -30, 5.6, 34], [-19, 34, 19, 50]], H, { dir: 1 }); s.rail([[-5.4, -29.8], [5.4, -29.8]], H, {}); s.rail([[-19, 34.3], [-19, 49.8], [-15.5, 49.8]], H); s.rail([[19, 34.3], [19, 49.8], [-9.5, 49.8]], H); s.rail([[-19, 34.3], [-5.6, 34.3]], H); s.rail([[5.6, 34.3], [19, 34.3]], H);
  s.steps(-12.5, 50, 0, 5.6, H, 6);
  const h = createCottage({ w: 24, d: 16, wallH: 8.4, porch: false, chimney: 'left', color: '#8d6b4f', door: '#a13a2a', base: 3.4, pitch: 0.8, front: [{ t: 'win', u: 4.6, w: 4.2, h: 4.2, y: 2.8 }, { t: 'door', u: 12, w: 3.4, h: 6.8 }, { t: 'win', u: 19.4, w: 4.2, h: 4.2, y: 2.8 }], back: [{ t: 'win', u: 12, w: 13, h: 4.4, y: 2.6, cols: 8, rows: 3 }], right: [{ t: 'win', u: 8, w: 6, h: 4.2, y: 2.8, cols: 4 }], sign: 'PADDLE' });
  s.hut(h, 3, H, 58.4, Math.PI); P.bench(b, -3.9, H, -12, Math.PI / 2, 6); P.bench(b, 3.9, H, 14, -Math.PI / 2, 6); P.bench(b, -4, H, 26, Math.PI / 2, 5); P.highTable(b, -13, H, 40);
  for (const [x, z, a] of [[14, 39, -0.5], [10.4, 38.2, 0.1], [15.8, 43.4, -1.2]]) P.adirondack(b, x, H, z, a, '#a13a2a'); P.shovel(b, 5, H, -26, -Math.PI / 2, 0.14); for (const z of [-20, 4, 22]) P.bollard(b, z === 4 ? 4.9 : -4.9, H, z, s.warmPts);
  s.paths.push([-12.5, 56, -12.5, 74, 5], [-12.5, 74, -40, 92, 5]);
  s.cams = [cam('Arriving', [-44, 26, 82], [2, 6, 20], 46), cam('Between the courts', [0, H + 5.6, -26], [0, H + 4, 40], 64), cam('From the hut', [-3, H + 5.8, 48], [0, H + 2, 0], 66), cam('Court 2', [21, H + 5.6, 27.5], [21, H + 2.2, -4], 62), cam('From above', [58, 62, -54], [0, 4, 14], 44)];
  s.finish({ flat: 120, trees: { near: 90, far: 170, rIn: 66, maples: 16, clear: 16, skip: (x, z) => z > 40 && x < 0 && x > -46 && z < 120, plant: [[-46, -22, 50], [-47, 10, 44], [48, -8, 52], [47, 24, 40], [10, -44, 56], [-14, -46, 46]] } });
  s.walk = [-12.5, 72, 0]; s.target = V(0, 5, 14); s.reach = 78; return s;
}
/* 5. four courts round a hut, with decking and a firepit in the middle */
export const FOUR = { X: 37, Z: 34 };
function four() {
  const s = new Site(); s.fly = true;
  const b = s.b, { X, Z } = FOUR, e = X - 15.4; // inner screens stand on the deck edge
  let i = 0; for (const z of [-Z, Z]) for (const x of [-X, X]) { const inner = x < 0 ? '+x' : '-x', outer = x < 0 ? '-x' : '+x'; s.court(x, z, { scheme: 'blue', doors: [inner], struts: [outer], number: ++i, hatch: z < 0 ? -1 : 1 }); }
  s.deck([[-e, -56, e, 56]], H, { dir: 1, color: '#8c7860' });
  const h = createCottage({ w: 36, d: 24, wallH: 9.6, pitch: 0.66, porch: false, chimney: 'ridge', chimneyX: -9, cupola: true, cupolaX: 4, base: 0, eave: 3.2, rake: 2.6, color: '#9a7350', roof: '#565b5e', door: '#24523f', sign: 'PADDLE HUT', signAt: ['left', 'right'],
    front: [{ t: 'win', u: 6, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }, { t: 'win', u: 18, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }, { t: 'win', u: 30, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }], back: [{ t: 'win', u: 6, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }, { t: 'win', u: 18, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }, { t: 'win', u: 30, w: 8.6, h: 5.2, y: 2.4, cols: 5, rows: 3 }],
    left: [{ t: 'win', u: 4.4, w: 4.6, h: 5.2, y: 2.4, cols: 3, rows: 3 }, { t: 'door', u: 12, w: 6, h: 7.2, wide: 1 }, { t: 'win', u: 19.6, w: 4.6, h: 5.2, y: 2.4, cols: 3, rows: 3 }], right: [{ t: 'win', u: 4.4, w: 4.6, h: 5.2, y: 2.4, cols: 3, rows: 3 }, { t: 'door', u: 12, w: 6, h: 7.2, wide: 1 }, { t: 'win', u: 19.6, w: 4.6, h: 5.2, y: 2.4, cols: 3, rows: 3 }] });
  s.hut(h, 0, H, 0, Math.PI / 2);
  // firepit terrace, between the doors of the two near courts
  const fz = 36; P.firepit(b, 0, H, fz, 2.7); const greens = ['#2f5a49', '#c8cfc9', '#a13a2a', '#2f5a49', '#c8cfc9', '#2f5a49', '#a13a2a', '#c8cfc9']; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.39; P.adirondack(b, Math.sin(a) * 7, H, fz + Math.cos(a) * 7, a + Math.PI, greens[k]); }
  for (const x of [-1, 1]) { P.bench(b, x * (e - 1.6), H, 21.5, -x * Math.PI / 2, 7); P.bench(b, x * (e - 1.6), H, 47.5, -x * Math.PI / 2, 7); P.bench(b, x * (e - 1.6), H, -21.5, -x * Math.PI / 2, 7); P.planter(b, x * (e - 1.8), H, 54); P.planter(b, x * 6.6, H, 20.4, 0.9); P.planter(b, x * 6.6, H, -20.4, 0.9); }
  for (const [x, z] of [[-6, -30], [6, -30], [-6, -39], [6, -39], [0, -34.5]]) { P.highTable(b, x, H, z); } P.woodpile(b, 9.2, H, 19.9, 0, 4.2, 5); P.shovel(b, -e + 0.7, H, 41, Math.PI / 2, 0.14); P.shovel(b, e - 0.7, H, -28, -Math.PI / 2, 0.14);
  // a ball left lying on a court: it belongs to that court and is hidden while the court plays a point (view.js)
  const stray = (x, z) => { const k = s.courts.findIndex(c => Math.abs(x - c.x) < 15 && Math.abs(z - c.z) < 30), lb = new Batch(); P.ball(lb, x, H, z); const m = meshes(lb.geometries()); s.root.add(m); if (k >= 0) s.courts[k].loose = m; };
  const posts = [[-14, 27], [14, 27], [-14, 52], [14, 52]]; for (const [x, z] of posts) P.pole(b, x, H, z, 12); const y = H + 11.8; for (const [p, q] of [[0, 1], [0, 3], [1, 2], [2, 3], [0, 2], [1, 3]]) P.stringLights(b, [posts[p][0], y, posts[p][1]], [posts[q][0], y, posts[q][1]], 1.7, s.warmPts, 15);
  const np = [[-14, -26], [14, -26], [-14, -46], [14, -46]]; for (const [x, z] of np) P.pole(b, x, H, z, 12); for (const [p, q] of [[0, 3], [1, 2], [0, 1]]) P.stringLights(b, [np[p][0], y, np[p][1]], [np[q][0], y, np[q][1]], 1.7, s.warmPts, 15);
  s.rail([[-e + 0.2, 55.8], [-5.2, 55.8]], H); s.rail([[5.2, 55.8], [e - 0.2, 55.8]], H); s.rail([[-e + 0.2, -55.8], [-4.2, -55.8]], H); s.rail([[4.2, -55.8], [e - 0.2, -55.8]], H); for (const x of [-1, 1]) s.rail([[x * (e - 0.1), -3.6], [x * (e - 0.1), 3.6]], H);
  s.steps(0, 56, 0, 10, H, 6); s.steps(0, -56, Math.PI, 8, H, 6); s.paths.push([0, 60, 0, 84, 9], [0, 84, 46, 112, 7], [0, -60, 0, -84, 6], [0, -84, -40, -104, 5]); for (const x of [-6.6, 6.6]) for (const z of [64, 74, 84]) P.bollard(b, x, 0.1, z, s.warmPts);
  P.paddle(b, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.3, 0.2, 0.05)).setPosition(-e + 1.6, H + 1.56, 22), '#b3372a'); P.ball(b, -e + 1.5, H + 1.56, 20.6); for (const [x, z] of [[-31, 24], [40, -20], [30, 45]]) stray(x, z);
  s.cams = [cam('The whole club', [86, 52, 118], [0, 4, 6], 42), cam('Fireside', [0, H + 5.2, 49.5], [0, H + 5, 20], 64), cam('Front steps', [-9, 8, 82], [0, 9, 20], 52), cam('Court 4', [37, H + 5.6, 61.5], [35, H + 2.4, 24], 62), cam('Door to court 3', [-12, H + 5.6, 28], [-37, H + 2.6, 38], 64), cam('Straight down', [0, 176, 0.1], [0, 0, 0], 45), cam('From the ridge', [-118, 34, -92], [0, 6, 0], 40)];
  s.finish({ flat: 150, fire: V(0, H + 1.05, fz), res: 210, trees: { near: 110, far: 190, rIn: 92, rMid: 215, maples: 22, clear: 16, skip: (x, z) => z > 50 && Math.abs(x) < 46 && z < 150, plant: [[-64, -20, 54], [-66, 14, 46], [-63, 46, 50], [65, -34, 52], [64, 2, 48], [66, 38, 44], [-30, -78, 58], [26, -80, 52], [-52, -76, 44]] } });
  s.walk = [0, 78, 0]; s.target = V(0, 5, 6); s.reach = 108; return s;
}
/* 6. six courts joined by walkways */
function six() {
  const s = new Site(), b = s.b, X = 36, Z = 34; let i = 0; for (const z of [-Z, Z]) for (const x of [-X, 0, X]) { s.court(x, z, { scheme: 'slate', doors: x === 0 ? ['+x', '-x'] : x < 0 ? ['+x'] : ['-x'], struts: x === 0 ? [] : x < 0 ? ['-x'] : ['+x'], number: ++i, hatch: z < 0 ? -1 : 1 }); }
  const g = 15.4, dk = [[-X + g, -64.4, -g, 64.4], [g, -64.4, X - g, 64.4], [-X - g, -3.6, X + g, 3.6], [X + g, -14, X + g + 24, 14]]; s.deck([dk[0], dk[1], [-X - g, -3.6, -X + g, 3.6], [-g, -3.6, g, 3.6], [X - g, -3.6, X + g, 3.6], dk[3]], H, { dir: 1, color: '#7f7466' });
  for (const x of [-18, 18]) { s.rail([[x - 2.5, 64.2], [x + 2.5, 64.2]], H); s.rail([[x - 2.5, -64.2], [x + 2.5, -64.2]], H); for (const z of [-20, 20, 48, -48]) P.bollard(b, x + (z > 0 ? 2.3 : -2.3), H, z, s.warmPts); } s.rail([[-X - g + 0.2, -3.5], [-X - g + 0.2, 3.5]], H);
  const x0 = X + g, x1 = x0 + 24; s.rail([[x0 + 0.2, 3.8], [x0 + 0.2, 13.8], [x0 + 6, 13.8]], H); s.rail([[x0 + 12, 13.8], [x1 - 0.2, 13.8]], H); s.rail([[x0 + 0.2, -3.8], [x0 + 0.2, -13.8], [x1 - 0.2, -13.8]], H); s.steps(x0 + 9, 14, 0, 6, H, 6);
  const h = createCottage({ w: 40, d: 24, wallH: 10, pitch: 0.62, chimney: 'left', base: 3.4, color: '#8c8a83', roof: '#4c5054', door: '#1f3f5f', porch: false, eave: 2.4, front: [{ t: 'win', u: 7, w: 8, h: 5.2, y: 2.5, cols: 5, rows: 3 }, { t: 'door', u: 20, w: 6, h: 7.2, wide: 1 }, { t: 'win', u: 33, w: 8, h: 5.2, y: 2.5, cols: 5, rows: 3 }], back: [{ t: 'win', u: 10, w: 6, h: 4.6, y: 3 }, { t: 'win', u: 30, w: 6, h: 4.6, y: 3 }], right: [{ t: 'win', u: 6, w: 5, h: 5, y: 2.6 }, { t: 'win', u: 18, w: 5, h: 5, y: 2.6 }], sign: 'PLATFORM TENNIS' });
  s.hut(h, x1 + 12.4, H, 0, -Math.PI / 2); P.bleacher(b, x0 + 4.6, H, 8.6, -Math.PI / 2, 8, 2); P.firepit(b, x0 + 14, H, -4.5, 2.1); for (const a of [-1.9, -0.7, 0.5, 1.6, 2.8]) P.adirondack(b, x0 + 14 + Math.sin(a) * 5.4, H, -4.5 + Math.cos(a) * 5.2, a + Math.PI, '#d5d9d3'); P.bench(b, 0, H, 2.4, Math.PI, 7); P.bench(b, -36, H, -2.4, 0, 7); P.bench(b, 0, H, -2.4, 0, 7);
  s.paths.push([x0 + 9, 20, x0 + 9, 52, 7], [x0 + 9, 52, x0 + 50, 84, 7]);
  s.cams = [cam('The whole club', [128, 66, 112], [14, 3, 0], 42), cam('Arriving', [x0 + 12, 9, 58], [x0 + 12, 9, 0], 56), cam('Walkway', [-18, H + 5.7, 61], [-17.6, H + 4, -20], 64), cam('Court 5', [0, H + 5.6, 61.5], [0, H + 2.3, 26], 62), cam('Straight down', [14, 190, 0.1], [14, 0, 0], 45), cam('Terrace', [x1 - 2, H + 6, 12], [20, H + 3, -14], 62)];
  s.finish({ flat: 165, fire: V(x0 + 14, H + 1.05, -4.5), res: 210, trees: { near: 110, far: 190, rIn: 90, rMid: 230, maples: 22, clear: 16, skip: (x, z) => x > 50 && z > 8 && z < 130 && x < 140, plant: [[-66, -30, 54], [-65, 8, 48], [-67, 42, 52], [-20, -84, 56], [14, -82, 50], [44, -80, 46], [94, -36, 52]] } });
  s.walk = [x0 + 9, 50, 0]; s.target = V(12, 5, 0); s.reach = 118; return s;
}
// kind puts a place in its menu: 'Real club' under Real facilities, 'Generic club' and 'Hut' under Generic facilities, 'Reference' beside them.
// note is the small line under its name there; a real club's note is its town, and the menu adds the number of courts
export const SCENES = {
  court: { title: 'Reference court', kind: 'Reference', note: '60 by 30 ft deck', blurb: '60 by 30 ft deck, 12 ft screens, doors on the net line', make: court },
  shingle: { title: 'Shingled hut', kind: 'Hut', note: 'Stone chimney and porch', blurb: 'Cedar shingles, stone chimney, covered porch', make: shingle },
  glass: { title: 'Timber and glass hut', kind: 'Hut', note: 'Firepit terrace', blurb: 'Full height windows and a firepit terrace', make: glass },
  pair: { title: 'Two courts', kind: 'Generic club', note: 'With a cottage', blurb: 'A small club with a cottage at the end of the walk', make: pair },
  four: { title: 'Four courts', kind: 'Generic club', note: 'Round a hut and firepit', blurb: 'Hut, decking and firepit in the middle', make: four },
  six: { title: 'Six courts', kind: 'Generic club', note: 'Joined by raised walkways', blurb: 'Two rows joined by raised walkways', make: six },
  roxbury: { title: 'Roxbury', kind: 'Real club', note: 'Stamford, CT', blurb: 'Roxbury Swim and Tennis Club in Stamford, CT, modeled from a satellite view', make: () => roxbury(Site) },
  foxmeadow: { title: 'Fox Meadow', kind: 'Real club', note: 'Scarsdale, NY', blurb: 'Fox Meadow Tennis Club in Scarsdale, NY, in winter, modeled from satellite views', make: () => foxmeadow(Site) },
  tennaqua: { title: 'Tennaqua', kind: 'Real club', note: 'Deerfield, IL', blurb: 'Tennaqua Swim and Racquet Club in Deerfield, IL, in winter, modeled from satellite views', make: () => tennaqua(Site) },
  indiantrail: { title: 'Indian Trail', kind: 'Real club', note: 'Franklin Lakes, NJ', blurb: 'Indian Trail Club in Franklin Lakes, NJ, in early fall, modeled from satellite views', make: () => indiantrail(Site) },
  braeburn: { title: 'Brae Burn', kind: 'Real club', note: 'West Newton, MA', blurb: 'Brae Burn Country Club in West Newton, MA, modeled from satellite views', make: () => braeburn(Site) },
  foxchapel: { title: 'Fox Chapel', kind: 'Real club', note: 'Pittsburgh, PA', blurb: 'Fox Chapel Racquet Club in Pittsburgh, PA (Nationals setup). The temporary courts, bleachers and tents are an unofficial guess', make: () => foxchapel(Site) },
};
/* fly-by of the four courts: camera and look-at points with times in seconds */
export const FLY = {
  length: 50,
  keys: [ // t, camera, look at, field of view
    [0, [-190, 46, 205], [0, 6, 10], 40], [6, [-112, 34, 146], [0, 6, 14], 42], [12, [-44, 17, 104], [6, 7, 18], 48], [16.5, [-9, 12.5, 82], [0, 9, 24], 54], [20, [0, 11.4, 62], [0, 8, 33], 58], [24, [11.5, 9.8, 44], [-2, 7.4, 31], 60], [30, [15.2, 11, 28.5], [31, 6, 33], 60],
    [33, [18.4, 19.5, 25], [39, 3, 31], 60], [37, [48, 29, -8], [33, 3, 30], 54], [41.5, [72, 36, -52], [6, 5, -6], 48], [46, [36, 56, -112], [0, 5, 0], 44], [50, [-26, 74, -146], [0, 4, 4], 42]],
  light: [[0, 0.36], [8, 0.50], [15, 0.68], [22, 0.78], [34, 0.84], [50, 0.90]],
};
