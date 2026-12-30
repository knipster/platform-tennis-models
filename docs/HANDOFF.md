# Handoff

## Cutters, roller, dropshots, dinks and tweener (2026-12-30, on the branch `new-swings`)

- Nine new swings in `strokes.js` for seven new strokes: a cutter, a push overhead and a light slice overhead, a roller, a dropshot and a dink from each side, and a tweener. No point on the courts uses them yet, and the swings that were there before come out the same to the last number.
- `open` lays the face back at the hit (or closes it, less than nothing) from the way the ball comes off a flat hit. `faceFor()` in `motion.js` reads it.
- The cutters and the roller follow stills of players hitting them, by eye: angles within about 20 degrees, times within about 0.1 s. The standard cutter turns fully sideways and holds there, drops the paddle behind the head, meets the ball high and out to the paddle side and ends in a lunge. The push overhead and the light slice overhead took the place of an open-face and an open-stance cutter, which players don't hit as shots of their own. The push is close to a high volley: face laid back, a long arm, hardly any turn. The light slice keeps the feet close under the body and goes into the side screen. Both still answer to the stroke `cutter`, so a point that wants the real cutter should have a player who picked it. The roller goes from hip height to over the head in about a quarter of a second and is met around the face, or down to the waist. `coil`, `lunge`, `sink` and `fold` are new for these, explained at the top of `strokes.js`, as are `plant`, `toes`, `tall` and `tiptoe`. `through()` there puts a key just before and just after the hit. Without them a joint that turns back at the hit stands still for a moment, and the paddle with it.
- `swingtest.mjs` fails any swing whose paddle is under half its speed at the ball, whose hips aren't over the feet, or whose feet are together. Soft touches, under 12 ft a second, are let off the first, and a player who runs to the ball or off from it is let off the other two: in a few points a player arrives on the run with the feet close, which comes from the point's own path. Twelve of the fourteen older swings used to nearly stop at the ball, or came close to it, and now go through it, by way of `through()` in `strokes.js`. Their shape, where and when they meet the ball, and the points are as they were. The compact forehand and the two-handed backhand already did, so they are untouched.
- A low dropshot from the forehand side keeps the shoulders turned up to 22 degrees further, fading out by 4.4 ft (`aside` in `strokes.js`). With the ball close in, the elbow used to go through the ribs to reach it, and the ball came off up to 2.4 inches from the middle of the paddle. The check here missed it because it only tried these shots with their own ball flight. The forehand dink had the same fault, and gets the same turn below 3.7 ft. `swingtest.mjs` now also hits the cutters, dropshots and dinks off a plain ball, the way the game's check does, and the dropshots and dinks close in and far out at every height on three builds.
- A ball that is low and also not where the swing is drawn for gets a shape of its own (`jammed` in `strokes.js`). `motion.js` tells a swing how much closer in the ball is than drawn, in feet, as the second argument of `keys`, less than nothing for further out. A ball at the drawn distance is played exactly as before, and so are all twelve points. The game's own play passes only the height, so there it changes nothing yet.
- Both forehand volleys (`punch-volley`, `step-in-volley`) met such a ball with the face up to 41 degrees off, against a limit of 30: with the shoulders level the wrist cannot lay back far enough. Now the paddle shoulder dips by up to 20 degrees and the elbow comes in front of the body. `TIGHT` in `swingtest.mjs` lists the swings tried this way: low, close in, on three builds.
- Seven more swings had smaller faults on such a ball, each fixed in a commit of its own: compact forehand, lifted forehand lob, push overhead, roller, one-handed backhand, lifted backhand lob and steady overhead. For the two backhands the ball that made the forearms meet was further out, not closer in. Neither a steady overhead at chin height nor a lifted backhand lob from the shins with the ball close in is a shot a player would choose; the lob's paddle still passes behind the front leg.
- Seen and left alone, on higher balls close in: the compact forehand's paddle is at 48 to 50 percent of its speed as it meets the ball from about 3.8 to 5.4 ft, and the free hand brushes the paddle above 5 ft, on it by up to 0.5 inch and on the lifted backhand lob at 6 ft and up by 0.4.
- The tweener is the first shot hit with the back to the net: `away`, `spin` (when the player turns), `stance`, `hips` and `bow` are explained above it in `strokes.js`. The player keeps turning the same way after the hit until they face the net again.
- `SIGNATURE` in `picks.js` says whose shot the tweener is. The test page lets anybody try it. On the courts `crew.js` deals one of them to every court and gives them the part with the tweener. If they are at the other end, the point is played turned round, so nobody has to cross the net.
- Four points show the new shots: Soft hands (roller, dink, cutter, dropshot, all by the team at the net), Between the legs (a tweener lob that lands in), Corner to corner (four cutters, all deep to the back court) and Short and deep (a short cutter, a deep one, a short one). `tools/compose-shots.mjs` writes all four, with the spin in `swings/js/spin.js`.
- `swings/js/spin.js` works out the flight of a ball that is turning, with its kick off the deck and the screens. Only the test page and the tools use it. The courts still play the ball events written in a point, so a point with a cutter in it can take its events from there. The spin numbers are chosen to look right, not measured.
- `swings/js/setup.js` has a table, `SHOTS`, of where on the court each shot is hit and where it lands. `swingtest.mjs` holds the new shots to it: over the net, and down where they are meant to be.
- `swingtest.mjs` also checks that the paddle and its arm keep out of the legs, for the new swings. The older ones brush the trousers by up to 2.5 inches at the very lowest balls, which was so before and is not fixed here.

