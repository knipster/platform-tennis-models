// Measurement lines for the single court.
import * as THREE from 'three';
import { DECK_H as H } from './kit.js';
import { textPlate } from './textures.js';
export function createDims() {
  const G = new THREE.Group(), line = new THREE.LineBasicMaterial({ color: '#e4ff4d', depthTest: false, transparent: true, toneMapped: false }), sets = { plan: new THREE.Group(), side: new THREE.Group() }, pts = { plan: [], side: [] }; let on = 'plan'; G.add(sets.plan, sets.side);
  const seg = (a, b, tick) => { pts[on].push(...a, ...b); if (tick) for (const p of [a, b]) pts[on].push(p[0] - tick[0], p[1] - tick[1], p[2] - tick[2], p[0] + tick[0], p[1] + tick[1], p[2] + tick[2]); };
  const label = (t, p, s = 1) => { const w = 60 + t.length * 34, x = textPlate(t, { w, h: 96, bg: '#0d1b16', fg: '#e4ff4d', border: false, font: '600 66px "Barlow Condensed", "Arial Narrow", sans-serif' }); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false })); m.position.set(...p); m.scale.set(0.036 * s * w / 96, 0.036 * s, 1); m.renderOrder = 21; m.userData.base = m.scale.clone(); sets[on].add(m); };
  const y = H + 0.06;
  seg([-17.2, H, -30], [-17.2, H, 30], [0.8, 0, 0]); label('Deck 60 ft', [-17.2, H, 14]);
  seg([-15, H, 32], [15, H, 32], [0, 0, 0.8]); label('Deck 30 ft', [0, H, 32]);
  seg([-12.6, y, -22], [-12.6, y, 22], [0.7, 0, 0]); label('Court 44 ft', [-12.6, y, -9]);
  seg([-10, y, 23.6], [10, y, 23.6], [0, 0, 0.7]); label('Court 20 ft', [-2.6, y, 23.6]);
  seg([8, y, 17], [10, y, 17], [0, 0, 0.6]); label('Alley 2 ft', [9, y, 17], 0.86);
  seg([4, y, 0], [4, y, 12], [0.6, 0, 0]); label('Service line 12 ft', [4, y, 7.2]);
  on = 'side';
  seg([16.4, H, 30], [16.4, H + 12, 30], [0.6, 0, 0]); label('Screen 12 ft', [16.4, H + 7, 30]);
  seg([13.4, H, 18], [13.4, H + 20, 18], [0.6, 0, 0]); label('Lights 20 ft', [13.4, H + 16, 18]);
  seg([15.2, H + 7.2, -1.75], [15.2, H + 7.2, 1.75], [0, 0.4, 0]); label('Door 3 ft 6 in, on the net line', [15.2, H + 9.8, 0], 0.86);
  seg([0, y, 0], [0, H + 34 / 12, 0], [0.4, 0, 0]); label('Net 34 in at the strap', [0, H + 4.4, 0], 0.86); seg([-11.5, y, 0], [-11.5, H + 37 / 12, 0], [0.4, 0, 0]); label('Net post 37 in', [-11.5, H + 5.4, 0], 0.86);
  seg([-15, H, 32], [15, H, 32], [0, 0.5, 0]); label('Deck 30 ft', [0, H, 32]); seg([18.4, H, -30], [18.4, H, 30], [0, 0.5, 0]); label('Deck 60 ft', [18.4, H, -14]); seg([18.4, 0, 31], [18.4, H, 31], [0.5, 0, 0]); label('Raised 3 ft 6 in', [19, H / 2, 31], 0.86);
  for (const k of ['plan', 'side']) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts[k], 3)); const l = new THREE.LineSegments(g, line); l.renderOrder = 20; sets[k].add(l); }
  // plan figures from above, heights from the side, so the labels never pile up
  G.userData.sprites = [...sets.plan.children, ...sets.side.children].filter(m => m.isSprite);
  G.userData.update = (cam) => { const d = cam.getWorldDirection(new THREE.Vector3()), top = d.y < -0.68; sets.plan.visible = top; sets.side.visible = !top; };
  return G;
}
