# Fox Meadow

`#foxmeadow` is Fox Meadow Tennis Club, 14 Wayside Lane, Scarsdale, NY, in winter: nine paddle courts, the wooden stands beside court 1, the clubhouse and the tennis courts under snow. It was made in December 2026. The project isn't connected with the club, and no satellite picture, photo or painting is in this repo: they were used to measure from and to look at.

## How it was measured

Three satellite views of the same place, one from nearly overhead and two slanted, were solved together from the line crossings of the nine courts, which are known to be 44 x 20 ft. The crossings then fell within about 1 pixel of where they should be in all three. A point seen in two or more of the views gives its place and its height. The solved camera also agreed with the height and tilt in the map's own address (61 m and 60 degrees).

In `site/js/foxmeadow.js` x runs across the paddle courts and z along them, in feet, from the middle of the centre court. -z points to the clubhouse, about 112 degrees on the compass.

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place of each of the nine courts, and that all nine are level | Height of the lawn, parking and tennis courts against the paddle courts | Fieldstone hall with its big chimney, white wing with the picture window, hoods over the doors | The numbers of all courts but 1 |
| Walkways between the courts | Clubhouse ridge and eaves | Orange pickleball lines on court 1 | Doors on the net line, and which sides have them |
| Outline and place of both stands and of the small bleacher | Number of rows in the stands, and how high they rise | Terrace, grill, flagpole, stone walls, flagstone path | Which way the small bleacher faces |
| Clubhouse outline and chimney | Hedges, the largest trees | Lights on six courts, from their shadows | Steps at the far end, and the rails |
| Tennis courts and parking | Tank by the far end | Teal stands beside court 1, weathered ones beside court 2 | Back and inside of the clubhouse, shrubs, the rest of the woods |

**Court 1** is the one beside the stands, nearest the clubhouse. The [Platform Tennis Hall of Fame](https://www.platformtennishalloffame.org/event/fox-meadow-hosts-both-mens-and-womens-nationals-and-presidents-cups/) says that the finals moved in the 1970s to court 1, which was surrounded with stands. The others are counted away from the clubhouse, column by column: 1 to 3, 4 to 6, 7 to 9.

**Lights.** The club says that six of its nine courts are lit. The shadows of light poles show beside the first two columns and not the third, so 7, 8 and 9 have none here.

The court itself is the same regulation court as everywhere else in the project. The neighbors' houses are left out.

## The point

Court 1 opens on "Low sun", 14 shots composed for this project (`site/points/low-sun.js`). It isn't a real match, and the players and the people in the stands are the project's own generic figures. It is in the drop-downs like any other point.

`node tools/still.mjs out.png 3840x2400@2 foxmeadow 0.24 low-sun 27 -55,25,-25,-56,5.4,-80,55` draws the picture of it (on Linux through `tools/x.sh`).

## Changing it

- Heights are the `SPOTS` list: `[x, z, height]`, where 3.5 is the level of the paddle courts.
- Courts, decks, stands, paths, parking, walls and woods are the lists above it. A court's number is its place in `COURTS`.
- `site/js/winter.js` makes what a snowy real place needs: plowed parking and wind-blown courts, fieldstone, clapboard, hedges, stands and the people in them.
- `node tools/walktest.mjs` walks from the clubhouse through all nine courts, both ways in from the parking and the steps at the far end.
