// A stylised player in winter clothes. Clothes are smooth tubes redrawn round the joints each frame;
// head, hands, shoes and paddle are solid pieces. Not modelled on anyone.
import * as THREE from 'three';
import { lit } from '../kit.js';
import { paddleParts } from '../props.js';
import { I } from './motion.js';
import { F, REACH, PALM, THICK, ANGLE, place, shoulders, toWorld, heading, toBody, turnIn, follow } from './arm.js';

let MAT; const mat = () => MAT ||= lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));
const col = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const THIGH = 1.46, SHIN = 1.44, ANKLE = 0.3, SPINE = 1.38;

/* ---------- solid pieces, merged into one coloured mesh each */
function merge(parts) { const p = [], n = [], c = [], ix = []; for (const [g, color, m] of parts) { const q = g.clone(); if (m) q.applyMatrix4(m); const b = p.length / 3, P = q.attributes.position, N = q.attributes.normal, k = col(color); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(...k); } if (q.index) for (const i of q.index.array) ix.push(i + b); else for (let i = 0; i < P.count; i++) ix.push(i + b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; }
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const ball = (w = 20, h = 14) => new THREE.SphereGeometry(1, w, h), dome = () => new THREE.SphereGeometry(1, 22, 9, 0, Math.PI * 2, 0, Math.PI * 0.53);
function headGeo(k) { // faces +z, neck joint at the origin
  const sk = k.skin, a = [[ball(24, 18), sk, at(0, 0.50, 0.02, 0.285, 0.36, 0.325)], [ball(), sk, at(0, 0.33, 0.085, 0.20, 0.185, 0.22)], [new THREE.CylinderGeometry(0.155, 0.175, 0.36, 14), sk, at(0, 0.10, -0.03)], [ball(10, 8), sk, at(0, 0.45, 0.335, 0.042, 0.062, 0.06)]];
  for (const e of [-1, 1]) { a.push([ball(10, 8), sk, at(e * 0.283, 0.46, -0.0, 0.035, 0.08, 0.055)], [ball(10, 8), '#1c1a19', at(e * 0.112, 0.535, 0.305, 0.026, 0.034, 0.018)], [ball(10, 6), k.hair, at(e * 0.115, 0.615, 0.30, 0.062, 0.014, 0.022, 0, 0, e * -0.08)]); }
  const cuff = new THREE.TorusGeometry(0.268, 0.062, 8, 26).rotateX(Math.PI / 2);
  if (k.hat === 'beanie') { a.push([dome(), k.cap, at(0, 0.60, -0.015, 0.315, 0.36, 0.352, -0.1)], [cuff, k.trim, at(0, 0.655, -0.012, 1.09, 1.15, 1.23, -0.1)]); if (k.pom) a.push([ball(12, 10), k.trim, at(0, 1.0, -0.055, 0.105)]); }
  else if (k.hat === 'band') { a.push([dome(), k.hair, at(0, 0.545, -0.035, 0.305, 0.36, 0.34, -0.32)], [cuff, k.cap, at(0, 0.655, -0.005, 1.06, 1.35, 1.22, -0.1)]); }
  else a.push([dome(), k.cap, at(0, 0.60, -0.01, 0.308, 0.32, 0.345, -0.06)], [new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, -1.25, 2.5), k.cap, at(0, 0.625, 0.20, 0.255, 0.03, 0.36, 0.1)]);
  if (k.hair && k.long) { a.push([ball(14, 10), k.hair, at(0, 0.40, -0.19, 0.25, 0.30, 0.17)], [ball(12, 10), k.hair, at(0, 0.27, -0.37, 0.085, 0.24, 0.085, 0.35)], [ball(10, 8), k.trim, at(0, 0.46, -0.335, 0.06)]); }
  else a.push([ball(14, 10), k.hair, at(0, 0.44, -0.09, 0.283, 0.25, 0.26)]);
  return merge(a);
}
function shoeGeo(k) { // ankle joint at the origin, toes toward +z, sole at -ANKLE
  const y = -ANKLE, up = k.shoe, a = [];
  a.push([ball(16, 10), up, at(0, y + 0.155, 0.36, 0.17, 0.125, 0.25)], [ball(16, 10), up, at(0, y + 0.19, -0.05, 0.155, 0.17, 0.21)], [ball(16, 10), up, at(0, y + 0.21, 0.14, 0.15, 0.15, 0.27, 0.25)], [new THREE.CylinderGeometry(0.135, 0.15, 0.16, 14), k.sock, at(0, y + 0.34, -0.03)]);
  const sole = new THREE.Shape(); sole.moveTo(-0.13, -0.24); sole.quadraticCurveTo(0, -0.34, 0.13, -0.24); sole.quadraticCurveTo(0.15, 0.05, 0.185, 0.36); sole.quadraticCurveTo(0.15, 0.62, 0, 0.635); sole.quadraticCurveTo(-0.15, 0.62, -0.185, 0.36); sole.quadraticCurveTo(-0.15, 0.05, -0.13, -0.24);
  a.push([new THREE.ExtrudeGeometry(sole, { depth: 0.085, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2), '#f0efe9', at(0, y + 0.09, 0)]); for (const e of [-1, 1]) a.push([new THREE.BoxGeometry(0.012, 0.05, 0.2), '#f0efe9', at(e * 0.152, y + 0.2, 0.14, 1, 1, 1, 0.5)]); return merge(a);
}
// A right hand: wrist at the origin, fingers toward +y, palm toward +z, thumb toward +x. A left hand is the same in a mirror.
// grip: closed round a handle that crosses the palm from the heel to the first finger; otherwise open and a little curled
function handGeo(c, grip, left) {
  const a = []; // the wrist is a tube of its own, which bends: see WRIST
  const seg = (p, q, r0, r1 = r0) => { const d = V().subVectors(q, p), L = d.length(); a.push([new THREE.CylinderGeometry(r1, r0, L, 8), c, new THREE.Matrix4().compose(p.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().divideScalar(L)), V(1, 1, 1))], [ball(8, 6), c, at(q.x, q.y, q.z, r1)]); };
  if (grip) {
    const A = V(Math.sin(ANGLE), Math.cos(ANGLE), 0), E = V(-Math.cos(ANGLE), Math.sin(ANGLE), 0), G = V(0, PALM, THICK), P = (u, w, r) => G.clone().addScaledVector(A, u).addScaledVector(E, r * Math.sin(w)).add(V(0, 0, -r * Math.cos(w)));
    a.push([ball(14, 10), c, at(0.0, 0.21, -0.045, 0.145, 0.175, 0.066)], [ball(12, 9), c, at(0.075, 0.13, -0.004, 0.07, 0.1, 0.062, 0, 0, -0.5)]); // back of the hand, and the thumb's own muscle
    [[-0.125, 0.035], [-0.045, 0.040], [0.038, 0.041], [0.122, 0.039]].forEach(([u, r], i) => { const R = 0.075 + r * 0.82, n = 7; a.push([ball(9, 7), c, at(...P(u, 0.62, R).toArray(), r * 1.12)]); let p = P(u, 0.62, R); for (let k = 1; k <= n; k++) { const q = P(u + 0.006 * k, 0.62 + (3.55 - 0.62) * k / n, R); seg(p, q, r * (1 - 0.02 * (k - 1)), r * (1 - 0.02 * k)); p = q; } }); // little finger to first finger, round the handle
    seg(V(0.105, 0.13, 0.015), P(0.115, -1.05, 0.118), 0.047, 0.043); seg(P(0.115, -1.05, 0.118), P(0.150, -2.05, 0.116), 0.043, 0.036); seg(P(0.150, -2.05, 0.116), P(0.150, -2.75, 0.118), 0.036, 0.032); // the thumb closes over from the other side
  } else {
    a.push([ball(14, 10), c, at(0, 0.20, -0.012, 0.118, 0.155, 0.055)], [ball(10, 8), c, at(0.068, 0.13, 0.008, 0.055, 0.09, 0.048, 0, 0, -0.45)]);
    [[-0.084, 0.285, 0.13], [-0.030, 0.315, 0.165], [0.026, 0.32, 0.175], [0.080, 0.305, 0.155]].forEach(([x, y, l], i) => { const r = i ? 0.031 : 0.027, j = V(x * 1.02, y + l * 0.5, 0.012), k = V(x * 1.03, y + l * 0.86, 0.055), t = V(x * 1.03, y + l * 1.05, 0.105); seg(V(x, y - 0.03, -0.006), j, r); seg(j, k, r, r * 0.95); seg(k, t, r * 0.95, r * 0.85); });
    seg(V(0.085, 0.11, 0.01), V(0.150, 0.205, 0.045), 0.040, 0.034); seg(V(0.150, 0.205, 0.045), V(0.168, 0.29, 0.075), 0.034, 0.029);
  }
  const g = merge(a); if (left) { const { position: p, normal: n } = g.attributes, ix = g.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } return g;
}

