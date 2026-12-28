// Joints for a character built with both arms in the 'rig' pose. Every joint starts unturned, so a joint's
// place and turn say directly how the skin near it moves. Right is the figure's own right, which is -x.
import * as THREE from 'three';
import { F, fit, place, toWorld, heading } from './arm.js';
export const BONES = ['hips', 'spine', 'chest', 'head', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL', 'thighR', 'shinR', 'footR', 'thighL', 'shinL', 'footL', 'tail1', 'tail2', 'eyes', 'paddle', 'fingersL', 'tipsL'];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { min, max, abs, hypot, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const HIPJ = [0.25, 2.80, 0], KNEE = [0.335, 1.68, 0.05], ANKLE = [0.43, 0.46, -0.05], CY = 0.80; // CY: from the grip to the middle of the paddle

// the hand's own directions in that pose, +x side: down the fingers, and out of the palm
const handOf = (J, palm) => { const D = V(...J.wrist).sub(V(...J.elbow)).normalize(), N = V(...palm); return [D, N.addScaledVector(D, -N.dot(D)).normalize()]; }, KNUCKLE = 0.165, MIDDLE = 0.275; // the free hand's fingers bend at the knuckles and again at their middle
export function binds(J) { // where each joint is in the pose the figure was built in
  const m = (p) => [-p[0], p[1], p[2]], h = J.head, k = J.headScale, at = (y, z) => [0, h[1] + y * k, h[2] + z * k], e = J.tail ?? 0;
  return [[0, 3.0, 0], [0, 3.45, 0], [0, 3.95, -0.02], h, m(J.shoulder), m(J.elbow), m(J.wrist), J.shoulder, J.elbow, J.wrist, m(HIPJ), m(KNEE), m(ANKLE), HIPJ, KNEE, ANKLE, at(0.48, -0.47), at((0.42 + e) / 2, -0.57), at(0.542, 0.32), m(J.grip.H), V(...J.wrist).addScaledVector(handOf(J, J.palm)[0], KNUCKLE).toArray(), V(...J.wrist).addScaledVector(handOf(J, J.palm)[0], MIDDLE).toArray()];
}

const Q = () => new THREE.Quaternion(), M4 = new THREE.Matrix4(), turnTo = (a, b) => Q().setFromUnitVectors(a, b), basis = (up, fwd) => { const y = up.clone().normalize(), z = fwd.clone().addScaledVector(y, -fwd.dot(y)).normalize(), x = V().crossVectors(y, z); return Q().setFromRotationMatrix(M4.makeBasis(x, y, z)); };
const facing = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw));
function reach(A, T, L1, L2, pole) { // two bones from A toward T, the joint swung out toward pole
  const d = V().subVectors(T, A); let D = d.length(); d.divideScalar(D || 1); D = clamp(D, abs(L1 - L2) + 0.1, (L1 + L2) * 0.997); const E = A.clone().addScaledVector(d, D), x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = sqrt(max(0, L1 * L1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return [A.clone().addScaledVector(d, x).addScaledVector(p, h), E];
}

// Turns a pose (see shots.js) into a place and a turn for every joint. The arms come as joint angles (see arm.js), so the skin only ever bends the way an arm does
const two = (a, b) => { const y = a.clone().normalize(), z = b.clone().addScaledVector(y, -b.dot(y)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); }, v3 = (a) => V(...a), flip = (v) => V(-v.x, v.y, v.z);
export class Solver {
  constructor(J) {
    this.J = J; this.B = binds(J).map(p => V(...p)); const b = this.B, d = (i, j) => b[j].clone().sub(b[i]); this.len = { t: d(10, 11).length(), s: d(11, 12).length() }; this.dir = {}; for (const [i, j] of [[10, 11], [11, 12], [13, 14], [14, 15], [16, 17]]) this.dir[i] = d(i, j).normalize();
    const S = v3(J.shoulder), u = v3(J.elbow).sub(S), f = v3(J.wrist).sub(v3(J.elbow)), g = J.grip, H = v3(g.H).sub(v3(J.wrist)), A = v3(g.A).normalize(); this.top = V(0, J.shoulder[1] + 0.15, J.shoulder[2]); this.size = { upper: u.length(), fore: f.length() };
    fit({ ...this.size, shoulder: [J.shoulder[0], -0.15, 0], palm: H.length(), thick: 0, angle: Math.acos(A.dot(f.clone().normalize())), reach: CY, trunk: J.trunk, head: [J.head[1] + 0.42 * J.headScale - this.top.y, J.head[2] - this.top.z, 0.46 * J.headScale] });
    // the arm as it was built: along the upper arm, the elbow's hinge, along the forearm, and the palm
    const u0 = u.normalize(), f0 = f.normalize(), z0 = f0.clone().addScaledVector(u0, -f0.dot(u0)).normalize(), x0 = V().crossVectors(z0, u0), t0 = V().crossVectors(f0, x0).negate(); if (t0.dot(z0) < 0) t0.negate(); this.arms = [[flip, v3(g.F)], [(v) => v.clone(), handOf(J, J.palm)[1]]].map(([m, n]) => { n = n.clone().addScaledVector(f0, -n.dot(f0)).normalize(); return { roll: Math.atan2(n.dot(t0), -n.dot(x0)), up: two(m(u0), m(x0)).invert(), fore: two(m(f0), m(n)).invert(), hand: two(m(f0), m(n)).invert() }; });
    this.pad0 = two(flip(A), flip(v3(g.F))).invert(); const [D, N] = handOf(J, J.palm); this.curl = V().crossVectors(D, N).normalize(); this.o = new Float64Array(F.N); this.m = new Float64Array(8); this.missed = 0;
  }
  // hips and chest first: where the shoulders are, for the arms to hang from. p: pel, hip, chest (turns), lean [x, z], raise 0 to 1 as the paddle goes up
  body(p) {
    const { B } = this, up = V(0, 1, 0), pel = V(...p.pel), lean = V(p.lean[0], 0, p.lean[1]), uh = up.clone().addScaledVector(lean, 0.32).normalize(), sp = up.clone().multiplyScalar(1.38).add(lean).normalize(), hipQ = basis(uh, facing(p.hip)), spineP = pel.clone().addScaledVector(uh, 0.45), chestP = spineP.clone().addScaledVector(sp, 0.5), chestQ = basis(sp, facing(p.chest)).multiply(Q().setFromAxisAngle(V(0, 0, 1), -p.raise * 0.30)), ax = (x, y, z) => V(x, y, z).applyQuaternion(chestQ);
    const T = { X: ax(-1, 0, 0).toArray(), U: ax(0, 1, 0).toArray(), Z: ax(0, 0, 1).toArray(), C: chestP.clone().add(this.top.clone().sub(B[2]).applyQuaternion(chestQ)).toArray(), side: 1 }; return { T, pel, hipQ, spineP, chestP, chestQ };
  }
  // p: as above, and feet [right, left] of {x, z, yaw, up, pitch}, arm and free (joint angles), curl of the free fingers, head {yaw, pitch}
  solve(p) {
    const { B, len, dir, o } = this, pos = B.map(v => v.clone()), rot = B.map(() => Q()), up = V(0, 1, 0), { T, pel, hipQ, spineP, chestP, chestQ } = this.body(p), set = (i, P, q) => { pos[i].copy(P); rot[i].copy(q); }; set(0, pel, hipQ); set(1, spineP, hipQ.clone().slerp(chestQ, 0.5)); set(2, chestP, chestQ);
    for (const [k, i, q] of [[0, 4, p.arm], [1, 7, p.free]]) {
      const e = k ? -1 : 1, b = this.arms[k], at = (j) => v3(toWorld(T, o, j, e)), to = (j) => v3(heading(T, o, j, e)); this.m.set(q); this.m[4] = b.roll + (q[4] - b.roll) * 0.5; this.m[5] = this.m[6] = 0; place(this.m, 1, o); const half = to(F.n); // the forearm's skin takes half of its twist
      place(q, 1, o); set(i, at(F.S), two(to(F.up), to(F.pin)).multiply(b.up)); set(i + 1, at(F.E), two(to(F.fore), half).multiply(b.fore)); set(i + 2, at(F.W), two(to(F.h), to(F.n)).multiply(b.hand));
      if (!k) set(19, at(F.G), two(to(F.a), to(F.f)).multiply(this.pad0)); else { rot[20].copy(rot[9]).multiply(Q().setFromAxisAngle(this.curl, p.curl)); pos[20].copy(B[20]).sub(B[9]).applyQuaternion(rot[9]).add(pos[9]); rot[21].copy(rot[20]).multiply(Q().setFromAxisAngle(this.curl, p.curl * 0.8)); pos[21].copy(B[21]).sub(B[20]).applyQuaternion(rot[20]).add(pos[20]); }
    }
    for (const [i, k] of [[10, 0], [13, 1]]) { // feet stay where they are put, and the heel comes up when the leg runs out
      const f = p.feet[k], b0 = i === 10 ? -0.20 : 0.24, hj = pel.clone().add(B[i].clone().sub(B[0]).applyQuaternion(hipQ)), y = Q().setFromAxisAngle(up, f.yaw), ball = V(0, 0, 0.55).applyQuaternion(y).add(V(f.x, f.up, f.z)); let pt = f.pitch || 0, an, fq; for (let n = 0; n < 24; n++) { fq = y.clone().multiply(Q().setFromAxisAngle(V(1, 0, 0), pt)); an = ball.clone().add(V(0, 0.46, -0.55).applyQuaternion(fq)); if (an.distanceTo(hj) < (len.t + len.s) * 0.992) break; pt += 0.05; }
      const pole = V(0, 0, 0.85).applyQuaternion(y).addScaledVector(facing(p.hip), 0.4), [K, E] = reach(hj, an, len.t, len.s, pole), q1 = turnTo(dir[i].clone().applyQuaternion(hipQ), K.clone().sub(hj).normalize()).multiply(hipQ), q3 = turnTo(dir[i + 1].clone().applyQuaternion(q1), E.clone().sub(K).normalize()).multiply(q1); set(i, hj, q1); set(i + 1, K, q3); set(i + 2, E, fq.multiply(Q().setFromAxisAngle(up, -b0)));
    }
    const hp = chestP.clone().add(B[3].clone().sub(B[2]).applyQuaternion(chestQ)), headQ = Q().setFromEuler(new THREE.Euler(p.head.pitch, p.head.yaw, 0, 'YXZ')).slerp(chestQ, 0.18); set(3, hp, headQ); for (const i of [16, 17, 18]) set(i, hp.clone().add(B[i].clone().sub(B[3]).applyQuaternion(headQ)), headQ);
    return { pos, rot, head: hp };
  }
}

// A swinging ponytail: two weights on springs, worked out frame by frame
export class Tail {
  constructor(s) { this.s = s; this.l1 = s.B[17].distanceTo(s.B[16]); this.l2 = max(0.15, s.J.head[1] + (s.J.tail ?? 0) * s.J.headScale) && 0.55; }
  step(f, dt) {
    const { B, dir } = this.s, a = f.pos[16], hq = f.rot[16], d0 = dir[16].clone().applyQuaternion(hq).add(V(0, -0.35, 0)).normalize(), pull = (st, from, d, len, k, c) => { const goal = from.clone().addScaledVector(d, len); if (!st.x) { st.x = goal.clone(); st.v = V(); } for (let i = 0; i < 4; i++) { const h = dt / 4; st.v.addScaledVector(goal.clone().sub(st.x), k * h).multiplyScalar(Math.exp(-c * h)); st.x.addScaledVector(st.v, h); } const r = st.x.clone().sub(from).normalize(); st.x.copy(from).addScaledVector(r, len); return r; };
    this.a ||= {}; this.b ||= {}; const back = V(0, 0, 1).applyQuaternion(f.rot[2]), keep = (r, p, len) => { const e = p.clone().addScaledVector(r, len).sub(f.pos[2]).dot(back) + 0.56; if (e > 0) r.addScaledVector(back, -e / len).normalize(); return r; };
    const r1 = keep(pull(this.a, a, d0, this.l1, 150, 7), a, this.l1), q1 = turnTo(dir[16].clone().applyQuaternion(hq), r1).multiply(hq); f.rot[16].copy(q1); f.pos[17].copy(a).addScaledVector(r1, this.l1); const r2 = keep(pull(this.b, f.pos[17], r1.clone().add(V(0, -0.5, 0)).normalize(), this.l2, 95, 5), f.pos[17], this.l2); f.rot[17].copy(turnTo(dir[16].clone().applyQuaternion(q1), r2).multiply(q1)); return f;
  }
}
