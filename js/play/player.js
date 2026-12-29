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
import { triangles } from './body/triangles.js';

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
        if(kind > .5 && kind < 2.5 && px < 2.6){ float h = weave(vCloth, kind) * amt * smoothstep(2.6, .7, px) * .0042; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec3 a = cross(dy, normal), b = cross(normal, dx); float det = dot(dx, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); normal = normalize(abs(det) * normal + g); } }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float kind = floor(vSurf.z + .001), isSkin = step(2.5, kind), isCloth = step(.5, kind) * (1. - isSkin), isHair = step(1.5, kind) * (1. - isSkin) * step(vSurf.x, .70);
        vec3 skinAO = mix(vec3(.82, .56, .46), vec3(1.), vSurf.w);
        reflectedLight.indirectDiffuse *= mix(vec3(vSurf.w * vSurf.w), skinAO * mix(.72, 1., vSurf.w), isSkin);
        reflectedLight.directDiffuse *= mix(vec3(mix(1., vSurf.w, .6)), mix(vec3(.92, .72, .64), vec3(1.), vSurf.w), isSkin);
        reflectedLight.directSpecular *= vSurf.w * mix(1., 1.32, isHair); reflectedLight.indirectSpecular *= vSurf.w;
        float ndv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), rim = pow(1. - ndv, 3.);
        vec3 totalDiff = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse;
        reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * rim * vSurf.y * 1.5;
        reflectedLight.directDiffuse += reflectedLight.directDiffuse * rim * vSurf.y * .9;
        // warm skin subsurface scatter & grazing cloth sheen so dark pants retain 3D folds
        reflectedLight.indirectDiffuse += isSkin * (reflectedLight.indirectDiffuse * vec3(.24, .08, .035) * (1.15 - .45 * vSurf.w) + totalDiff * vec3(.20, .075, .03) * rim * (vSurf.y * 2.4 + .12));
        float luma = dot(totalDiff, vec3(.299, .587, .114));
        reflectedLight.indirectDiffuse += isCloth * vec3(.028) * rim * vSurf.y * clamp(luma * 2.2 + .28, 0., 2.2) * vSurf.w;
        reflectedLight.indirectDiffuse += isHair * totalDiff * vec3(.14) * pow(1. - ndv, 2.2) * vSurf.y; }`);
  }; extra.key = 'player';
  return lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), extra);
})();

/* ---------- meshes, one for each look and level of detail. 0 far, 1 near, 2 close up */
const MADE = new Map(), SHARED = new Map();
const keyOf = (look, q) => q + JSON.stringify(look);
// strip pure dye color values so dyed copies of the same person share GPU position/normal/skin/index buffers
const shapeKey = (look, q) => q + JSON.stringify(look, (k, v) => (typeof v === 'string' && v[0] === '#') ? '#' : v);
function wrap(r, sk = null) {
  const g = new THREE.BufferGeometry();
  let shared = sk && SHARED.get(sk);
  if (shared && shared.n === r.n && !!shared.morphP === !!r.calmP) {
    shared.used++;
    for (const k in shared.attrs) g.setAttribute(k, shared.attrs[k]);
    g.setIndex(shared.index);
    if (shared.morphP) { g.morphAttributes.position = shared.morphP; g.morphAttributes.normal = shared.morphN; g.morphTargetsRelative = true; }
  } else {
    const attrs = {
      position: new THREE.BufferAttribute(r.p, 3),
      normal: new THREE.BufferAttribute(r.nn, 4, true),
      aSurf: new THREE.BufferAttribute(r.s, 4),
      aCloth: new THREE.BufferAttribute(r.t, 2),
      skinIndex: new THREE.BufferAttribute(r.si, 4),
      skinWeight: new THREE.BufferAttribute(r.sw, 4, true),
    }, index = new THREE.BufferAttribute(r.ix, 1);
    for (const k in attrs) g.setAttribute(k, attrs[k]);
    g.setIndex(index);
    let morphP = null, morphN = null;
    if (r.calmP) { morphP = [new THREE.BufferAttribute(r.calmP, 3)]; morphN = [new THREE.BufferAttribute(r.calmN, 3)]; g.morphAttributes.position = morphP; g.morphAttributes.normal = morphN; g.morphTargetsRelative = true; }
    if (sk) { shared = { sk, n: r.n, attrs, index, morphP, morphN, used: 1 }; SHARED.set(sk, shared); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(r.c, 3, true));
  g.boundingSphere = new THREE.Sphere(V(0, 3, 0), 6.5);
  return { g, shared };
}
// used counts who is wearing it, and one more for a shape that crew.js had made and keeps
export function geometryOf(look, q) { const key = keyOf(look, q); let e = MADE.get(key); if (e) { e.used++; return e; } const { g, shared } = wrap(pack(look, q, triangles), shapeKey(look, q)); e = { g, shared, key, look, q, used: 1 }; MADE.set(key, e); return e; }
export const holds = (look, q) => MADE.has(keyOf(look, q));
export function adopt(look, q, r) { const key = keyOf(look, q); if (!MADE.has(key)) { const { g, shared } = wrap(r, shapeKey(look, q)); MADE.set(key, { g, shared, key, look, q, used: 1, kept: true }); } }
export function drop(which) { for (const e of [...MADE.values()]) if (e.kept && which(e.look, e.q)) { e.kept = false; letGo(e); } }
const letGo = (e) => {
  if (--e.used > 0) return;
  if (e.shared && --e.shared.used > 0) {
    // detach shared attributes so only this variant's color buffer is freed on GPU
    for (const k in e.shared.attrs) delete e.g.attributes[k];
    e.g.index = null; e.g.morphAttributes = {};
  } else if (e.shared) SHARED.delete(e.shared.sk);
  e.g.dispose(); MADE.delete(e.key);
};

/* ---------- a skeleton whose matrices are written straight in */
class Bones extends THREE.Skeleton { constructor() { super([], []); this.bones = Array.from({ length: JOINTS }, () => null); this.boneMatrices = new Float32Array(JOINTS * 16); } update() { if (this.boneTexture && this.fresh) { this.boneTexture.needsUpdate = true; this.fresh = false; } } dispose() { this.boneTexture?.dispose(); this.boneTexture = null; } }

// nobody, drawn like the players: a speck for each kind of face, so that the graphics card has what it needs for them before one is seen (see warm in view.js)
export const nobody = () => [false, true].map(smiles => { const r = { n: 3, p: new Float32Array(9), nn: new Int8Array(12), c: new Uint8Array(9), s: new Float32Array(12), t: new Float32Array(6), si: new Uint8Array(12), sw: new Uint8Array(12), ix: new Uint16Array([0, 1, 2]) }; if (smiles) { r.calmP = new Float32Array(9); r.calmN = new Float32Array(9); } const m = new THREE.SkinnedMesh(wrap(r).g, material(smiles)); m.bindMode = 'detached'; m.bind(new Bones(), new THREE.Matrix4()); m.frustumCulled = false; m.receiveShadow = true; return m; });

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

/* ---------- resting directions & preallocated scratch objects (zero per-frame allocations) */
const R0 = place(REST, 1, new Float64Array(F.N)), tri3 = (a, b) => [a, b, V().crossVectors(a, b)];
function triadsInit(o, q) {
  const g = (i) => V(o[i], o[i + 1], o[i + 2]), u = g(F.up), X = g(F.pin), f = g(F.fore), Z = V().crossVectors(u, X), x0 = X.clone().multiplyScalar(Math.cos(q[2])).addScaledVector(Z, Math.sin(q[2])), xh = X.clone().multiplyScalar(Math.cos(q[2] / 2)).addScaledVector(Z, Math.sin(q[2] / 2)), t = V().crossVectors(f, X), n = (a) => X.clone().multiplyScalar(-Math.cos(a)).addScaledVector(t, Math.sin(a));
  return { swing: tri3(u, x0), half: tri3(u, xh), upper: tri3(u, X), fore: tri3(f, X), mid: tri3(f, n(q[4] / 2)), roll: tri3(f, n(q[4])), hand: tri3(g(F.h), g(F.n)) };
}
const RT = triadsInit(R0, REST), NAMES = Object.keys(RT), pairs = {}; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; pairs[s] = {}; for (const n of NAMES) pairs[s][n] = new THREE.Matrix4().makeBasis(...RT[n].map(v => V(v.x * k, v.y, v.z))).transpose(); }
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = V(), v2 = V(), UP = V(0, 1, 0), S0 = vec(AT.S), E0 = vec(AT.E), W0 = vec(AT.W), restAt = (v, s) => V(s === 'L' ? v.x : -v.x, v.y, v.z);
const REAR = {}; for (const s of ['L', 'R']) REAR[s] = { S: restAt(S0, s), E: restAt(E0, s), W: restAt(W0, s), clav: restAt(vec(AT.clav), s), hip: restAt(vec(AT.hip), s), knee: restAt(vec(AT.knee), s), ankle: restAt(vec(AT.ankle), s), ball: restAt(vec(AT.ball), s) };
const REST_C = vec(AT.C), REST_P = vec(AT.pelvis), REST_SP = vec(AT.spine), REST_N = vec(AT.neck), REST_H = vec(AT.head), HINGE = new THREE.Matrix4().makeBasis(V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)).transpose(), TAIL = [V(0, HEAD[1] + 0.11, HEAD[2] - 0.42), V(0, HEAD[1] - 0.10, HEAD[2] - 0.45), V(0, HEAD[1] - 0.32, HEAD[2] - 0.43)];

// pre-cached joint indices to avoid string concatenation per frame
const ARM_J = {}, LEG_J = {}, FING_J = {};
for (const S of ['L', 'R']) {
  ARM_J[S] = { clav: J['clav' + S], delt: J['delt' + S], swing: J['swing' + S], half: J['half' + S], upper: J['upper' + S], fore: J['fore' + S], mid: J['mid' + S], roll: J['roll' + S], hand: J['hand' + S], elbow: J['elbow' + S] };
  LEG_J[S] = { groin: J['groin' + S], thigh: J['thigh' + S], shin: J['shin' + S], bend: J['bend' + S], foot: J['foot' + S], toe: J['toe' + S] };
  FING_J[S] = new Int16Array(15);
  for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) FING_J[S][f * 3 + j] = J[['f1', 'f2', 'f3', 'f4', 'th'][f] + 'abc'[j] + S];
}
const TAIL_J = [J.tail1, J.tail2, J.tail3], TAIL_W = [0.45, 0.75, 0.95];

// scratch vectors, quaternions, euler for zero-allocation pose()
const _pel = V(), _sp = V(), _fH = V(), _rH = V(), _v3 = V(), _v4 = V(), _v5 = V(), _v6 = V(), _v7 = V(), _v8 = V(), _v9 = V(), _v10 = V(), _v11 = V(), _v12 = V();
const _Sh = V(), _El = V(), _Wr = V(), _eb = V(), _clav = V(), _padAx = V(), _padF = V(), _padX = V(), _padZ = V();
const _H = V(), _ank = V(), _pole = V(), _K = V(), _E = V(), _hinge = V(), _legF = V(), _reachP = V(), _reachD = V();
const _hMove = V(), _hPull = V(), _hDown = V(), _hHang = V(), _hTmp = V(), _hC = V(), _hPos = V();
const _qA = Q(), _qB = Q(), _qC = Q(), _qD = Q(), _eul = new THREE.Euler(0, 0, 0, 'YXZ');
const _rot = { swing: Q(), half: Q(), upper: Q(), fore: Q(), mid: Q(), roll: Q(), hand: Q() };
const _tu = V(), _tX = V(), _tf = V(), _tZ = V(), _tt = V(), _tx = V(), _ty = V(), _tz = V();
const setWorld = (T, o, i, e, out) => { const x = o[i] * e, y = o[i + 1], z = o[i + 2]; return out.set(T.X[0] * x + T.U[0] * y + T.Z[0] * z + T.C[0], T.X[1] * x + T.U[1] * y + T.Z[1] * z + T.C[1], T.X[2] * x + T.U[2] * y + T.Z[2] * z + T.C[2]); };
const setHead = (T, o, i, e, out) => { const x = o[i] * e, y = o[i + 1], z = o[i + 2]; return out.set(T.X[0] * x + T.U[0] * y + T.Z[0] * z, T.X[1] * x + T.U[1] * y + T.Z[1] * z, T.X[2] * x + T.U[2] * y + T.Z[2] * z); };
const setOut = (T, v, e, out) => { const x = v.x * e, y = v.y, z = v.z; return out.set(T.X[0] * x + T.U[0] * y + T.Z[0] * z, T.X[1] * x + T.U[1] * y + T.Z[1] * z, T.X[2] * x + T.U[2] * y + T.Z[2] * z); };
function triadRot(T, a, b, e, P, out) {
  setOut(T, a, e, _tx); setOut(T, b, e, _ty);
  _v12.crossVectors(a, b); setOut(T, _v12, e, _tz);
  return out.setFromRotationMatrix(m2.makeBasis(_tx, _ty, _tz).multiply(P));
}
function legTurn(A, Z, hinge, out) {
  _v8.subVectors(Z, A).normalize();
  _v9.copy(hinge).addScaledVector(_v8, -hinge.dot(_v8)).normalize();
  _v10.crossVectors(_v8, _v9);
  return out.setFromRotationMatrix(m2.makeBasis(_v8, _v9, _v10).multiply(HINGE));
}

export const SKIRT = [0.38, 0.8, 0.5, 0.6]; // how much the thighs tip it, a trailing leg pushes it, how short the back may be drawn, and how far in it comes
const HEM = [V(0.24, 2.42, 0.44), V(-0.24, 2.42, 0.44), V(0, 3.12, -0.62), V(0, 2.42, -0.62)]; // the hem in front of each leg, then the back of the skirt, top and hem
const X1 = V(1, 0, 0), _o = new Float64Array(F.N), q1 = new Float64Array(8), q2 = new Float64Array(8);
export class Player {
  // look: one of looks.js. size: height over 5.8 feet, the look's own height when left out. detail: 0 far, 1 near, 2 close up (true and false work as figure.js's far)
  constructor(look, size = null, detail = 1) {
    this.look = look; this.s = size ?? (look.height || 5.8) / 5.8; this.detail = detail === true ? 0 : detail === false ? 1 : detail; this.kit = look; this.root = new THREE.Group(); this.bones = new Bones(); this.made = geometryOf(look, this.detail);
    // the joints are plain numbers and not objects, so three.js can't work out how far the mesh reaches: boundingSphere tracks pelvis dynamically
    const m = this.mesh = new THREE.SkinnedMesh(this.made.g, material(!!this.made.g.morphAttributes.position)); m.bindMode = 'detached'; m.boundingSphere = new THREE.Sphere(V(0, 3 * this.s, 0), 7 * this.s); m.computeBoundingSphere = m.computeBoundingBox = () => {}; m.bind(this.bones, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = true; m.raycast = (ray, hits) => this.hit(ray, hits); this.root.add(m); this.head = new THREE.Object3D(); this.handR = new THREE.Object3D(); this.handL = new THREE.Object3D(); this.pad = new THREE.Object3D(); this.root.add(this.head, this.handR, this.handL, this.pad);
    this.ease = { v: 0, t: -1 }; this.sway = { v: V(), a: V(), p: V(), t: -1 }; this.q = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head']) this.q[n] = Q(); this.c = {}; for (const n of ['pelvis', 'spine', 'chest', 'neck', 'head']) this.c[n] = V();
  }
  // another look, and if need be another level of detail
  set(look, detail = this.detail) { this.detail = detail; const e = geometryOf(look, detail), was = this.made; this.made = e; this.mesh.geometry = e.g; this.mesh.material = material(!!e.g.morphAttributes.position); this.mesh.updateMorphTargets(); if (!e.g.morphAttributes.position) this.mesh.morphTargetInfluences = undefined; this.look = this.kit = look; this.s = (look.height || 5.8) / 5.8; this.mesh.boundingSphere.radius = 7 * this.s; letGo(was); }
  // a tap or a line of sight meets a plain box round the body, since the mesh's own joints are not three.js's
  hit(ray, hits) { const c = this.c.pelvis.clone().setY(3 * this.s).applyMatrix4(this.root.matrixWorld), p = ray.ray.intersectBox(new THREE.Box3().setFromCenterAndSize(c, V(1.5, 6, 1.5).multiplyScalar(this.s)), V()), d = p ? p.distanceTo(ray.ray.origin) : -1; if (p && d >= ray.near && d <= ray.far) hits.push({ distance: d, point: p, object: this.mesh }); }
  // joint j takes what rested at b to c, turned by q
  put(j, q, b, c, stretch = 1) { const s = this.s * stretch, M = m1.makeRotationFromQuaternion(q), e = M.elements, a = this.bones.boneMatrices, o = j * 16; a[o] = e[0] * s; a[o + 1] = e[1] * s; a[o + 2] = e[2] * s; a[o + 3] = 0; a[o + 4] = e[4] * s; a[o + 5] = e[5] * s; a[o + 6] = e[6] * s; a[o + 7] = 0; a[o + 8] = e[8] * s; a[o + 9] = e[9] * s; a[o + 10] = e[10] * s; a[o + 11] = 0; v1.copy(b).applyQuaternion(q).multiplyScalar(s); a[o + 12] = c.x - v1.x; a[o + 13] = c.y - v1.y; a[o + 14] = c.z - v1.z; a[o + 15] = 1; }
  // where joint j now has a point that rested at p
  at(j, p, out = v2) { const a = this.bones.boneMatrices, o = j * 16; return out.set(a[o] * p.x + a[o + 4] * p.y + a[o + 8] * p.z + a[o + 12], a[o + 1] * p.x + a[o + 5] * p.y + a[o + 9] * p.z + a[o + 13], a[o + 2] * p.x + a[o + 6] * p.y + a[o + 10] * p.z + a[o + 14]); }
  // given: the arms are in the pose already, though no paddle is held (see stand.js)
  pose(a, o = 0, now = performance.now() / 1000, given = false) {
    const s = this.s, pel = _pel.set(a[o + I.pel], a[o + I.pel + 1], a[o + I.pel + 2]), hy = a[o + I.hip], cy = a[o + I.chest], held = a[o + I.side] !== 0, side = a[o + I.side] < 0 ? -1 : 1, q = this.q, C = this.c; if (!held && !given) this.stand(a, o);
    this.mesh.boundingSphere.center.copy(pel);
    const T = shoulders(pel.x, pel.y, pel.z, a[o + I.lean], a[o + I.lean + 1], cy, a[o + I.tip], s, side, this.T ||= {});
    _sp.set(T.up[0], T.up[1], T.up[2]); _fH.set(Math.sin(hy), 0, Math.cos(hy)); _rH.set(-Math.cos(hy), 0, Math.sin(hy));
    // trunk: the pelvis goes part of the way with the lean, the chest all of it, and the small of the back in between
    { _v3.copy(UP).lerp(_sp, 0.55).normalize(); _v4.copy(_fH).addScaledVector(_v3, -_fH.dot(_v3)).normalize(); _v5.crossVectors(_v3, _v4); q.pelvis.setFromRotationMatrix(m2.makeBasis(_v5, _v3, _v4)); C.pelvis.copy(pel); }
    { _v3.set(T.X[0] * -side, T.X[1] * -side, T.X[2] * -side); _v4.set(T.U[0], T.U[1], T.U[2]); _v5.set(T.Z[0], T.Z[1], T.Z[2]); q.chest.setFromRotationMatrix(m2.makeBasis(_v3, _v4, _v5)); C.chest.set(T.C[0], T.C[1], T.C[2]); }
    const breath = 1 + 0.006 * Math.sin(now * 1.9 + (this.made.g.id % 7)); this.put(J.pelvis, q.pelvis, REST_P, C.pelvis); this.put(J.chest, q.chest, REST_C, C.chest, breath); q.spine.copy(q.pelvis).slerp(q.chest, 0.5); this.at(J.pelvis, REST_SP, C.spine).lerp(this.at(J.chest, REST_SP, _v3), 0.5); this.put(J.spine, q.spine, REST_SP, C.spine);
    // head and neck
    _eul.set(-a[o + I.headP] * 0.75, a[o + I.headY], 0); q.head.setFromEuler(_eul); q.neck.copy(q.chest).slerp(q.head, 0.45);
    { const low = clamp((3.05 - pel.y / s) / 0.33, 0, 1.25), up = clamp(a[o + I.headP] / 0.5, 0, 1); if (low > 0 && up < 1) { _qA.setFromAxisAngle(X1, 0.30 * low * (1 - up)); q.neck.multiply(_qA); } } // knees bent, the head is carried forward over the toes, still level
    this.at(J.chest, REST_N, C.neck); this.put(J.neck, q.neck, REST_N, C.neck); this.at(J.neck, REST_H, C.head); this.put(J.head, q.head, REST_H, C.head); this.head.position.copy(C.head); this.head.quaternion.copy(q.head);
    { const b = this.bones.boneMatrices, h = J.head * 16, k = J.blink * 16, w = now * 0.31 + (this.made.g.id * 0.37) % 1, p = (w % 1) / 0.31, shut = p < 0.16 ? Math.sin(p / 0.16 * Math.PI) : 0, y = HEAD[1] + LID, ky = 0.02 + 0.98 * shut, kz = shut > 0.02 ? 1 : 0.985; for (let i = 0; i < 16; i++) b[k + i] = b[h + i]; for (let i = 0; i < 3; i++) { b[k + 4 + i] *= ky; b[k + 8 + i] *= kz; b[k + 12 + i] = b[h + 12 + i] + b[h + 4 + i] * y * (1 - ky) + b[h + 8 + i] * (HEAD[2] + 0.25) * (1 - kz); } }
    this.hair(now);
    // arms
    const bm = this.bones.boneMatrices;
    for (let ei = 0; ei < 2; ei++) {
      const e = ei === 0 ? 1 : -1, Qj = e > 0 ? q1 : q2, baseI = o + (e > 0 ? I.arm : I.free);
      for (let j = 0; j < 8; j++) Qj[j] = a[baseI + j];
      place(Qj, s, _o);
      const S = side * e > 0 ? 'R' : 'L', B = REAR[S], P = pairs[S], AJ = ARM_J[S];
      setWorld(T, _o, F.S, e, _Sh); setWorld(T, _o, F.E, e, _El); setWorld(T, _o, F.W, e, _Wr);
      // inline triads without allocating vectors
      _tu.set(_o[F.up], _o[F.up + 1], _o[F.up + 2]); _tX.set(_o[F.pin], _o[F.pin + 1], _o[F.pin + 2]); _tf.set(_o[F.fore], _o[F.fore + 1], _o[F.fore + 2]);
      _tZ.crossVectors(_tu, _tX); _tt.crossVectors(_tf, _tX);
      _v6.copy(_tX).multiplyScalar(Math.cos(Qj[2])).addScaledVector(_tZ, Math.sin(Qj[2])); triadRot(T, _tu, _v6, e, P.swing, _rot.swing);
      _v6.copy(_tX).multiplyScalar(Math.cos(Qj[2] * 0.5)).addScaledVector(_tZ, Math.sin(Qj[2] * 0.5)); triadRot(T, _tu, _v6, e, P.half, _rot.half);
      triadRot(T, _tu, _tX, e, P.upper, _rot.upper);
      triadRot(T, _tf, _tX, e, P.fore, _rot.fore);
      _v6.copy(_tX).multiplyScalar(-Math.cos(Qj[4] * 0.5)).addScaledVector(_tt, Math.sin(Qj[4] * 0.5)); triadRot(T, _tf, _v6, e, P.mid, _rot.mid);
      _v6.copy(_tX).multiplyScalar(-Math.cos(Qj[4])).addScaledVector(_tt, Math.sin(Qj[4])); triadRot(T, _tf, _v6, e, P.roll, _rot.roll);
      _v6.set(_o[F.h], _o[F.h + 1], _o[F.h + 2]); _v7.set(_o[F.n], _o[F.n + 1], _o[F.n + 2]); triadRot(T, _v6, _v7, e, P.hand, _rot.hand);

      this.at(J.chest, B.clav, _clav);
      this.at(J.chest, B.S, _v3).sub(_clav).normalize();
      _v4.subVectors(_Sh, _clav).normalize();
      _qA.setFromUnitVectors(_v3, _v4).multiply(q.chest);
      this.put(AJ.clav, _qA, B.clav, _clav);
      _qB.copy(_qA).slerp(_rot.swing, 0.55); this.put(AJ.delt, _qB, B.S, _Sh);
      this.put(AJ.swing, _rot.swing, B.S, _Sh); this.put(AJ.half, _rot.half, B.S, _Sh); this.put(AJ.upper, _rot.upper, B.E, _El); this.put(AJ.fore, _rot.fore, B.E, _El); this.put(AJ.mid, _rot.mid, B.W, _Wr); this.put(AJ.roll, _rot.roll, B.W, _Wr); this.put(AJ.hand, _rot.hand, B.W, _Wr);

      const bend = Math.sin(Math.min(Math.PI, Qj[3]) * 0.5);
      _v3.subVectors(_El, _Sh).normalize(); _v4.subVectors(_El, _Wr).normalize(); _eb.copy(_v3).add(_v4);
      if (_eb.lengthSq() > 1e-6) _eb.normalize();
      _v5.copy(_El).addScaledVector(_eb, 0.030 * s * bend);
      _qB.copy(_rot.upper).slerp(_rot.fore, 0.5);
      this.put(AJ.elbow, _qB, B.E, _v5, 1 + 0.05 * bend);

      const fist = e > 0 && held, both = !fist && held && this.close(a, o, _Wr), shape = fist ? fingers('grip', GRIP, S === 'L') : fingers(both ? 'open' : 'loose', both ? OPEN : a[o + I.free + 1] > 0.9 ? SPREAD : OPEN, S === 'L'), fj = FING_J[S];
      m1.fromArray(bm, AJ.hand * 16);
      for (let k = 0; k < 15; k++) { m2.multiplyMatrices(m1, shape[k]); m2.toArray(bm, fj[k] * 16); }

      const h = e > 0 ? this.handR : this.handL; h.position.copy(_Wr); h.quaternion.copy(_rot.hand);
      if (e > 0) {
        setHead(T, _o, F.a, 1, _padAx); setHead(T, _o, F.f, 1, _padF);
        const pad = this.pad; setWorld(T, _o, F.P, 1, pad.position).addScaledVector(_padAx, -1.1);
        _padX.crossVectors(_padAx, _padF).normalize(); _padZ.crossVectors(_padX, _padAx);
        m2.makeBasis(_padX, _padAx, _padZ).setPosition(pad.position); m2.toArray(bm, J.paddle * 16); pad.quaternion.setFromRotationMatrix(m2);
      }
    }
    if (this.mesh.morphTargetInfluences) this.face(held && !given, side > 0 ? this.handR : this.handL, now);
    if (!held) bm.fill(0, J.paddle * 16, J.paddle * 16 + 15);
    // legs
    for (let li = 0; li < 2; li++) {
      const j = li === 0 ? I.footL : I.footR, e = li === 0 ? -1 : 1, S = li === 0 ? 'L' : 'R', B = REAR[S], LJ = LEG_J[S];
      const yaw = a[o + j + 3], pitch = a[o + j + 4], f = _legF.set(Math.sin(yaw), 0, Math.cos(yaw));
      _H.copy(pel).addScaledVector(_rH, e * 0.245 * s).addScaledVector(UP, -0.08 * s);
      _ank.set(a[o + j], a[o + j + 1] + (ANKLE + Math.max(0, pitch) * 0.33) * s, a[o + j + 2]).addScaledVector(f, (-0.1 + Math.max(0, pitch) * 0.05) * s);
      _pole.copy(f).multiplyScalar(0.75).addScaledVector(_fH, 0.45).addScaledVector(_rH, e * 0.12);
      const p = reach(_H, _ank, THIGH * s, SHIN * s, _pole, _K, _E);
      _v3.subVectors(_E, _H); _hinge.crossVectors(_v3, p).normalize();
      legTurn(_H, _K, _hinge, _qA); legTurn(_K, _E, _hinge, _qB);
      _qC.copy(q.pelvis).slerp(_qA, 0.5); this.put(LJ.groin, _qC, B.hip, _H, 1.02);
      this.put(LJ.thigh, _qA, B.hip, _H); this.put(LJ.shin, _qB, B.knee, _K);
      const flex = _qA.angleTo(_qB);
      _qC.copy(_qA).slerp(_qB, 0.5); _v4.copy(_K).addScaledVector(p, 0.035 * s * Math.sin(Math.min(Math.PI, flex) * 0.5));
      this.put(LJ.bend, _qC, B.knee, _v4, 1 + 0.05 * Math.sin(flex * 0.5));
      const pt = Math.min(1.1, pitch + _E.distanceTo(_ank) * 1.6);
      _eul.set(pt, yaw, 0); _qC.setFromEuler(_eul); this.put(LJ.foot, _qC, B.ankle, _E);
      _eul.set(pt > 0 ? Math.max(0, pt - 0.75) : pt, yaw, 0); _qD.setFromEuler(_eul); this.put(LJ.toe, _qD, B.ball, this.at(LJ.foot, B.ball, _v5));
    }
    this.skirt(hy);
    this.bones.fresh = true;
  }
  // a skirt's own joint: straight down under the seat, tipped a little with the thighs so that the hem stays level, and pushed back by a leg that trails
  skirt(hy) {
    const a = this.bones.boneMatrices, sh = Math.sin(hy), ch = Math.cos(hy);
    const ol = J.thighL * 16, or = J.thighR * 16;
    const l = Math.atan2(-a[ol + 4] * sh - a[ol + 6] * ch, a[ol + 5]), r = Math.atan2(-a[or + 4] * sh - a[or + 6] * ch, a[or + 5]);
    const tip = Math.max(0, (l + r) * 0.5) * SKIRT[0] + Math.min(0, Math.min(l, r)) * SKIRT[1];
    _eul.set(tip, hy, 0); _qA.setFromEuler(_eul);
    this.put(J.skirt, _qA, REST_P, this.at(J.pelvis, REST_P, _v3));
    // when the knees bend the thighs lift the front of the hem, so the back is drawn up as far and in against the seat
    const both = Math.max(0, Math.min(l, r)), o = J.skirt * 16;
    const front = (this.at(J.thighL, HEM[0], _v3).y + this.at(J.thighR, HEM[1], _v4).y) * 0.5;
    const y0 = this.at(J.skirt, HEM[2], _v3).y, y1 = this.at(J.skirt, HEM[3], _v4).y; // a touch below the front, to meet the sides
    const up = Math.min(1, Math.max(SKIRT[2], (y0 - front + 0.07 * this.s) / (y0 - y1))), into = SKIRT[3] * both, p = HEM[2].y;
    for (let k = 0; k < 3; k++) { const Y = a[o + 4 + k], Z = a[o + 8 + k]; a[o + 4 + k] = Y * up - Z * into; a[o + 12 + k] += p * (Y * (1 - up) + Z * into); }
  }
  close(a, o, W) { const d = Math.hypot(a[o + I.pad] - a[o + I.ax] * REACH - W.x, a[o + I.pad + 1] - a[o + I.ax + 1] * REACH - W.y, a[o + I.pad + 2] - a[o + I.ax + 2] * REACH - W.z); return d < 1.1 * this.s; }
  // a smile is let go for a swing: quickly once the paddle hand leaves the ready position for the ball, and back slowly
  face(plays, hand, now) {
    _qA.copy(this.q.chest).invert();
    _v3.subVectors(hand.position, this.c.chest).divideScalar(this.s).applyQuaternion(_qA);
    const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, to = plays ? Math.max(ramp(_v3.y, -0.90, -0.55), ramp(_v3.z, 1.08, 1.35)) : 0, e = this.ease, dt = now - e.t;
    e.v = e.t < 0 || dt < 0 || dt > 0.25 ? to : e.v + (to - e.v) * (1 - Math.exp(-dt / (to > e.v ? 0.07 : 0.45))); e.t = now; this.mesh.morphTargetInfluences[0] = e.v;
  }
  // a ponytail or braid lags behind the head and hangs down
  hair(now) {
    const y = this.sway, h = this.at(J.head, TAIL[0], _hPos), dt = now - y.t;
    if (y.t < 0 || dt > 0.25 || dt < 0 || h.distanceToSquared(y.p) > 4) { y.v.set(0, 0, 0); y.a.set(0, 0, 0); }
    else if (dt > 0) {
      const n = Math.ceil(dt / 0.012), k = dt / n, damp = Math.exp(-7 * k);
      _hMove.subVectors(h, y.p).multiplyScalar(-0.16 / dt);
      for (let i = 0; i < n; i++) { _hPull.subVectors(_hMove, y.a); y.v.addScaledVector(_hPull, 90 * k).multiplyScalar(damp); y.a.addScaledVector(y.v, k); }
      y.a.clampLength(0, 0.9);
    }
    y.t = now; y.p.copy(h);
    _hDown.set(0, -1, 0).applyQuaternion(this.q.head);
    _hHang.set(y.a.x, -1.6 + Math.abs(y.a.y) * 0.2 + y.a.y * 0.3, y.a.z).normalize();
    _hC.copy(h);
    for (let i = 0; i < 3; i++) {
      _hTmp.copy(_hDown).lerp(_hHang, TAIL_W[i]).normalize();
      _qA.setFromUnitVectors(_hDown, _hTmp).multiply(this.q.head);
      this.put(TAIL_J[i], _qA, TAIL[i], _hC);
      if (i < 2) this.at(TAIL_J[i], TAIL[i + 1], _hC);
    }
  }
  // someone who isn't playing: both hands open, wherever the pose wants them
  stand(a, o) {
    const s = this.s, g = (k) => a[o + k], T = shoulders(g(I.pel), g(I.pel + 1), g(I.pel + 2), g(I.lean), g(I.lean + 1), g(I.chest), 0, s, 1, {}), put = (at, p, e) => { const h = toBody(T, p, e); a.set(follow(new Float64Array(8), s, h, turnIn(T, [0, -0.8, 0], e).map((v, j) => v + [-0.7, 0, -0.3][j]), 0.5, { first: true }), o + at); };
    put(I.free, [g(I.off), g(I.off + 1), g(I.off + 2)], -1); put(I.arm, [0, 1, 2].map(j => g(I.pad + j) - g(I.ax + j) * REACH), 1);
  }
  dispose() { this.bones.dispose(); letGo(this.made); this.root.removeFromParent(); }
}
function reach(A, T, L1, L2, pole, B, E) { _reachD.subVectors(T, A); let D = _reachD.length(); const M = (L1 + L2) * 0.997; _reachD.divideScalar(D || 1); if (D > M) D = M; D = Math.max(D, Math.abs(L1 - L2) + 0.12); E.copy(A).addScaledVector(_reachD, D); const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); _reachP.copy(pole).addScaledVector(_reachD, -pole.dot(_reachD)).normalize(); B.copy(A).addScaledVector(_reachD, x).addScaledVector(_reachP, h); return _reachP; }