/* ---------- soft clothes: rings of vertices swept along a path */
class Cloth {
  constructor(rings, SEG = 14, solid = null) { // rings: total count per tube, e.g. [18, 14, 14, 16, 16]. solid: pieces to carry in the same mesh
    this.seg = SEG; this.tubes = []; let n = 0; const ix = []; for (const r of rings) { this.tubes.push(n); for (let i = 0; i < r - 1; i++) for (let j = 0; j < SEG; j++) { const a = n + i * SEG + j, b = n + i * SEG + (j + 1) % SEG, c = a + SEG, d = b + SEG; ix.push(a, b, c, b, d, c); } n += r * SEG; } this.end = n; if (solid) { for (const i of solid.ix) ix.push(i + n); n += solid.n; }
    this.g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const b = new THREE.BufferAttribute(new Float32Array(n * 3), 3); if (k !== 'color') b.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, b); } this.g.setIndex(ix); this.p = this.g.attributes.position.array; this.n = this.g.attributes.normal.array; this.c = this.g.attributes.color.array;
  }
  // x and z are the ring's across and front directions, a and b its half sizes, q how square it is
  ring(tube, i, c, x, z, a, b, q = 1, tilt = 0, t = null) { const SEG = this.seg; let o = (this.tubes[tube] + i * SEG) * 3; for (let j = 0; j < SEG; j++) { const w = j / SEG * Math.PI * 2; let cs = Math.cos(w), sn = Math.sin(w); if (q !== 1) { cs = Math.sign(cs) * Math.abs(cs) ** q; sn = Math.sign(sn) * Math.abs(sn) ** q; } let nx = 0, ny = 0, nz = 0; const ca = cs * a, sb = sn * b; this.p[o] = c.x + x.x * ca + z.x * sb; this.p[o + 1] = c.y + x.y * ca + z.y * sb; this.p[o + 2] = c.z + x.z * ca + z.z * sb; const na = cs / a, nb = sn / b, l = Math.hypot(na, nb) || 1; nx = (x.x * na + z.x * nb) / l; ny = (x.y * na + z.y * nb) / l; nz = (x.z * na + z.z * nb) / l; if (t) { nx += t.x * tilt; ny += t.y * tilt; nz += t.z * tilt; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m; } this.n[o] = nx; this.n[o + 1] = ny; this.n[o + 2] = nz; o += 3; } }
  paint(tube, i, f) { const SEG = this.seg; let o = (this.tubes[tube] + i * SEG) * 3; for (let j = 0; j < SEG; j++) { const k = f(j / SEG * Math.PI * 2); this.c[o++] = k[0]; this.c[o++] = k[1]; this.c[o++] = k[2]; } }
}
// limb stations: distance along (0 to 1 is the first bone, 1 to 2 the second) and radius
const ARM = [[-0.2, 0.06], [-0.13, 0.15], [-0.02, 0.212], [0.12, 0.232], [0.26, 0.228], [0.44, 0.215], [0.64, 0.205], [0.84, 0.197], [1.0, 0.195], [1.16, 0.19], [1.36, 0.178], [1.58, 0.154], [1.78, 0.126], [1.86, 0.123], [1.9, 0.120], [1.905, 0.09]];
const LEG = [[-0.06, 0.30], [0.08, 0.355], [0.26, 0.345], [0.46, 0.312], [0.66, 0.272], [0.84, 0.242], [1.0, 0.232], [1.14, 0.222], [1.32, 0.222], [1.52, 0.204], [1.72, 0.176], [1.84, 0.166], [1.93, 0.178], [1.99, 0.178], [2.0, 0.1]];
// the wrist, from inside the sleeve to inside the palm: distance past the joint, half width across, half depth, and how far it lies toward the back of the hand
const WRIST = [[-0.20, 0.100, 0.092, 0], [-0.13, 0.100, 0.088, 0], [-0.08, 0.099, 0.084, 0.002], [-0.04, 0.099, 0.081, 0.005], [0, 0.100, 0.079, 0.008], [0.04, 0.103, 0.077, 0.012], [0.08, 0.108, 0.074, 0.018], [0.12, 0.110, 0.068, 0.024], [0.17, 0.095, 0.052, 0.028]], TURN = 0.115;
// height above the hips, half width, half depth, how much it belongs to the shoulders
const TORSO = [[-0.42, 0.40, 0.33, 0], [-0.415, 0.505, 0.405, 0], [-0.33, 0.535, 0.43, 0], [-0.2, 0.53, 0.425, 0.02], [-0.06, 0.515, 0.41, 0.06], [0.08, 0.505, 0.40, 0.14], [0.22, 0.50, 0.395, 0.26], [0.36, 0.505, 0.40, 0.4], [0.5, 0.52, 0.41, 0.55], [0.64, 0.54, 0.42, 0.7], [0.78, 0.56, 0.425, 0.84], [0.92, 0.575, 0.42, 0.94], [1.05, 0.60, 0.40, 1], [1.16, 0.615, 0.365, 1], [1.26, 0.59, 0.315, 1], [1.34, 0.49, 0.27, 1], [1.41, 0.33, 0.24, 1], [1.45, 0.235, 0.225, 1], [1.52, 0.215, 0.215, 1], [1.565, 0.205, 0.205, 1], [1.56, 0.15, 0.15, 1]];

