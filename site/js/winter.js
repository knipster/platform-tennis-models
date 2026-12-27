// A real place under snow on uneven ground: the snow cover with cleared paths and asphalt, snow banks, hedges,
// fieldstone and clapboard, wooden stands, and people to sit on them.
import * as THREE from 'three';
import { lit, materials } from './kit.js';
import { rng } from './textures.js';
import { vnoise } from './nature.js';
import { cover, edge, NOISE } from './summer.js';
import { Figure } from './play/figure.js';
import { POSE, I } from './play/motion.js';

const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;

/* ------------------------------------------------------------ the ground */
// a ground height with the snow a plough leaves along the edges of the asphalt
export const banked = (hf, paved, high = 1.2) => (x, z) => {
  let d = 99; for (const p of paved) d = Math.min(d, edge(p, x, z)); const h = hf(x, z);
  return d < -0.5 || d > 7 ? h : h + high * Math.exp(-(((d - 2.4) / 1.5) ** 2)) * (0.35 + 1.1 * vnoise(x * 0.3 + 4, z * 0.3));
};
// shapes as for createLand in summer.js. `rocks` here are surfaces the wind has half cleared, such as tennis courts
export function createSnowLand(hf, shapes, box, res = 250) {
  const g = new THREE.PlaneGeometry(2, 2, res, res).rotateX(-Math.PI / 2), P = g.attributes.position, w = (s) => Math.sign(s) * (120 * Math.abs(s) + 730 * Math.pow(Math.abs(s), 4));
  for (let i = 0; i < P.count; i++) { const x = w(P.getX(i)) - 30, z = w(P.getZ(i)); P.setXYZ(i, x, hf(x, z), z); } g.computeVertexNormals();
  const u = { uMap: { value: cover(shapes, box) }, uBox: { value: new THREE.Vector3(...box) }, uN: { value: materials().snow.normalMap } };
  const extra = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMap, uN; uniform vec3 uBox; float gSnow; ${NOISE}`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 q = vWP.xz, at = (q-uBox.xy)/uBox.z; float dist = length(vViewPosition), near = smoothstep(150.,25.,dist);
      vec2 rough = vec2(vn(q*.55)+vn(q*1.7)*.5, vn(q*.55+31.)+vn(q*1.7+31.)*.5) - .75;
      vec4 c0 = texture2D(uMap, at + rough*.7/uBox.z, -1.), c1 = texture2D(uMap, at); bool off = any(lessThan(at,vec2(0.))) || any(greaterThan(at,vec2(1.)));
      if(off){ c0 = vec4(0.,0.,0.,1.); c1 = vec4(0.); }
      float court = smoothstep(.35,.65,c1.r), path = smoothstep(.35,.65,c0.g), tar = smoothstep(.3,.7,c0.b), wood = smoothstep(.15,.85,texture2D(uMap, at + rough*9./uBox.z).a); if(off) wood = 1.;
      float n1 = vn(q*.045), n2 = vn(q*.22+7.), n3 = vn(q*2.3), n4 = vn(q*9.), drift = vn(q*.13+3.)*.5+n2*.3+n3*.2;
      vec3 snow = vec3(.90,.93,.98)*(.94+.08*vn(q*.35)); gSnow = 1.; vec3 c = snow;
      float bare = smoothstep(.70,.80,drift)*(1.-court)*.75; c = mix(c, mix(vec3(.17,.145,.075),vec3(.24,.20,.11),n3), bare); gSnow -= bare*.8;   // grass through thin snow
      float litter = wood*smoothstep(.52,.70,vn(q*.4+5.)*.6+n3*.4)*.62; c = mix(c, vec3(.15,.11,.075)*(.7+.6*n4), litter); gSnow -= litter*.7;
      float blown = court*smoothstep(.40,.66,vn(vec2(q.x*.05,q.y*.16)+9.)*.62+vn(q*.5)*.24+n3*.14)*.72; c = mix(c, vec3(.13,.185,.16)*(.85+.3*n4), blown); gSnow -= blown*.7;
      vec2 cell = q/vec2(3.1,2.2); cell.x += .37*mod(floor(cell.y),3.); vec2 tf = fract(cell); float joint = smoothstep(.0,.035,min(tf.x,1.-tf.x))*smoothstep(0.,.05,min(tf.y,1.-tf.y)), id = h2(floor(cell));
      vec3 flag = mix(mix(vec3(.17,.19,.22),vec3(.29,.27,.23),id),vec3(.27,.20,.15),step(.82,id))*(.8+.35*vn(q*7.))*mix(1.,mix(.5,1.,joint),near); flag = mix(flag, snow, smoothstep(.56,.80,vn(q*.9)*.6+vn(q*3.7)*.4)*.7); c = mix(c, flag, path); gSnow *= 1.-path*.8;
      vec3 road = vec3(.075,.078,.088)*(.8+.4*n2)*(.85+.3*mix(.5,n4,near)); road = mix(road, vec3(.62,.65,.70), smoothstep(.55,.82,vn(q*vec2(.3,.09)+2.)*.55+vn(q*1.1)*.3+n4*.15)*.6); c = mix(c, road, tar); gSnow *= 1.-tar*.85;
      diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, roughness, gSnow);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { vec3 a = texture2D(uN, vWP.xz/11.).xyz*2.-1., b = texture2D(uN, vWP.zx/47.).xyz*2.-1.; vec2 k = (a.xy*.32*smoothstep(160.,20.,length(vViewPosition))+b.xy*.42)*mix(.15,1.,clamp(gSnow,0.,1.));
        normal = normalize(normal + (viewMatrix*vec4(k.x,0.,k.y,0.)).xyz); }`);
  };
  extra.key = 'snowland'; const m = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ roughness: 0.86 }), extra)); m.receiveShadow = true; m.frustumCulled = false; m.userData.map = u.uMap.value; return m;
}

