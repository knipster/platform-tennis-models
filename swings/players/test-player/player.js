// The test player: a figure with its own shorter arms and its own shots, drawn from character.glb. See shots.js for its moves and fit.js for how it
// borrows any other swing.
import * as THREE from 'three';
import { SHOTS, READY, FPS, bake, ballAt } from './shots.js';
import { BONES, binds } from './rig.js';
import { shotFor, SIZE } from './fit.js';

export const id = 'test-player', name = 'Test player', extras = [['ready', 'Ready'], ['pose', 'Standing'], ['hand', 'Hand up']], first = 'pose';
const MOVES = { ready: { name: 'Ready', length: 4, hold: true, swing: [[0, ...READY]], body: [[0, 0, 2.74, 0, 0, 0.34]], steps: [], look: [0, 4, 15] }, pose: SHOTS.pose, hand: SHOTS.hand };

function readGlb(buf) { // only what character.glb uses
  const d = new DataView(buf), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), base = 28 + n, T = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, S = { SCALAR: 1, VEC3: 3, VEC4: 4 };
  const attr = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return new THREE.BufferAttribute(new T[a.componentType](buf, base + v.byteOffset, a.count * S[a.type]), S[a.type], !!a.normalized); };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), body = new THREE.Group();
  for (const q of j.nodes) if (q.mesh !== undefined && q.skin !== undefined) { const p = j.meshes[q.mesh].primitives[0], g = new THREE.BufferGeometry(); for (const [a, b] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['color', 'COLOR_0'], ['skinIndex', 'JOINTS_0'], ['skinWeight', 'WEIGHTS_0']]) g.setAttribute(a, attr(p.attributes[b])); g.setIndex(attr(p.indices)); const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; body.add(m); }
  body.scale.setScalar(SIZE); return { body, joints: j.asset.extras.joints };
}
async function fetchAll(url, progress) {
  const r = await fetch(url); if (!r.ok) throw Error(r.status); if (!r.body) return r.arrayBuffer(); const rd = r.body.getReader(), parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; progress?.(Math.min(1, got / 5.84e6)); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
}
export async function load(progress) {
  const { body, joints } = readGlb(await fetchAll(new URL('./character.glb', import.meta.url), progress)), root = new THREE.Group(), clips = {}, q = new THREE.Quaternion(), r = new THREE.Quaternion(); root.add(body); root.rotation.y = Math.PI;
  const B = binds(joints), bones = B.map((p, i) => { const b = new THREE.Bone(); b.name = BONES[i] + ' joint'; b.position.set(...p); body.add(b); return b; }), sk = new THREE.Skeleton(bones, B.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))); body.traverse(o => { if (o.isSkinnedMesh) o.bind(sk, new THREE.Matrix4()); }); // one bone for each joint, all side by side: shots.js gives every joint's own place and turn
  return {
    root, hands: { paddle: bones[6], free: bones[9] }, height: () => 5.8 * SIZE,
    clip(what, hand, level) {
      const S = MOVES[what] || shotFor(what, level), key = MOVES[what] ? what : what + level, c = clips[key] ||= bake(S, joints), m = hand === 'left' ? -1 : 1; // a left-hander is the same player in a mirror
      return { length: S.length, hit: S.hit ?? null, high: !!S.over || S.wave, ballSize: 0.125 * SIZE,
        draw(t) { root.scale.x = m; const i = Math.min(c.frames.length - 1, Math.max(0, t * FPS)), n = Math.floor(i), a = c.frames[n], b = c.frames[Math.min(c.frames.length - 1, n + 1)], u = i - n; bones.forEach((bone, j) => { const o = j * 7; bone.position.set(a[o] + (b[o] - a[o]) * u, a[o + 1] + (b[o + 1] - a[o + 1]) * u, a[o + 2] + (b[o + 2] - a[o + 2]) * u); bone.quaternion.copy(q.fromArray(a, o + 3).slerp(r.fromArray(b, o + 3), u)); }); },
        ballAt(t) { const p = ballAt(S, t, c.hit); return p && [-p[0] * SIZE * m, p[1] * SIZE, -p[2] * SIZE]; } };
    },
    tick(ms) { const w = (ms / 1000 + 0.7) % 3.9; bones[18].scale.y = w < 0.16 ? 1 - Math.sin(w / 0.16 * Math.PI) * 0.92 : 1; }, // a blink now and then
  };
}