// the same figure for someone far away: fewer rings, simple solid pieces, all in one mesh
const thin = (S, ...i) => i.map(k => S[k]), FAR = { torso: thin(TORSO, 1, 2, 5, 8, 11, 13, 15, 17, 19), arm: thin(ARM, 1, 3, 6, 8, 11, 13, 15), leg: thin(LEG, 1, 3, 6, 9, 11, 13, 14), seg: 8 }, FULL = { torso: TORSO, arm: ARM, leg: LEG, seg: 14 };
const GEO = new WeakMap(), once = (kit, k, f) => { let g = GEO.get(kit); if (!g) GEO.set(kit, g = {}); return g[k] ||= f(); }; // players in the same kit share their solid pieces
function farPieces(k) { // in the order head, shoe, shoe, paddle hand, free hand, paddle
  const b = (c, ...m) => [ball(8, 6), c, at(...m)], shoe = merge([b(k.shoe, 0, -0.14, 0.17, 0.175, 0.15, 0.44)]);
  const head = merge([b(k.skin, 0, 0.45, 0.04, 0.285, 0.40, 0.31), b(k.hair, 0, 0.42, -0.09, 0.283, 0.27, 0.26), [new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI * 0.53), k.hat === 'band' ? k.hair : k.cap, at(0, 0.60, -0.02, 0.325, 0.36, 0.36, -0.1)], [new THREE.CylinderGeometry(1, 1, 1, 9, 1, true), k.hat === 'band' ? k.cap : k.trim, at(0, 0.655, -0.012, 0.335, 0.12, 0.375, -0.1)], ...(k.long ? [b(k.hair, 0, 0.27, -0.37, 0.09, 0.24, 0.09, 0.35)] : []), ...(k.pom ? [b(k.trim, 0, 1.0, -0.055, 0.105)] : [])]);
  const hand = (c) => merge([[ball(6, 4), c, at(0, 0.19, 0.02, 0.13, 0.20, 0.10)]]), pad = merge([[new THREE.CylinderGeometry(0.43, 0.43, 0.08, 10).rotateX(Math.PI / 2), k.paddle, at(0, 1.1, 0, 1, 1.18, 1)], [new THREE.BoxGeometry(0.1, 0.62, 0.08), k.grip || '#e9e6dd', at(0, 0.4, 0)]]);
  return [head, shoe, shoe, hand(k.gloveR || k.skin), hand(k.glove), pad];
}

