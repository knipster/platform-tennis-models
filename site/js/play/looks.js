// The players' looks. This is the one file to edit: every setting is a word, a color or a number from 0 to 1, and the swing test page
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
  grant: {
    name: 'Grant', height: 6.2, figure: 'man', muscle: 0.95, weight: 0.42, skin: '#8d5a3b', eyes: '#3a2618',
    face: { jaw: 0.85, chin: 0.6, nose: 0.65, brow: 0.7, cheeks: 0.5, lips: 0.75, eyes: 0.45, neck: 0.5, round: 0, age: 0.35, smile: 0 },
    mouth: 'relaxed', beard: 'short', beardColor: 'none', stubble: 0, hair: { style: 'buzz', length: 0.2, volume: 0.3, color: '#17100c', tips: '#17100c' },
    headwear: { style: 'none', color: '#22304a', trim: '#e9e4d6', sides: '#22304a', brim: '#22304a', text: '', letters: '#ffffff' },
    top: { style: 'quarter-zip', length: 0.35, sleeves: 'long', color: '#23446e', second: '#16263d', trim: '#e8743b', pattern: 'yoke', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'joggers', color: '#23272e', stripe: 'none', worn: 0 },
    shoes: { style: 'court', color: '#f1f0ec', accent: '#e8743b', sole: '#ffffff', laces: '#ffffff', socks: '#f1f0ec', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'wide', color: '#f0ede4', accent: '#e8743b', edge: '#1d2430', grip: '#20242b' },
  },
  theo: {
    name: 'Theo', height: 6, figure: 'man', muscle: 0.12, weight: 0.05, skin: '#e9bd9b', eyes: '#4c6b4a',
    face: { jaw: 0.3, chin: 0.55, nose: 0.6, brow: 0.4, cheeks: 0.35, lips: 0.45, eyes: 0.6, neck: 0.5, round: 0, age: 0.12, smile: 0 },
    mouth: 'relaxed', beard: 'none', beardColor: 'none', stubble: 0.25, hair: { style: 'swept', length: 0.75, volume: 0.3, color: '#6b3f22', tips: '#6b3f22' },
    headwear: { style: 'headband', color: '#d8412f', trim: '#f4efe2', sides: '#d8412f', brim: '#d8412f', text: '', letters: '#ffffff' },
    top: { style: 'crew', length: 0.35, sleeves: 'pushed', color: '#dfe3e4', second: '#2f7d6b', trim: '#2f7d6b', pattern: 'band', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'pants', color: '#2d3b4d', stripe: 'none', worn: 0 },
    shoes: { style: 'runner', color: '#2f7d6b', accent: '#f4efe2', sole: '#f7f6f2', laces: '#f4efe2', socks: '#dfe3e4', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'round', color: '#2f7d6b', accent: '#f4efe2', edge: '#17211f', grip: '#efece2' },
  },
  wes: {
    name: 'Wes', height: 5.7, figure: 'man', muscle: 0.5, weight: 0.5, skin: '#e2ab88', eyes: '#54718a',
    face: { jaw: 0.6, chin: 0.45, nose: 0.75, brow: 0.6, cheeks: 0.6, lips: 0.35, eyes: 0.4, neck: 0.5, round: 0, age: 0.95, smile: 0 },
    mouth: 'relaxed', beard: 'full', beardColor: 'none', stubble: 0, hair: { style: 'receding', length: 0.3, volume: 0.3, color: '#b9b6b0', tips: '#b9b6b0' },
    headwear: { style: 'beanie', color: '#7a2f2a', trim: '#7a2f2a', sides: '#7a2f2a', brim: '#7a2f2a', text: '', letters: '#ffffff' },
    top: { style: 'vest', length: 0.35, sleeves: 'long', color: '#3d5a45', second: '#c9b793', trim: '#e9e4d6', pattern: 'sleeves', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'pants', color: '#4a4640', stripe: 'none', worn: 0 },
    shoes: { style: 'mid', color: '#3a3f45', accent: '#c9b793', sole: '#e9e4d6', laces: '#c9b793', socks: '#7a2f2a', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: '#2a2d31', paddle: { shape: 'teardrop', color: '#7a2f2a', accent: '#e9e4d6', edge: '#241a18', grip: '#e9e4d6' },
  },
  tess: {
    name: 'Tess', height: 5.4, figure: 'woman', muscle: 0.42, weight: 0.2, skin: '#b9794f', eyes: '#3d2415',
    face: { jaw: 0.4, chin: 0.45, nose: 0.45, brow: 0.55, cheeks: 0.65, lips: 0.75, eyes: 0.75, neck: 0.5, round: 0, age: 0.15, smile: 0 },
    mouth: 'relaxed', beard: 'none', beardColor: 'none', stubble: 0, hair: { style: 'ponytail', length: 0.55, volume: 0.3, color: '#1d120d', tips: '#1d120d' },
    headwear: { style: 'visor', color: '#f4f2ec', trim: '#e0457b', sides: '#f4f2ec', brim: '#f4f2ec', text: '', letters: '#ffffff' },
    top: { style: 'long-sleeve', length: 0.35, sleeves: 'long', color: '#e0457b', second: '#5b2145', trim: '#f4f2ec', pattern: 'sides', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'skirt', color: '#2a2733', stripe: 'none', worn: 0 },
    shoes: { style: 'runner', color: '#f4f2ec', accent: '#e0457b', sole: '#ffffff', laces: '#e0457b', socks: '#f4f2ec', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'round', color: '#2a2733', accent: '#e0457b', edge: '#15131a', grip: '#f4f2ec' },
  },
  ingrid: {
    name: 'Ingrid', height: 5.9, figure: 'woman', muscle: 0.75, weight: 0.32, skin: '#f0c8ac', eyes: '#5d86a6',
    face: { jaw: 0.65, chin: 0.55, nose: 0.55, brow: 0.45, cheeks: 0.55, lips: 0.5, eyes: 0.55, neck: 0.5, round: 0, age: 0.5, smile: 0 },
    mouth: 'relaxed', beard: 'none', beardColor: 'none', stubble: 0, hair: { style: 'braid', length: 0.7, volume: 0.3, color: '#c39a5b', tips: '#c39a5b' },
    headwear: { style: 'ear warmer', color: '#f2b632', trim: '#f2b632', sides: '#f2b632', brim: '#f2b632', text: '', letters: '#ffffff' },
    top: { style: 'hoodie', length: 0.35, sleeves: 'long', color: '#5d6f86', second: '#46566b', trim: '#f2b632', pattern: 'plain', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'leggings', color: '#1c2028', stripe: '#f2b632', worn: 0 },
    shoes: { style: 'court', color: '#2c3440', accent: '#f2b632', sole: '#f1f0ec', laces: '#f1f0ec', socks: '#f1f0ec', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'wide', color: '#f2b632', accent: '#1c2028', edge: '#1c2028', grip: '#1c2028' },
  },
  mara: {
    name: 'Mara', height: 5.5, figure: 'woman', muscle: 0.4, weight: 0.28, skin: '#edbb9c', eyes: '#5f7f63',
    face: { jaw: 0.25, chin: 0.3, nose: 0.3, brow: 0.35, cheeks: 0.7, lips: 0.6, eyes: 1, neck: 0.45, round: 0.85, age: 0.1, smile: 0.65 },
    mouth: 'open smile', beard: 'none', beardColor: 'none', stubble: 0, hair: { style: 'ponytail', length: 0.6, volume: 0.95, color: '#9b7146', tips: '#d8b077' },
    headwear: { style: 'visor', color: '#f5f4f0', trim: '#cfcfca', sides: '#f5f4f0', brim: '#f5f4f0', text: '', letters: '#6a2c62' },
    top: { style: 'hoodie', length: 0.35, sleeves: 'pushed', color: '#6a2c62', second: '#5b2554', trim: '#e9d9e6', pattern: 'plain', under: 'none', shirt: 'none', text: '', print: 'across', letters: '#ffffff' },
    bottom: { style: 'leggings', color: '#26272c', stripe: 'none', worn: 0 },
    shoes: { style: 'court', color: '#a83253', accent: '#5a2350', sole: '#f7f4f2', laces: '#f0e9ea', socks: '#f7f4f2', tie: 'tied' },
    earrings: { style: 'studs', size: 0.5, color: '#d9b04a' }, watch: { style: 'round', wrist: 'left', strap: '#5a2350', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'round', color: '#f5f4f0', accent: '#6a2c62', edge: '#26272c', grip: '#26272c' },
  },
  ptiguy: {
    name: 'PTI Guy', height: 5.7, figure: 'man', muscle: 0.5, weight: 0.62, skin: '#e6b08c', eyes: '#4a3424',
    face: { jaw: 0.45, chin: 0.3, nose: 0.62, brow: 0.35, cheeks: 0.95, lips: 0.4, eyes: 0.5, neck: 0.5, round: 0, age: 0.4, smile: 0.85 },
    mouth: 'smile', beard: 'none', beardColor: 'none', stubble: 1, hair: { style: 'crop', length: 0.12, volume: 0.3, color: '#2e1f16', tips: '#2e1f16' },
    headwear: { style: 'two-tone cap', color: '#3a3f47', trim: '#d9dadb', sides: '#d3d5d6', brim: '#3a3f47', text: 'PTI Guy', letters: '#2f6fd0' },
    top: { style: 'jacket', length: 0.35, sleeves: 'long', color: '#cf2027', second: '#a3171d', trim: '#f4f4f2', pattern: 'plain', under: 'none', shirt: '#f6f5f1', text: 'PTI Guy', print: 'badge', letters: '#ffffff' },
    bottom: { style: 'pants', color: '#2c3036', stripe: 'none', worn: 0 },
    shoes: { style: 'court', color: '#f3f3f0', accent: '#cf2027', sole: '#ffffff', laces: '#ffffff', socks: '#f3f3f0', tie: 'tied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'round', color: '#f3f3f0', accent: '#cf2027', edge: '#23262d', grip: '#23262d' },
  },
  jay: {
    name: 'Jay', height: 5.5, figure: 'man', muscle: 0.35, weight: 0.75, skin: '#e0a888', eyes: '#3a4a58',
    face: { jaw: 0.55, chin: 0.4, nose: 0.95, brow: 0.7, cheeks: 0.8, lips: 0.35, eyes: 0.4, neck: 0.5, round: 0, age: 0.95, smile: 0.25 },
    mouth: 'relaxed', beard: 'mustache', beardColor: '#f7f4ec', stubble: 0, hair: { style: 'crop', length: 0.25, volume: 0.3, color: '#b4b3ae', tips: '#b4b3ae' },
    headwear: { style: 'cap', color: '#f4c21b', trim: '#c8930c', sides: '#f4c21b', brim: '#f4c21b', text: '', letters: '#ffffff' },
    top: { style: 'crew', length: 0.35, sleeves: 'long', color: '#2f63b8', second: '#29569f', trim: '#1d4280', pattern: 'plain', under: 'none', shirt: '#f7bf1c', text: 'Eastern', print: 'across', letters: '#ffffff' },
    bottom: { style: 'sweatpants', color: '#8f9297', stripe: 'none', worn: 1 },
    shoes: { style: 'canvas', color: '#2f6494', accent: '#c4283a', sole: '#f3f1ea', laces: '#fffdf6', socks: '#f1efe8', tie: 'untied' },
    earrings: { style: 'none', size: 0.5, color: '#d9b04a' }, watch: { style: 'none', wrist: 'left', strap: '#23262d', face: '#f1efe8' }, glasses: { style: 'none', lens: '#2a3138', frame: '#c9a348' }, necklace: { style: 'none', length: 0.4, color: '#d9b04a' },
    gloves: 'none', paddle: { shape: 'round', color: '#f3f2ec', accent: '#2f63b8', edge: '#23262d', grip: '#2a2c33' },
  },
};
