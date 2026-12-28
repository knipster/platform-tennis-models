// Holds one loaded place: scene, camera, light, and per frame updates. No page code in here.
import * as THREE from 'three';
import { U, materials } from './kit.js';
import { Sky, createRidge, createFlurry, TIMES } from './nature.js';
import { SCENES, FLY } from './scenes.js';
import { Play } from './play/play.js'; import { FPS, POSE, I } from './play/motion.js';
import { POINTS } from '../points/list.js';
import { Club } from './club.js';
import { gather, lookOf, shaped, toil } from './play/crew.js';
import { nobody } from './play/player.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class View {
  constructor(renderer, { shadow = 2048, fine = false } = {}) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1.6, 0.25, 1500); this.shadow = shadow; this.fine = fine; this.target = new THREE.Vector3(); this.time = 0; this.px = 900; this.plays = []; this.players = false; this.playT = 0; this.rate = 1; this.club = null; this.picks = {}; // what each club's courts were last set to
    this.sky = new Sky(this.scene, renderer, { shadow }); this.ridge = createRidge(this.scene); this.scene.add(this.ridge); this.flurry = createFlurry(); this.flurry.visible = false; this.scene.add(this.flurry);
    this.sky.onset = (win, lamp) => { const m = materials(); m.interior.color.setScalar(0.25 + 1.0 * win); m.glow.color.setScalar(0.35 + 1.75 * win); m.lamp.color.set('#fff0d2').multiplyScalar(0.55 + 5 * lamp); m.glass.opacity = 0.34 - 0.24 * win; this.site?.halos.forEach(h => h.material.uniforms.k.value = (h.userData.lamp ? lamp : win) * h.userData.strength); this.ridge.material.uniforms.hem.value.copy(this.sky.hemi.color).multiplyScalar(0.75); this.site?.smokes.forEach(s => s.userData.c.copy(this.scene.fog.color).lerp(new THREE.Color('#ffffff'), 0.25)); this.flurry.material.uniforms.c.value.copy(this.scene.fog.color).lerp(new THREE.Color('#ffffff'), 0.5); };
  }
  load(id) {
    if (this.site) { if (this.club) { this.picks[this.id] = this.club.choices; this.club.dispose(); this.club = null; } this.plays.forEach(p => p.dispose()); this.plays = []; this.scene.remove(this.site.root); this.dispose(this.site.root); }
    this.id = id; const s = this.site = SCENES[id].make(); this.scene.add(s.root); this.sky.bounce = s.bounce || null; this.sky.bearing = s.bearing || null; [this.scene.fog.near, this.scene.fog.far] = s.haze || [170, 760]; const low = s.ridge || 1; this.ridge.scale.y = low; this.ridge.position.y = 105 * low - 45; /* flat country has a low skyline, on the same foot */ const c = this.sky.sun.shadow.camera; c.left = c.bottom = -s.reach; c.right = c.top = s.reach; c.near = s.follow ? -420 : 10; c.far = s.follow ? 940 : 520; this.sky.sun.shadow.bias = s.follow ? -0.0002 : -0.0004; this.lit = null; c.updateProjectionMatrix(); this.sky.sun.target.position.copy(s.target).setY(4); if (this.sky.t >= 0) { this.sky.envT = -9; this.sky.set(this.sky.t); } this.target.copy(s.target); this.scale(); this.playT = 0;
    if (s.courts.length) { this.club = new Club(s, POINTS, { choices: this.picks[id] || s.opens || (s.courts.length === 1 ? ['none'] : []), random: this.random, fine: this.fine }); s.root.add(this.club.group); } this.setPlayers(false); return s;
  }
  // watching one point on the single court, with its own clock. Otherwise the courts play what they are set to, in club.js
  setPlayers(on) {
    this.players = on; const s = this.site; if (on && !this.plays.length) { const p = new Play(POINTS[this.pick || 0].point, { four: this.club.courts[0].four, fine: this.fine }); s.courts[0].group.add(p.group); this.plays = [p]; }
    this.plays.forEach(p => { p.group.visible = on; }); this.club?.show(!on); if (on) this.playAt(this.playT);
  }
  // true once the four on the single court are ready to play a point. Until then, ask again
  watchable(i = this.pick || 0) { const four = this.club.courts[0].four, b = gather(POINTS[i].point, four), s = four.map(p => shaped(lookOf(p), 1)).every(v => v); toil(12); return !!b && s; }
  // which point is played on the single court
  choose(i) { if (i === (this.pick || 0)) return; this.pick = i; if (this.site?.courts.length === 1) { this.plays.forEach(p => p.dispose()); this.plays = []; this.playT = 0; this.setPlayers(this.players); } }
  playAt(t) { this.playT = t; for (const p of this.plays) p.set(t); }
  // while the place is still hidden: have the graphics card prepare everything in it, wherever it stands, so that nothing waits for that once it shows. pause: lets the page breathe
  begin() { if (this.club) { this.extra ||= nobody(); for (const m of this.extra) m.castShadow = this.club.cast; this.site.courts[0].group.add(...this.extra); } this.r.compile(this.scene, this.cam); }
  async warm(pause) {
    const r = this.r, gl = r.getContext(), from = performance.now(), late = () => performance.now() - from > 15000, still = [];
    this.begin(); while (r.info.programs.some(p => !p.isReady()) && !late()) await pause();
    this.scene.traverseVisible(o => { if (o.frustumCulled) { o.frustumCulled = false; still.push(o); } }); r.shadowMap.needsUpdate = true; this.render(); for (const o of still) o.frustumCulled = true;
    this.extra?.forEach(m => m.removeFromParent());
    r.shadowMap.needsUpdate = true; this.render(); const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED && !late()) await pause(); gl.deleteSync(done);
    for (let i = 0; i < 3; i++) { await pause(); this.render(); } // whoever got ready meanwhile comes on now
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
  // a camera behind the servers that leans with the ball. c holds where it stands (p) and looks (t)
  chase(c, dt) {
    const P = this.plays[0], b = P.ball.position, k = 1 - Math.exp(-dt * 2.6), H = 3.5;
    // climb and step back while either near player is at the baseline, so a pair lobbing from the back stays in the picture
    const i = Math.min(P.b.frames - 1, Math.max(0, Math.round(P.t * FPS))) * POSE + I.pel + 2, up = Math.min(1, Math.max(0, (Math.max(...P.b.players.map(p => p.end === 'near' ? p.data[i] : 0)) - 12) / 9));
    c.p.lerp(V(b.x * (0.4 + up * 0.1), 15 + H + up * 13 + Math.max(0, b.y - 14) * 0.1, (this.cam.aspect < 1 ? 29.3 : 32.5) + up * 12 - Math.max(0, -b.z - 8) * 0.12), k); c.t.lerp(V(b.x * 0.55, H + Math.min(4, b.y * 0.22), b.z * 0.32 - 2 + up * 5), k);
    this.look(c.p.toArray(), c.t.toArray(), 50);
  }
  // move the players on; with loop they start the point again when it ends
  play(dt, loop = true) { if (this.club && !this.players) return this.club.tick(dt); const n = this.plays[0]?.length; if (!n || !this.players) return; let t = this.playT + dt * this.rate; if (t >= n) t = loop ? t % n : n; this.playAt(t); }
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
  // a place too wide for one map of shadows: the map goes where the camera looks, and is wide or fine as the camera is far or near
  follow() {
    const c = this.cam, d = c.getWorldDirection(V(0, 0, 0)), g = this.site.target.y, down = d.y < -0.02 ? (c.position.y - g) / -d.y : 1e9, far = Math.min(down, 70 + Math.max(0, c.position.y - g) * 1.6, 420), R = [95, 150, 260, 430].find(r => r > far * 0.95) || 430, p = c.position.clone().addScaledVector(d, far * 0.8).setY(4), L = this.lit; if (L && L.R === R && L.p.distanceTo(p) < R * 0.16) return;
    this.lit = { R, p }; const q = this.sky.sun.shadow.camera; q.left = q.bottom = -R; q.right = q.top = R; q.updateProjectionMatrix(); this.sky.aim(p); this.r.shadowMap.needsUpdate = true;
  }
  render() { if (this.site.follow && this.sky.dir) this.follow(); if (!this.players) this.club?.see(this.cam, this.h); if (this.site.loose) this.site.loose.visible = !this.players && !this.club.busy; if (this.club) for (const c of this.club.courts) { const m = this.site.courts[c.i].loose; if (m) m.visible = !this.players && c.at < 0; } for (const p of this.plays) if (p.group.visible) p.see(this.cam, this.h); this.sky.dome.position.copy(this.cam.position); this.r.render(this.scene, this.cam); }
}
export { SCENES, FLY, TIMES };
