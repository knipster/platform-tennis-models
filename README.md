# Platform tennis models

Explorable 3D platform tennis courts, huts and clubs built with three.js, and a fly-by of a four-court club with a hut, decking and firepit in the middle.

![Four courts round a hut](previews/four-courts.jpg)

## Look at it

Run `npx serve site` and open the address it prints. The page needs a web server because it loads its scripts as modules.

| Address | What it shows |
|---|---|
| `#court` | The reference court: one court built to regulation size, with measurements and a drop-down of points to play on it |
| `#shingle` | Shingled hut with a stone chimney and porch |
| `#glass` | Timber and glass hut with a firepit terrace |
| `#pair` | Two courts and a cottage |
| `#four` | Four courts round a hut, decking and firepit |
| `#six` | Six courts joined by raised walkways |
| `#roxbury` | A real club: Roxbury Swim and Tennis Club in Stamford, CT, with its four stepped paddle courts |
| `#foxmeadow` | A real club: Fox Meadow Tennis Club in Scarsdale, NY, with nine paddle courts and wooden stands beside court 1 |
| `#tennaqua` | A real club: Tennaqua Swim and Racquet Club in Deerfield, IL, with six paddle courts round a lodge, under snow |
| `#indiantrail` | A real club: Indian Trail Club in Franklin Lakes, NJ, with ten paddle courts between a clubhouse, a lake and its docks |
| `#braeburn` | A real club: Brae Burn Country Club in West Newton, MA, with five paddle courts round a warming hut, one set crosswise and one 4 ft lower |
| `#foxchapel` | A real club: Fox Chapel Racquet Club in Pittsburgh, PA, with five paddle courts on a hillside, in a Nationals setup with three temporary courts and a hill to watch them from. The temporary parts are an unofficial guess |
| `#fly-by` | The fly-by of the four-court club |
| `#point` | Four players play a ten-shot point, with seven cameras, slow motion and the ball's flight |

The bar at the bottom has two menus and a button: **Real facilities** lists the clubs modeled from real places, **Generic facilities** the club layouts and huts designed for this project, and **Reference court** opens the single court. A closed menu names the place you are looking at. The addresses above open the same places.

On a computer the keyboard moves you while you explore. The arrow keys turn the view where you stand, left, right, up and down. W and S go forward and back the way you look, A and D go sideways, and Shift doubles the speed. You go faster the higher you are. The mouse works as before, and the button with the view's name takes you back.

In the clubs every court plays its own point. **Courts** opens a list with one drop-down for each court: shuffle, one point over and over, or no point, and one that sets them all. While it is open a number stands over each court. Shuffle is the default. It draws a point at random, never the same one twice running, and the players walk to their places in between.

**Options** changes the courts in every view that has any: four paint schemes, snowboards that open, skirting that comes off and doors. In a club it changes all the courts together.

`four-court-fly-by.mp4` is the fly-by as a video, 50 seconds at 1920x1080, filmed before the players were added.

## Where the measurements come from

These come from the `platform-tennis-images` repo:

- Deck 60 x 30 ft, raised 3 ft 6 in, with 55 lengthwise planks and one cross joint under the net
- Court 44 x 20 ft, 2 ft alleys, service lines 12 ft from the net, 2 in lines
- Net 34 in at the strap and 37 in at the posts, which stand 18 in outside the court
- Screens 12 ft high in 6 ft bays, 1 in hexagonal wire, snowboards about 14 in tall
- Doors 3 ft 6 in wide on the net line
- Six lights, three to a side, 20 ft above the deck

The court, net, line and screen figures were also checked against Rule 1 of the APTA rules in December 2026.

The club layouts, hut sizes and styles, decking, firepit, furniture and landscape were designed for this project. They are not copies of real places, with these exceptions.

Roxbury is laid out from measurements of a satellite view, with heights from a second, slanted view and details from public photos. [docs/ROXBURY.md](docs/ROXBURY.md) says what is measured, what is read from pictures and what is a guess. The project isn't connected with the club.

![Roxbury from the air](previews/roxbury.jpg)

Fox Meadow is laid out from three satellite views solved together, with details from public photos. [docs/FOX_MEADOW.md](docs/FOX_MEADOW.md) says what is measured, what is read from pictures and what is a guess. The project isn't connected with the club.

![A point on court 1 at Fox Meadow](previews/fox-meadow.jpg)

Tennaqua is laid out from four satellite views solved together, with details from public photos. [docs/TENNAQUA.md](docs/TENNAQUA.md) says what is measured, what is read from pictures and what is a guess. The project isn't connected with the club.

![Tennaqua at dusk](previews/tennaqua.jpg)

Indian Trail is laid out from a straight-down satellite view and two slanted ones solved together, with details from a photo. [docs/INDIAN_TRAIL.md](docs/INDIAN_TRAIL.md) says what is measured, what is read from pictures and what is a guess. The project isn't connected with the club.

