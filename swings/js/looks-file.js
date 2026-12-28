// Writes site/js/play/looks.js, word for word as it stands in the repo when nothing has been changed (tools/looktest.mjs checks that).
const v = (x) => typeof x === 'string' ? `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' ')}'` : typeof x === 'object' ? `{ ${Object.entries(x).map(([k, y]) => `${k}: ${v(y)}`).join(', ')} }` : String(Math.round(x * 100) / 100);
const LINES = [['name', 'height', 'figure', 'muscle', 'weight', 'skin', 'eyes'], ['face'], ['mouth', 'beard', 'beardColor', 'stubble', 'hair'], ['headwear'], ['top'], ['bottom'], ['shoes'], ['earrings', 'watch', 'glasses', 'necklace'], ['gloves', 'paddle']];
export const looksText = (looks) => `// The players' looks. This is the one file to edit: every setting is a word, a color or a number from 0 to 1, and the swing test page
// (swings/index.html) can change them live and write this file for you. The names are made up, and nobody here is a real person.
//
//   height    feet, from 4.8 to 6.4                    figure   man, woman
//   muscle    0 slender to 1 strong                    weight   0 lean to 1 heavy
//   face      jaw, chin, nose, brow, cheeks, lips, eyes, neck, round, age and smile, each 0 to 1        mouth    relaxed, smile, open smile (with teeth); face.smile is how big. It is let go during a swing
//   beard     none, short, goatee, full, mustache. beardColor: a color, or none for the hair's own       stubble  0 to 1
//   hair      style: none, buzz, crop, swept, receding, curly, afro, bob, long, ponytail, bun, braid. length: 0 to 1
//             volume: 0 sleek to 1 bushy, for a ponytail. tips: the color a ponytail runs out to
//   headwear  style: none, beanie, pom beanie, cap, two-tone cap, visor, headband, ear warmer
//             on the two-tone cap: sides, brim, trim (the line round the brim), and text with its letters' color, or no text
//   top       style: quarter-zip, crew, hoodie, vest, jacket, long-sleeve, tee. length: 0 short to 1 long. sleeves: long, pushed, short
//             pattern: plain, yoke, sides, sleeves, band. second: the pattern's color. under: the color of a long-sleeved shirt under short sleeves, or none
//             shirt: a golf shirt with its collar up under a crew, hoodie, tee or long-sleeve, the shirt inside a jacket, or none
//             text: up to twelve letters, or none. print: across the chest, or a small badge. letters: their color
//   bottom    style: joggers, sweatpants, pants, leggings, shorts, skirt. stripe: a color or none. worn: 0 new to 1 patched, holed and frayed
//   shoes     style: court, mid, runner, canvas. tie: tied, untied (short ends that stop well above the floor)
//   earrings  style: none, hoops, studs. size: 0 to 1          watch     style: none, round, square. wrist: left, right
//   glasses   style: none, aviators, shield                    necklace  style: none, chain, beads, pendant. length: 0 at the throat to 1 long
//   gloves    a color or none
//   paddle    shape: round, teardrop, wide
//
// To add a player, copy one of these under a new name and give it picks in picks.js.
export const LOOKS = {
${Object.entries(looks).map(([id, l]) => `  ${id}: {\n${LINES.map(q => `    ${q.map(k => `${k}: ${v(l[k])},`).join(' ')}`).join('\n')}\n  },`).join('\n')}
};
`;
