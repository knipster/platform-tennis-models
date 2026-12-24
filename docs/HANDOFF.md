# Handoff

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
