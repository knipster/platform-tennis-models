# From match video to a point

How to turn a filmed point into the [point format](POINT_FORMAT.md). Written in December 2026. The recommended route has been tested on a simulated camera only, not yet on real video.

## The recommended route

1. **Camera.** Mark about 15 places on one frame: line corners, net posts, screen corners. The court's measurements are known, so these fix where the camera stood. A still camera needs this once. A camera that pans or zooms needs it again and again.
2. **Players.** Track the four people and follow their feet. Feet on the deck give the position directly. A second or two of drift at an occlusion is fixed by hand.
3. **Ball in the picture.** Run a small-ball tracker, then correct it. These trackers are trained on tennis, badminton and table tennis, not on this ball behind this wire, so expect more misses until it has been tuned on a few hundred marked frames.
4. **Hits, bounces and screens.** Mark them by hand, using the sound to find the moment. A ten-shot point has about 20.
5. **Solve.** Bounces lie on the deck and screen contacts lie on the wire, so one camera places them. Gravity and drag then fix each flight between them, and with it the height of every lob.

Swings and stances are drawn from the stroke names. Measured body poses can come later.

## What one still camera can measure

`tools/onecamera.mjs` films the example point with a pretend 1920x1080 camera, blurs the marks (1.5 px on the court, 2 px on the ball, 5 px on the feet, frames rounded to the shutter) and solves the point back. Typical error over six runs:

| Camera | Only hits and bounces marked | Ball also tracked in most frames | Feet |
|---|---|---|---|
| High behind the end, 17 ft up | 0.6 to 0.7 ft | 0.1 ft | 0.4 ft |
| From the side, 12 ft up | 1.2 ft | 0.1 ft | 0.4 ft |
| Low corner, 6 ft up | 1.0 to 1.1 ft | 0.2 ft | 0.8 ft |

At 30 frames a second the results were nearly the same as at 60. Real footage will be worse. The test leaves out spin, lens distortion, motion blur and mistaken marks, and it uses the same flight model to film and to solve.

So tracking the ball between the marks is worth the trouble: it turns a believable replay into a close one.

## Other routes

| Route | Quality | Effort |
|---|---|---|
| Hand marking alone | Good court positions, ball about a foot off | An hour or more of marking for a short point |
| Tracking plus hand-marked hits and bounces (recommended) | Close to the real ball path | Some setup, then checking and correcting each point |
| Fully automatic from one camera | Unreliable here for now: event detectors trained on broadcast tennis fell from about 0.95 to 0.15 or less (F1) on phone and court-level video | Training on marked platform tennis video |
| Several synchronised cameras | Best, and the only route to true swings | Two to six cameras set up and matched in time |

## Footage that works best

- The original file, not a copy from a streaming site.
- One still camera, no pan or zoom, high behind one end, looking over or through the back screen.
- Both baselines, both back corners and as much height as possible in the picture. Lobs that leave the frame can still be solved if the hits on both ends are seen.
- 1920x1080 at 60 frames a second, with a fast shutter, and the sound kept.

## Sources

- TT3D, one-camera table tennis ball paths from flight physics: https://arxiv.org/abs/2504.10035
- TT4D, whole-point lifting without splitting it first: https://arxiv.org/abs/2605.01234
- TrackNetV5, small-ball tracking in tennis: https://arxiv.org/abs/2512.02789
- RacketVision, ball and racket tracking across three sports: https://arxiv.org/abs/2511.17045
- Event detectors away from the broadcast camera: https://arxiv.org/abs/2610.38042
- CalTennis, body pose from one camera (world position 0.9 to 3.6 m out, so court lines should place the players): https://arxiv.org/abs/2606.20542
- Hits and bounces from sound in table tennis: https://arxiv.org/abs/2409.11760
