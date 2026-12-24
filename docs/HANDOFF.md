# Handoff

## Off the Wires ad mockup (2026-12-24, branch `claude/off-the-wires-ad`, not live)

Changed
- `site/index.html`: an ad for the Off the Wires iPhone and iPad game, only while orbiting. A card bottom left;
  a strip above the controls on small screens. Options, Courts, walk, point and fly-by hide it. It can be closed
  (stays closed for the tab).

- The "Play the fly-by" button is now "Get the game" (App Store). The fly-by is still at `#fly-by`.

Decided
- Images load from https://www.platform.tennis/img/, because the deploy copies only index.html, js, lib and points.

Open
- Owner review. No price shown, no click tracking.

Next
- On the owner's say: merge to `main` and update the `live` branch, which virtual.platform.tennis deploys hourly.
