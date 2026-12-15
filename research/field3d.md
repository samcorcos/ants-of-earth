# Following an individual ant in perspective

The optional 3D lens reads the running simulation. The overhead game stays available when WebGL2 is missing, the graphics driver reports software rendering, or the player chooses overhead. On a software renderer, manually selecting 3D uses a smaller live framebuffer. Pausing requests one larger frame for inspection.

## What to look for

Choose the perspective camera while a carrier returns with sugar. The six legs alternate in tripods. At normal display rates the feet keep world-space contact while the body moves forward and turns. Each leg has a hip, a coxa, a femur and tibia with fixed lengths, and a tapered foot. The knee bends up from the circle where two reach spheres meet. Unreachable contact points are released. At high time acceleration or low frame rates the camera can skip a stance.

The abdomen is one continuous surface with shallow seams between plates. The worker has a narrow two-node waist and bent, clubbed antennae. This stylized model is closest to the opening pavement ant. It does not distinguish every species or caste. The soil contact plane is flat. Decorative gravel has no collision, and mandible cargo is a readable icon even when a real ant would carry a liquid internally.

The selected worker and the camera share the same position sample. At display rates above 30 Hz this interpolates between actual simulation observations, adding up to one simulation tick of display latency. A pause, pickup, long frame or worker change discards that interpolation. Two workers can share one point on a trail centerline. A passing sister can move sideways by up to 24 world units in the lens. This is a visual approximation. It never pushes the subject, changes a route, simulates traffic or alters the overhead scene.

## Measurements

The test machine was a shared cloud CPU running Chromium with SwiftShader. A synchronized sample waits for one pixel from the rendered frame to separate JavaScript scene preparation from elapsed graphics work. This deliberately serializes frames. It is a diagnostic, not an estimate of hardware frame rate.

The first profile showed a 25-worker scene spending 3 ms preparing geometry and 459 ms waiting for graphics. Submitting all workers at full detail, even off camera, dominated that case. The renderer now rejects out-of-frustum objects, uses simpler distant workers and drops detail obscured by distance. It still draws the selected worker first.

A paired run with ten samples per case compared the renderer at `2f5378c` with the revised renderer, using the same simulation code and scene setup. Values are medians. The 25-worker scene intentionally includes distant and off-screen workers.

| Scene | Before triangles | After triangles | Before frame ms | After frame ms |
|---|---:|---:|---:|---:|
| Single worker, 480 × 270 | 12,868 | 12,008 | 95.8 | 70.7 |
| 25 workers, 480 × 270 | 97,866 | 22,902 | 433.7 | 98.1 |
| 25 workers, 960 × 540 still | 98,078 | 25,578 | 373.5 | 301.4 |

In the actual bundled game, Worker 02 crossed the slab, collected sugar, returned to overhead and deposited the load. The before and after runs measured 4.4 and 5.7 fps during the live crossing. Host load varied considerably, with one intermediate build reaching 14.2 fps. The repeatable improvement is the reduction in submitted geometry. Software 3D can still be slow. No hardware GPU was available for comparison.

## Reproduction

Run after installing dependencies. The profile directly bundles source. The client test needs the built game. The optional passing capture pauses the simulation at tick 6091 as the two couriers meet.

```sh
node --test tests/field3d-motion.test.js
python tests/field3d.py --screenshots /tmp/worker
git show 2f5378c:src/field3d.js > /tmp/old-field.js
python tests/field3d-profile.py --samples 10 --source /tmp/old-field.js
python tests/field3d-profile.py --samples 10
npm run build
python tests/field3d-client.py --screenshots /tmp/carry
python tests/field3d-client.py --passing --screenshots /tmp/carry
```
