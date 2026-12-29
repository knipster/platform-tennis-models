// Four players, a paddle ball and one point, ready to stand on any court. set(t) puts everything where it is at that moment.
import * as THREE from 'three';
import { lit } from '../kit.js';
import { FPS, POSE, I } from './motion.js';
import { Player } from './player.js';
import { deal, gather, lookOf, shaped } from './crew.js';
import { R } from './path.js';

export { KITS } from './kits.js';
const lerp = (a, b, k) => a + (b - a) * k;
const blob = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 0.5 } }, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float d = max(0., 1.-dot(u,u)); gl_FragColor = vec4(0.02,0.03,0.05, d*d*k); }' });

// how many pixels tall somebody six feet high is, standing at p
export const tall = (cam, px, p) => 6 * px / (2 * Math.tan(cam.fov * Math.PI / 360)) / Math.max(1, cam.position.distanceTo(p));
const _pm = new THREE.Matrix4(), _pq = [0, 0, 0];
export class Play {
  // four: who plays, as crew.js deals them, the first two against the last two
  constructor(point, { cast = true, trail = true, four = deal(1)[0], fine = false } = {}) {
    this.point = point; this.group = new THREE.Group(); this.four = four; this.fine = fine; this.b = gather(point, four, 0, true); this.length = this.b.length; this.buf = new Float32Array(POSE); this.t = -1;
    this.figs = this.b.players.map((p, i) => { const f = new Player(lookOf(four[this.b.order[i]]), null, 1); f.mesh.castShadow = cast; this.group.add(f.root); return f; });
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.blobs = this.figs.map(() => { const m = new THREE.Mesh(flat, blob()); m.renderOrder = 1; this.group.add(m); return m; }); this.spot = new THREE.Mesh(flat, blob()); this.spot.renderOrder = 1; this.group.add(this.spot);
    const sph = new THREE.SphereGeometry(1, 18, 12); this.ball = new THREE.Mesh(sph, lit(new THREE.MeshStandardMaterial({ color: '#d8f03a', roughness: 0.9, emissive: '#8a9a10', emissiveIntensity: 0.25 }))); this.ball.scale.setScalar(R); this.ball.castShadow = cast; this.group.add(this.ball);
    this.TR = 64; this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#e4ff4d', transparent: true, opacity: 0.16, depthWrite: false }), this.TR); this.trail.frustumCulled = false; this.trail.visible = trail; this.group.add(this.trail); this.group.traverse(o => { o.userData.play = 1; });
  }
  // in the server's free hand until the toss
  ballAt(t, out) { const b = this.b, p = b.players[b.held]; if (p && t < b.toss.t) { const o = Math.min(b.frames - 1, Math.max(0, Math.round(t * FPS))) * POSE + I.off; for (let j = 0; j < 3; j++) out[j] = p.data[o + j]; out[1] += 0.12; return out; } return b.ball.at(Math.min(t, b.ball.end), out); }
  // each shot's flight as a thin line, with a ring at every bounce and screen
  paths() {
    if (this.lines) return this.lines; const G = this.lines = new THREE.Group(), ev = this.b.ball.ev; let from = null; this.shots = [];
    const mat = [0.95, 0.22].map(o => new THREE.MeshBasicMaterial({ color: '#e4ff4d', transparent: true, opacity: o, depthWrite: false, toneMapped: false })); this.pmat = mat;
    for (const e of ev) { if (e.type !== 'hit' && e.type !== 'dead' && e.type !== 'air') continue; if (from) { const P = [], n = Math.ceil((e.t - from.t) * 40), g = new THREE.Group(), p = [0, 0, 0]; for (let i = 0; i <= n; i++) { this.b.ball.at(from.t + (e.t - from.t) * i / n, p); P.push(new THREE.Vector3(...p)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 2, 0.035, 6), mat[1]));
      for (const q of ev) if (q.t > from.t && q.t <= e.t && ['bounce', 'screen', 'dead'].includes(q.type)) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 28), mat[1]); m.position.set(...q.at); if (q.type !== 'screen') { m.rotation.x = Math.PI / 2; m.position.y = 0.05; } else if (Math.abs(Math.abs(q.at[0]) - 15) < Math.abs(Math.abs(q.at[2]) - 30)) m.rotation.y = Math.PI / 2; g.add(m); }
      this.shots.push({ a: from.t, b: e.t, g }); G.add(g); } from = e; }
    this.group.add(G); this.mark(); return G;
  }
  mark() { if (this.lines) for (const s of this.shots) { s.g.visible = this.t >= s.a; const m = this.pmat[this.t < s.b ? 0 : 1]; s.g.children.forEach(c => { c.material = m; }); } }
  set(t) {
    t = Math.min(this.length, Math.max(0, t)); this.t = t; const u = Math.min(this.b.frames - 1.001, t * FPS), i = Math.floor(u), k = u - i, B = this.buf;
    const pls = this.b.players;
    for (let n = 0; n < pls.length; n++) { const d = pls[n].data, a = i * POSE, b = a + POSE; for (let j = 0; j < POSE; j++) B[j] = lerp(d[a + j], d[b + j], k); this.figs[n].pose(B, 0, t); this.blobs[n].position.set((B[I.pel] * 2 + B[I.footL] + B[I.footR]) / 4, 0.012, (B[I.pel + 2] * 2 + B[I.footL + 2] + B[I.footR + 2]) / 4); const w = Math.hypot(B[I.footL] - B[I.footR], B[I.footL + 2] - B[I.footR + 2]); this.blobs[n].scale.setScalar(1.15 + w * 0.32); this.blobs[n].material.uniforms.k.value = 0.62; }
    const q = this.ballAt(t, _pq); this.ball.position.set(q[0], q[1], q[2]); this.spot.position.set(q[0], 0.014, q[2]); const h = Math.max(0, q[1]); this.spot.scale.setScalar(0.17 + h * 0.022); this.spot.material.uniforms.k.value = 0.75 / (1 + h * 0.13);
    const live = t > this.b.ball.start && t < this.b.ball.end + 0.35; for (let j = 0; j < this.TR; j++) { const tt = t - (j + 1) * 0.0045, on = live && tt > this.b.ball.start && tt < this.b.ball.end; if (on) this.b.ball.at(tt, q); const s = on ? R * 0.92 * (1 - (j + 1) / (this.TR + 1)) : 0; _pm.makeScale(s, s, s).setPosition(q[0], q[1], q[2]); this.trail.setMatrixAt(j, _pm); } this.trail.instanceMatrix.needsUpdate = true;
    this.mark();
  }
  // a real ball is a speck from across the court, so draw it up to twice its size far away
see(cam, px = 0) {
    this.ball.scale.setScalar(R * Math.min(2, Math.max(1, cam.position.distanceTo(this.ball.getWorldPosition(this.tmp ||= new THREE.Vector3())) / 24)));
    if (this.fine && px) this.figs.forEach(f => { const c = f.c.pelvis, h = tall(cam, px, this.group.localToWorld(this.tmp.set(c.x, 3, c.z))), q = h > (f.detail === 2 ? 430 : 520) ? 2 : 1; if (q !== f.detail && shaped(f.look, q, 4)) f.set(f.look, q); });
  }
  // the words for what is happening now
  note(t = this.t) { let s = ''; for (const e of this.point.ball) if (e.note && t >= e.t - (e.type === 'hit' ? 0.12 : 0)) s = e.note; return s; }
  dispose() { this.figs.forEach(f => f.dispose()); this.group.traverse(o => o.geometry?.dispose()); this.group.removeFromParent(); }
}
