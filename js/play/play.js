// Four players, a paddle ball and one point, ready to stand on any court. set(t) puts everything where it is at that moment.
import * as THREE from 'three';
import { lit } from '../kit.js';
import { bake, FPS, POSE, I } from './motion.js';
import { Figure } from './figure.js';
import { R } from './path.js';

export const KITS = {
  navy1: { skin: '#e3b591', hair: '#5b3a24', long: 1, hat: 'band', cap: '#e9e4d6', top: '#1f3150', sleeve: '#e9e4d6', trim: '#e9e4d6', legs: '#1d232c', stripe: '#e9e4d6', shoe: '#dfe3e6', sock: '#e9e4d6', glove: '#23292f', gloveR: '#23292f', paddle: '#d9662b', vest: 1, puffer: 1 },
  navy2: { skin: '#b67c55', hair: '#1f1713', hat: 'beanie', cap: '#26416b', pom: 0, top: '#223757', sleeve: '#223757', trim: '#e9e4d6', legs: '#3a4048', stripe: '#26416b', shoe: '#2b3138', sock: '#d8d8d4', glove: '#1d2126', gloveR: '#b67c55', paddle: '#23262b', yoke: 1 },
  red1: { skin: '#eac3a3', hair: '#8a5a33', hat: 'beanie', cap: '#b3372a', pom: 1, top: '#8e3027', sleeve: '#8e3027', trim: '#f0ead9', legs: '#23262b', stripe: '#a8362b', shoe: '#e8e8e4', sock: '#23262b', glove: '#23262b', gloveR: '#23262b', paddle: '#1f4f8c', yoke: 1 },
  red2: { skin: '#8a5a3c', hair: '#17110e', long: 1, hat: 'beanie', cap: '#f0ead9', pom: 1, top: '#98392c', sleeve: '#3a3f46', trim: '#f0ead9', legs: '#30343b', stripe: '#b3402f', shoe: '#b3402f', sock: '#30343b', glove: '#e9e4d6', gloveR: '#e9e4d6', paddle: '#2f6b4f', vest: 1, puffer: 1 },
};
const names = Object.keys(KITS), lerp = (a, b, k) => a + (b - a) * k;
const blob = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 0.5 } }, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float d = max(0., 1.-dot(u,u)); gl_FragColor = vec4(0.02,0.03,0.05, d*d*k); }' });

export class Play {
  constructor(point, { cast = true, trail = true, swap = false } = {}) {
    this.point = point; this.group = new THREE.Group(); this.b = bake(point); this.length = this.b.length; this.buf = new Float32Array(POSE); this.t = -1;
    this.figs = this.b.players.map((p, i) => { const k = names.includes(p.kit) ? p.kit : names[i % 4], f = new Figure(KITS[swap ? names[(names.indexOf(k) + 2) % 4] : k], p.scale); f.root.traverse(o => { if (o.isMesh) o.castShadow = cast; }); this.group.add(f.root); return f; });
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.blobs = this.figs.map(() => { const m = new THREE.Mesh(flat, blob()); m.renderOrder = 1; this.group.add(m); return m; }); this.spot = new THREE.Mesh(flat, blob()); this.spot.renderOrder = 1; this.group.add(this.spot);
    const sph = new THREE.SphereGeometry(1, 18, 12); this.ball = new THREE.Mesh(sph, lit(new THREE.MeshStandardMaterial({ color: '#d8f03a', roughness: 0.9, emissive: '#8a9a10', emissiveIntensity: 0.25 }))); this.ball.scale.setScalar(R); this.ball.castShadow = cast; this.group.add(this.ball);
    this.TR = 64; this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#e4ff4d', transparent: true, opacity: 0.16, depthWrite: false }), this.TR); this.trail.frustumCulled = false; this.trail.visible = trail; this.group.add(this.trail); this.group.traverse(o => { o.userData.play = 1; });
  }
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
    this.b.players.forEach((p, n) => { const d = p.data, a = i * POSE, b = a + POSE; for (let j = 0; j < POSE; j++) B[j] = lerp(d[a + j], d[b + j], k); this.figs[n].pose(B); this.blobs[n].position.set((B[I.pel] * 2 + B[I.footL] + B[I.footR]) / 4, 0.012, (B[I.pel + 2] * 2 + B[I.footL + 2] + B[I.footR + 2]) / 4); const w = Math.hypot(B[I.footL] - B[I.footR], B[I.footL + 2] - B[I.footR + 2]); this.blobs[n].scale.setScalar(1.15 + w * 0.32); this.blobs[n].material.uniforms.k.value = 0.62; });
    const q = this.b.ballAt(t, [0, 0, 0]); this.ball.position.set(...q); this.spot.position.set(q[0], 0.014, q[2]); const h = Math.max(0, q[1]); this.spot.scale.setScalar(0.17 + h * 0.022); this.spot.material.uniforms.k.value = 0.75 / (1 + h * 0.13);
    const live = t > this.b.ball.start && t < this.b.ball.end + 0.35, m = new THREE.Matrix4(); for (let j = 0; j < this.TR; j++) { const tt = t - (j + 1) * 0.0045, on = live && tt > this.b.ball.start && tt < this.b.ball.end; if (on) this.b.ball.at(tt, q); const s = on ? R * 0.92 * (1 - (j + 1) / (this.TR + 1)) : 0; m.makeScale(s, s, s).setPosition(q[0], q[1], q[2]); this.trail.setMatrixAt(j, m); } this.trail.instanceMatrix.needsUpdate = true;
    this.mark();
  }
  // a real ball is a speck from across the court, so draw it up to twice its size far away
  see(cam) { this.ball.scale.setScalar(R * Math.min(2, Math.max(1, cam.position.distanceTo(this.ball.getWorldPosition(this.tmp ||= new THREE.Vector3())) / 24))); }
  // the words for what is happening now
  note(t = this.t) { let s = ''; for (const e of this.point.ball) if (e.note && t >= e.t - (e.type === 'hit' ? 0.12 : 0)) s = e.note; return s; }
  dispose() { this.figs.forEach(f => f.dispose()); this.group.traverse(o => o.geometry?.dispose()); this.group.removeFromParent(); }
}
