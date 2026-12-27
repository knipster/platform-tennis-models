# Tennaqua

`#tennaqua` is Tennaqua Swim and Racquet Club in Deerfield, IL, in winter: six heated paddle courts joined by walkways, the lodge between them, the pools under their covers, the playground, the field and the wall along the highway. It was made in December 2026. The project isn't connected with the club, and no satellite picture or photo is in this repo: they were used to measure from and to look at. The club's logo is left out.

## How it was measured

Four satellite views of the same place, all slanted and each from another side, were solved together from the painted lines of the six courts, which are known to be 44 x 20 ft. 3,575 points along the lines then fell within a quarter of a pixel of where they should be, as a median, and 90% within 0.7. A point seen in two or more of the views gives its place and its height. The solved camera also agreed with the height and tilt in the map's own address (45 m and 61 degrees against 46 m and 62).

In `site/js/tennaqua.js` x runs across the courts and z along them, in feet, from the middle of the court beside the lodge in the middle line. +x points to the field (about 183 degrees on the compass), +z to the highway (about 273) and -x to the pools.

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place of each of the six courts, and that all six are level | Height of the lawn (4 ft under the courts), the field, and the ground by the wall | Brown shingles, white trim, doors and windows of the lodge | The numbers of all six courts |
| Walkways between the courts, and the decks at the lodge | Height of the highway wall and the space between its posts | Red-brown rails with white posts, brown snowboards, black screens | Doors on the net line, and which sides have them |
| Outline, eaves and ridge of the lodge | Pool house and its cross gable | Blue courts with green surrounds | Steps at the field and highway ends |
| Outline of the main pool, its lanes and its diving part | Shelters, umbrellas and fences round the pools | Tent, blue covers, chairs and tables on the decks | Inside of the lodge, and its sides that no picture shows |
| The wall's line, the paths and the playground | The larger trees | Play tower, climbing frame, basketball court | Kind of the smaller trees, and everything past the highway |

**Six courts.** The club's own [paddle page](https://tennaqua.com/paddle/) speaks of four. The satellite views show six, so six are here.

**The numbers.** No public source with the club's own court numbers turned up. Here they are counted from the pools across to the field, and in each line from the lodge outwards:

| Court | Where |
|---|---|
| 1 | Line nearest the pools, beside the lodge |
| 2 | Line nearest the pools, by the highway wall |
| 3 | Middle line, beside the lodge |
| 4 | Middle line, by the highway wall |
| 5 | Field side, beside the playground |
| 6 | Field side, behind court 5 |

A court's number is its place in `COURTS`, so changing the order there renumbers them.

**The pools.** The club says that a new main pool with six lanes and a diving part was planned for summer 2026. The pool in the satellite views has six lanes and a diving part, so it may already be the new one. The covers and the snow are ours.

**The season.** The satellite views are from summer. Winter is a choice, because paddle is a winter game. The steam over the courts stands for the heaters under them.

The court itself is the same regulation court as everywhere else in the project. The neighbors' houses are left out.

## Changing it

- Courts, decks, rails, pools, wall, paths and woods are the lists at the top of `site/js/tennaqua.js`. Heights are the `SPOTS` list: `[x, z, height]`, where 3.5 is the level of the courts.
- `s.ridge` lowers the far hills, because the country round Deerfield is flat.
- `node tools/walktest.mjs` walks from the path through all six courts, and up the ramp to the lodge.
