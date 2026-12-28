// The players' looks. This is the one file to edit: every setting is a word, a color or a number from 0 to 1, and the swing test page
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
  grant: {
    name: 'Grant', height: 6.2, figure: 'man', muscle: 0.95, weight: 0.42, skin: '#8d5a3b', eyes: '#3a2618',
    face: { jaw: 0.85, chin: 0.6, nose: 0.65, brow: 0.7, cheeks: 0.5, lips: 0.75, eyes: 0.45, age: 0.35 },
    beard: 'short', stubble: 0, hair: { style: 'buzz', length: 0.2, color: '#17100c' },
    headwear: { style: 'none', color: '#22304a', trim: '#e9e4d6' },
    top: { style: 'quarter-zip', sleeves: 'long', color: '#23446e', second: '#16263d', trim: '#e8743b', pattern: 'yoke', under: 'none' },
    bottom: { style: 'joggers', color: '#23272e', stripe: 'none' },
    shoes: { style: 'court', color: '#f1f0ec', accent: '#e8743b', sole: '#ffffff', laces: '#ffffff', socks: '#f1f0ec' },
    gloves: 'none', paddle: { shape: 'wide', color: '#f0ede4', accent: '#e8743b', edge: '#1d2430', grip: '#20242b' },
  },
  theo: {
    name: 'Theo', height: 6, figure: 'man', muscle: 0.12, weight: 0.05, skin: '#e9bd9b', eyes: '#4c6b4a',
    face: { jaw: 0.3, chin: 0.55, nose: 0.6, brow: 0.4, cheeks: 0.35, lips: 0.45, eyes: 0.6, age: 0.12 },
    beard: 'none', stubble: 0.25, hair: { style: 'swept', length: 0.75, color: '#6b3f22' },
    headwear: { style: 'headband', color: '#d8412f', trim: '#f4efe2' },
    top: { style: 'crew', sleeves: 'pushed', color: '#dfe3e4', second: '#2f7d6b', trim: '#2f7d6b', pattern: 'band', under: 'none' },
    bottom: { style: 'pants', color: '#2d3b4d', stripe: 'none' },
    shoes: { style: 'runner', color: '#2f7d6b', accent: '#f4efe2', sole: '#f7f6f2', laces: '#f4efe2', socks: '#dfe3e4' },
    gloves: 'none', paddle: { shape: 'round', color: '#2f7d6b', accent: '#f4efe2', edge: '#17211f', grip: '#efece2' },
  },
  wes: {
    name: 'Wes', height: 5.7, figure: 'man', muscle: 0.5, weight: 0.5, skin: '#e2ab88', eyes: '#54718a',
    face: { jaw: 0.6, chin: 0.45, nose: 0.75, brow: 0.6, cheeks: 0.6, lips: 0.35, eyes: 0.4, age: 0.95 },
    beard: 'full', stubble: 0, hair: { style: 'receding', length: 0.3, color: '#b9b6b0' },
    headwear: { style: 'beanie', color: '#7a2f2a', trim: '#7a2f2a' },
    top: { style: 'vest', sleeves: 'long', color: '#3d5a45', second: '#c9b793', trim: '#e9e4d6', pattern: 'sleeves', under: 'none' },
    bottom: { style: 'pants', color: '#4a4640', stripe: 'none' },
    shoes: { style: 'mid', color: '#3a3f45', accent: '#c9b793', sole: '#e9e4d6', laces: '#c9b793', socks: '#7a2f2a' },
    gloves: '#2a2d31', paddle: { shape: 'teardrop', color: '#7a2f2a', accent: '#e9e4d6', edge: '#241a18', grip: '#e9e4d6' },
  },
  maya: {
    name: 'Maya', height: 5.4, figure: 'woman', muscle: 0.42, weight: 0.2, skin: '#b9794f', eyes: '#3d2415',
    face: { jaw: 0.4, chin: 0.45, nose: 0.45, brow: 0.55, cheeks: 0.65, lips: 0.75, eyes: 0.75, age: 0.15 },
    beard: 'none', stubble: 0, hair: { style: 'ponytail', length: 0.55, color: '#1d120d' },
    headwear: { style: 'visor', color: '#f4f2ec', trim: '#e0457b' },
    top: { style: 'long-sleeve', sleeves: 'long', color: '#e0457b', second: '#5b2145', trim: '#f4f2ec', pattern: 'sides', under: 'none' },
    bottom: { style: 'skirt', color: '#2a2733', stripe: 'none' },
    shoes: { style: 'runner', color: '#f4f2ec', accent: '#e0457b', sole: '#ffffff', laces: '#e0457b', socks: '#f4f2ec' },
    gloves: 'none', paddle: { shape: 'round', color: '#2a2733', accent: '#e0457b', edge: '#15131a', grip: '#f4f2ec' },
  },
  ingrid: {
    name: 'Ingrid', height: 5.9, figure: 'woman', muscle: 0.75, weight: 0.32, skin: '#f0c8ac', eyes: '#5d86a6',
    face: { jaw: 0.65, chin: 0.55, nose: 0.55, brow: 0.45, cheeks: 0.55, lips: 0.5, eyes: 0.55, age: 0.5 },
    beard: 'none', stubble: 0, hair: { style: 'braid', length: 0.7, color: '#c39a5b' },
    headwear: { style: 'ear warmer', color: '#f2b632', trim: '#f2b632' },
    top: { style: 'hoodie', sleeves: 'long', color: '#5d6f86', second: '#46566b', trim: '#f2b632', pattern: 'plain', under: 'none' },
    bottom: { style: 'leggings', color: '#1c2028', stripe: '#f2b632' },
    shoes: { style: 'court', color: '#2c3440', accent: '#f2b632', sole: '#f1f0ec', laces: '#f1f0ec', socks: '#f1f0ec' },
    gloves: 'none', paddle: { shape: 'wide', color: '#f2b632', accent: '#1c2028', edge: '#1c2028', grip: '#1c2028' },
  },
};
