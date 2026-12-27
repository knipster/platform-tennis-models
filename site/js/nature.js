// Sky, snow, trees, fire and smoke.
import * as THREE from 'three';
import { lit, U, materials, Batch } from './kit.js';
import * as TX from './textures.js';

const NOISE = /* glsl */`
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }`;

/* ------------------------------------------------------------ time of day */
const key = (t, sun, sunC, sunI, zen, hor, glow, hemS, hemG, hemI, lamp, win, stars, exp, az, cloud) => ({ t, sun, sunC, sunI, zen, hor, glow, hemS, hemG, hemI, lamp, win, stars, exp, az, cloud });
const KEYS = [
  key(0.00, 34, '#fff3de', 3.6, '#2f6fb8', '#b9d4e8', '#fff2d0', '#a9c8ea', '#dfe6ee', 1.25, 0, 0.12, 0, 0.92, 48, '#ffffff'),
  key(0.35, 13, '#ffcf94', 3.3, '#3f73ae', '#f2c89a', '#ffc266', '#9ab6d8', '#e6d9cc', 1.05, 0, 0.45, 0, 0.98, 96, '#ffe9cf'),
  key(0.55, 3.5, '#ff9a55', 2.0, '#3a5b94', '#f59a66', '#ff8a36', '#8296c2', '#b89a98', 0.90, 0.10, 0.8, 0, 1.06, 128, '#ffb08a'),
  key(0.70, -3, '#ff7a45', 0.0, '#223a70', '#d98a78', '#ff7a40', '#6f86bd', '#6f6c90', 1.0, 0.75, 1, 0.1, 1.12, 142, '#c87a86'),
  key(0.85, -9, '#8fb0ff', 0.0, '#101f4a', '#4a6096', '#b0688a', '#5470b4', '#4d5a88', 0.92, 1, 1, 0.55, 1.18, 148, '#4c5788'),
  key(1.00, 38, '#9db8ff', 0.55, '#060d24', '#1b2b52', '#26355c', '#3a57a0', '#2c3a62', 0.72, 1, 1, 1, 1.22, -40, '#202c50'),
];
export const TIMES = { day: 0, golden: 0.42, dusk: 0.8, night: 1 };
const ca = new THREE.Color(), cb = new THREE.Color();

