// Materials, lighting and the geometry batcher. One unit is one foot.
import * as THREE from 'three';
import * as TX from './textures.js';

// film-like tone curve with a little more colour and contrast than stock AgX
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = AgXToneMapping( color ); float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( mix( vec3( l ), c, 1.28 ), 0. ); return clamp( mix( c, c * c * ( 3. - 2. * c ), .22 ), 0., 1. ); }`);
// let sun shadows fade out before the edge of the shadow map, so no straight line shows on the snow
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll('return mix( 1.0, shadow, shadowIntensity );', '{ vec2 eg = abs( shadowCoord.xy - .5 ) * 2.; return mix( 1.0, shadow, shadowIntensity * ( 1. - smoothstep( .72, .98, max( eg.x, eg.y ) ) ) ); }');
export const TONE = THREE.CustomToneMapping;

export const DECK_H = 3.5;           // deck height above grade (repo: 3 to 4 ft)
export const MAX_COURTS = 10;          // courts with lights in one place. Any number can stand unlit

// uniforms shared by every material
export const U = {
  uLamp: { value: 0 },               // court lights, 0 off to 1 on
  uWin: { value: 0 },                // hut windows
  uFireI: { value: 0 },
  uFire: { value: new THREE.Vector3(0, -999, 0) },
  uCourts: { value: Array.from({ length: MAX_COURTS }, () => new THREE.Vector4(0, 0, 0, 0)) }, // x, z, turned, 0 or 100 + how far it stands above the usual deck height
  uTurn: { value: Array.from({ length: MAX_COURTS }, () => new THREE.Vector2(1, 0)) }, // cosine and sine of the way a turned court faces
  uHut: { value: new THREE.Vector4(0, 0, 0, 0) },  // x, z, half width, half depth
  uTime: { value: 0 },
};

// The court lights are worked out in the shader rather than as dozens of real lights,
// so a six-court club with 36 fixtures still runs on a phone.
const LIGHT_GLSL = /* glsl */`
uniform float uLamp, uWin, uFireI, uTime; uniform vec3 uFire; uniform vec4 uCourts[${MAX_COURTS}]; uniform vec2 uTurn[${MAX_COURTS}]; uniform vec4 uHut;
vec3 siteLight(vec3 p, vec3 n){
  vec3 E = vec3(0.);
  if(uLamp > .001){
    float s = 0.;
    for(int c=0;c<${MAX_COURTS};c++){
      vec4 C = uCourts[c]; if(C.w < .5) continue;
      vec2 q = p.xz - C.xy; float up = p.y - (C.w - 100.); vec3 m = n; if(C.z > .5){ vec2 R = uTurn[c]; q = vec2(q.x*R.x-q.y*R.y, q.x*R.y+q.y*R.x); m = vec3(n.x*R.x-n.z*R.y, n.y, n.x*R.y+n.z*R.x); }
      vec2 o = max(abs(q) - vec2(15.2, 30.2), 0.); float od = length(o); if(od > 46.) continue;
      float low = 1. - smoothstep(2.6, 5.2, up); float mask = mix(1., mix(.4,.24,low), smoothstep(0., .06, od)) * mix(1.,.16,smoothstep(3., 16., od)) * (1. - smoothstep(18., 46., od));
      for(int i=0;i<6;i++){
        vec3 L = vec3(i<3 ? -13.2 : 13.2, ${(DECK_H + 19.6).toFixed(2)}, float(i-(i<3?0:3)-1)*18.) - vec3(q.x, up, q.y);
        float d2 = dot(L,L) + 3.; vec3 l = L / sqrt(d2);
        s += mask * clamp(dot(m,l)*.88+.12,0.,1.) * smoothstep(.0,.5,l.y) * 430. / d2;
      }
    }
    E += vec3(1.,.93,.80) * s * uLamp;
  }
  if(uFireI > .001){
    vec3 L = uFire - p; float d2 = dot(L,L) + 2.;
    float fl = .86 + .14*sin(uTime*9.1)*sin(uTime*5.3+1.7);
    E += vec3(1.,.46,.14) * uFireI * fl * clamp(dot(n, L/sqrt(d2))*.7+.3,0.,1.) * 62. / (d2 + 9.);
  }
  if(uWin > .001 && uHut.z > 0.){
    vec2 o = max(abs(p.xz-uHut.xy)-uHut.zw, 0.); float d = length(o); vec2 dir = d > .01 ? normalize(p.xz-uHut.xy) : vec2(0.);
    float h = p.y - ${DECK_H.toFixed(1)};
    E += vec3(1.,.62,.27) * uWin * smoothstep(.02,.6,d) * exp(-d*.16) * .95 * (1.-smoothstep(5.,12.,h)) * clamp(.55*n.y + .5 - .5*dot(n.xz,dir),0.,1.);
  }
  return E;
}`;

export function lit(mat, extra) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w4 = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w4 = instanceMatrix * w4;
        #endif
        vWP = (modelMatrix * w4).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + LIGHT_GLSL)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * siteLight(vWP, inverseTransformDirection(normal, viewMatrix)) * .43;`);
    extra?.(s);
  };
  mat.customProgramCacheKey = () => 'lit' + (extra ? extra.key || extra.toString().length : '');
  return mat;
}

