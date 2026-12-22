import { THREE, makeRenderer, grab, savePng } from './render.mjs';
const { View } = await import('../site/js/view.js'); const { SCENES } = await import('../site/js/scenes.js'); const { TIMES } = await import('../site/js/nature.js');
// args: WxH@ss then scene:cam:time ...
const [size, dir, ...jobs] = process.argv.slice(2); let [wh, ss] = size.split('@'); ss = +ss || 1; const [w, h] = wh.split('x').map(n => n * ss); const r = makeRenderer(w, h), v = new View(r); let cur;
for (const j of jobs) { const [id, ci, t, extra] = j.split(':'); if (cur !== id) { let t0 = Date.now(); v.load(id); v.club?.ready(true); cur = id; console.log(id, 'built', Date.now() - t0, 'ms'); } v.size(w, h); v.sky.set(TIMES[t] ?? +t); if (ci.startsWith('@')) { const n = ci.slice(1).split(',').map(Number); v.look(n.slice(0, 3), n.slice(3, 6), n[6] || 55); } else v.goto(+ci, true); if (extra) eval(extra); v.tick(0, 4.2); const t0 = Date.now(); v.render(); const b = grab(r, w, h); savePng(b, w, h, `${dir}/${id}-${ci.replace(/[@,]/g, '_')}-${t}.jpg`, ss); console.log(j, Date.now() - t0, 'ms', r.info.render.calls, 'calls', (r.info.render.triangles / 1000 | 0) + 'k tris', 'err', r.gl_.getError()); }
process.exit(0)