## No pauses once a place shows (2026-12-28)

- A place used to show before the graphics card was ready for it, and then stood still for up to three seconds on a first visit. `View.warm()` now waits for the shaders, draws everything once wherever it stands, waits for the card to finish and only then lets the page show. `nobody()` in `player.js` is a speck that stands in for the players, so that their shaders are ready before the first of them is.
- After that, one court comes on at a time and one player at a time gets a finer shape (`joins` and `finer` in `club.js`).
- The walk between two points (`stroll.js`) is worked out ahead in a worker, and the ball's flight takes a sixth of the time it did.
- The pictures of the wire and the stone took most of a first visit. They are drawn about ten times faster and are the same to the last pixel.
- `site/index.html` lists every module, so the browser fetches them together. After adding or removing a module, run `node tools/preload.mjs`. `npm test` fails if the list is out of date.
- Keep new modules under `site/js`. The banner site's own check copies `js` and `points`, and not `lib`.

## The players on the courts (2026-12-28)

- `site/js/play/crew.js` draws four of the players in `looks.js` for each court when a club opens. All eight come on before anybody comes again, and whoever comes again wears other colors (`DYES`). Of the three ways to pair four people, it takes one where partners don't look too alike. The four stay on their court while the points shuffle.
- A point no longer comes with its people. `gather()` puts a court's four into its parts, each moving at their own height with their own swings from `picks.js`, so one point is worked out again for every new combination (about 0.1 s for a player on a computer). `KITS` only says which two are partners.
- That work, and building the players' shapes, happens in up to three workers (`worker.js`). `rank` says what is wanted first: the closest courts, then what comes next, then finer shapes. Without workers `toil()` does it on the page in slices. The page opens when everybody is ready, or after 1.6 s with the courts that are, and the others come on as they get ready.
- A player is one skinned mesh and one draw. `club.js` gives it a simple shape when far away, a full one from about 100 pixels tall, and on computers a finer one from 520. It keeps the simpler one until the finer one has been made.
- `between()` in `stroll.js` keeps both arms clear of the body and of each other on the walk to the next point.
- A server's toes stay behind the baseline until the hit. Before, they could be up to 4 inches over it.
- `node tools/crewtest.mjs` tries all 256 pairs of player and part. `Player.hit()` stands in for three.js's own test of what a tap meets, which can't read these joints. The banner layer on virtual.platform.tennis needs it.

## Arms, hands and swings (2026-12-28)

- `site/js/play/arm.js` is new. An arm is seven joint angles and a grip, each kept inside what a person can do (`RANGE`). `place()` goes from angles to places, `solve()` from places to angles. Left-handers are the same arm in a mirror.
- `strokes.js` says where the paddle should be at a few moments of each stroke, which way its handle and palm side point, how far the shoulders turn and tip, and where the free hand goes. The arm is worked out from that, starting at contact, and moves from joint angle to joint angle, so no joint can pass its range on the way.
- The pose (`I` in `motion.js`) now carries both arms' angles and the side the paddle is on. `figure.js` draws the arm, then the hand on the end of it, then the paddle in the hand. Before, the hand was drawn from the paddle and the arm bent to meet it.
- `baking()` in `motion.js` is `bake()` in slices of a few milliseconds, for the clubs. A player takes about three times as long to prepare as before, in smaller pieces.
- Between points (`club.js`) the arms hang and swing. Someone who plays the next point with the other hand passes the paddle over in front of them.
- `node tools/swingtest.mjs` needs nothing installed. It runs every stroke with either hand from low balls to high ones, and every player in every point, and fails on a joint past its range, a joint that turns faster than people's do, a hand, arm or paddle through the body, the wrong hand or the wrong side of the paddle, and a ball that is missed. `-v` lists everything.
- The angles come from published ranges of motion and studies of tennis strokes. No paddle player was measured, so the look of each stroke is ours.

