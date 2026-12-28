// Writes site/js/play/looks.js, word for word as it stands in the repo when nothing has been changed (tools/looktest.mjs checks that).
const v = (x) => typeof x === 'string' ? `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' ')}'` : typeof x === 'object' ? `{ ${Object.entries(x).map(([k, y]) => `${k}: ${v(y)}`).join(', ')} }` : String(Math.round(x * 100) / 100);
const LINES = [['name', 'height', 'figure', 'muscle', 'weight', 'skin', 'eyes'], ['face'], ['beard', 'stubble', 'hair'], ['headwear'], ['top'], ['bottom'], ['shoes'], ['gloves', 'paddle']];
export const looksText = (looks) => `// The players' looks. This is the one file to edit: every setting is a word, a color or a number from 0 to 1, and the swing test page
// (swings/index.html) can change them live and write this file for you. The names are made up, and nobody here is a real person.
//
//   height    feet, from 4.8 to 6.4                    figure   man, woman
//   muscle    0 slender to 1 strong                    weight   0 lean to 1 heavy
//   face      jaw, chin, nose, brow, cheeks, lips, eyes and age, each 0 to 1
//   beard     none, short, goatee, full                stubble  0 to 1
//   hair      style: none, buzz, crop, swept, receding, curly, afro, bob, long, ponytail, bun, braid. length: 0 to 1
//   headwear  style: none, beanie, pom beanie, cap, visor, headband, ear warmer
//   top       style: quarter-zip, crew, hoodie, vest, long-sleeve, tee. sleeves: long, pushed, short. pattern: plain, yoke, sides, sleeves, band
//             second: the pattern's color. under: the color of a long-sleeved shirt under short sleeves, or none
//   bottom    style: joggers, pants, leggings, shorts, skirt. stripe: a color or none
//   shoes     style: court, mid, runner
//   gloves    a color or none
//   paddle    shape: round, teardrop, wide
//
// To add a player, copy one of these under a new name and give it picks in picks.js.
export const LOOKS = {
${Object.entries(looks).map(([id, l]) => `  ${id}: {\n${LINES.map(q => `    ${q.map(k => `${k}: ${v(l[k])},`).join(' ')}`).join('\n')}\n  },`).join('\n')}
};
`;