export class Sky {
  constructor(scene, renderer, { shadow = 2048, reach = 70 } = {}) {
    this.scene = scene; this.r = renderer; this.t = -1; this.bounce = null; this.bearing = null; // a place without snow tints the light off the ground, and a real one can say where its sun goes down
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunVis: { value: 1 }, stars: { value: 0 }, uTime: U.uTime, moon: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*900.,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,glow,cloud,sunDir; uniform float sunVis,stars,uTime,moon; ${NOISE}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(smoothstep(0.,.55,y),.6));
        float az=dot(normalize(v.xz+1e-5),normalize(sunDir.xz+1e-5)); float g=pow(max(az*.5+.5,0.),5.)*exp(-y*5.5); c=mix(c,glow,g*.85*(1.-moon));
        float s=max(dot(v,sunDir),0.); c+=glow*(pow(s,900.)*14.+pow(s,60.)*.35)*sunVis*(1.-moon);
        c+=vec3(.75,.82,1.)*(smoothstep(.99925,.9995,s)*1.3+pow(s,220.)*.12)*moon;
        vec2 q=v.xz/(y+.16); float n=fb(q*vec2(1.1,2.3)+vec2(uTime*.004,3.)); float m=smoothstep(.50,.80,n)*smoothstep(.02,.28,y); c=mix(c,mix(cloud,cloud*.72+glow*.25*g,fb(q*3.+9.)),m*.62);
        if(stars>.01){ vec2 sp=vec2(atan(v.z,v.x)*70.,asin(v.y)*70.); vec2 id=floor(sp); float r=h2(id); vec2 f=fract(sp)-.5-vec2(h2(id+3.)-.5,h2(id+7.)-.5)*.6; c+=vec3(.9,.95,1.)*step(.965,r)*smoothstep(.09,.0,length(f))*stars*(1.-m)*smoothstep(.05,.3,y)*(.4+.6*h2(id+1.)); }
        gl_FragColor=vec4(c,1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(shadow, shadow);
    const c = this.sun.shadow.camera; c.left = -reach; c.right = reach; c.top = reach; c.bottom = -reach; c.near = 10; c.far = 520; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.09; this.sun.shadow.radius = 2.2;
    scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); scene.add(this.hemi);
    scene.fog = new THREE.Fog('#fff', 170, 760);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { zen: this.u.zen, hor: this.u.hor, gnd: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform vec3 zen,hor,gnd; void main(){ vec3 v=normalize(d); vec3 c=v.y>0.?mix(hor,zen,pow(v.y,.6)):mix(hor,gnd,smoothstep(0.,.25,-v.y)); gl_FragColor=vec4(c,1.); }' }));
    this.envScene.add(this.envDome); this.pm = new THREE.PMREMGenerator(renderer); this.envT = -9; this.envStep = 0.045;
  }
  set(t, fireOn = true) {
    t = Math.min(1, Math.max(0, t)); this.t = t; let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = Math.min(1, (t - a.t) / (b.t - a.t)), L = (p) => a[p] + (b[p] - a[p]) * k, C = (p, out) => out.copy(ca.set(a[p]).lerp(cb.set(b[p]), k));
    const moon = i === KEYS.length - 2 ? k : 0, el = i === KEYS.length - 2 ? (k > 0.35 ? 38 : a.sun) : L('sun'), az = i === KEYS.length - 2 ? (k > 0.35 ? -40 : a.az) : L('az');
    const E = el * Math.PI / 180, A = (this.bearing && !moon ? this.bearing(az) : az) * Math.PI / 180, dir = this.u.sunDir.value.set(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E));
    C('zen', this.u.zen.value); C('hor', this.u.hor.value); C('glow', this.u.glow.value); C('cloud', this.u.cloud.value); this.u.stars.value = L('stars'); this.u.moon.value = moon > 0.35 ? (moon - 0.35) / 0.65 : 0; this.u.sunVis.value = THREE.MathUtils.smoothstep(el, -2, 2);
    C('sunC', this.sun.color); this.sun.intensity = moon > 0.35 ? (moon - 0.35) / 0.65 * 0.55 : L('sunI') * (i === KEYS.length - 2 ? 0 : 1); this.dir = dir; this.aim(this.sun.target.position);
    C('hemS', this.hemi.color); C('hemG', this.hemi.groundColor); if (this.bounce) this.hemi.groundColor.multiply(this.bounce); this.hemi.intensity = L('hemI') * 1.25; this.scene.fog.color.copy(this.u.hor.value).lerp(this.u.zen.value, 0.12);
    U.uLamp.value = L('lamp'); U.uWin.value = L('win') * 0.9; U.uFireI.value = fireOn ? 0.35 + 0.65 * L('win') : 0; this.r.toneMappingExposure = L('exp') * 1.5;
    if (Math.abs(t - this.envT) > this.envStep || (t !== this.envT && (t === 0 || t === 1))) { this.envT = t; this.envDome.material.uniforms.gnd.value.copy(this.hemi.groundColor).multiplyScalar(0.55); const n = this.pm.fromScene(this.envScene, 0.02); this.scene.environment = n.texture; this.env?.dispose(); this.env = n; this.scene.environmentIntensity = 0.45; }
    this.onset?.(L('win'), L('lamp'));
  }
  aim(p) { this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(this.dir, 260); this.sun.target.updateMatrixWorld(); }
}

/* ------------------------------------------------------------------ snow */
export function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }
const rectDist = (x, z, r) => Math.hypot(Math.max(Math.abs(x - r[0]) - r[2], 0), Math.max(Math.abs(z - r[1]) - r[3], 0));
const segDist = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };

