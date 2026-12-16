## First look from an underground start

This is an internal Chromium review, using a local earned colony rather than a human or live data. The performance question is how soon a player who presses Follow queen sees a moving queen and can actually set a target, even when the host is busy. The source worker is underground in the summer save. She has never drawn a landscape in this session. Launching the queen requests the full ground at 3200×2200 for the first time.

### What the prototype changes

The live yard, flight and radar can draw an 800×550 first coat. Ants, food, landmarks, alerts, entrance, hazardous path and camera stay on the normal controls and timeline. There is less texture until the final image arrives. Every grain of the 3200×2200 layer is then painted with the original artist by a dedicated browser worker. Its only input is the static seed, mode, entrance and obstacle geometry. The built HTML carries the complete painter for disconnected play.

The terrain uses three random fields followed by millions of draws for pixels and texture. Starting a second, shorter random stream for the sketch would move major landmarks when the worker finishes. Instead the sketch samples those same fields at one in four positions along each axis. It advances the painter’s random sequence past omitted detail, so the visible leaves, tufts, clover and stones stay put. The minimap follows the actual image in the cache, including its transition to full quality. A live simulation never moves to the worker.

Only two terrain entries can remain. Eviction terminates a pending painter or closes its bitmap. A late result cannot change another site. One-time users such as an Atlas snapshot and a 3D texture always request full quality. The fallback is still synchronous if the browser blocks a worker or lacks a usable offscreen canvas. Fair Oaks Park has two extra canvases which must also work in the worker.

### Reproduction

Run `npm run build`. Run `node --test tests/yard-worker.test.js tests/soil.test.js tests/yard-cache.test.js` to check the random sequence, soil, light and eviction. The optional `python3 tests/yard-worker.py` compares two one-file visits on a loopback server with additional network downloads blocked, checking both the real image and radar with and without browser worker support. The normal campaign check is `python3 tests/played-founding.py`.

The timing probes follow the same player controls up to daughter incubation and do not drive the game clock directly. A quiet comparison should also measure an ordinary desktop. Durations under a saturated CPU quota describe the tested machine, without claiming the same delay on another host.

### Follow queen under contention

On the four-CPU shared host I restored a local 1638s Oak summer (SHA-256 prefix d039d60d380e03f6), opened Atlas with B, selected Rose Garden, scrolled to Follow queen, clicked it with the unchanged 20-second deadline, chose the other landmark and used X twice. The same browser diagnostics on each visit recorded actual pointer events, incoming terrain layers and long tasks. CPU time is Chrome's main thread clock via Performance.getMetrics.

On the original 85d1f59, the click timed out while “performing click action.” The click listener had already fired and the ten sugar had been paid. The recorded voyage remained in progress when the page responded. No second queen was launched. The next frame occupied 28.289s. The cold ground alone took 26.878s, including 7.303s for soil, 5.704s for path and dust, 0.942s for stones and leaves, 11.939s for planting, boulders and entrance, then 0.989s for light. Canvas may defer work, so the phase times locate where it blocked rather than isolating each individual brush stroke. The cold garden ground took 22.355s inside a 27.051s long task a little later. The simulated colony had advanced about a tenth of a second by the first measurement after payment.

In the paired run, the same 20-second click returned after 4.147s including Playwright's pre-click wait. The launch again cost exactly ten sugar. The first 800×550 layer reached drawImage 1.204s after the page received the click. Fly over the farther patch took effect before the full terrain finished painting. Afterward both branches reached daughter incubation.

| Measurement | Original | Worker candidate |
| --- | ---: | ---: |
| First long task following the queen | 28.289s | 3.157s |
| Main thread CPU from pre-click sample to departure | 10.398s | 1.984s |
| Long task at arrival | 27.051s | 1.999s |
| Mean host load at departure, previous minute | 21.38 | 22.05 |

On this busy machine, the player reached Rose before the home worker's finished layer could be drawn on screen. A probe waiting to capture *both* full layers in that one flight thus reported a missing image. The Rose sketch refined 33.193s after first draw. The additional standalone run stayed at home to capture the same seed-42, 19-rock terrain with the original entrance. On the ES module client loaded at loopback with extra network downloads denied, the sketch appeared at 5.118s and the full layer at 28.329s. Radar updated 5ms after that. A separate browser context without Worker got its synchronous full image at 11.413s. The candidate lets the player act earlier while the first layer is visibly softer and less detailed. Total CPU, time to full quality, battery and single-core behavior need separate measurement.

The static backgrounds were drawn into 800×550 canvases and exported to PNG. Mean absolute RGB channel differences against the original on a 0–255 scale were 10.08 at home and 8.71 at Rose in the sketch. With the final bitmap, the corresponding differences were 0.0051 and 0.0054. The synchronous fallback matched the original home sample exactly. These are comparisons at the sampled resolution. The browser checks used local HTTP, without testing direct file URLs.
