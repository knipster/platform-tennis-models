# Indian Trail

`#indiantrail` is Indian Trail Club, Franklin Lakes, NJ, in early October, when the paddle season is starting and the terrace is still in use: ten paddle courts on one level, the clubhouse with its cupola, the terrace, and the lakefront with its docks. It was made in December 2026. The project isn't connected with the club, and no satellite picture, photo or logo is in this repo: they were used to measure from and to look at.

## How it was measured

A straight-down satellite view gave the plan, at a scale taken from the lines of the ten courts, which are known to be 44 x 20 ft. Two slanted views of the same place were then solved from the line crossings of the courts, which fell within about 1.3 pixels of where they should be. A point seen in two or more of the views gives its place and its height, and the lean of tall things in the straight-down view was taken out that way.

In `site/js/indiantrail.js` x runs north to the clubhouse and z east to the parking, in feet, from the middle of the ten courts. The lake is towards -z. The courts' own lines run a little under 1 degree off the compass.

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place of each of the ten courts, and that all ten are level | Height of the terrace, paths, parking and lots against the courts | Cream clapboard, brown shingles, stone bases, big windows and brackets of the dining wing | The numbers of the courts |
| Plank walkways between them and the paved path through the middle | Clubhouse eaves, roof breaks, ridge, cupola and chimneys | Brown and white umbrellas, tables, string lights, flower beds, steps with a rail | Some of the doors, steps and ramps, and all of the heights of the steps |
| Outline of the clubhouse, the terrace and its curved wall | Docks, shoreline, creek, pond and pool | Dark cloth on the lake ends of the courts, the row of cedars behind court 1 | The back and the inside of the clubhouse, the doors in its walls |
| Parking bays and the drive | The spruces by the parking and the largest trees | Plum shrubs behind the clubhouse, upturned boats, pedal boats | The far shore, the rest of the woods, which trees have turned |

**Court numbers.** The courts are counted row by row away from the clubhouse, the lake side first: 1 and 2 are nearest the clubhouse, 9 and 10 the farthest.

**Lights.** The straight-down view seems to show four light poles along each side of a court. The project's regulation court has three a side, and that is what stands here.

The court itself is the same regulation court as everywhere else in the project. The tennis courts and the parking beyond the pool, the playground and the club's emblem on the court screens are left out, and the pool and its house are only blocked in.

## Changing it

- Heights are the `SPOTS` list: `[x, z, height]`, where 3.5 is the level of the paddle courts.
- Courts, doors, decks, terrace, paths, parking, sand, water and woods are the lists above it. A court's number is its place in `COURTS`.
- `site/js/clubparts.js` holds what any real club can use: water with a clean shoreline, docks and boats, cars, umbrellas and tables, pavers, stairs and ramps on uneven ground, gambrel and hipped roofs, windows on a wall, leafy hedges, flower beds and evergreens without snow.
- `node tools/walktest.mjs` walks from the drive through the courts, up to the terrace, down the far steps and out along a dock.
