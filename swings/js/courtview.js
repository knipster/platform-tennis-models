// The court around the player on the swing test page: deck, lines, net and screens, where the ball came down, and the way it went.
import * as THREE from 'three';
import { COURT } from '../../site/js/play/path.js';
import { netTop } from './spin.js';

export function courtView() {
  const root = new THREE.Group(), X = COURT.sideX, Z = COURT.backZ, add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); root.add(o); return o; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more });
  add(box(X * 2, 0.24, Z * 2), std('#3b7f6c'), 0, -0.125, 0).receiveShadow = true;
  const white = std('#eef0ec'), line = (w, d, x, z) => add(box(w, 0.01, d), white, x, 0.001, z), W = 1 / 6; for (const s of [-1, 1]) { line(W, COURT.z * 2, s * (COURT.x - W / 2), 0); line(COURT.x * 2, W, 0, s * (COURT.z - W / 2)); line(COURT.x * 2, W, 0, s * COURT.service); } line(W, COURT.service * 2, 0, 0);
  // the net, lower in the middle
  const n = 12, half = 11.5, p = [], q = [], net = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const a = -half + 2 * half * i / n, b = -half + 2 * half * (i + 1) / n, A = netTop(a), B = netTop(b); p.push(a, 0.1, 0, b, 0.1, 0, b, B, 0, a, 0.1, 0, b, B, 0, a, A, 0); q.push(a, A - 0.16, 0.02, b, B - 0.16, 0.02, b, B, 0.02, a, A - 0.16, 0.02, b, B, 0.02, a, A, 0.02); }
  net.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); root.add(new THREE.Mesh(net, new THREE.MeshBasicMaterial({ color: '#161a18', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }))); const band = new THREE.BufferGeometry(); band.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); root.add(new THREE.Mesh(band, new THREE.MeshBasicMaterial({ color: '#eceae0', side: THREE.DoubleSide })));
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.11, 0.11, 3.15, 12), std('#161a18'), s * half, 1.57, 0);
  // the screens, as posts and rails with a little wire between them, so that they don't hide anything
  const l = [], H = COURT.wall, bar = (...v) => l.push(...v); for (const s of [-1, 1]) { for (let z = -Z; z <= Z; z += 6) bar(s * X, 0, z, s * X, H, z); for (let x = -X; x <= X; x += 6) bar(x, 0, s * Z, x, H, s * Z); for (const y of [4, 8, H]) bar(s * X, y, -Z, s * X, y, Z, -X, y, s * Z, X, y, s * Z); }
  const rails = new THREE.BufferGeometry(); rails.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); root.add(new THREE.LineSegments(rails, new THREE.LineBasicMaterial({ color: '#1b2438', transparent: true, opacity: 0.4 })));
  const ring = add(new THREE.RingGeometry(0.42, 0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23c' }), 0, 0.02, 0); ring.visible = false;
  const MAX = 240, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#f4f7d0' }), MAX), M = new THREE.Matrix4(); dots.frustumCulled = false; dots.count = 0; root.add(dots); let way = [], mark = null;
  root.visible = false; return { root,
    // flight: see flightOf in setup.js. The player's own spot is the middle of the page, so the court moves instead
    set(f) { root.position.set(-f.x, 0, -f.z); way = f.way.slice(0, MAX); way.forEach(([, at], i) => dots.setMatrixAt(i, M.makeTranslation(...at))); dots.instanceMatrix.needsUpdate = true; mark = f.lands; ring.position.set(mark.at[0], 0.02, mark.at[2]); },
    at(t) { let n = 0; while (n < way.length && way[n][0] <= t) n++; dots.count = n; ring.visible = !!mark && t >= mark.t; },
  };
}
