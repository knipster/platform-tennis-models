// A player: one skinned mesh over a skeleton that follows the same poses as the figures in figure.js (see motion.js), so every swing,
// point and test works on it unchanged. What it looks like comes from looks.js, and its shape is made in body/.
import * as THREE from 'three';
import { lit } from '../kit.js';
import { I } from './motion.js';
import { F, REACH, PALM, THICK, ANGLE, place, shoulders, toWorld, heading, toBody, turnIn, follow } from './arm.js';
import { REST, HANDREST } from './body/build.js';
import { pack } from './body/pack.js';
import { J, AT, JOINTS } from './body/person.js';
import { HEAD, LID } from './body/head.js';
import { fingerBones } from './body/wear.js';
import { triangles } from '../../lib/earcut.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), vec = (a) => V(...a), THIGH = 1.46, SHIN = 1.44, ANKLE = 0.3;

/* ---------- one material for everybody. aSurf: rough, sheen, weave (kind + strength) and shade. aCloth: place on the cloth, in feet */
const MATS = []; export const material = (smiles = false) => MATS[+smiles] ||= (() => { // those who smile have a face that moves, which takes a shader of its own
  const extra = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; attribute vec2 aCloth; varying vec4 vSurf; varying vec2 vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf; vCloth = aCloth;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vSurf; varying vec2 vCloth;
      float weave(vec2 p, float kind){ return kind > 1.5 ? .5 + .5 * sin(p.x * 260.) : .5 + .25 * sin(p.x * 420. + 1.6 * sin(p.y * 210.)) + .25 * sin(p.y * 420.); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.x, .06, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float kind = floor(vSurf.z + .001), amt = vSurf.z - kind; float px = max(fwidth(vCloth.x), fwidth(vCloth.y)) * (kind > 1.5 ? 260. : 420.);
        if(kind > .5 && px < 2.6){ float h = weave(vCloth, kind) * amt * smoothstep(2.6, .7, px) * .0042; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec3 a = cross(dy, normal), b = cross(normal, dx); float det = dot(dx, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); normal = normalize(abs(det) * normal + g); } }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= vSurf.w * vSurf.w; reflectedLight.directDiffuse *= mix(1., vSurf.w, .6); reflectedLight.directSpecular *= vSurf.w; reflectedLight.indirectSpecular *= vSurf.w;
      { float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * rim * vSurf.y * 1.6; reflectedLight.directDiffuse += reflectedLight.directDiffuse * rim * vSurf.y; }`);
  }; extra.key = 'player';
  return lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), extra);
})();

/* ---------- meshes, one for each look and level of detail. 0 far, 1 near, 2 close up */
const MADE = new Map();
const keyOf = (look, q) => q + JSON.stringify(look);
function wrap(r) {
  const g = new THREE.BufferGeometry(), at = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); at('position', r.p, 3); at('normal', r.nn, 4, true); at('color', r.c, 3, true); at('aSurf', r.s, 4); at('aCloth', r.t, 2); at('skinIndex', r.si, 4); at('skinWeight', r.sw, 4, true); g.setIndex(new THREE.BufferAttribute(r.ix, 1)); g.boundingSphere = new THREE.Sphere(V(0, 3, 0), 6);
  if (r.calmP) { g.morphAttributes.position = [new THREE.BufferAttribute(r.calmP, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(r.calmN, 3)]; g.morphTargetsRelative = true; } return g;
}
// used counts who is wearing it, and one more for a shape that crew.js had made and keeps
export function geometryOf(look, q) { const key = keyOf(look, q); let e = MADE.get(key); if (e) { e.used++; return e; } e = { g: wrap(pack(look, q, triangles)), key, look, q, used: 1 }; MADE.set(key, e); return e; }
export const holds = (look, q) => MADE.has(keyOf(look, q));
export function adopt(look, q, r) { const key = keyOf(look, q); if (!MADE.has(key)) MADE.set(key, { g: wrap(r), key, look, q, used: 1, kept: true }); }
export function drop(which) { for (const e of [...MADE.values()]) if (e.kept && which(e.look, e.q)) { e.kept = false; letGo(e); } }
const letGo = (e) => { if (--e.used <= 0) { e.g.dispose(); MADE.delete(e.key); } };

/* ---------- a skeleton whose matrices are written straight in */
class Bones extends THREE.Skeleton { constructor() { super([], []); this.bones = Array.from({ length: JOINTS }, () => null); this.boneMatrices = new Float32Array(JOINTS * 16); } update() { if (this.boneTexture && this.fresh) { this.boneTexture.needsUpdate = true; this.fresh = false; } } dispose() { this.boneTexture?.dispose(); this.boneTexture = null; } }

// nobody, drawn like the players: a speck for each kind of face, so that the graphics card has what it needs for them before one is seen (see warm in view.js)
export const nobody = (cast) => [false, true].map(smiles => { const r = { p: new Float32Array(9), nn: new Int8Array(12), c: new Uint8Array(9), s: new Float32Array(12), t: new Float32Array(6), si: new Uint8Array(12), sw: new Uint8Array(12), ix: new Uint16Array([0, 1, 2]) }; if (smiles) { r.calmP = new Float32Array(9); r.calmN = new Float32Array(9); } const m = new THREE.SkinnedMesh(wrap(r), material(smiles)); m.bindMode = 'detached'; m.bind(new Bones(), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; return m; });

/* ---------- hands: how far each finger joint is bent, worked out from the handle's own size */
const FB = fingerBones(), RAD = Math.PI / 180;
const OPEN = [[14, 20, 14], [16, 22, 16], [19, 24, 17], [23, 26, 18], [4, 14, 12]], SPREAD = [[4, 9, 6], [4, 10, 7], [6, 12, 8], [9, 15, 9], [-8, 6, 6]];
const GRIP = (() => { // each finger closes until it lies on the handle, and the thumb comes over from the other side to meet them
  const A = V(Math.sin(ANGLE), Math.cos(ANGLE), 0), G = V(0, PALM, THICK), O = V(Math.cos(ANGLE), -Math.sin(ANGLE), 0), off = (p) => { const d = V().subVectors(p, G); return d.addScaledVector(A, -d.dot(A)).length(); };
  const out = FB.slice(0, 4).map(({ p, axis }) => { const ax = vec(axis), P = p.map(vec), r = 0.090, out = []; let turned = 0, o = P[0].clone(); for (let j = 0; j < 3; j++) { const L = P[j + 1].distanceTo(P[j]), dir = V().subVectors(P[j + 1], P[j]).normalize(); let best = 0, e = 1e9; for (let a = 20; a <= 112; a += 1) { const d = dir.clone().applyAxisAngle(ax, turned + a * RAD), end = o.clone().addScaledVector(d, L), mid = o.clone().addScaledVector(d, L * 0.55), m = off(end), k = off(mid), c = Math.abs(m - r) + 3 * Math.max(0, r - 0.006 - k) + 2 * Math.max(0, r - 0.004 - m) - 0.0004 * a; if (c < e) { e = c; best = a; } } out.push(best); turned += best * RAD; o.addScaledVector(dir.clone().applyAxisAngle(ax, turned), L); } return out; });
  const { p, axis } = FB[4], ax = vec(axis), P = p.map(vec), spot = (t, a) => G.clone().addScaledVector(A, t).addScaledVector(O, 0.100 * Math.cos(a)).add(V(0, 0, 0.100 * Math.sin(a))), want = [spot(0.075, -0.10), spot(0.105, 0.75), spot(0.115, 1.45)], d0 = V().subVectors(P[1], P[0]).normalize(), up = V().crossVectors(d0, ax); let best = null, e = 1e9;
  for (let s = -50; s <= 50; s += 5) for (let a = -40; a <= 60; a += 5) for (let b = -10; b <= 80; b += 6) for (let c = -10; c <= 80; c += 9) { let o = P[0].clone(), t = a, cost = 0; [b, c, 0].forEach((n, j) => { const d = d0.clone().applyAxisAngle(ax, t * RAD).applyAxisAngle(up, s * RAD); o.addScaledVector(d, P[j + 1].distanceTo(P[j])); cost += o.distanceToSquared(want[j]) + 40 * Math.max(0, 0.088 - off(o)) ** 2; t += n; }); if (cost < e) { e = cost; best = [a, b, c, s]; } }
  out.push(best); return out;
})();
const HB = new THREE.Matrix4().makeBasis(vec(HANDREST.r), vec(HANDREST.h), vec(HANDREST.n)).setPosition(vec(HANDREST.at)), HBi = HB.clone().invert(), FLIP = new THREE.Matrix4().makeScale(-1, 1, 1), about = (o, ax, a) => new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).multiply(new THREE.Matrix4().makeRotationAxis(ax, a)).multiply(new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z)), SHAPES = new Map();
// the fifteen finger joints of a hand, next to the hand itself, in the player's resting space. bend: degrees for each
function fingers(name, bend, left) { const k = name + left; if (SHAPES.has(k)) return SHAPES.get(k); const o = FB.map(({ p, axis }, f) => { let m = new THREE.Matrix4(); return [0, 1, 2].map(j => { if (!j && bend[f][3]) m.multiply(about(vec(p[0]), V().crossVectors(V().subVectors(vec(p[1]), vec(p[0])).normalize(), vec(axis)), bend[f][3] * RAD)); m = m.clone().multiply(about(vec(p[j]), vec(axis), bend[f][j] * RAD)); let w = HB.clone().multiply(m).multiply(HBi); if (!left) w = FLIP.clone().multiply(w).multiply(FLIP); return w; }); }).flat(); SHAPES.set(k, o); return o; }

/* ---------- resting directions */
const R0 = place(REST, 1, new Float64Array(F.N)), tri3 = (a, b) => [a, b, V().crossVectors(a, b)];
function triads(o, q) { // the arm's own axes at each joint, in the arm's frame: along it, the hinge, and the third
  const g = (i) => V(o[i], o[i + 1], o[i + 2]), u = g(F.up), X = g(F.pin), f = g(F.fore), Z = V().crossVectors(u, X), x0 = X.clone().multiplyScalar(Math.cos(q[2])).addScaledVector(Z, Math.sin(q[2])), xh = X.clone().multiplyScalar(Math.cos(q[2] / 2)).addScaledVector(Z, Math.sin(q[2] / 2)), t = V().crossVectors(f, X), n = (a) => X.clone().multiplyScalar(-Math.cos(a)).addScaledVector(t, Math.sin(a));
  return { swing: tri3(u, x0), half: tri3(u, xh), upper: tri3(u, X), fore: tri3(f, X), mid: tri3(f, n(q[4] / 2)), roll: tri3(f, n(q[4])), hand: tri3(g(F.h), g(F.n)) };
}
const RT = triads(R0, REST), NAMES = Object.keys(RT), pairs = {}; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; pairs[s] = {}; for (const n of NAMES) pairs[s][n] = new THREE.Matrix4().makeBasis(...RT[n].map(v => V(v.x * k, v.y, v.z))).transpose(); }
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = V(), v2 = V(), UP = V(0, 1, 0), S0 = vec(AT.S), E0 = vec(AT.E), W0 = vec(AT.W), restAt = (v, s) => V(s === 'L' ? v.x : -v.x, v.y, v.z);
const REAR = {}; for (const s of ['L', 'R']) REAR[s] = { S: restAt(S0, s), E: restAt(E0, s), W: restAt(W0, s), clav: restAt(vec(AT.clav), s), hip: restAt(vec(AT.hip), s), knee: restAt(vec(AT.knee), s), ankle: restAt(vec(AT.ankle), s), ball: restAt(vec(AT.ball), s) };
const REST_C = vec(AT.C), REST_P = vec(AT.pelvis), REST_SP = vec(AT.spine), REST_N = vec(AT.neck), REST_H = vec(AT.head), HINGE = new THREE.Matrix4().makeBasis(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)).transpose(), TAIL = [V(0, HEAD[1] + 0.11, HEAD[2] - 0.42), V(0, HEAD[1] - 0.10, HEAD[2] - 0.45), V(0, HEAD[1] - 0.32, HEAD[2] - 0.43)];

export const SKIRT = [0.38, 0.8, 0.5, 0.6]; // how much the thighs tip it, a trailing leg pushes it, how short the back may be drawn, and how far in it comes
const HEM = [V(0.24, 2.42, 0.44), V(-0.24, 2.42, 0.44), V(0, 3.12, -0.62), V(0, 2.42, -0.62)]; // the hem in front of each leg, then the back of the skirt, top and hem
const X1 = V(1, 0, 0), _o = new Float64Array(F.N), q1 = new Float64Array(8), q2 = new Float64Array(8);
export class Player {
  // look: one of looks.js. size: height over 5.8 feet, the look's own height when left out. detail: 0 far, 1 near, 2 close up (true and false work as figure.js's far)
  constructor(look, size = null, detail = 1) {
    this.look = look; this.s = size ?? (look.height || 5.8) / 5.8; this.detail = detail === true ? 0 : detail === false ? 1 : detail; this.kit = look; this.root = new THREE.Group(); this.bones = new Bones(); this.made = geometryOf(look, this.detail);
    // the joints are plain numbers and not objects, so three.js can't work out how far the mesh reaches: it is told
    const m = this.mesh = new THREE.SkinnedMesh(this.made.g, material(!!this.made.g.morphAttributes.position)); m.bindMode = 'detached'; m.boundingSphere = new THREE.Sphere(V(0, 3 * this.s, 0), 7); m.computeBoundingSphere = m.computeBoundingBox = () => {}; m.bind(this.bones, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.raycast = (ray, hits) => this.hit(ray, hits); this.root.add(m); this.head = new THREE.Object3D(); this.handR = new THREE.Object3D(); this.handL = new THREE.Object3D(); this.pad = new THREE.Object3D(); this.root.add(this.head, this.handR, this.handL, this.pad);
    this.ease = { v: 0, t: -1 }; this.sway = { v: V(), a: V(), t: -1 }; this.q = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head']) this.q[n] = Q(); this.c = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head']) this.c[n] = V();
  }
  // another look, and if need be another level of detail
  set(look, detail = this.detail) { this.detail = detail; const e = geometryOf(look, detail), was = this.made; this.made = e; this.mesh.geometry = e.g; this.mesh.material = material(!!e.g.morphAttributes.position); this.mesh.updateMorphTargets(); if (!e.g.morphAttributes.position) this.mesh.morphTargetInfluences = undefined; this.look = this.kit = look; this.s = (look.height || 5.8) / 5.8; letGo(was); }
  // a tap or a line of sight meets a plain box round the body, since the mesh's own joints are not three.js's
  hit(ray, hits) { const c = this.c.pelvis.clone().setY(3 * this.s).applyMatrix4(this.root.matrixWorld), p = ray.ray.intersectBox(new THREE.Box3().setFromCenterAndSize(c, V(1.5, 6, 1.5).multiplyScalar(this.s)), V()), d = p ? p.distanceTo(ray.ray.origin) : -1; if (p && d >= ray.near && d <= ray.far) hits.push({ distance: d, point: p, object: this.mesh }); }
  // joint j takes what rested at b to c, turned by q
  put(j, q, b, c, stretch = 1) { const s = this.s, M = m1.makeRotationFromQuaternion(q), e = M.elements, a = this.bones.boneMatrices, o = j * 16; for (let k = 0; k < 12; k++) a[o + k] = k % 4 === 3 ? 0 : e[k] * s * stretch; v1.copy(b).applyQuaternion(q).multiplyScalar(s * stretch); a[o + 12] = c.x - v1.x; a[o + 13] = c.y - v1.y; a[o + 14] = c.z - v1.z; a[o + 15] = 1; }
  // where joint j now has a point that rested at p
  at(j, p, out = V()) { const a = this.bones.boneMatrices, o = j * 16; return out.set(a[o] * p.x + a[o + 4] * p.y + a[o + 8] * p.z + a[o + 12], a[o + 1] * p.x + a[o + 5] * p.y + a[o + 9] * p.z + a[o + 13], a[o + 2] * p.x + a[o + 6] * p.y + a[o + 10] * p.z + a[o + 14]); }
  // given: the arms are in the pose already, though no paddle is held (see stand.js)
  pose(a, o = 0, now = performance.now() / 1000, given = false) {
    const s = this.s, g = (k) => a[o + k], pel = V(g(I.pel), g(I.pel + 1), g(I.pel + 2)), hy = g(I.hip), cy = g(I.chest), held = g(I.side) !== 0, side = g(I.side) < 0 ? -1 : 1, q = this.q, C = this.c; if (!held && !given) this.stand(a, o);
    const T = shoulders(pel.x, pel.y, pel.z, g(I.lean), g(I.lean + 1), cy, g(I.tip), s, side, this.T ||= {}), sp = V(...T.up), fH = V(Math.sin(hy), 0, Math.cos(hy)), rH = V(-Math.cos(hy), 0, Math.sin(hy));
    // trunk: the pelvis goes part of the way with the lean, the chest all of it, and the small of the back in between
    { const up = UP.clone().lerp(sp, 0.55).normalize(), f = fH.clone().addScaledVector(up, -fH.dot(up)).normalize(); q.pelvis.setFromRotationMatrix(m2.makeBasis(V().crossVectors(up, f), up, f)); C.pelvis.copy(pel); }
    { const X = V(...T.X).multiplyScalar(-side), U = V(...T.U), Z = V(...T.Z); q.chest.setFromRotationMatrix(m2.makeBasis(X, U, Z)); C.chest.set(...T.C); }
    const breath = 1 + 0.006 * Math.sin(now * 1.9 + (this.made.g.id % 7)); this.put(J.pelvis, q.pelvis, REST_P, C.pelvis); this.put(J.chest, q.chest, REST_C, C.chest, breath); q.spine.copy(q.pelvis).slerp(q.chest, 0.5); C.spine.copy(this.at(J.pelvis, REST_SP)).lerp(this.at(J.chest, REST_SP, v2), 0.5); this.put(J.spine, q.spine, REST_SP, C.spine);
    // head and neck
    q.head.setFromEuler(new THREE.Euler(-g(I.headP) * 0.75, g(I.headY), 0, 'YXZ')); q.neck.copy(q.chest).slerp(q.head, 0.45); { const low = clamp((3.05 - pel.y / s) / 0.33, 0, 1.25), up = clamp(g(I.headP) / 0.5, 0, 1); q.neck.multiply(Q().setFromAxisAngle(X1, 0.30 * low * (1 - up))); } // knees bent, the head is carried forward over the toes, still level
    this.at(J.chest, REST_N, C.neck); this.put(J.neck, q.neck, REST_N, C.neck); this.at(J.neck, REST_H, C.head); this.put(J.head, q.head, REST_H, C.head); this.head.position.copy(C.head); this.head.quaternion.copy(q.head);
    { const b = this.bones.boneMatrices, h = J.head * 16, k = J.blink * 16, w = now * 0.31 + (this.made.g.id * 0.37) % 1, p = (w % 1) / 0.31, shut = p < 0.16 ? Math.sin(p / 0.16 * Math.PI) : 0, y = HEAD[1] + LID, ky = 0.02 + 0.98 * shut, kz = shut > 0.02 ? 1 : 0.985; for (let i = 0; i < 16; i++) b[k + i] = b[h + i]; for (let i = 0; i < 3; i++) { b[k + 4 + i] *= ky; b[k + 8 + i] *= kz; b[k + 12 + i] = b[h + 12 + i] + b[h + 4 + i] * y * (1 - ky) + b[h + 8 + i] * (HEAD[2] + 0.25) * (1 - kz); } }
    this.hair(now);
    // arms
    for (const e of [1, -1]) {
      const Qj = e > 0 ? q1 : q2; for (let j = 0; j < 8; j++) Qj[j] = g((e > 0 ? I.arm : I.free) + j); place(Qj, s, _o); const S = side * e > 0 ? 'R' : 'L', B = REAR[S], P = pairs[S], w = (i) => V(...toWorld(T, _o, i, e)), Sh = w(F.S), E = w(F.E), W = w(F.W), t3 = triads(_o, Qj), rot = {};
      for (const n of NAMES) { const [x, y, z] = t3[n].map(v => V(...turnedOut(T, v, e))); rot[n] = Q().setFromRotationMatrix(m2.makeBasis(x, y, z).multiply(P[n])); }
      const cr = Q().setFromUnitVectors(v1.copy(this.at(J.chest, B.S)).sub(this.at(J.chest, B.clav, v2)).normalize().clone(), V().subVectors(Sh, this.at(J.chest, B.clav, V())).normalize()).multiply(q.chest); this.put(J['clav' + S], cr, B.clav, this.at(J.chest, B.clav, V()));
      this.put(J['delt' + S], cr.clone().slerp(rot.swing, 0.55), B.S, Sh); this.put(J['swing' + S], rot.swing, B.S, Sh); this.put(J['half' + S], rot.half, B.S, Sh); this.put(J['upper' + S], rot.upper, B.E, E); this.put(J['fore' + S], rot.fore, B.E, E); this.put(J['mid' + S], rot.mid, B.W, W); this.put(J['roll' + S], rot.roll, B.W, W); this.put(J['hand' + S], rot.hand, B.W, W);
      const bend = Math.sin(Math.min(Math.PI, Qj[3]) / 2), eb = V().addScaledVector(V().subVectors(E, Sh).normalize(), 1).addScaledVector(V().subVectors(E, W).normalize(), 1); if (eb.lengthSq() > 1e-6) eb.normalize(); this.put(J['elbow' + S], rot.upper.clone().slerp(rot.fore, 0.5), B.E, E.clone().addScaledVector(eb, 0.030 * s * bend), 1 + 0.05 * bend);
      const fist = e > 0 && held, both = !fist && held && this.close(a, o, W, e), shape = fist ? fingers('grip', GRIP, S === 'L') : fingers(both ? 'open' : 'loose', both ? OPEN : g(I.free + 1) > 0.9 ? SPREAD : OPEN, S === 'L'); m1.fromArray(this.bones.boneMatrices, J['hand' + S] * 16); for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { m2.multiplyMatrices(m1, shape[f * 3 + j]); m2.toArray(this.bones.boneMatrices, J[['f1', 'f2', 'f3', 'f4', 'th'][f] + 'abc'[j] + S] * 16); }
      const h = e > 0 ? this.handR : this.handL; h.position.copy(W); h.quaternion.copy(rot.hand); if (e > 0) { const ax = V(...heading(T, _o, F.a)), f = V(...heading(T, _o, F.f)), pad = this.pad; pad.position.set(...toWorld(T, _o, F.P)).addScaledVector(ax, -1.1); const x = V().crossVectors(ax, f).normalize(); m2.makeBasis(x, ax, V().crossVectors(x, ax)).setPosition(pad.position); m2.toArray(this.bones.boneMatrices, J.paddle * 16); pad.quaternion.setFromRotationMatrix(m2); }
    }
    if (this.mesh.morphTargetInfluences) this.face(held && !given, side > 0 ? this.handR : this.handL, now);
    if (!held) this.bones.boneMatrices.fill(0, J.paddle * 16, J.paddle * 16 + 15);
    // legs
    for (const [j, e, S] of [[I.footL, -1, 'L'], [I.footR, 1, 'R']]) {
      const B = REAR[S], yaw = g(j + 3), pitch = g(j + 4), f = V(Math.sin(yaw), 0, Math.cos(yaw)), H = pel.clone().addScaledVector(rH, e * 0.245 * s).addScaledVector(UP, -0.08 * s), ank = V(g(j), g(j + 1) + (ANKLE + Math.max(0, pitch) * 0.33) * s, g(j + 2)).addScaledVector(f, (-0.1 + Math.max(0, pitch) * 0.05) * s), pole = f.clone().multiplyScalar(0.75).addScaledVector(fH, 0.45).addScaledVector(rH, e * 0.12), K = V(), E = V(), p = reach(H, ank, THIGH * s, SHIN * s, pole, K, E), hinge = V().crossVectors(V().subVectors(E, H), p).normalize();
      const turn = (A, Z) => { const d = V().subVectors(Z, A).normalize(), h = hinge.clone().addScaledVector(d, -hinge.dot(d)).normalize(); return Q().setFromRotationMatrix(m2.makeBasis(d, h, V().crossVectors(d, h)).multiply(HINGE)); }, qt = turn(H, K), qs = turn(K, E);
      this.put(J['groin' + S], q.pelvis.clone().slerp(qt, 0.5), B.hip, H, 1.02); this.put(J['thigh' + S], qt, B.hip, H); this.put(J['shin' + S], qs, B.knee, K); const flex = qt.angleTo(qs); this.put(J['bend' + S], qt.clone().slerp(qs, 0.5), B.knee, K.clone().addScaledVector(p, 0.035 * s * Math.sin(Math.min(Math.PI, flex) / 2)), 1 + 0.05 * Math.sin(flex / 2));
      const pt = Math.min(1.1, pitch + E.distanceTo(ank) * 1.6), qf = Q().setFromEuler(new THREE.Euler(pt, yaw, 0, 'YXZ')); this.put(J['foot' + S], qf, B.ankle, E); this.put(J['toe' + S], Q().setFromEuler(new THREE.Euler(pt > 0 ? Math.max(0, pt - 0.75) : pt, yaw, 0, 'YXZ')), B.ball, this.at(J['foot' + S], B.ball));
    }
    this.skirt(g(I.hip));
    this.bones.fresh = true;
  }
  // a skirt's own joint: straight down under the seat, tipped a little with the thighs so that the hem stays level, and pushed back by a leg that trails
  skirt(hy) {
    const down = (j) => { const a = this.bones.boneMatrices, o = j * 16; return Math.atan2(-a[o + 4] * Math.sin(hy) - a[o + 6] * Math.cos(hy), a[o + 5]); }, l = down(J.thighL), r = down(J.thighR), tip = Math.max(0, (l + r) / 2) * SKIRT[0] + Math.min(0, Math.min(l, r)) * SKIRT[1];
    this.put(J.skirt, Q().setFromEuler(new THREE.Euler(tip, hy, 0, 'YXZ')), REST_P, this.at(J.pelvis, REST_P, V()));
    // when the knees bend the thighs lift the front of the hem, so the back is drawn up as far and in against the seat
    const both = Math.max(0, Math.min(l, r)), a = this.bones.boneMatrices, o = J.skirt * 16, front = (this.at(J.thighL, HEM[0], V()).y + this.at(J.thighR, HEM[1], V()).y) / 2, y0 = this.at(J.skirt, HEM[2], V()).y, y1 = this.at(J.skirt, HEM[3], V()).y; // a touch below the front, to meet the sides
    const up = Math.min(1, Math.max(SKIRT[2], (y0 - front + 0.07 * this.s) / (y0 - y1))), into = SKIRT[3] * both, p = HEM[2].y;
    for (let k = 0; k < 3; k++) { const Y = a[o + 4 + k], Z = a[o + 8 + k]; a[o + 4 + k] = Y * up - Z * into; a[o + 12 + k] += p * (Y * (1 - up) + Z * into); }
  }
  close(a, o, W) { const d = Math.hypot(a[o + I.pad] - a[o + I.ax] * REACH - W.x, a[o + I.pad + 1] - a[o + I.ax + 1] * REACH - W.y, a[o + I.pad + 2] - a[o + I.ax + 2] * REACH - W.z); return d < 1.1 * this.s; }
  // a ponytail or braid lags behind the head and hangs down
  // a smile is let go for a swing: quickly once the paddle hand leaves the ready position for the ball, and back slowly
  face(plays, hand, now) {
    const w = V().subVectors(hand.position, this.c.chest).divideScalar(this.s).applyQuaternion(Q().copy(this.q.chest).invert()), ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, to = plays ? Math.max(ramp(w.y, -0.90, -0.55), ramp(w.z, 1.08, 1.35)) : 0, e = this.ease, dt = now - e.t;
    e.v = e.t < 0 || dt < 0 || dt > 0.25 ? to : e.v + (to - e.v) * (1 - Math.exp(-dt / (to > e.v ? 0.07 : 0.45))); e.t = now; this.mesh.morphTargetInfluences[0] = e.v;
  }
  hair(now) {
    const y = this.sway, h = this.at(J.head, TAIL[0]), dt = now - y.t; if (y.t < 0 || dt > 0.25 || dt < 0 || h.distanceTo(y.p) > 2) { y.v.set(0, 0, 0); y.a.set(0, 0, 0); } else if (dt > 0) { const n = Math.ceil(dt / 0.012), k = dt / n; const move = V().subVectors(h, y.p).multiplyScalar(1 / dt); for (let i = 0; i < n; i++) { const pull = move.clone().multiplyScalar(-0.16).sub(y.a); y.v.addScaledVector(pull, 90 * k).multiplyScalar(Math.exp(-7 * k)); y.a.addScaledVector(y.v, k); } y.a.clampLength(0, 0.9); } y.t = now; y.p = h.clone();
    const down = V(0, -1, 0).applyQuaternion(this.q.head), hang = V(y.a.x, -1.6 + Math.abs(y.a.y) * 0.2 + y.a.y * 0.3, y.a.z).normalize(); let c = h; for (let i = 0; i < 3; i++) { const qq = Q().setFromUnitVectors(down, down.clone().lerp(hang, [0.45, 0.75, 0.95][i]).normalize()).multiply(this.q.head); this.put(J['tail' + (i + 1)], qq, TAIL[i], c); if (i < 2) c = this.at(J['tail' + (i + 1)], TAIL[i + 1]); }
  }
  // someone who isn't playing: both hands open, wherever the pose wants them
  stand(a, o) {
    const s = this.s, g = (k) => a[o + k], T = shoulders(g(I.pel), g(I.pel + 1), g(I.pel + 2), g(I.lean), g(I.lean + 1), g(I.chest), 0, s, 1, {}), put = (at, p, e) => { const h = toBody(T, p, e); a.set(follow(new Float64Array(8), s, h, turnIn(T, [0, -0.8, 0], e).map((v, j) => v + [-0.7, 0, -0.3][j]), 0.5, { first: true }), o + at); };
    put(I.free, [g(I.off), g(I.off + 1), g(I.off + 2)], -1); put(I.arm, [0, 1, 2].map(j => g(I.pad + j) - g(I.ax + j) * REACH), 1);
  }
  dispose() { this.bones.dispose(); letGo(this.made); this.root.removeFromParent(); }
}
const turnedOut = (T, v, e) => heading(T, [v.x, v.y, v.z], 0, e);
function reach(A, T, L1, L2, pole, B, E) { const d = V().subVectors(T, A); let D = d.length(); const M = (L1 + L2) * 0.997; d.divideScalar(D || 1); if (D > M) D = M; D = Math.max(D, Math.abs(L1 - L2) + 0.12); E.copy(A).addScaledVector(d, D); const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); B.copy(A).addScaledVector(d, x).addScaledVector(p, h); return p; }