## The keyboard while exploring (2026-12-27)

- In explore mode (`mode === 'orbit'` in `main.js`) the arrow keys turn the view in place and W A S D move along it, with Shift for double speed. Walk, watching a point and the fly-by are as they were.
- `site/js/explore.js` holds the movement and no page code. `steer()` in `main.js` calls it once a frame, before `orbit.update()`. It always leaves the orbit's target straight ahead of the camera, so a drag right after a key does not jump.
- `LEVEL` is how low a drag may bring the camera. After looking up with the keys the limit is loosened to where the view is, and tightens again as the view comes down.
- You stay 5 ft over the ground or deck and within reach of the club (`far`, or past its furthest view). Buildings and screens do not stop you, as with the mouse.
- Lists, sliders and open menus keep their keys: see `taken()` in `main.js`. A new control that uses arrows or letters needs a line there.
- `tools/exploretest.mjs` checks the movement at every place, and `tools/domtest.mjs` with `keys` as its last argument the page.

## The menus of places (2026-12-27)

- The row of every place is now two menus and a button. `kind` in `SCENES` decides where a place goes: `Real club` under Real facilities (A to Z), `Generic club` and then `Hut` under Generic facilities, `Reference` beside them. No menu edit is needed for a new place.
- `note` in `SCENES` is the small line under the name. For a real club give the town, as in `Stamford, CT`; the number of courts is counted from the club's drawing.
- The drawings are in `ICONS` in `main.js`, one row for each place: `plan` holds the courts (across, along, turn), `k` their scale and `hut` the rest. A place without a row still works, with no drawing or count.
- Ids and addresses are unchanged. "Regulation court" is now called "Reference court".
- `tools/domtest.mjs` with `menu` as its last argument runs the checks of the menus alone.

## Parts shared by the real clubs (2026-12-27)

- `site/js/clubparts.js` is new and changes nothing for the places already there. A new club can take water, docks, boats, cars, umbrellas and tables, pavers, stairs, ramps, gambrel and hipped roofs, windows, hedges, flower beds and snowless evergreens from it.
- `createLand` in `summer.js` takes two new settings: `sand` (bare ground in place of rock) and `snap` (a clean shoreline). `createLeafyTrees` takes `tint` for fall colors and `y` for a foot off the ground.
- `kit.js` lights up to ten courts in one place (it was six), and `walk.js` lets a place say how far you can `roam`.
- `Site.court()` takes `turn` (a court set crosswise) and `rise` (one higher or lower than the rest), and the lights, players, ball and court labels follow. `createLand` takes `golf` (rough, fairways, greens and sand on a map of its own) and `tar` (the color of the paving). `roomMaterial` in `kit.js` takes `day`, for a room that is mostly windows.
- A new real club adds a row to `SCHEMES` in `kit.js`, to `SCENES` in `scenes.js`, to `ICONS` in `main.js`, and to `tools/domtest.mjs` and `tools/walktest.mjs`. Two club branches that add rows side by side conflict there when merged: keep both rows.

## Off the Wires ad (2026-12-24, released)

Changed
- `site/index.html`: an ad for the Off the Wires iPhone and iPad game, only while orbiting. A card bottom left;
  a strip above the controls on small screens. Options, Courts, walk, point and fly-by hide it. It can be closed
  (stays closed for the tab).

- The "Play the fly-by" button is now "Get the game" (App Store). The fly-by is still at `#fly-by`.

Decided
- Images load from https://www.platform.tennis/img/, because the deploy copies only index.html, js, lib and points.

Release
- `live` is `git subtree split --prefix=site` of `main`; virtual.platform.tennis deploys it hourly.

Open
- The ad and the top button both say "Get the game"; the ad could be dropped or shrunk. No price, no click tracking.

Next
- Nothing required.
