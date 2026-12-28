// Works beside the page: how a player moves through a point, and what a player looks like, both slow to work out. crew.js sends the jobs.
import { triangles } from './body/triangles.js';
import { bake } from './motion.js';
import { between } from './stroll.js';
import { pack } from './body/pack.js';
const points = new Map();
export const run = (m) => { // points stay here once sent, with the flight of their ball
  if (m.kind === 'shape') return pack(m.look, m.q, triangles); if (m.kind === 'walk') return between(...m.ends);
  if (m.point) points.set(m.at, m.point); return bake(points.get(m.at), m.role, m).players[0].data;
};
self.onmessage = ({ data: m }) => { try { const r = run(m); postMessage({ id: m.id, r }, r.buffer ? [r.buffer] : (r.players || Object.values(r).filter(v => v.buffer)).map(v => v.buffer)); } catch (e) { postMessage({ id: m.id, error: String(e?.stack || e) }); } };
postMessage({ ready: true });