/* ------------------------------------------------------------------ deck */
export const SCHEMES = {
  blue: { name: 'Blue on green', court: '#4a6582', sur: '#456e59', frame: '#20241f', board: '#7c3f25' },
  green: { name: 'All green', court: '#2c5b45', sur: '#3d7257', frame: '#1c2b24', board: '#74402a' },
  slate: { name: 'Slate on green', court: '#525a66', sur: '#3f7a58', frame: '#24272a', board: '#a4532a' },
  red: { name: 'Green on red', court: '#2f624a', sur: '#7d4334', frame: '#20241f', board: '#6d3b27' },
  roxbury: { name: 'Roxbury', court: '#566b90', sur: '#4f8374', frame: '#1a1c1e', board: '#8c3a2e', skirt: '#1f4a3c', only: 'roxbury' }, // offered at that club alone
  foxmeadow: { name: 'Fox Meadow', court: '#4a639c', sur: '#5b9788', frame: '#1c2b25', board: '#33564a', skirt: '#33564a', only: 'foxmeadow' },
  tennaqua: { name: 'Tennaqua', court: '#50689e', sur: '#3a7a69', frame: '#1a1c1d', board: '#6f3d25', skirt: '#262b2e', only: 'tennaqua' },
  indiantrail: { name: 'Indian Trail', court: '#4a66a6', sur: '#3f9581', frame: '#1f2a28', board: '#2f6259', skirt: '#24292a', only: 'indiantrail' },
  braeburn: { name: 'Brae Burn', court: '#50668c', sur: '#4a8470', frame: '#16181a', board: '#75472f', skirt: '#23292c', only: 'braeburn' },
  foxchapel: { name: 'Fox Chapel', court: '#575d7e', sur: '#4a8f79', frame: '#191b1c', board: '#2c3431', skirt: '#23282a', only: 'foxchapel' },
};
let gritTex;
export function courtDeckMaterial(scheme, planks = 55) {
  gritTex ||= TX.grit();
  const u = { uC: { value: new THREE.Color(scheme.court) }, uS: { value: new THREE.Color(scheme.sur) }, uG: { value: gritTex }, uLines: { value: 1 }, uGhost: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
  const extra = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vD; varying vec3 vTx, vTz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = position.xz; vTx = normalMatrix*vec3(1.,0.,0.); vTz = normalMatrix*vec3(0.,0.,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec2 vD; varying vec3 vTx, vTz; uniform vec3 uC, uS; uniform sampler2D uG; uniform float uLines, uGhost;
      const float PITCH = 30. / ${planks.toFixed(1)}; const float LW = 1./6.;   // 2 in lines
      float cov(float v,float a,float b,float w){ return clamp((min(v+w*.5,b)-max(v-w*.5,a))/w,0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float gSeam, gBev, gSide, gNear; vec3 gGrit;`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 fw = max(fwidth(vD), vec2(1e-4)); vec2 a = abs(vD);
      // lines, measured to their outside edges
      float len = cov(a.y,-1.,22.,fw.y), wid = cov(a.x,-1.,10.,fw.x), sw = cov(a.x,-1.,8.,fw.x);
      float L = cov(a.x,10.-LW,10.,fw.x)*len;                       // doubles sidelines
      L = max(L, cov(a.x,8.-LW,8.,fw.x)*len);                       // singles sidelines, the 2 ft alleys
      L = max(L, cov(a.y,22.-LW,22.,fw.y)*wid);                     // baselines
      L = max(L, cov(a.y,12.-LW,12.,fw.y)*sw);                      // service lines, 12 ft from the net
      L = max(L, cov(a.x,-1.,LW*.5,fw.x)*cov(a.y,-1.,12.,fw.y));     // center service line
      L = max(L, cov(a.x,-1.,LW*.5,fw.x)*cov(a.y,22.-LW-.333,22.,fw.y)); // 4 in center marks
      float inC = wid*len;
      // planks: ${planks} across 30 ft, running lengthwise, one joint under the net
      float px = (vD.x+15.)/PITCH, id = floor(px), sd = (fract(px)-step(.5,fract(px)))*PITCH;
      float half_ = step(0.,vD.y);
      float t = hh(vec2(id,half_)), t2 = hh(vec2(id+7.,half_+3.));
      float farX = smoothstep(.25,.8,fw.x/PITCH);
      float seam = mix(cov(sd,-.011,.011,fw.x), .022/PITCH, farX);
      seam = max(seam, cov(a.y,-1.,.012,fw.y));
      float bev = mix(cov(sd,-.05,.05,fw.x), .1/PITCH, farX);
      gSeam = seam; gBev = bev; gSide = sign(sd); gNear = 1.-farX;
      gGrit = texture2D(uG, vD*1.9).rgb; vec3 g2 = texture2D(uG, vD*vec2(.11,.035)).rgb, g3 = texture2D(uG, vD*vec2(.9,.05)+t).rgb;
      vec3 base = mix(uS, uC, inC);
      base *= 1. + (t-.5)*.17*(1.-farX*.6);                          // board to board tone
      base *= .90 + .20*g2.b; base *= .95 + .1*g3.r;
      float wear = smoothstep(4.5,0.,abs(a.y-20.5))*smoothstep(11.,3.,a.x)*.5 + smoothstep(4.,0.,abs(a.y-6.))*smoothstep(9.,2.,a.x)*.3;
      base = mix(base, base*1.16+.012, wear*g2.r);
      base = mix(base, vec3(.86,.87,.84)*(.93+.1*g2.r), L*uLines*(.93+.07*gGrit.r));
      base *= .84 + .32*mix(.5,gGrit.g,smoothstep(.05,.004,fw.x));
      base *= 1. - .82*seam; base *= 1. - .22*(bev-seam);
      vec2 e = vec2(15.,30.)-a; base *= mix(.55,1.,smoothstep(0.,1.3,min(e.x,e.y)));   // shade at the boards
      diffuseColor.rgb = base; diffuseColor.a *= uGhost;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - .16*gGrit.g*gNear + .1*gBev;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { float nx = gSide*(gBev-gSeam)*.55*gNear; float gx = (gGrit.r-.5)*.5*smoothstep(.05,.005,fw.x), gz = (gGrit.g-.5)*.22*smoothstep(.02,.003,fw.x);
        normal = normalize(normal + vTx*(nx+gx) + vTz*gz); }`);
    // fixtures seen as soft reflections in the painted deck
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */`
      if(uLamp > .001){ vec3 V = normalize(vViewPosition), sp = vec3(0.);
        for(int c=0;c<${MAX_COURTS};c++){ vec4 C = uCourts[c]; if(C.w<.5) continue; vec2 q = vWP.xz-C.xy, R = uTurn[c]; if(C.z>.5) q = vec2(q.x*R.x-q.y*R.y, q.x*R.y+q.y*R.x); q = abs(q); if(max(q.x-15.,q.y-30.)>.1) continue;
          for(int i=0;i<6;i++){ vec2 o = vec2(i<3?-13.2:13.2, float(i-(i<3?0:3)-1)*18.); if(C.z>.5) o = vec2(o.x*R.x+o.y*R.y, o.y*R.x-o.x*R.y);
            vec3 lw = vec3(C.x+o.x,${(DECK_H + 19.6).toFixed(2)}+C.w-100.,C.y+o.y)-vWP; float d2 = dot(lw,lw); vec3 l = (viewMatrix*vec4(lw/sqrt(d2),0.)).xyz; vec3 h = normalize(l+V);
            sp += pow(max(dot(normal,h),0.),70.)*(.25+.75*pow(1.-max(dot(V,h),0.),3.))*60./d2; } }
        outgoingLight += vec3(1.,.93,.8)*sp*uLamp*.5*(1.-gSeam); }
      #include <opaque_fragment>`);
  };
  extra.key = 'court' + planks;
  lit(m, extra); m.userData.u = u; return m;
}
// composite deck boards, 5.5 in wide, long way along local z (dir 1) or x (dir 0)
// yaw: the angle a whole deck is turned by, as its group's rotation.y
export function boardDeckMaterial(color = '#8a7762', dir = 1, frost = 0.0, yaw = 0) {
  gritTex ||= TX.grit();
  const u = { uB: { value: new THREE.Color(color) }, uG: { value: gritTex }, uFrost: { value: frost } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86 });
  const extra = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN0 = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vN0; uniform vec3 uB; uniform sampler2D uG; uniform float uFrost; float gB;
      float cv(float v,float a,float b,float w){ return clamp((min(v+w*.5,b)-max(v-w*.5,a))/w,0.,1.); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 q = ${yaw ? `mat2(${Math.cos(yaw).toFixed(5)}, ${Math.sin(yaw).toFixed(5)}, ${(-Math.sin(yaw)).toFixed(5)}, ${Math.cos(yaw).toFixed(5)})*vWP.xz` : 'vWP.xz'}${dir ? '' : '.yx'}; vec3 bc = uB; gB = 0.;
      if(vN0.y > .5){ vec2 fw = max(fwidth(q),vec2(1e-4)); const float P = .479; float px = q.x/P, id = floor(px); float ro = hh(vec2(id,2.))*16.; float seg = floor((q.y+ro)/16.);
        float sd = (fract(px)-step(.5,fract(px)))*P, sy = q.y+ro-16.*floor((q.y+ro)/16.+.5), t = hh(vec2(id,seg)), f = smoothstep(.25,.9,fw.x/P);
        float gap = mix(cv(sd,-.013,.013,fw.x),.026/P,f); gap = max(gap, cv(sy,-.01,.01,fw.y)*(1.-f)); gB = gap;
        vec3 g = texture2D(uG, vec2(q.x*2.3+t*7.,q.y*.09)).rgb, g2 = texture2D(uG,q*.045).rgb;
        bc *= (1.+(t-.5)*.34*(1.-f*.5))*(.82+.36*g.r)*(.9+.2*g2.b); bc *= 1.-.85*gap;
        float fr = smoothstep(.52,.72,g2.b*.7+g2.r*.45)*uFrost; bc = mix(bc, vec3(.86,.9,.95), fr*(.35+.4*g.g)); }
      diffuseColor.rgb = bc;`);
  };
  extra.key = 'boards' + dir + (yaw ? yaw.toFixed(5) : ''); return lit(m, extra);
}

/* -------------------------------------------------------------- material set */
// rooms are lit by the pendant lamps that hang along the middle of the hut. `day` adds the daylight of a room that is mostly windows
export function roomMaterial(map, day = 0) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, map });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; vNl = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vNl;' + (day ? ' uniform float uLamp;' : '')).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = normalize(vNl); float cx = (floor(vL.x/8.)+.5)*8.; vec3 L = vec3(cx - vL.x, 7.2 - vL.y, -vL.z); float d2 = dot(L,L); float e = max(dot(n, L/sqrt(d2+.01)),0.);
        vec3 L2 = vec3(-vL.x, 7.2-vL.y, -vL.z); L2.x *= .35; float amb = 1./(1.+dot(L2,L2)/60.);
        diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.25)) * (vec3(1.,.80,.56)*(e*16./(d2+9.) + amb*.75) + vec3(.10,.07,.05)${day ? ` + vec3(.98,1.,1.04)*${day.toFixed(2)}*(1.-uLamp)*(.86-.14*n.y)` : ''}); }`); if (day) s.uniforms.uLamp = U.uLamp;
  };
  if (day) m.customProgramCacheKey = () => 'room' + day; return m;
}
let M;
export function materials() {
  if (M) return M;
  const std = (o) => lit(new THREE.MeshStandardMaterial(o));
  const w = TX.wood(), sh = TX.shingles(), st = TX.stone(), sn = TX.snowNormal();
  const rep = (t, x, y) => { t.repeat.set(1 / x, 1 / y); return t; };
  [w.map, w.normal].forEach(t => rep(t, 4, 1)); [sh.map, sh.normal].forEach(t => rep(t, 5, TX.SHINGLE_TILE.h)); [st.map, st.normal].forEach(t => rep(t, 4, 4)); rep(sn, 7, 7);
  const wire = lit(new THREE.MeshStandardMaterial({ map: rep(TX.hexWire(), TX.HEX_TILE.w, TX.HEX_TILE.h), color: '#596061', roughness: 0.7, metalness: 0.1, transparent: true, depthWrite: false, side: THREE.DoubleSide }), Object.assign((s) => {
    // seen at a slant a real screen looks denser, so thicken it with angle once the cells blur together
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, -.7);
      { float c = max(abs(dot(normalize(vNormal), normalize(vViewPosition))), .12); float blur = smoothstep(.06,.5,max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*2.);
        diffuseColor.a = mix(diffuseColor.a, 1.-pow(1.-min(diffuseColor.a,.9), 1./c), blur*.85); }`);
  }, { key: 'wire' }));
  M = {
    solid: std({ vertexColors: true, roughness: 0.7, metalness: 0.05 }),
    metal: std({ vertexColors: true, roughness: 0.42, metalness: 0.55 }),
    wood: std({ vertexColors: true, map: w.map, normalMap: w.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.8 }),
    shingle: std({ vertexColors: true, map: sh.map, normalMap: sh.normal, roughness: 0.92 }),
    stone: std({ vertexColors: true, map: st.map, normalMap: st.normal, roughness: 0.93 }),
    snow: std({ vertexColors: true, normalMap: sn, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.78 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff3d8' }),
    glass: new THREE.MeshStandardMaterial({ color: '#9fb4c0', roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 }),
    wire,
    net: lit(new THREE.MeshStandardMaterial({ map: rep(TX.netCord(), 3.5 / 12, 3.5 / 12), color: '#101211', roughness: 0.9, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide })),
    interior: roomMaterial(w.map),
  };
  return M;
}

/* ---------------------------------------------------------------- batcher */
const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _nm = new THREE.Matrix3(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);
const FACES = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]];
let _rand = TX.rng(1);
export class Batch {
  constructor() { this.g = {}; }
  bin(k) { return this.g[k] ||= { p: [], n: [], u: [], c: [], i: [] }; }
  // box of size w,h,d centred at x,y,z
  box(k, w, h, d, x, y, z, o = {}) {
    const b = this.bin(k), dim = [w, h, d]; _c.set(o.color ?? '#ffffff');
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ')), _s1); if (o.m) _m.premultiply(o.m); _nm.getNormalMatrix(_m);
    const ox = k === 'wood' ? _rand() * 4 : 0, oy = k === 'wood' ? _rand() : 0, tone = k === 'wood' && !o.flat ? 0.86 + _rand() * 0.28 : 1;
    for (const [ax, sg, ua, va] of FACES) {
      if (o.skip?.includes((sg > 0 ? '+' : '-') + 'xyz'[ax])) continue;
      const sh = tone * (k === 'interior' ? (ax === 1 ? (sg > 0 ? 1 : 0.35) : ax === 0 ? 0.62 : 0.8) : 1);
      const base = b.p.length / 3; _v.set(0, 0, 0).setComponent(ax, sg); _n.copy(_v).applyMatrix3(_nm).normalize();
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        _v.set(0, 0, 0).setComponent(ax, sg * dim[ax] / 2); _v.setComponent(ua, su * dim[ua] / 2).setComponent(va, sv * dim[va] / 2);
        let U_ = su * dim[ua] / 2, V_ = sv * dim[va] / 2;
        if (o.uvw) { U_ += [x, y, z][ua]; V_ += [x, y, z][va]; }
        if (o.plain) U_ = V_ = 0.3; if ((k === 'wood' || k === 'interior') && dim[va] > dim[ua]) [U_, V_] = [V_, U_];
        _v.applyMatrix4(_m); b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(U_ + ox, V_ + oy); b.c.push(_c.r * sh, _c.g * sh, _c.b * sh);
      }
      const ccw = /* keep faces turned outwards */ ax === 0 ? sg < 0 : ax === 1 ? sg < 0 : sg > 0;
      b.i.push(...(ccw ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(q => q + base));
    }
    return this;
  }
  // square bar between two points
  bar(k, a, b, w, h, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), z = B.clone().sub(A).normalize();
    const up = Math.abs(z.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.add(B).multiplyScalar(0.5)); if (o.m) m.premultiply(o.m);
    return this.box(k, w, h, L, 0, 0, 0, { ...o, m });
  }
  rod(k, a, b, r, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(o.r1 ?? r, r, L, o.seg || 8, 1, !!o.open), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), _s1);
    if (o.m) m.premultiply(o.m); const c = Math.PI * 2 * r; return this.add(k, g, m, o.color, [c, L]);
  }
  add(k, g, m, color, uvs) {
    const b = this.bin(k), base = b.p.length / 3, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color; _c.set(color ?? '#ffffff'); if (m) _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); _n.fromBufferAttribute(N, i); if (m) { _v.applyMatrix4(m); _n.applyMatrix3(_nm).normalize(); }
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(T ? T.getX(i) * (uvs?.[0] ?? 1) : 0, T ? T.getY(i) * (uvs?.[1] ?? 1) : 0);
      C ? b.c.push(C.getX(i) * _c.r, C.getY(i) * _c.g, C.getZ(i) * _c.b) : b.c.push(_c.r, _c.g, _c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(g.index.getX(i) + base); else for (let i = 0; i < P.count; i++) b.i.push(i + base);
    return this;
  }
  // everything in another batch, moved and turned by m
  append(o, m) {
    _nm.getNormalMatrix(m); for (const [k, a] of Object.entries(o.g)) { const b = this.bin(k), base = b.p.length / 3; for (let i = 0; i < a.p.length; i += 3) { _v.set(a.p[i], a.p[i + 1], a.p[i + 2]).applyMatrix4(m); _n.set(a.n[i], a.n[i + 1], a.n[i + 2]).applyMatrix3(_nm).normalize(); b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); } for (const v of a.u) b.u.push(v); for (const v of a.c) b.c.push(v); for (const v of a.i) b.i.push(v + base); }
    return this;
  }
  // flat polygon in 3D, points anticlockwise seen from the front, uv in feet from uf(point)
  poly(k, pts, o = {}) {
    const b = this.bin(k), base = b.p.length / 3; _c.set(o.color ?? '#ffffff');
    const A = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(...pts[1]).sub(A).cross(new THREE.Vector3(...pts[2]).sub(A)).normalize();
    for (const p of pts) { b.p.push(...p); b.n.push(n.x, n.y, n.z); const uv = o.uv ? o.uv(p) : Math.abs(n.y) > 0.8 ? [p[0], p[2]] : Math.abs(n.x) > 0.7 ? [p[2], p[1]] : [p[0], p[1]]; b.u.push(...uv); b.c.push(_c.r, _c.g, _c.b); }
    for (let i = 1; i < pts.length - 1; i++) b.i.push(base, base + i, base + i + 1);
    return this;
  }
  geometries() {
    const out = {};
    for (const [k, b] of Object.entries(this.g)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i);
      out[k] = g;
    }
    return out;
  }
  build(o = {}) { return meshes(this.geometries(), o); }
}
const NOCAST = new Set(['wire', 'glass', 'glow', 'lamp', 'net', 'interior']);
export function meshes(geos, { cast = true, override = {} } = {}) {
  const G = new THREE.Group(), mm = materials();
  for (const [k, g] of Object.entries(geos)) { const m = new THREE.Mesh(g, override[k] || mm[k]); m.name = k; m.castShadow = cast && !NOCAST.has(k); m.receiveShadow = !NOCAST.has(k); if (k === 'glass') m.renderOrder = 3; if (k === 'wire') m.renderOrder = 4; G.add(m); }
  return G;
}
