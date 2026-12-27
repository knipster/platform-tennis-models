# Roxbury

`#roxbury` is Roxbury Swim and Tennis Club, 240 Roxbury Road, Stamford, CT, as a green summer place. It was made in December 2026. The project isn't connected with the club, and no satellite picture or photo is in this repo: they were used to measure from and to look at.

## How it was measured

The straight-down satellite view was scaled on the four paddle courts, whose lines are 44 x 20 ft. Along their length the four courts gave the same scale to within half a percent. The heights come from a second, slanted view of the same place: its camera was worked out from 36 line crossings on the courts, which then fell within about 2 pixels of where they should be. A point seen in both views gives a height.

In `site/js/roxbury.js` x is feet south and z feet west of the middle of the four courts, along the courts' own lines, which run about 3 degrees off the compass. The sun sets in the west.

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place of each paddle court and how far each is stepped from the next | Height of the lawn, tennis courts and clubhouse against the paddle courts | Clubhouse walls, white trim, porch, dormer and chimney | Which court is number 1 (here the one nearest the clubhouse) |
| Decks between the courts, with their slanted ends | Drop at the woods end, 6 to 8 ft | Red snowboards, green skirting, court colors | Doors on the net line, and which sides have them |
| Paths, tennis courts, stone walls, rock outcrops | Clubhouse ridge and eaves | Six lights a court, from their shadows | Steps down from the last deck |
| Clubhouse outline and chimney | Slope below the stone wall | Four pickleball courts below, from photos of June 2026 | Exact place and level of the pickleball courts |
| The largest trees | | | Back and inside of the clubhouse, benches, shrubs, the rest of the woods |

All four paddle courts came out level with each other, within the error of a few inches to a foot.

The court itself is the same regulation court as everywhere else in the project, so its lights stand 20 ft up. The pool, the pool pavilion and the far parking are left out.

## Changing it

- Heights are the `SPOTS` list: `[x, z, height]`, where 3.5 is the level of the paddle courts.
- Courts, decks, paths, walls, rocks and woods are the lists above it.
- `node tools/walktest.mjs` walks from the clubhouse through all four courts and down to the pickleball courts.
