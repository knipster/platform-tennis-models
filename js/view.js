// Holds one loaded place: scene, camera, light, and per frame updates. No page code in here.
import * as THREE from 'three';
import { U, materials } from './kit.js';
import { Sky, createRidge, createFlurry, TIMES } from './nature.js';
import { SCENES, FLY } from './scenes.js';

export class View {
  constructor(renderer, { shadow = 2048 } = {}) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1.6, 0.25, 1500); this.shadow = shadow; this.target = new THREE.Vector3(); this.time = 0; this.px = 900;
    this.sky = new Sky(this.scene, renderer, { shadow }); this.ridge = createRidge(this.scene); this.scene.add(this.ridge); this.flurry = createFlurry(); this.flurry.visible = false; this.scene.add(this.flurry);
    this.sky.onset = (win, lamp) => { const m = materials(); m.interior.color.setScalar(0.25 + 1.0 * win); m.glow.color.setScalar(0.35 + 1.75 * win); m.lamp.color.set('#fff0d2').multiplyScalar(0.55 + 5 * lamp); m.glass.opacity = 0.34 - 0.24 * win; this.site?.halos.forEach(h => h.material.uniforms.k.value = (h.userData.lamp ? lamp : win) * h.userData.strength); this.ridge.material.uniforms.hem.value.copy(this.sky.hemi.color).multiplyScalar(0.75); this.site?.smokes.forEach(s => s.userData.c.copy(this.scene.fog.color).lerp(new THREE.Color('#ffffff'), 0.25)); this.flurry.material.uniforms.c.value.copy(this.scene.fog.color).lerp(new THREE.Color('#ffffff'), 0.5); };
  }
  load(id) {
    if (this.site) { this.scene.remove(this.site.root); this.dispose(this.site.root); }
    this.id = id; const s = this.site = SCENES[id].make(); this.scene.add(s.root); const c = this.sky.sun.shadow.camera; c.left = c.bottom = -s.reach; c.right = c.top = s.reach; c.updateProjectionMatrix(); this.sky.sun.target.position.copy(s.target).setY(4); if (this.sky.t >= 0) { this.sky.envT = -9; this.sky.set(this.sky.t); } this.target.copy(s.target); this.scale(); return s;
  }
  dispose(root) { root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
  size(w, h, px = h) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.h = px; this.scale(); }
  scale() { const px = (this.h || 900) / (2 * Math.tan(this.cam.fov * Math.PI / 360)); this.scene.traverse(o => { if (o.isPoints && o.material.uniforms?.px) o.material.uniforms.px.value = px; }); }
  // on tall phone screens widen the view so the subject still fits
  fov(f) { const a = this.cam.aspect; this.cam.fov = a < 1 ? Math.min(82, 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, 1.15 / a ** 0.55)) * 180 / Math.PI) : f; this.cam.updateProjectionMatrix(); this.scale(); }
  look(p, t, f = 50) { this.cam.position.set(...p); this.target.set(...t); this.cam.lookAt(this.target); this.baseFov = f; this.fov(f); }
  // a tall phone screen sees less to the sides, so stand further back for the wide views
  spot(i) { const c = this.site.cams[i], d = Math.hypot(...c.p.map((v, k) => v - c.t[k])), a = this.cam.aspect, k = a < 1 && d > 38 ? 1 + 0.45 * Math.min(1, (1 - a) / 0.52) : 1; return { p: c.p.map((v, j) => c.t[j] + (v - c.t[j]) * k), t: c.t, fov: c.fov || 50 }; }
  goto(i) { const c = this.spot(i); this.look(c.p, c.t, c.fov); }
  tick(dt, abs) { this.time = abs ?? this.time + dt; U.uTime.value = this.time; }
  fly(t) {
    if (!this.path) { const K = FLY.keys, n = K.length, tan = (g) => K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(n - 1, i + 1)]; return g(k).map((_, j) => (g(b)[j] - g(a)[j]) / (b[0] - a[0]) * (i === 0 || i === n - 1 ? 0.55 : 1)); }); this.path = { p: tan(k => k[1]), t: tan(k => k[2]), f: tan(k => [k[3]]) };
      // headings, unwound so the camera always turns the short way and pans level instead of dipping
      let y = 0; this.head = K.map((k, i) => { const d = k[2].map((v, j) => v - k[1][j]), h = Math.atan2(d[0], -d[2]); y = i ? y + Math.atan2(Math.sin(h - y), Math.cos(h - y)) : h; return [y, Math.atan2(d[1], Math.hypot(d[0], d[2])), Math.hypot(...d)]; }); this.path.h = tan(k => this.head[K.indexOf(k)]); }
    const K = FLY.keys; t = Math.min(FLY.length, Math.max(0, t)); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, H = (x, y, m, n) => x.map((_, j) => (2 * u3 - 3 * u2 + 1) * x[j] + (u3 - 2 * u2 + u) * h * m[j] + (-2 * u3 + 3 * u2) * y[j] + (u3 - u2) * h * n[j]);
    const P = H(a[1], b[1], this.path.p[i], this.path.p[i + 1]), T = H(a[2], b[2], this.path.t[i], this.path.t[i + 1]), w = Math.min(1, Math.max(0, (t - 16) / 4)), e = w * w * (3 - 2 * w);
    if (e > 0) { const [y, q, d] = H(this.head[i], this.head[i + 1], this.path.h[i], this.path.h[i + 1]); [P[0] + Math.sin(y) * Math.cos(q) * d, P[1] + Math.sin(q) * d, P[2] - Math.cos(y) * Math.cos(q) * d].forEach((v, j) => { T[j] += (v - T[j]) * e; }); }
    this.look(P, T, H([a[3]], [b[3]], this.path.f[i], this.path.f[i + 1])[0]);
    const L = FLY.light; let j = 0; while (j < L.length - 2 && t > L[j + 1][0]) j++; const q = Math.min(1, Math.max(0, (t - L[j][0]) / (L[j + 1][0] - L[j][0]))); this.sky.set(L[j][1] + (L[j + 1][1] - L[j][1]) * q);
  }
  render() { this.sky.dome.position.copy(this.cam.position); this.r.render(this.scene, this.cam); }
}
export { SCENES, FLY, TIMES };