/* ------------------------------------------------------------ surfaces */
// brown, gold and grey fieldstone in pale mortar. One tile is 6 ft square
let FIELD; export function fieldstone(size = 512) {
  if (FIELD) return FIELD; const r = rng(23), n = 8, S = [], tones = [[0.38, 0.37, 0.36], [0.45, 0.41, 0.35], [0.47, 0.47, 0.47], [0.52, 0.47, 0.39], [0.32, 0.32, 0.33], [0.50, 0.37, 0.26], [0.57, 0.54, 0.48], [0.41, 0.40, 0.39], [0.36, 0.36, 0.38], [0.49, 0.45, 0.40]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) S.push([(i + 0.5 + (r() - 0.5) * 0.8 + (j % 2) * 0.45) / n % 1, (j + 0.5 + (r() - 0.5) * 0.7) / n, tones[r() * tones.length | 0], 0.8 + r() * 0.4]);
  const N = size * size, map = new Uint8Array(N * 4), H = new Float32Array(N), nor = new Uint8Array(N * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size; let a = 9, b = 9, s = S[0]; for (const q of S) { let dx = Math.abs(u - q[0]), dy = Math.abs(v - q[1]); dx = Math.min(dx, 1 - dx) * 0.82; dy = Math.min(dy, 1 - dy) * 1.22; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; s = q; } else if (d < b) b = d; }
    const w = (k) => vnoise(u * k * 8 % (k * 8) + 3, v * k * 8 + 5), m = smooth(b - a, 0.008, 0.022), g = (0.72 + 0.5 * w(6)) * s[3], i = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) map[i + k] = Math.min(255, 255 * lerp([0.60, 0.57, 0.52][k] * (0.8 + 0.3 * w(9)), s[2][k] * g * (0.9 + 0.2 * w(2)), m)); map[i + 3] = 255; H[y * size + x] = smooth(b - a, 0, 0.05) + 0.25 * w(6);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const at = (p, q) => H[(q + size) % size * size + (p + size) % size], dx = (at(x + 1, y) - at(x - 1, y)) * 2.6, dy = (at(x, y + 1) - at(x, y - 1)) * 2.6, l = 1 / Math.hypot(dx, dy, 1), i = (y * size + x) * 4; nor[i] = 127.5 - dx * l * 127.5; nor[i + 1] = 127.5 - dy * l * 127.5; nor[i + 2] = 127.5 + l * 127.5; nor[i + 3] = 255; }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 6, 1 / 6); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return FIELD = lit(new THREE.MeshStandardMaterial({ vertexColors: true, map: tex(map, true), normalMap: tex(nor), roughness: 0.93 }));
}
// clapboard: a thin shadow line under every course, leaving out the openings. m is the wall's own frame, as hut.js `wall` returns it
export function clapboard(b, m, L, y0, y1, ops, color, step = 0.46) {
  for (let y = y0 + step; y < y1; y += step) { let u = 0; const cut = ops.map(o => ({ a: o.u - o.w / 2 - 0.4, b: o.u + o.w / 2 + 0.4, lo: (o.t === 'door' ? 0 : o.y) - 0.3, hi: (o.t === 'door' ? 0 : o.y) + o.h + 0.4 })).filter(o => y > o.lo && y < o.hi).sort((p, q) => p.a - q.a); for (const o of [...cut, { a: L, b: L }]) { if (o.a - u > 0.05) b.box('solid', o.a - u, 0.05, 0.07, (u + o.a) / 2, y, 0.27, { m, color, skip: ['-z', '+x', '-x'] }); u = Math.max(u, o.b); } }
}
// a clipped hedge along a line, with snow on its top unless `snow` is false
export function hedge(b, hf, line, w, h, color = '#4d5134', seed = 1, snow = true, whole = false) { // whole: faces outwards and closed at both ends. Without it only the far inside shows, as Fox Meadow has it
  const L = []; let run = 0; for (let i = 0; i < line.length; i++) { if (i) run += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); L.push(run); }
  const n = Math.round(run / 1.6), at = (d) => { let i = 1; while (i < L.length - 1 && d > L[i]) i++; const t = (d - L[i - 1]) / (L[i] - L[i - 1]), [ax, az] = line[i - 1], [bx, bz] = line[i], l = L[i] - L[i - 1]; return [ax + (bx - ax) * t, az + (bz - az) * t, -(bz - az) / l, (bx - ax) / l]; };
  const sweep = (from, to, m, grow, lift) => { const P = [], I = []; for (let k = 0; k <= n; k++) { const [x, z, nx, nz] = at(run * k / n), end = Math.min(1, Math.min(k, n - k) * 0.5 + 0.35), y = hf(x, z); for (let j = 0; j <= m; j++) { const a = Math.PI * (from + (to - from) * j / m), c = Math.cos(a), q = Math.sin(a), lump = vnoise(x * 0.55 + c * 2.1 + seed, z * 0.55 + q * 2.3) - 0.5, u = Math.sign(c) * Math.abs(c) ** 0.45 * (w / 2 * (1 + lump * 0.2) + grow) * end, v = Math.abs(q) ** 0.5 * (h * (1 + lump * 0.16) + lift * (0.6 + vnoise(x * 0.3, z * 0.3 + seed) * 0.8)) * (0.75 + 0.25 * end); P.push(x + nx * u, y + v - 0.2, z + nz * u); if (k < n && j < m) { const o = k * (m + 1) + j, e = o + m + 1; I.push(o, o + 1, e, o + 1, e + 1, e); } } }
    if (whole) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; if (whole) for (const k of [0, n]) { const o = k * (m + 1), s = P.length / 3; P.push(...P.slice(o * 3, (o + m + 1) * 3)); for (let j = 1; j < m; j++) I.push(...(k ? [s, s + j + 1, s + j] : [s, s + j, s + j + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  b.add('solid', sweep(0, 1, 14, 0, 0), null, color); if (snow) b.add('snow', sweep(0.17, 0.83, 10, 0.02, 0.45), null, '#eef3fa');
}

/* ------------------------------------------------------------ the stands */
// Rows of plank seats on a timber frame, stepping up and away from (x, z). They run along local x for `len`, rising towards local -z.
export function stands(b, m, len, rows, { rise = 1.05, tread = 2.4, color = '#4f8a7b', post = '#24382f', foot = -4, back = true } = {}) {
  const c = { m, color }, k = { m, color: post }, bays = Math.max(1, Math.round(len / 6));
  for (let i = 0; i < rows; i++) { const y = i * rise, z = -i * tread;
    for (const o of [0.32, 0.92, 1.52, 2.12]) if (i || o > 1) b.box('wood', len, 0.12, 0.55, 0, y - 0.06, z - tread + o, c);             // foot boards
    for (const o of [0.35, 0.86]) b.box('wood', len, 0.14, 0.46, 0, y + 1.42, z - tread + o - 0.1, c);                                       // the seat, two planks
    if (i) b.box('wood', len, 0.5, 0.08, 0, y - 0.36, z - 0.02, { ...c, flat: 1 });
    for (let j = 0; j <= bays; j++) { const x = -len / 2 + 0.2 + (len - 0.4) * j / bays; b.box('solid', 0.16, 1.4, 0.3, x, y + 0.7, z - tread + 0.5, k); b.box('solid', 0.22, y - foot, 0.22, x, (y + foot) / 2 - 0.1, z - tread + 0.2, k); } }
  const Y = (rows - 1) * rise, Z = -rows * tread; for (const e of [-1, 1]) { const x = e * len / 2; b.bar('solid', [x, -0.3, 0], [x, Y - 0.3, Z + tread], 0.16, 0.6, k); if (back) { b.bar('solid', [x, 3.0, -0.4], [x, Y + 3.4, Z], 0.14, 0.2, k); for (let i = 0; i <= rows; i++) b.box('solid', 0.18, 3.3, 0.18, x, Math.min(i, rows - 1) * rise + 1.5, -i * tread - (i ? 0 : 0.3), k); } }
  if (back) for (const h of [2.1, 3.4]) b.box('wood', len, 0.32, 0.12, 0, Y + h, Z - 0.05, c);
}
const COATS = [ // people keeping warm. Nobody in particular
  { skin: '#e3b591', hair: '#5b3a24', long: 1, hat: 'beanie', cap: '#7a2b2f', pom: 1, top: '#3d4a5c', sleeve: '#3d4a5c', trim: '#e6dfcf', legs: '#23272e', stripe: '#23272e', shoe: '#4a3526', sock: '#d9d4c8', glove: '#7a2b2f', puffer: 1 },
  { skin: '#b67c55', hair: '#1f1713', hat: 'beanie', cap: '#22262c', top: '#5a4632', sleeve: '#5a4632', trim: '#2c2a28', legs: '#30353d', stripe: '#30353d', shoe: '#2b2622', sock: '#30353d', glove: '#22262c' },
  { skin: '#eac3a3', hair: '#a9a39a', hat: 'cap', cap: '#23402f', top: '#2f4a3a', sleeve: '#2f4a3a', trim: '#c9b98f', legs: '#4a4438', stripe: '#4a4438', shoe: '#3a2c20', sock: '#4a4438', glove: '#3a2c20' },
  { skin: '#8a5a3c', hair: '#17110e', long: 1, hat: 'beanie', cap: '#e6dfcf', pom: 1, top: '#6a2f3b', sleeve: '#6a2f3b', trim: '#e6dfcf', legs: '#262a31', stripe: '#262a31', shoe: '#6b4a33', sock: '#e6dfcf', glove: '#e6dfcf', puffer: 1 },
  { skin: '#e6bd9c', hair: '#7b4a28', hat: 'band', cap: '#2d5563', top: '#8a8f94', sleeve: '#8a8f94', trim: '#2d5563', legs: '#1f2a3b', stripe: '#1f2a3b', shoe: '#d8d6cf', sock: '#1f2a3b', glove: '#1f2a3b', vest: 1, puffer: 1 },
  { skin: '#c98f68', hair: '#2a1d15', hat: 'beanie', cap: '#34506e', top: '#27303d', sleeve: '#27303d', trim: '#8f9aa8', legs: '#3b3f45', stripe: '#3b3f45', shoe: '#1f1c1a', sock: '#8f9aa8', glove: '#1f1c1a', yoke: 1 },
].map(k => ({ gloveR: k.glove, paddle: '#222222', ...k }));
// people: { at: [x, y, z] of the boards under their feet, face, sit, look, coat, s }. Each is posed once and merged, so a full stand is one draw. close: how near you must be to see them in full detail
export function crowd(people, close = 95) {
  const make = (far) => { const p = [], n = [], c = [], ix = []; people.forEach((q, k) => { const f = new Figure(COATS[(q.coat ?? k) % COATS.length], q.s || 1, far), a = new Float32Array(POSE), s = q.s || 1, r = rng(91 + k * 7), y = q.face, F = [Math.sin(y), Math.cos(y)], R = [-Math.cos(y), Math.sin(y)], W = (x, h, z) => [R[0] * x + F[0] * z, h * s, R[1] * x + F[1] * z], put = (j, ...v) => v.forEach((w, i) => { a[j + i] = w; });
      const back = q.sit ? -0.85 : 0, tip = q.sit ? 0.18 + r() * 0.3 : 0.06, w = 0.34 + r() * 0.2; put(I.pel, ...W(0, q.sit ? 1.92 / s : 2.95, back)); put(I.hip, y); put(I.chest, y + (r() - 0.5) * 0.3); put(I.lean, F[0] * tip, F[1] * tip);
      put(I.footL, ...W(-w, 0, q.sit ? 0.35 + r() * 0.3 : 0.05), y - 0.15, 0); put(I.footR, ...W(w, 0, q.sit ? 0.35 + r() * 0.3 : -0.05), y + 0.15, 0); a[I.footL + 1] = a[I.footR + 1] = 0;
      const hug = r() < 0.5 && !q.clap, hy = q.sit ? (hug ? 2.55 : 2.35) : hug ? 3.7 : 2.55, hz = q.sit ? back + 1.05 + tip * 0.5 : hug ? 0.75 : 0.35, hx = q.sit ? 0.16 : hug ? 0.2 : 0.75; put(I.off, ...W(-hx, hy, hz)); const ax = W(-0.75, 0.15, 0.6), l = Math.hypot(...ax), A = ax.map(v => v / l), g = W(hx + 0.12, hy, hz); put(I.pad, ...g.map((v, i) => v + A[i] * 0.86)); put(I.ax, ...A); put(I.face, ...W(0, 0.2, 1));
      put(I.headY, q.look ?? y); put(I.headP, q.sit ? -0.12 : -0.05); f.pose(a); f.root.updateMatrixWorld(true);
      const take = (g, m, end = 1e9) => { const o = p.length / 3, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); p.push(v.x + q.at[0], v.y + q.at[1], v.z + q.at[2]); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); c.push(C.getX(i), C.getY(i), C.getZ(i)); } for (let i = 0; i + 2 < g.index.count; i += 3) { const t = [0, 1, 2].map(j => g.index.getX(i + j)); if (t[0] < end) ix.push(...t.map(j => j + o)); } };
      if (far) take(f.cloth.g, f.root.matrixWorld, f.cloth.g.attributes.position.count - f.solid[5][1].attributes.position.count); else f.root.children.forEach(o => { if (o !== f.pad) take(o.geometry, o.matrixWorld); }); f.dispose?.(); });
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, materials().solid); m.castShadow = m.receiveShadow = true; return m; };
  const L = new THREE.LOD(), at = people.reduce((s, q) => s.add(new THREE.Vector3(...q.at).divideScalar(people.length)), new THREE.Vector3()); for (const [far, d] of [[false, 0], [true, close]]) { const m = make(far); m.geometry.translate(-at.x, -at.y, -at.z); L.addLevel(m, d); } L.position.copy(at); return L;
}
