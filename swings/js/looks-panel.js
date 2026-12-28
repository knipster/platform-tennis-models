// The panel that changes a player's look: every setting in site/js/play/looks.js, a tab for each part of the player.
import { CHOICES, HEIGHTS } from '../../site/js/play/body/choices.js';

export const feet = (h) => { const n = Math.round(h * 12); return `${Math.floor(n / 12)}′${n % 12}″`; };
const SKIN = ['#f3d3bb', '#e9bd9b', '#d9a07c', '#c08457', '#a56a43', '#8d5a3b', '#6b4128', '#4a2c1c'], HAIR = ['#17100c', '#3a2417', '#6b3f22', '#8f5a2c', '#c39a5b', '#e2c48a', '#a3492a', '#b9b6b0'];
// [setting, what it is called, what kind it is]. A word shows its choices; 'part' is 0 to 1; 'maybe' is a color or none
const TABS = {
  Build: { view: 'whole', rows: [['height', 'Height', 'height'], ['figure', 'Figure', 'word'], ['muscle', 'Strength', 'part'], ['weight', 'Weight', 'part'], ['skin', 'Skin', 'color', SKIN]] },
  Face: { view: 'head', rows: [['face.age', 'Age', 'part'], ['beard', 'Beard', 'word'], ['stubble', 'Stubble', 'part'], ['face.jaw', 'Jaw', 'part'], ['face.chin', 'Chin', 'part'], ['face.nose', 'Nose', 'part'], ['face.brow', 'Brow', 'part'], ['face.cheeks', 'Cheeks', 'part'], ['face.lips', 'Lips', 'part'], ['face.eyes', 'Eye size', 'part'], ['eyes', 'Eye color', 'color']] },
  Hair: { view: 'head', rows: [['hair.style', 'Style', 'word'], ['hair.length', 'Length', 'part'], ['hair.color', 'Color', 'color', HAIR]] },
  Headwear: { view: 'head', rows: [['headwear.style', 'Style', 'word'], ['headwear.color', 'Color', 'color'], ['headwear.trim', 'Trim', 'color']] },
  Top: { view: 'whole', rows: [['top.style', 'Style', 'word'], ['top.sleeves', 'Sleeves', 'word'], ['top.pattern', 'Pattern', 'word'], ['top.color', 'Color', 'color'], ['top.second', 'Pattern color', 'color'], ['top.trim', 'Trim', 'color'], ['top.under', 'Shirt under short sleeves', 'maybe']] },
  Bottom: { view: 'whole', rows: [['bottom.style', 'Style', 'word'], ['bottom.color', 'Color', 'color'], ['bottom.stripe', 'Side stripe', 'maybe']] },
  Shoes: { view: 'feet', rows: [['shoes.style', 'Style', 'word'], ['shoes.color', 'Color', 'color'], ['shoes.accent', 'Accent', 'color'], ['shoes.sole', 'Sole', 'color'], ['shoes.laces', 'Laces', 'color'], ['shoes.socks', 'Socks', 'color']] },
  Paddle: { view: 'paddle', rows: [['paddle.shape', 'Shape', 'word'], ['paddle.color', 'Face', 'color'], ['paddle.accent', 'Accent', 'color'], ['paddle.edge', 'Edge', 'color'], ['paddle.grip', 'Grip', 'color'], ['gloves', 'Gloves', 'maybe']] },
};
const get = (l, k) => k.split('.').reduce((o, q) => o[q], l), put = (l, k, v) => { const [a, b] = k.split('.'); if (b) l[a][b] = v; else l[a] = v; }, hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), sum = (c) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5), 16);
// takes from a saved look only what is a real setting with a value it can have
export function mend(look, saved) {
  if (saved && typeof saved === 'object') for (const t of Object.values(TABS)) for (const [k, , kind] of t.rows) { let v; try { v = get(saved, k); } catch { continue; } if (kind === 'word' ? CHOICES[k].includes(v) : kind === 'color' ? hex(v) : kind === 'maybe' ? hex(v) || v === 'none' : typeof v === 'number' && (kind === 'height' ? v >= HEIGHTS[0] && v <= HEIGHTS[1] : v >= 0 && v <= 1)) put(look, k, v); } return look;
}
// box: where the tabs and settings go. change(look, rough): something was set, rough while a slider is still moving. view(name): what the tab is about
export function panel(box, { change, view }) {
  let look = null, tab = 'Build', id = 0; const el = (t, o = {}, ...kids) => { const e = document.createElement(t); for (const k in o) if (k in e && k !== 'list') e[k] = o[k]; else e.setAttribute(k, o[k]); e.append(...kids); return e; };
  const tabs = el('div', { className: 'row tabs', role: 'group', 'aria-label': 'Part of the player' }), rows = el('div', { className: 'set' }); box.replaceChildren(tabs, rows);
  const set = (k, v, rough = false) => { if (get(look, k) === v && rough) return; put(look, k, v); change(look, rough); };
  const row = ([k, name, kind, some]) => {
    const n = `look-${++id}`, v = get(look, k);
    if (kind === 'word') { const g = el('div', { className: 'chips', role: 'group', 'aria-label': name }); for (const c of CHOICES[k]) { const b = el('button', { textContent: c[0].toUpperCase() + c.slice(1), 'aria-pressed': String(c === v) }); b.onclick = () => { for (const q of g.children) q.setAttribute('aria-pressed', String(q === b)); set(k, c); }; g.append(b); } return el('div', { className: 'one tall' }, el('span', { textContent: name }), g); }
    if (kind === 'part' || kind === 'height') { const tall = kind === 'height', out = el('output', { htmlFor: n, textContent: tall ? feet(v) : Math.round(v * 100) }), i = el('input', { type: 'range', id: n, min: tall ? HEIGHTS[0] : 0, max: tall ? HEIGHTS[1] : 1, step: tall ? 0.1 : 0.01 }); i.value = v; const read = () => tall ? Math.round(i.value * 10) / 10 : +i.value; i.oninput = () => { out.textContent = tall ? feet(read()) : Math.round(read() * 100); set(k, read(), true); }; i.onchange = () => set(k, read()); return el('div', { className: 'one' }, el('label', { htmlFor: n, textContent: name }), i, out); }
    const i = el('input', { type: 'color', id: n, value: hex(v) ? v : '#f1f0ec' }), r = el('div', { className: 'one' }, el('label', { htmlFor: n, textContent: name }), i); i.oninput = () => { set(k, i.value, true); mark(); }; i.onchange = () => set(k, i.value); const extra = []; const mark = () => extra.forEach(([b, c]) => b.setAttribute('aria-pressed', String(get(look, k) === c)));
    if (kind === 'maybe') { const b = el('button', { textContent: 'None' }); b.onclick = () => { set(k, get(look, k) === 'none' ? i.value : 'none'); mark(); }; extra.push([b, 'none']); r.append(b); }
    if (some) { r.classList.add('tall'); const g = el('div', { className: 'chips' }); some.forEach((c, j) => { const b = el('button', { className: 'dot', 'aria-label': `${name} ${j + 1} of ${some.length}` }); b.style.background = c; b.style.setProperty('--tick', sum(c) > 380 ? '#1b2438' : '#fff'); b.onclick = () => { i.value = c; set(k, c); mark(); }; extra.push([b, c]); g.append(b); }); r.append(g); } mark(); return r;
  };
  const draw = () => { rows.replaceChildren(...TABS[tab].rows.map(row)); rows.scrollTop = 0; for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.textContent === tab)); };
  tabs.append(...Object.keys(TABS).map(t => { const b = el('button', { textContent: t }); b.onclick = () => { tab = t; draw(); b.scrollIntoView?.({ inline: 'center', block: 'nearest' }); view(TABS[t].view); }; return b; }));
  return { show(l) { look = l; draw(); view(TABS[tab].view); } };
}