// solids: rectangles [x,z,halfW,halfD] the snow drifts against. paths: cleared walks [x0,z0,x1,z1,width]
export function groundHeight(site) {
  const { solids = [], paths = [], flat = 110 } = site;
  return (x, z) => {
    const R = Math.hypot(x, z), far = THREE.MathUtils.smoothstep(R, flat, flat + 260);
    let h = (vnoise(x * 0.035 + 9, z * 0.035) - 0.5) * 0.9 + (vnoise(x * 0.16, z * 0.16 + 4) - 0.5) * 0.35;
    h += far * ((vnoise(x * 0.006 + 2, z * 0.006 + 7) - 0.25) * 62 + (vnoise(x * 0.02, z * 0.02) - 0.5) * 10);
    let d = 99; for (const r of solids) d = Math.min(d, rectDist(x, z, r));
    h = h * THREE.MathUtils.smoothstep(d, 0, 16) + 0.15; h += 1.15 * Math.exp(-Math.pow((d - 1.6) / 1.9, 2)) * (0.45 + 0.9 * vnoise(x * 0.22, z * 0.22));
    if (d <= 0) h = -0.4;
    let p = 99; for (const s of paths) p = Math.min(p, segDist(x, z, s) - s[4] / 2);
    if (p < 5) { const k = THREE.MathUtils.smoothstep(p, -0.2, 1.4); h = h * k + (1 - k) * 0.02 + 0.5 * Math.exp(-Math.pow((p - 1.7) / 0.9, 2)) * (0.5 + 0.7 * vnoise(x * 0.4, z * 0.4)); }
    return h;
  };
}
export function createGround(site, hf, res = 190) {
  const g = new THREE.PlaneGeometry(2, 2, res, res).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const w = (s) => Math.sign(s) * (95 * Math.abs(s) + 750 * Math.pow(Math.abs(s), 4)), x = w(P.getX(i)), z = w(P.getZ(i)); P.setXYZ(i, x, hf(x, z), z); }
  g.computeVertexNormals();
  const n = Math.max(1, site.paths.length), u = { uP: { value: Array.from({ length: n }, (_, i) => new THREE.Vector4(...(site.paths[i] || [0, 0, 0, 0]).slice(0, 4))) }, uW: { value: Array.from({ length: n }, (_, i) => (site.paths[i]?.[4] ?? 0)) }, uN: { value: materials().snow.normalMap } };
  const extra = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 uP[${n}]; uniform float uW[${n}]; uniform sampler2D uN; float gPath; ${NOISE}`)
      .replace('#include <map_fragment>', /* glsl */`
      float pd = 99.; for(int i=0;i<${n};i++){ if(uW[i]<=0.) continue; vec2 a=uP[i].xy,b=uP[i].zw-a,c=vWP.xz-a; float t=clamp(dot(c,b)/max(dot(b,b),.001),0.,1.); pd=min(pd,length(c-b*t)-uW[i]*.5); }
      float e = (vn(vWP.xz*1.3)-.5)*.9 + (vn(vWP.xz*5.)-.5)*.3; gPath = 1.-smoothstep(-.35,.45,pd+e);
      vec2 tile = vWP.xz/vec2(2.4,1.6); tile.x += .5*mod(floor(tile.y),2.); vec2 tf = fract(tile); float joint = smoothstep(.0,.05,min(tf.x,1.-tf.x))*smoothstep(0.,.07,min(tf.y,1.-tf.y));
      vec3 flag = mix(vec3(.30,.31,.33),vec3(.42,.41,.40),h2(floor(tile)))*(.75+.4*vn(vWP.xz*7.))*mix(.55,1.,joint); flag = mix(flag, vec3(.80,.84,.9), smoothstep(.42,.7,vn(vWP.xz*.9)*.6+vn(vWP.xz*3.7)*.4)*.75);
      vec3 sn = vec3(.90,.93,.98)*(.94+.08*vn(vWP.xz*.35)); diffuseColor.rgb = mix(sn, flag, gPath);`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { float dist = length(vViewPosition); vec3 a = texture2D(uN, vWP.xz/11.).xyz*2.-1., b = texture2D(uN, vWP.zx/47.).xyz*2.-1.; vec2 k = (a.xy*.32*smoothstep(160.,20.,dist)+b.xy*.42)*(1.-gPath*.7);
        normal = normalize(normal + (viewMatrix*vec4(k.x,0.,k.y,0.)).xyz); }`)
      .replace('#include <opaque_fragment>', /* glsl */`
      { float d = length(vViewPosition); if(d<60.){ vec2 q=vWP.xz*26.; float r=h2(floor(q)); float tw=step(.9965,r)*pow(max(0.,sin(r*900.+dot(vViewPosition,vec3(1.7,2.3,1.1))*1.4)),8.); outgoingLight += tw*(1.-gPath)*smoothstep(60.,8.,d)*.8*min(vec3(1.),outgoingLight*1.5); } }
      #include <opaque_fragment>`);
  };
  extra.key = 'ground' + n;
  const m = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ roughness: 0.85 }), extra)); m.receiveShadow = true; m.frustumCulled = false; return m;
}