![Indian Trail from the air](previews/indian-trail.jpg)

Brae Burn is laid out from four satellite views solved together, with details from photos. [docs/BRAE_BURN.md](docs/BRAE_BURN.md) says what is measured, what is read from pictures and what is a guess. The project isn't connected with the club.

![Brae Burn from the air](previews/brae-burn.jpg)

Fox Chapel is laid out from a straight-down satellite view and two slanted ones solved together, with details from photos. [docs/FOX_CHAPEL.md](docs/FOX_CHAPEL.md) says what is measured, what is read from pictures and what is a guess. The three temporary courts, the tents and the hill to watch from are an unofficial guess at a Nationals setup. The project isn't connected with the club or the APTA.

![The temporary courts at Fox Chapel](previews/fox-chapel.jpg)

## The point

The players are generic figures, not real people, and the point was composed for this project, not taken from a match. Its ball follows gravity, air drag and bounces off the deck and screens. The serve and the play off the screens were checked against the APTA rules in December 2026.

A point is a small JSON file of player positions, hits, bounces and screens. [docs/POINT_FORMAT.md](docs/POINT_FORMAT.md) describes it, so other points can be dropped in.

PaddleClip and CharitiesClip were measured from video. The ball and the players' places come from the film where they could be seen and are estimated where they could not, and the swings are drawn. The figures are the same generic ones.

## Files

- `site/js/play/` plays a point: `path.js` the ball, `strokes.js` the swings, `arm.js` the joints of an arm, `motion.js` the movement, `crew.js` who is on court, `player.js` the players and `looks.js` what they look like (`figure.js` draws the plain figures in the stands). `worker.js` works out movement and shapes beside the page. `site/points/` holds the points
- `swings/` is a test page for the swings, with a choice of player and of named swing for each stroke. `site/js/play/picks.js` says which swing the players on the courts use. See `swings/README.md`

- `site/js/club.js` runs the clubs' courts. A court's setting is a programme that is asked for the next point, so a game or a match can be added as another one. Players far from the camera are drawn with fewer triangles and move less often, and courts out of the picture only keep time
- `site/js/court.js` builds the court, `hut.js` the huts, `props.js` the firepit and furniture, `nature.js` the sky, snow, trees and fire
- `site/js/scenes.js` lays out each place and holds the fly-by route
- `site/js/roxbury.js` is the plan of Roxbury in feet, its clubhouse, tennis and pickleball. `summer.js` makes what a green place on a slope needs: ground from a list of heights, lawn, rock, paths, dry stone walls and leafy trees
- `site/js/foxmeadow.js` is the plan of Fox Meadow in feet and its clubhouse. `winter.js` makes what a snowy real place needs: plowed parking, fieldstone, clapboard, hedges, wooden stands and the people in them
- `site/js/tennaqua.js` is the plan of Tennaqua in feet, its lodge, pools, playground and highway wall
- `site/js/indiantrail.js` is the plan of Indian Trail in feet and its clubhouse. `clubparts.js` makes parts for any real club: lakes, docks, boats, cars, terrace furniture, stairs, roofs, windows, hedges and evergreens
- `site/js/braeburn.js` is the plan of Brae Burn in feet, its hut, shed, pool house and golf holes. `Site.court()` in `scenes.js` takes `turn` for a court set crosswise and `rise` for one higher or lower than the rest
- `site/js/foxchapel.js` is the plan of Fox Chapel in feet, its hillside, hut, pool and clubhouse, and the bleachers, which `BLEACHERS` hides or shows. `Site.court()` takes `yaw` for a court at any angle, `frame()` in `clubparts.js` gives a building or a deck a ruler of its own at an angle, and `follow` on a place moves its shadows with the camera
- `site/js/kit.js` holds the materials and lighting, and `textures.js` makes every texture in code
- `site/lib/` is three.js 0.187.0, under its own MIT licence
- `site/js/explore.js` moves the camera with the keyboard while exploring, and `walk.js` does the walking
- `tools/exploretest.mjs` tries those keys at every place, from every saved view
- `tools/crewtest.mjs` puts every player in every part of every point
- `tools/clubtest.mjs` plays ten minutes on six courts and checks the shuffle and the walks between points
- `tools/swingtest.mjs` checks every swing, and every player in every point, for arms and hands no person could have. It needs nothing installed
- `tools/pairtest.mjs` checks that each player on the swing test page can make each named swing
- `tools/looktest.mjs` does the same for the players in `site/js/play/looks.js`, at every height and on slender, strong and heavy builds, and checks that no arm sinks into the body or clothes
- `tools/` renders stills and video and runs the tests without a browser. Run `npm install` first. On Linux, start the renderers through `tools/x.sh`, which needs `xvfb`; video also needs `ffmpeg`.