const [a0, a1, a2, a3, a4, a5, a6, a7, a8, a9] = Array.from({ length: 10 }, () => V());
export class Figure {
  constructor(kit, scale = 1, far = false) {
    const L = this.L = far ? FAR : FULL; this.s = scale; this.kit = kit; this.root = new THREE.Group(); const m = mat(), mesh = (g) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; this.root.add(q); return q; };
    const T = L.torso.length, A = L.arm.length, G = L.leg.length, P = far ? once(kit, 'far', () => farPieces(kit)) : null;
    if (far) { const ix = []; let n = 0; for (const g of P) { for (const i of g.index.array) ix.push(i + n); n += g.attributes.position.count; } this.cloth = new Cloth([T, A, A, G, G], L.seg, { ix, n }); } else this.cloth = new Cloth([T, A, A, G, G, WRIST.length, WRIST.length], L.seg);
    const piece = (k, f) => far ? new THREE.Object3D() : mesh(once(kit, k, f)), shoe = () => piece('shoe', () => shoeGeo(kit));
    this.body = mesh(this.cloth.g); this.head = piece('head', () => headGeo(kit)); this.head.scale.setScalar(scale * 1.06); this.shoes = [shoe(), shoe()]; this.far = far; this.handR = piece('gripR', () => handGeo(kit.gloveR || kit.skin, true, false)); this.handL = piece('openL', () => handGeo(kit.glove, false, true)); /* the paddle hand and the free one: which is right and which is left comes with the pose */ this.pad = piece('pad', () => merge(paddleParts(kit.paddle, kit.grip))); this.paint();
    if (far) { this.solid = [this.head, ...this.shoes, this.handR, this.handL, this.pad].map((o, i) => [o, P[i]]); let c = this.cloth.end * 3; for (const g of P) { this.cloth.c.set(g.attributes.color.array, c); c += g.attributes.color.array.length; } }
  }
  paint() {
    const k = this.kit, C = this.cloth, main = col(k.top), two = col(k.sleeve), tr = col(k.trim), leg = col(k.legs), st = col(k.stripe), hem = main.map(v => v * 0.62);
    const { torso: TORSO, arm: ARM, leg: LEG } = this.L; TORSO.forEach(([y], i) => C.paint(0, i, () => { if (y > 1.43) return tr; if (y < -0.3) return hem; if (k.yoke && y > 1.0) return tr; return main; }));
    for (const t of [1, 2]) ARM.forEach(([u], i) => C.paint(t, i, (w) => u > 1.82 ? tr : k.vest ? two : u < 0.36 && k.yoke ? tr : two));
    for (const t of [3, 4]) LEG.forEach(([u], i) => C.paint(t, i, (w) => { const side = t === 3 ? Math.cos(w) : -Math.cos(w); return side < -0.93 && u < 1.86 ? st : leg; }));
    if (!this.far) [k.gloveR || k.skin, k.glove].forEach((c, n) => { const skin = col(c); WRIST.forEach((_, i) => C.paint(5 + n, i, () => skin)); }); C.g.attributes.color.needsUpdate = true;
  }
  limb(tube, S, A, B, E, bend, puff) { // A root, B joint, E end; bend is the hinge axis
    const u1 = a0.subVectors(B, A), u2 = a1.subVectors(E, B), L1 = u1.length(), L2 = u2.length(); u1.divideScalar(L1); u2.divideScalar(L2); const c = a2, d = a3, z = a4, r = 0.2;
    S.forEach(([u, rad], i) => {
      if (u < 1 - r) { c.copy(A).addScaledVector(u1, u * L1); d.copy(u1); } else if (u > 1 + r) { c.copy(B).addScaledVector(u2, (u - 1) * L2); d.copy(u2); }
      else { const k = (u - 1 + r) / (2 * r), p0 = a5.copy(B).addScaledVector(u1, -r * L1), p2 = a6.copy(B).addScaledVector(u2, r * L2); c.set(0, 0, 0).addScaledVector(p0, (1 - k) ** 2).addScaledVector(B, 2 * k * (1 - k)).addScaledVector(p2, k * k); d.copy(u1).lerp(u2, k).normalize(); }
      z.crossVectors(bend, d).normalize(); const x = a7.crossVectors(d, z).normalize(); const next = S[Math.min(i + 1, S.length - 1)], prev = S[Math.max(i - 1, 0)], sl = clampN((prev[1] - next[1]) / Math.max(0.08, (next[0] - prev[0]))); const q = rad * this.s * (this.kit.vest && tube < 3 && u < 0.45 ? 0.84 : 1) * (1 + puff * Math.sin(u * 9)); this.cloth.ring(tube, i, c, x, z, q, q * 1.04, 1, sl, d);
    });
  }
  // the skin over a wrist: a smooth curve from the forearm's line, f, into the hand's, h. x runs across the hand toward the thumb
  wrist(tube, W, f, h, x) {
    const s = this.s, c = a0, d = a1, X = a2, z = a3; WRIST.forEach(([u, a, b, back], i) => {
      if (u <= -TURN) { c.copy(W).addScaledVector(f, u * s); d.copy(f); } else if (u >= TURN) { c.copy(W).addScaledVector(h, u * s); d.copy(h); }
      else { const k = (u + TURN) / (2 * TURN); c.copy(W).addScaledVector(f, -TURN * s * (1 - k) ** 2).addScaledVector(h, TURN * s * k * k); d.copy(f).lerp(h, k).normalize(); }
      X.copy(x).addScaledVector(d, -x.dot(d)).normalize(); z.crossVectors(d, X); c.addScaledVector(z, back * s); this.cloth.ring(tube, i, c, z, X, b * s, a * s, 1, 0, d);
    });
  }
  // two bones from A towards T, hinged so the joint swings out toward pole
  reach(A, T, L1, L2, pole, B, E) { const d = a8.subVectors(T, A); let D = d.length(); const M = (L1 + L2) * 0.997; d.divideScalar(D || 1); if (D > M) D = M; D = Math.max(D, Math.abs(L1 - L2) + 0.12); E.copy(A).addScaledVector(d, D); const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), p = a9.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); B.copy(A).addScaledVector(d, x).addScaledVector(p, h); return p; }
  pose(a, o = 0) {
    const s = this.s, g = (k) => a[o + k], v = (k) => V(g(k), g(k + 1), g(k + 2)), up = V(0, 1, 0), pel = v(I.pel), hy = g(I.hip), cy = g(I.chest), held = g(I.side) !== 0, side = g(I.side) < 0 ? -1 : 1; if (!held) this.stand(a, o);
    const fH = V(Math.sin(hy), 0, Math.cos(hy)), rH = V(-Math.cos(hy), 0, Math.sin(hy)), fC = V(Math.sin(cy), 0, Math.cos(cy)), T = shoulders(pel.x, pel.y, pel.z, g(I.lean), g(I.lean + 1), cy, g(I.tip), s, side, this.T ||= {}), sp = V(...T.up);
    // torso
    const cR = V(), cF = V(), c = V(), rollR = V(...T.X).multiplyScalar(side), TORSO = this.L.torso; TORSO.forEach(([y, w, d, k], i) => { const t = Math.max(0, Math.min(1, y / SPINE)); cR.copy(rH).lerp(rollR, k); const l = cR.length(); cR.divideScalar(l || 1); cF.crossVectors(cR, sp).negate().normalize(); if (cF.dot(fH) + cF.dot(fC) < 0) cF.negate(); c.copy(pel).addScaledVector(sp, y * s).addScaledVector(fH, Math.sin(t * Math.PI) * 0.02); const pf = this.kit.puffer && y > -0.3 && y < 1.3 ? 1 + (i % 2 ? 0.035 : -0.02) : 1, prev = TORSO[Math.max(0, i - 1)], next = TORSO[Math.min(TORSO.length - 1, i + 1)], sl = clampN((prev[1] - next[1]) / Math.max(0.1, next[0] - prev[0])); this.cloth.ring(0, i, c, cR, cF, w * s * pf, d * s * pf, 0.86, sl, sp); });
    // arms: joint angles in, places out. The paddle goes where the hand holds it
    for (const e of [1, -1]) {
      const q = e > 0 ? _q1 : _q2; for (let j = 0; j < 8; j++) q[j] = g((e > 0 ? I.arm : I.free) + j); place(q, s, _o); const S = V(...toWorld(T, _o, F.S, e)), E = V(...toWorld(T, _o, F.E, e)), W = V(...toWorld(T, _o, F.W, e)); this.limb(e > 0 ? 1 : 2, this.L.arm, S, E, W, V(...heading(T, _o, F.pin, e)), 0.02);
      const m = e > 0 ? this.handR : this.handL, right = side * e > 0, h = V(...heading(T, _o, F.h, e)), n = V(...heading(T, _o, F.n, e)); m.position.copy(W); basis(m, V().crossVectors(h, n), h, n); if (!this.far) this.wrist(e > 0 ? 5 : 6, W, V().subVectors(W, E).normalize(), h, V().crossVectors(h, n)); m.scale.setScalar(s); if (!this.far) { const fist = e > 0 ? held : g(I.both) > 0.5, k = (fist ? 'grip' : 'open') + (right ? 'R' : 'L') + (e > 0 ? '' : 'f'); m.geometry = once(this.kit, k, () => handGeo(e > 0 ? this.kit.gloveR || this.kit.skin : this.kit.glove, fist, !right)); }
      if (e > 0) { const ax = V(...heading(T, _o, F.a)), f = V(...heading(T, _o, F.f)); this.pad.position.set(...toWorld(T, _o, F.P)).addScaledVector(ax, -1.1); basis(this.pad, V().crossVectors(ax, f), ax, f); this.pad.scale.setScalar(1); }
    }
    const B = V(), E = V(), pole = V(); let bend;
    // legs
    for (const [j, e, tube] of [[I.footL, -1, 3], [I.footR, 1, 4]]) {
      const yaw = g(j + 3), pitch = g(j + 4), f = V(Math.sin(yaw), 0, Math.cos(yaw)), hipJ = pel.clone().addScaledVector(rH, e * 0.245 * s).addScaledVector(up, -0.08 * s), ank = V(g(j), g(j + 1) + (ANKLE + Math.max(0, pitch) * 0.33) * s, g(j + 2)).addScaledVector(f, (-0.1 + Math.max(0, pitch) * 0.05) * s);
      pole.copy(f).multiplyScalar(0.75).addScaledVector(fH, 0.45).addScaledVector(rH, e * 0.12); const q = this.reach(hipJ, ank, THIGH * s, SHIN * s, pole, B, E).clone(); bend = V().crossVectors(V().subVectors(E, hipJ), q).normalize(); this.limb(tube, this.L.leg, hipJ, B, E, bend, 0.012);
      const sh = this.shoes[e < 0 ? 0 : 1], pull = E.distanceTo(ank), pt = Math.min(1.1, pitch + pull * 1.6); sh.position.copy(E); sh.rotation.set(pt, yaw, 0, 'YXZ'); sh.scale.setScalar(s);
    }
    // head
    const hd = g(I.headY), hp = g(I.headP); this.head.position.copy(pel).addScaledVector(sp, 1.45 * s); this.head.rotation.set(-hp * 0.75, hd, 0, 'YXZ');
    if (this.solid) this.carry();
    this.cloth.g.attributes.position.needsUpdate = this.cloth.g.attributes.normal.needsUpdate = true;
  }
  // far away the solid pieces ride in the clothes' mesh, so a player is one draw
  carry() { const { p, n, end } = this.cloth; let o = end * 3; for (const [q, g] of this.solid) { q.updateMatrix(); const e = q.matrix.elements, P = g.attributes.position.array, N = g.attributes.normal.array, k = 1 / q.scale.x; for (let i = 0; i < P.length; i += 3, o += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i], b = N[i + 1], c = N[i + 2]; for (let j = 0; j < 3; j++) { p[o + j] = e[j] * x + e[j + 4] * y + e[j + 8] * z + e[j + 12]; n[o + j] = (e[j] * a + e[j + 4] * b + e[j + 8] * c) * k; } } } }
  // someone who isn't playing: both hands open, wherever the pose wants them
  stand(a, o) {
    const s = this.s, g = (k) => a[o + k], T = shoulders(g(I.pel), g(I.pel + 1), g(I.pel + 2), g(I.lean), g(I.lean + 1), g(I.chest), 0, s, 1, {}), put = (at, p, e) => { const h = toBody(T, p, e); a.set(follow(new Float64Array(8), s, h, turnIn(T, [0, -0.8, 0], e).map((v, j) => v + [-0.7, 0, -0.3][j]), 0.5, { first: true }), o + at); };
    put(I.free, [g(I.off), g(I.off + 1), g(I.off + 2)], -1); put(I.arm, [0, 1, 2].map(j => g(I.pad + j) - g(I.ax + j) * REACH), 1);
  }
  dispose() { this.root.traverse(o => o.geometry?.dispose()); }
}
const _q1 = new Float64Array(8), _q2 = new Float64Array(8), _o = new Float64Array(F.N);
const clampN = (v) => Math.min(0.9, Math.max(-0.9, v)), _B = new THREE.Matrix4();
function basis(o, x, y, z) { if (!z) z = V().crossVectors(x, y).normalize(); x = V().crossVectors(y, z).normalize(); _B.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(_B); }