/* ----------------------------------------------------------------- trees */
export function spruceGeo(seed, tiers, per) {
  const r = TX.rng(seed), p = [], n = [], u = [], c = [], ix = [];
  const H = 1;
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = 0.07 + 0.90 * Math.pow(f, 0.86), R = (0.225 * Math.pow(1 - f, 0.78) + 0.022) * (0.86 + r() * 0.28), k = Math.max(5, Math.round(per * (1 - f * 0.42)));
    for (let j = 0; j < k; j++) {
      const a = (j + r() * 0.7) / k * Math.PI * 2 + t * 1.7, L = R * (0.82 + r() * 0.36), w = L * 0.74 + 0.016, dr = 0.30 + r() * 0.26 - f * 0.45, tilt = (r() - 0.5) * 0.7, base = p.length / 3, sh = 0.72 + r() * 0.4;
      const dx = Math.cos(a), dz = Math.sin(a), y0 = y + (r() - 0.5) * 0.03;
      for (let s = 0; s <= 2; s++) { const q = s / 2, rr = L * q, yy = y0 - L * dr * (q * 0.55 + q * q * 0.75) + L * 0.12 * q; for (const e of [-1, 1]) { p.push(dx * rr - dz * e * w / 2, yy + e * tilt * w * 0.35 - Math.abs(e) * w * 0.13 * q, dz * rr + dx * e * w / 2); const l = Math.hypot(dx * 0.75, 0.9, dz * 0.75); n.push(dx * 0.75 / l, 0.9 / l, dz * 0.75 / l); u.push(e * 0.5 + 0.5, q); const ao = sh * (0.38 + 0.62 * q); c.push(ao, ao, ao); } }
      for (let s = 0; s < 2; s++) { const o = base + s * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
// D: how many times a limb divides. card: the size of the sprays of twigs at the tips
function mapleGeo(seed, D = 4, first = 0.30, card = 1.9) {
  const r = TX.rng(seed), wood = new Batch(), tw = { p: [], n: [], u: [], i: [] };
  const grow = (a, dir, len, rad, d) => {
    const b = a.clone().addScaledVector(dir, len); wood.rod('b', a.toArray(), b.toArray(), rad, { r1: rad * 0.68, seg: d > 2 ? 7 : d > 1 ? 5 : 3, open: true, color: d > 1 ? '#5d554d' : '#6a6059' });
    if (d === 0) { for (let k = 0; k < 2; k++) { const s = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(dir).normalize(), L = len * card, base = tw.p.length / 3; for (const [e, f] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const q = a.clone().lerp(b, 0.35).addScaledVector(dir, f * L).addScaledVector(s, e * L); tw.p.push(...q.toArray()); tw.n.push(0, 1, 0); tw.u.push(e + 0.5, f); } tw.i.push(base, base + 1, base + 2, base, base + 2, base + 3); } return; }
    const n = d === D ? 4 : 3; for (let k = 0; k < n; k++) { const ax = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(dir).normalize(), nd = dir.clone().applyAxisAngle(ax, 0.28 + r() * 0.45 + (d === D ? 0.1 : 0)); nd.y += 0.16; nd.normalize(); grow(b.clone().lerp(a, r() * 0.28), nd, len * (0.62 + r() * 0.24), rad * 0.58, d - 1); }
  };
  grow(new THREE.Vector3(0, -0.03, 0), new THREE.Vector3((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), first, 0.02, D);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tw.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(tw.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tw.u, 2)); g.setIndex(tw.i);
  return { wood: wood.geometries().b, twigs: g };
}
let TREE;
function treeKit() {
  if (TREE) return TREE;
  const needles = lit(new THREE.MeshStandardMaterial({ map: TX.bough(), vertexColors: true, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.95 }), Object.assign((s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  }, { key: 'needles' }));
  const tw = lit(new THREE.MeshStandardMaterial({ map: TX.twigs(), alphaTest: 0.22, side: THREE.DoubleSide, roughness: 1 }), Object.assign((s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }, { key: 'needles' }));
  const airy = tw.clone(); airy.alphaHash = true; airy.onBeforeCompile = tw.onBeforeCompile; airy.customProgramCacheKey = tw.customProgramCacheKey; // lets the sky through fine twigs that are far away
  const trunk = new THREE.CylinderGeometry(0.003, 0.0125, 0.95, 7, 1, true).translate(0, 0.44, 0); trunk.setAttribute('color', new THREE.Float32BufferAttribute(new Array(trunk.attributes.position.count * 3).fill(0).map((_, i) => [0.2, 0.15, 0.12][i % 3]), 3));
  return TREE = { needles, tw, airy, trunk, near: [spruceGeo(3, 27, 10), spruceGeo(8, 24, 11)], far: [spruceGeo(5, 14, 7)], maple: [mapleGeo(4), mapleGeo(11)] };
}
let BARE; export const bareKit = () => { const K = treeKit(); return BARE ||= { near: K.maple, far: [mapleGeo(5, 2, 0.36, 2.5), mapleGeo(17, 2, 0.34, 2.7)], twigs: K.airy }; };
/* keep: test(x,z) true where a tree may stand */
export function createTrees({ hf, ok, seed = 5, near = 70, far = 170, maples = 16, rIn = 60, rMid = 190, rOut = 430, plant = [], bare = [], airy = false }) {
  const K = treeKit(), G = new THREE.Group(), r = TX.rng(seed), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), S = new THREE.Vector3(), V = new THREE.Vector3(), col = new THREE.Color(), placed = [];
  const spot = (a, b, gap) => { for (let i = 0; i < 60; i++) { const A = r() * Math.PI * 2, R = Math.sqrt(a * a + r() * (b * b - a * a)), x = Math.cos(A) * R, z = Math.sin(A) * R; if (!ok(x, z) || placed.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < gap * gap)) continue; placed.push([x, z]); return [x, z]; } return null; };
  const inst = (geos, mats, list, cast) => { geos.forEach((g, gi) => { const m = new THREE.InstancedMesh(g, mats[gi], list.length); list.forEach((t, i) => { S.set(t.w, t.h, t.w); m.setMatrixAt(i, M.compose(V.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.a), S)); if (mats[gi] === K.needles) m.setColorAt(i, col.setHSL(0.36 + (t.s - 0.5) * 0.08, 0.10, 0.66 + t.s * 0.26)); }); m.castShadow = cast; m.receiveShadow = false; m.frustumCulled = false; G.add(m); }); };
  const mk = (p, h) => ({ x: p[0], z: p[1], y: hf(p[0], p[1]) - 0.4, h, w: h * (0.86 + r() * 0.34), a: r() * 7, s: r() });
  const A = plant.map(p => mk(p, p[2])); plant.concat(bare).forEach(p => placed.push(p)); for (let i = 0; i < near; i++) { const p = spot(rIn, rMid, 11); if (p) A.push(mk(p, 26 + r() * 32)); }
  const B = []; for (let i = 0; i < far; i++) { const p = spot(rMid * 0.8, rOut, 9); if (p) B.push(mk(p, 38 + r() * 34)); }
  const C = bare.map(p => mk(p, p[2])); for (let i = 0; i < maples; i++) { const p = spot(rIn * 0.95, rMid * 1.1, 14); if (p) C.push(mk(p, 34 + r() * 20)); }
  for (const v of [0, 1]) { inst([K.near[v], K.trunk], [K.needles, materials().solid], A.filter((_, i) => i % 2 === v), true); inst([K.maple[v].wood, K.maple[v].twigs], [materials().solid, airy ? K.airy : K.tw], C.filter((_, i) => i % 2 === v), true); }
  inst([K.far[0]], [K.needles], B, false); return G;
}
// distant wooded ridge
export function createRidge(scene) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(690, 690, 210, 128, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { fog: { value: scene.fog.color }, hem: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 o; void main(){ o=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 o; uniform vec3 fog,hem; ${NOISE}
      float ridge(float a,float s,float base,float amp){ float n=vn(vec2(a*2.2+s,s))*.65+vn(vec2(a*6.+s,s+3.))*.35; float t=a*s*46.; float k=abs(fract(t)-.5)*2.; float tr=(1.-k)*(3.+6.*h2(vec2(floor(t),s))); float t2=a*s*83.+.3; tr=max(tr,(1.-abs(fract(t2)-.5)*2.)*(3.+5.*h2(vec2(floor(t2),s+1.)))); return base+amp*n+tr; }
      void main(){ float a=atan(o.z,o.x)+3.1416, y=o.y+20.; float r1=ridge(a,3.1,28.,62.), r2=ridge(a,5.3,4.,44.); vec3 c=fog; float al=0.; 
        if(y<r1){ c=mix(fog,hem*.34,.42); al=1.; } if(y<r2){ c=mix(fog,hem*.22,.64)+.05*vn(vec2(a*300.,y*.6))*hem; al=1.; } if(al<.5) discard; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.position.y = 60; m.renderOrder = -9; m.frustumCulled = false; return m;
}

/* ------------------------------------------------------------ fire, smoke */
export function createFire(pos, size = 1) {
  const G = new THREE.Group(); G.position.copy(pos);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, k: { value: 0 } },
    vertexShader: `varying vec2 v; uniform float k; void main(){ v=uv; vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 p=c+r*position.x+vec3(0.,position.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v; uniform float uTime,k; ${NOISE}
      void main(){ vec2 p=v; p.x=(p.x-.5)*2.; float t=uTime*1.7+k*11.; float n=fb(vec2(p.x*1.9+k*5.,p.y*2.2-t*1.35)); float n2=fb(vec2(p.x*4.+k*9.,p.y*4.6-t*2.5)); p.x+=(n-.45)*.85*p.y;
        float w=mix(.62,.04,pow(p.y,.8)); float b=1.-smoothstep(w*.25,w,abs(p.x)); float f=b*smoothstep(1.,.12,p.y+(.55-n2)*.75)*smoothstep(0.,.07,p.y); f=pow(max(f,0.),1.15);
        vec3 c=mix(vec3(1.,.13,.01),vec3(1.,.55,.09),smoothstep(.12,.55,f)); c=mix(c,vec3(1.,.9,.55),smoothstep(.55,.98,f)); gl_FragColor=vec4(c*f*2.1,1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  [[0, 0, 1], [0.35, 0.25, 0.72], [-0.38, 0.1, 0.66], [0.05, -0.4, 0.6]].forEach(([x, z, s], i) => { const m = mat.clone(); m.uniforms = { uTime: U.uTime, k: { value: i * 0.37 } }; const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3 * s * size, 3.4 * s * size).translate(0, 1.7 * s * size, 0), m); f.position.set(x * size, 0, z * size); f.renderOrder = 6; f.frustumCulled = false; G.add(f); });
  // sparks
  const N = 46, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(N * 3).fill(0).map(() => Math.random()), 3));
  const sp = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, px: { value: 900 } }, vertexShader: 'uniform float uTime,px; varying float a; void main(){ vec3 s=position; float l=fract(uTime*(.16+.2*s.x)+s.y); vec3 p=vec3((s.x-.5)*1.4+sin(l*7.+s.z*20.)*.55*l,l*9.,(s.z-.5)*1.4+cos(l*6.+s.x*20.)*.55*l); a=(1.-l)*smoothstep(0.,.08,l)*step(.35,s.z); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(1.2,.05*px/-m.z); }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.5,.15)*2.*a*smoothstep(.5,.1,d),1.); }' }));
  sp.frustumCulled = false; sp.renderOrder = 7; G.add(sp); G.userData.points = sp; U.uFire.value.copy(pos).add(new THREE.Vector3(0, 1.4, 0)); return G;
}
export function createSmoke(pos) {
  const N = 26, g = new THREE.BufferGeometry(), r = TX.rng(6); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(N * 3).fill(0).map((_, i) => i % 3 === 0 ? Math.floor(i / 3) / N : r()), 3));
  const c = new THREE.Color('#aab'), p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, px: { value: 900 }, c: { value: c } }, vertexShader: 'uniform float uTime,px; varying float a; void main(){ vec3 s=position; float l=fract(uTime*.045+s.x); vec3 p=vec3(l*l*11.+sin(l*8.+s.y*6.)*.7*l,l*23.,l*4.+cos(l*7.+s.z*6.)*.7*l); a=(1.-l)*(1.-l)*smoothstep(0.,.06,l); vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=(1.4+l*9.)*px/-m.z; }', fragmentShader: 'varying float a; uniform vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c,a*.17*pow(max(0.,1.-d),1.4)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  p.position.copy(pos); p.frustumCulled = false; p.renderOrder = 5; p.userData.c = c; return p;
}
export function createFlurry() {
  const N = 2600, g = new THREE.BufferGeometry(), r = TX.rng(16); g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(N * 3).fill(0).map(() => r()), 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, px: { value: 900 }, c: { value: new THREE.Color('#fff') } }, vertexShader: 'uniform float uTime,px; varying float a; void main(){ vec3 b=vec3(110.,60.,110.); vec3 s=position*b+vec3(uTime*(1.6+position.y)+sin(uTime*.7+position.x*40.)*1.2,-uTime*(3.2+position.z*2.4),uTime*.9+cos(uTime*.6+position.z*40.)*1.2); vec3 o=cameraPosition-b*.5; s=mod(s-o,b)+o; vec4 m=viewMatrix*vec4(s,1.); a=smoothstep(55.,25.,-m.z)*smoothstep(1.5,5.,-m.z); gl_Position=projectionMatrix*m; gl_PointSize=max(1.,(.07+.06*position.x)*px/-m.z); }', fragmentShader: 'varying float a; uniform vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c,a*.85*smoothstep(1.,.3,d)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  p.frustumCulled = false; p.renderOrder = 8; return p;
}
// soft halo sprites for lamps and lanterns
export function createHalos(points, { color = '#ffe9c4', size = 7, strength = 1.1 } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.toArray()), 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 900 }, k: { value: 0 }, s: { value: size }, c: { value: new THREE.Color(color) } }, vertexShader: 'uniform float px,s; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); m.xyz*=1.-min(.5,.6/length(m.xyz)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(s*px/-m.z,2.,420.); }', fragmentShader: 'uniform vec3 c; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.6)*.5+pow(max(0.,1.-d*2.4),2.)*1.1; gl_FragColor=vec4(c*k*a,1.); }' }));
  p.userData.strength = strength; p.frustumCulled = false; p.renderOrder = 7; return p;
}
