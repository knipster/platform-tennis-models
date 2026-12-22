// headless stills / video frames: node render.mjs scene out.png [cam] [time] [w] [h]
import createGL from 'gl'; import { createCanvas } from '@napi-rs/canvas'; import fs from 'fs'; import { GlobalFonts } from '@napi-rs/canvas';
for (const w of [600, 700]) GlobalFonts.registerFromPath(new URL(`../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`, import.meta.url).pathname, 'Barlow Condensed');
globalThis.document = { createElement: (t) => t === 'canvas' ? createCanvas(2, 2) : {}, createElementNS: () => ({ style: {} }) }; globalThis.self = globalThis; globalThis.window ??= globalThis;
export const THREE = await import('three');
export function makeRenderer(w, h) {
  const gl = createGL(w, h, { createWebGL2Context: true, antialias: true, preserveDrawingBuffer: true });
  const canvas = { width: w, height: h, style: {}, addEventListener() { }, removeEventListener() { }, getContext: () => gl };
  const r = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true }); r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.CustomToneMapping; r.gl_ = gl; return r;
}
export function grab(r, w, h) { const b = new Uint8Array(w * h * 4); r.gl_.readPixels(0, 0, w, h, r.gl_.RGBA, r.gl_.UNSIGNED_BYTE, b); return b; }
export function savePng(b, w, h, out, ss = 1) { const W = w / ss, H = h / ss, c = createCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) s += b[((h - 1 - y * ss - j) * w + x * ss + i) * 4 + k]; im.data[(y * W + x) * 4 + k] = s / ss / ss; if (k === 2) im.data[(y * W + x) * 4 + 3] = 255; } g.putImageData(im, 0, 0); fs.writeFileSync(out, out.endsWith('jpg') ? c.toBuffer('image/jpeg', 88) : c.toBuffer('image/png')); }
