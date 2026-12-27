// A green summer place on uneven ground: lawn, rock, paving, dry stone walls and leafy trees.
import * as THREE from 'three';
import { lit, Batch, materials } from './kit.js';
import { rng } from './textures.js';
import { vnoise } from './nature.js';

const smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;

/* ------------------------------------------------------------- plan shapes */
// distance to the edge of a polygon [[x, z], ...], negative inside
export function edge(poly, x, z) {
  let d = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside ? -d : d;
}
const bounds = (p, m) => [Math.min(...p.map(q => q[0])) - m, Math.min(...p.map(q => q[1])) - m, Math.max(...p.map(q => q[0])) + m, Math.max(...p.map(q => q[1])) + m];
const within = (b, x, z) => x > b[0] && z > b[1] && x < b[2] && z < b[3];

/* ------------------------------------------------------------- the ground */
// spots: heights [x, z, y] the land passes near. pads: { poly, y, soft } made level. rocks: { poly, rise } that stand proud of the grass.
// base: the lie of the land as a function of x and z, in place of `spots`. lids: rectangles [x, z, half width, half depth, y, slope] the land stays under, easing off a few feet away, at a gentle slope unless one is given
export function groundFrom({ spots, base, pads = [], rocks = [], lids = [], flat = 230 }) {
  const P = pads.map(p => ({ ...p, box: bounds(p.poly, p.soft) })), R = rocks.map(r => ({ ...r, box: bounds(r.poly, 0) }));
  return (x, z) => {
    let s = 0, w = 1; if (base) s = base(x, z); else { w = 0; for (const [a, b, y] of spots) { const d = (x - a) ** 2 + (z - b) ** 2 + 50, k = 1 / (d * d); s += y * k; w += k; } } let h = s / w;
    h += (vnoise(x * 0.09 + 5, z * 0.09) - 0.5) * 0.5;
    const far = smooth(Math.hypot(x, z), flat, flat + 260); h += far * ((vnoise(x * 0.006 + 2, z * 0.006 + 7) - 0.3) * 46 + (vnoise(x * 0.02, z * 0.02) - 0.5) * 8);
    for (const r of R) if (within(r.box, x, z)) { const d = -edge(r.poly, x, z); if (d > 0) h += smooth(d, 0, 5) * r.rise * (0.45 + 0.9 * vnoise(x * 0.12 + 3, z * 0.12)) + (vnoise(x * 0.5, z * 0.5) - 0.5) * 0.5 * smooth(d, 0, 2); }
    for (const p of P) if (within(p.box, x, z)) h = lerp(p.y, h, smooth(edge(p.poly, x, z), 0.4, p.soft));
    for (const l of lids) { const d = Math.hypot(Math.max(Math.abs(x - l[0]) - l[2], 0), Math.max(Math.abs(z - l[1]) - l[3], 0)); if (d < 14) h = Math.min(h, l[4] + Math.max(0, d - 1) * (l[5] ?? 0.36)); }
    return h;
  };
}
// what covers the ground, painted once into a small map: rock, pale path, asphalt, and the leaf litter under trees
export function cover({ rocks, paths, paved, woods }, [x0, z0, size], n = 2048) {
  const layer = (draw) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; g.setTransform(n / size, 0, 0, n / size, -x0 * n / size, -z0 * n / size); draw(g); return g.getImageData(0, 0, n, n).data; };
  const fill = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
  const a = layer((g) => { for (const r of rocks) { g.globalCompositeOperation = r.fill ? 'lighten' : 'lighter'; fill(g, r.poly, r.fill || '#f00'); } g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; for (const p of paths) { g.strokeStyle = p.dark ? '#00f' : '#0f0'; g.lineWidth = p.w; g.beginPath(); p.line.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } for (const p of paved) fill(g, p, '#00f'); }), b = layer((g) => { for (const p of woods) fill(g, p, '#f00'); });
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i * 4]; d[i * 4 + 1] = a[i * 4 + 1]; d[i * 4 + 2] = a[i * 4 + 2]; d[i * 4 + 3] = b[i * 4]; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const NOISE = /* glsl */`
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
// a golf course beside the club, on a map of its own that can reach further: { box: [x0, z0, size], rough, fairways, greens, sand }, each a list of polygons with rounded corners
function golfMap({ box: [x0, z0, size], rough = [], fairways = [], greens = [], sand = [] }, n = 1536) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), k = n / size, draw = (list) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.fillStyle = '#fff'; for (const p of list) { const m = (i) => { const a = p[i % p.length], b = p[(i + 1) % p.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; g.beginPath(); g.moveTo(...m(0)); for (let i = 1; i <= p.length; i++) g.quadraticCurveTo(...p[i % p.length], ...m(i)); g.closePath(); g.fill(); } return g.getImageData(0, 0, n, n).data; };
  const d = new Uint8Array(n * n * 4); [fairways, greens, sand, rough].forEach((l, j) => { const a = draw(l); for (let i = 0; i < n * n; i++) d[i * 4 + j] = a[i * 4]; });
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// shapes.sand: the `rocks` are bare sand instead, pale where they are filled '#f00' and packed earth where '#800'
// shapes.snap: moves a corner of the land's grid, so that a shoreline runs along its edges
// shapes.golf: a golf course (above). shapes.tar: the color of the paving, as a GLSL vec3. shapes.dormant: grass at the end of winter, tan with a little green
// shapes.warp: how the grid is spread along x and along z, for a place that isn't square (`warp` otherwise)
export const warp = (s) => Math.sign(s) * (110 * Math.abs(s) + 740 * Math.pow(Math.abs(s), 4)); // the grid is fine in the middle and coarse far out
export function createLand(hf, shapes, box, res = 250) {
  const golf = shapes.golf, [wx, wz] = shapes.warp || [warp, warp], tarC = shapes.tar || 'vec3(.115,.112,.125)';
  const g = new THREE.PlaneGeometry(2, 2, res, res).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = wx(P.getX(i)), z = wz(P.getZ(i)); if (shapes.snap) [x, z] = shapes.snap(x, z, res); P.setXYZ(i, x, hf(x, z), z); } g.computeVertexNormals();
  const u = { uMap: { value: cover(shapes, box) }, uBox: { value: new THREE.Vector3(...box) } }; if (golf) Object.assign(u, { uGolf: { value: golfMap(golf) }, uGBox: { value: new THREE.Vector3(...golf.box) } });
  const extra = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uMap; uniform vec3 uBox; float gRock, gBump; ${golf ? 'uniform sampler2D uGolf; uniform vec3 uGBox;' : ''} ${NOISE}`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 q = vWP.xz; float dist = length(vViewPosition), near = smoothstep(150.,25.,dist);
      vec2 rough = vec2(vn(q*.55)+vn(q*1.7)*.5, vn(q*.55+31.)+vn(q*1.7+31.)*.5) - .75; vec2 at = (q-uBox.xy)/uBox.z;
      vec4 c0 = texture2D(uMap, at, -1.5), c1 = texture2D(uMap, at + rough*2.4/uBox.z); bool off = any(lessThan(at,vec2(0.))) || any(greaterThan(at,vec2(1.)));
      if(off){ c0 = vec4(0.); c1 = vec4(0.,0.,0.,1.); }
      float rock = smoothstep(.35,.6,c1.r), path = smoothstep(.35,.65,c0.g), tar = smoothstep(.35,.65,c0.b), litter = smoothstep(.15,.85,texture2D(uMap, at + rough*9./uBox.z).a); if(off) litter = 1.;${golf ? '\n      vec4 gf = texture2D(uGolf, (q+rough*.8-uGBox.xy)/uGBox.z); litter *= 1.-smoothstep(.3,.7,gf.a);' : ''}
      float n1 = vn(q*.045), n2 = vn(q*.22+7.), n3 = vn(q*2.3), n4 = vn(q*9.);
      vec3 grass = mix(vec3(.075,.125,.032), vec3(.135,.19,.055), n2*.65+n1*.35); grass = mix(grass, vec3(.21,.19,.09), smoothstep(.66,.9,n1*.55+vn(q*.13+3.)*.45)*.5);${shapes.dormant ? ' grass = mix(mix(vec3(.115,.125,.045), vec3(.185,.165,.075), n2*.6+n1*.4), vec3(.225,.185,.10), smoothstep(.55,.85,n1*.5+vn(q*.13+3.)*.5)*.6);' : ''}
      grass *= .80 + .4*mix(.5,n3*.5+n4*.5,near);
      vec3 floor_ = mix(${shapes.dormant ? 'vec3(.115,.085,.052), vec3(.185,.135,.082)' : 'vec3(.075,.095,.035), vec3(.15,.115,.06)'}, n2)*(.75+.5*mix(.5,n3,near)); vec3 c = mix(grass, floor_, litter);
      float vein = smoothstep(.10,.0,abs(vn(q*.16+vec2(q.y*.05,0.))-.5))*smoothstep(.35,.6,n1); vec3 stone = mix(vec3(.35,.285,.215), vec3(.53,.445,.345), vn(q*.35+2.))*(.86+.24*n3);
      stone = mix(stone, vec3(.15,.145,.15), smoothstep(.54,.74,vn(q*.17+vec2(11.,q.x*.06))*.86+n3*.14)*.8); stone *= 1.-.2*vein; stone = mix(stone, grass*.9, smoothstep(.84,.9,n2)*.7); ${shapes.sand ? 'rock = smoothstep(.2,.42,c1.r); stone = mix(vec3(.40,.315,.215), vec3(.66,.545,.38), smoothstep(.62,.88,c1.r))*(.84+.2*n2+.12*mix(.5,n4,near));' : ''} c = mix(c, stone, rock);
      vec2 slab = fract(q/5.); float joint = smoothstep(0.,.025,min(min(slab.x,1.-slab.x),min(slab.y,1.-slab.y))); c = mix(c, vec3(.47,.435,.375)*(.88+.2*n3)*mix(1.,mix(.72,1.,joint),near), path);
      c = mix(c, ${tarC}*(.85+.3*n2)*(.85+.3*mix(.5,n4,near)), tar);${golf ? `
      float mow = smoothstep(-.12,.12,sin(q.x*.21+q.y*.09)); c = mix(c, mix(vec3(.135,.215,.062),vec3(.165,.25,.078),mow)*(.9+.2*n2), smoothstep(.35,.65,gf.r)); c = mix(c, vec3(.17,.29,.11)*(.95+.1*n2), smoothstep(.35,.65,gf.g)); c = mix(c, vec3(.62,.53,.39)*(.9+.16*n3), smoothstep(.4,.6,gf.b));` : ''}
      gRock = rock; gBump = near*(1.-tar)*(1.-path); diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { float e = .12; vec2 q = vWP.xz; float a = vn(q*3.1), bx = vn((q+vec2(e,0.))*3.1)-a, bz = vn((q+vec2(0.,e))*3.1)-a; normal = normalize(normal + (viewMatrix*vec4(-bx,0.,-bz,0.)).xyz*gBump*mix(.7,1.1,gRock)); }`);
  };
  extra.key = (shapes.sand ? 'landsand' : 'land') + (golf ? 'golf' : '') + (shapes.tar || '') + (shapes.dormant ? 'dormant' : ''); const m = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ roughness: 0.95 }), extra)); m.receiveShadow = true; m.frustumCulled = false; m.userData.map = u.uMap.value; if (golf) m.userData.golf = u.uGolf.value; return m;
}

/* ------------------------------------------------------- dry stone walling */
// a rough block with its corners knocked about
function cobble(r, w, h, d) { const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, at = {}; for (let i = 0; i < P.count; i++) { const k = [0, 1, 2].map(j => P.getComponent(i, j) > 0 ? 1 : 0).join(''), o = at[k] ||= [w, h, d].map(q => 1 - r() * 0.34 * Math.min(1, 1.2 / q)); P.setXYZ(i, P.getX(i) * o[0], P.getY(i) * o[1], P.getZ(i) * o[2]); } const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
export function stoneWall(b, hf, line, { h = 2.2, w = 1.7, seed = 3, tone = ['#a89d8b', '#978d7e', '#b5ab9a', '#857d72', '#a0927f'] } = {}) {
  const r = rng(seed); for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(-uz, ux);
    for (let row = 0; row * 0.75 < h; row++) for (let d = 0; d < L;) { const l = 1.1 + r() * 1.7, k = 0.6 + r() * 0.3, o = (r() - 0.5) * 0.35, x = ax + ux * (d + l / 2) - uz * o, z = az + uz * (d + l / 2) + ux * o; b.add('solid', cobble(r, l * 0.98, k + 0.25, w * (1 - row * 0.12) * (0.85 + r() * 0.3)), new THREE.Matrix4().makeRotationY(ry + (r() - 0.5) * 0.18).setPosition(x, hf(x, z) + row * 0.75 + 0.3 + r() * 0.12, z), tone[r() * tone.length | 0]); d += l; }
  }
}

/* ------------------------------------------------------------- leafy trees */
// a spray of leaves on a clear ground
function spray(size = 256) {
  const r = rng(52), d = new Uint8Array(size * size * 4); for (let i = 0; i < size * size; i++) { d[i * 4] = 60; d[i * 4 + 1] = 92; d[i * 4 + 2] = 34; }
  for (let n = 0; n < 150; n++) {
    const a = r() * 7, R = Math.sqrt(r()) * 0.42, cx = (0.5 + Math.cos(a) * R) * size, cy = (0.5 + Math.sin(a) * R) * size, t = r() * 7, l = (0.05 + r() * 0.035) * size, w = l * 0.5, k = 0.62 + r() * 0.5, c = [104 * k * (0.85 + r() * 0.3), 148 * k, 58 * k];
    for (let y = -l | 0; y <= l; y++) for (let x = -l | 0; x <= l; x++) { const p = (x * Math.cos(t) + y * Math.sin(t)) / l, q = (-x * Math.sin(t) + y * Math.cos(t)) / w; if (Math.abs(q) > 1 - p * p) continue; const X = cx + x | 0, Y = cy + y | 0; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const i = (Y * size + X) * 4, v = Math.abs(q) < 0.12 ? 1.16 : 1; d[i] = Math.min(255, c[0] * v); d[i + 1] = Math.min(255, c[1] * v); d[i + 2] = Math.min(255, c[2] * v); d[i + 3] = 255; }
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// one tree a foot tall, to be scaled: a crown of rounded masses, each faced with leaf cards
function crown(seed, masses, cards, size) {
  const r = rng(seed), p = [], n = [], u = [], c = [], ix = [], C = new THREE.Vector3(0, 0.64, 0), A = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), balls = [[0, 0.70, 0, 0.23]];
  for (let i = 0; i < masses; i++) { const a = i * 2.4 + r(), k = (i + 0.5) / masses, y = 0.36 + 0.52 * k + (r() - 0.5) * 0.05, R = 0.27 * Math.sin(Math.PI * (0.2 + 0.68 * k)) * (0.85 + r() * 0.35); balls.push([Math.cos(a) * R, y, Math.sin(a) * R, 0.125 + r() * 0.06]); }
  for (const [bx, by, bz, R] of balls) for (let i = 0; i < cards; i++) {
    const y = 1 - 2 * (i + 0.5) / cards, a = i * 2.39996 + bx * 40, s = Math.sqrt(1 - y * y); N.set(Math.cos(a) * s, y, Math.sin(a) * s); if (y < -0.75) continue; A.set(bx, by, bz).addScaledVector(N, R * (0.82 + r() * 0.3));
    const out = A.clone().sub(C); out.y *= 0.8; const depth = Math.min(1, out.length() / 0.36); out.normalize(); X.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); Y.crossVectors(N, X).addScaledVector(N, (r() - 0.5) * 0.9).normalize(); X.addScaledVector(N, (r() - 0.5) * 0.9).normalize();
    const w = size * (0.8 + r() * 0.45), base = p.length / 3, m = N.clone().multiplyScalar(0.55).add(out).add(new THREE.Vector3(0, 0.25, 0)).normalize(), ao = (0.34 + 0.66 * depth) * (0.62 + 0.38 * smooth(A.y, 0.3, 0.8)) * (0.8 + r() * 0.34) * (0.78 + 0.22 * (N.y * 0.5 + 0.5));
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(A.x + (X.x * e + Y.x * f) * w, A.y + (X.y * e + Y.y * f) * w, A.z + (X.z * e + Y.z * f) * w); n.push(m.x, m.y, m.z); u.push(e * 0.5 + 0.5, f * 0.5 + 0.5); c.push(ao, ao, ao); } ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.userData.keep = 1; return g;
}
function trunk(seed, limbs) {
  const r = rng(seed), b = new Batch(), bark = { color: '#463d35', open: true }; b.rod('t', [0, -0.04, 0], [0, 0.36, 0], 0.022, { r1: 0.015, seg: 7, ...bark }); b.rod('t', [0, 0.36, 0], [0.01, 0.72, 0.01], 0.015, { r1: 0.005, seg: 5, ...bark });
  for (let i = 0; i < limbs; i++) { const a = i * 2.4 + r(), y = 0.27 + 0.055 * i, l = 0.2 + r() * 0.06; b.rod('t', [0, y, 0], [Math.cos(a) * l, y + 0.2, Math.sin(a) * l], 0.010, { r1: 0.004, seg: 4, ...bark }); } const g = b.geometries().t; g.userData.keep = 1; return g;
}
let KIT; const kit = () => KIT ||= {
  leaf: lit(new THREE.MeshStandardMaterial({ map: spray(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 }), Object.assign((s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }, { key: 'needles' })),
  near: [crown(3, 13, 34, 0.062), crown(8, 11, 36, 0.066), crown(21, 15, 30, 0.060)], far: [crown(5, 8, 15, 0.098), crown(14, 9, 14, 0.096)], trunk: [trunk(2, 6), trunk(7, 5), trunk(9, 6)], bare: trunk(4, 0),
};
// list: { x, z, y (where its foot is, if not on the ground), h, w (crown width over height, 1 is a round oak), far, dark, tint (an [r, g, b] to turn the leaves, for fall) }
export function createLeafyTrees(hf, list) {
  const K = kit(), G = new THREE.Group(), r = rng(12), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), S = new THREE.Vector3(), V = new THREE.Vector3(), sets = {};
  for (const t of list) { const k = t.far ? 'f' + (r() * 2 | 0) : 'n' + (r() * 3 | 0); (sets[k] ||= []).push({ ...t, a: r() * 7, s: r() }); }
  for (const [k, L] of Object.entries(sets)) { const i = +k[1], far = k[0] === 'f'; for (const [g, m] of [[(far ? K.far : K.near)[i], K.leaf], [far ? K.bare : K.trunk[i], materials().solid]]) {
    const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, j) => { const w = t.h * (t.w ?? 1); o.setMatrixAt(j, M.compose(V.set(t.x, t.y ?? hf(t.x, t.z) - 0.3, t.z), q.setFromAxisAngle(up, t.a), S.set(w, t.h, w))); if (m === K.leaf) o.setColorAt(j, col.setHSL(0.24 + t.s * 0.08, 0.10 + 0.08 * t.s, (t.dark ? 0.25 : 0.36) + t.s * 0.13)); if (m === K.leaf && t.tint) o.setColorAt(j, col.setRGB(...t.tint).multiplyScalar(0.8 + t.s * 0.4)); }); o.castShadow = !far; o.frustumCulled = false; G.add(o); } }
  return G;
}
// low rounded shrubs, in one batch: [x, z, radius, color]
export function shrubs(b, hf, list) { const r = rng(31); for (const [x, z, R, color] of list) { const g = new THREE.IcosahedronGeometry(R, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.86 + 0.28 * vnoise(P.getX(i) * 1.7 + x, P.getZ(i) * 1.7 + P.getY(i) * 1.3 + z); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.8, P.getZ(i) * k); } g.computeVertexNormals(); b.add('solid', g, new THREE.Matrix4().makeRotationY(r() * 6).setPosition(x, hf(x, z) + R * 0.45, z), color || '#4c6a34'); } }
