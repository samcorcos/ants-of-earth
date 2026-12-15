# Following an individual ant in perspective

The optional 3D lens reads the running simulation. The overhead game stays available when WebGL2 is missing, the graphics driver reports software rendering, or the player chooses overhead. On a software renderer, manually selecting 3D uses a smaller live framebuffer. Pausing requests one larger frame for inspection.

## What to look for

Choose the perspective camera while a carrier returns with sugar. The six legs alternate in tripods. At normal display rates the feet keep world-space contact while the body moves forward and turns. Each leg has a hip, a coxa, a femur and tibia with fixed lengths, and a tapered foot. The knee bends up from the circle where two reach spheres meet. Unreachable contact points are released. At high time acceleration or low frame rates the camera can skip a stance.

The plated rear of the abdomen, called the gaster, is one continuous surface with shallow seams. Each playable lineage has its own waist, head and antenna details. Small stones support the feet in the lens. The underlying route stays on a plane. Cargo between the jaws is an icon even when a real ant would carry a liquid internally.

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

## Can you see the next bank?

Start at Lake Natoma and bring sugar south from the north peach. Open **M**, switch to **3D** if needed, and try **Trail cam**. The default north view keeps the peach visible after pickup. The trail view looks ahead to where the carrier will put her feet. **Lock north** switches back. WASD also restores north before steering so W still takes her toward the peach.

The trail view looks 80 world units along the worker's actual path. This spans short legs around a corner. A slight side angle keeps the animal in profile, and the camera takes the shorter rotation around a bend. The reeds mark the same [mapped shoreline](natoma.md) as in overhead view. The small wet footprints sample this worker's tarsal contacts and fade within seven simulation seconds. They have no effect on routing. The reeds, moisture and exposed silt are artistic interpretations of a fictional low-water event. The soil contact plane remains flat.

The macro caption checks the first 120 units of the current path segment for mud. Entering the mapped silt shows 42% of dry speed for an empty worker, or 12% with cargo. These game multipliers explain a real choice. In matched scouting and delivery runs, following the direct trail took 62.07 seconds. Detouring east to stay dry took 51.73 seconds.

### Matched camera measurements

The test projected a ground point 120 units down the active path during the loaded return. Samples too close to a waypoint to contain that point were excluded. The counts measure whether the point is inside the camera frustum. They cannot detect every occlusion by another worker or plant. In the bundled client test, pausing at tick 802 and switching cameras brought the approaching bank into view without changing the game. After entering mud and seeing the slowdown, the same worker turned north under manual control and returned toward the peach with her sugar.

| Return | Camera | Point in frame | Median triangles | Median synchronized ms |
| --- | --- | ---: | ---: | ---: |
| Straight through mud | Previous north | 0/76 | 12,438 | 138.3 |
| Straight through mud | Trail | 76/76 | 12,026 | 152.8 |
| Around the point | Previous north | 0/33 | 12,318 | 66.1 |
| Around the point | Trail | 31/33 | 12,384 | 63.4 |

The paired test alternated draw order on the same simulation state with 480 × 270 SwiftShader canvases. Each sample advanced 12 ticks to model a 10 Hz display at 4× speed. The direct trail took 14.5 ms more per measured frame on this run, while the detour took 2.7 ms less. Shared CPU load varies and the trail camera remains optional.

```sh
npm run build
node --test tests/field3d-motion.test.js
python tests/field3d-route.py --screenshots /tmp/lake-turn
git show 7dc36d6:src/field3d.js > /tmp/north.js
python tests/field3d-shore.py --compare /tmp/north.js --screenshots /tmp/lake-pass
```

### Software rendering and steering

On Chromium with SwiftShader, even a tiny viewport left much of the frame cost in the draw calls for many small instances. In the reduced software preset the CPU now transforms the same vertices and normals into reusable geometry buffers. Each family of parts, such as legs, shares one mesh. Hardware still uses GPU instancing. Both paths keep the same ground, landmarks, limbs, lighting and camera.

The original oblique angle put the 120-unit lookahead outside the portrait frame on both returns, at 0/76 and 0/33. Trail cam now reduces that angle in portrait only. The table compares instancing with merged geometry at the **same** corrected angle. Each pair alternated draw order on the same worker. Times include waiting for a pixel readback.

| Return | Viewport → buffer | Point in frame | Median triangles, both | Instanced ms | Merged ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Direct | 960 × 540 → 480 × 270 | 76/76 | 12,026 | 64.0 | 40.2 |
| Detour | 960 × 540 → 480 × 270 | 31/33 | 12,384 | 58.0 | 34.6 |
| Direct | 390 × 844 → 245 × 530 | 76/76 | 9,928 | 66.5 | 45.4 |
| Detour | 390 × 844 → 245 × 530 | 29/33 | 10,036 | 89.4 | 51.2 |

Mean absolute channel error on each last rendered frame was below 0.0005 on a 0–255 scale. Switching renderers left both haul times unchanged. The bundled 3D client averaged 23.2 fps during the crossing test with 33.4 ms median frame interval. Switching cameras while paused, turning back in mud with cargo, and completing a haul in WebGL and fallback mode passed. The older table above used different CPU contention. Only compare paired measurements within one test run.

The input probe enters through the menu by touch on a phone-sized Chromium viewport, or with M on desktop. Both use alternating D and A events. It measures from the browser event timestamp through a GPU readback on the first frame with at least one unit of movement. Physical touch delays and display scanout are outside this test. In eight samples per client the median changed from 113 to 91 ms desktop and 52 to 74 ms portrait. Reversing client order with 18 samples each gave 175 to 150 ms desktop and 165 to 68 ms portrait. Individual events still spiked above 700 ms on the busy shared host. The paired render cost is a more reliable signal than these separately scheduled input runs. Keep 3D optional on software.

```sh
npm run build
python tests/field3d-shore.py --match
python tests/field3d-shore.py --match --phone
python tests/field3d-shore.py --match --phone --legacy-bearing
python tests/field3d-input.py --samples 18
python tests/field3d-input.py --samples 18 --phone
python tests/field3d-route.py --screenshots /tmp/lake-turn
python tests/field3d-client.py --screenshots /tmp/fps-play
```

The matched test builds an in-memory reference with the same camera and ordinary instancing. To compare bundled input against a prior build, add `--compare /path/to/previous/dist` to the input test. The pre-change renderer is in commit `1d32464`.

## The first peach walk

Worker 01 at the old oak was walking through the mound at the entrance. The lens now reuses the same twelve supporting planes as each piece of gravel. An ankle and toe sample these planes before the knee bends. During stance the toe stays at the same point on the pebble, and on the next swing the leg can rise clear of the stone. The effect only changes poses. Buried pebbles do not affect simulation speed or steering. The finer grit is a generated texture anchored to the ground. Its mipmaps help the viewer read the speed of the return without a strip of detail moving with the camera.

For the first walk to the peach and back on seed 42, I checked each planted claw against a separate vertical intersection with the actual triangles. Of 54 planted samples over pebbles, 50 were below the surface before this change. None were below it afterwards. Buried ankle samples dropped from 41 to zero. These measurements cover the centers of the joints above small stones. A whole limb, the body and decorative blades can still intersect.

A 1366 × 768 Chromium desktop played the same route on two 480 × 270 SwiftShader framebuffers. Render order alternated on identical simulation ticks. In two passes, reversing the starting order, the median time through one pixel of readback went from 80.2 to 83.9 ms and 70.0 to 75.5 ms. The median frame still submitted 12,198 triangles and seven draws. These times are for a busy shared software renderer. No hardware GPU was available. Recheck contact against independent raycasts with `node --test tests/field3d-gravel.test.js`.

## Four workers in the desktop lens

On a new season, compare the first worker walking east from the oak entrance to the peach. Pause the lens in profile. Look for clubbed antenna tips and two waist nodes on the pavement ant. The red wood ant has one upright scale. The red harvester carries a brush of curved hairs under her head. Leafcutters have three pairs of spines on the middle body. In a leafcutter nest, plan a second meal for a larva and follow that particular worker after emergence. She keeps the larger frame from the nursery and has a broader head. The meal rule is an abstraction of development.

The models share a camera scale for easy comparison. They exaggerate small structures. They cannot establish species identity, adult length or local occurrence, and the rival palette is a team cue. The Swiss [trait data](https://github.com/Sz-Tim/CH_traits/blob/cadc10125495f29b603a5dc921a740850e7d2f62/data/trts.rds) informed the shape of the pavement worker. In `wkr.wide`, 34 `Tetr_immi` workers from ten tubes have median head width 0.861 mm, head length 0.871 mm and scape length 0.652 mm. The model approximates a square head viewed from above and a first antennal segment three quarters as long as the head. Leg lengths remain stylized for the walking animation. A [Colombian project photograph](https://github.com/fernandoGarcia21/Atta-Realized-Niche-Breadth/blob/e190239cd8acbcff3d9dbbd302d1de1653f57ab8/extras/Figure_1/original_images/Fig1A_Atta_cephalotes_head_original.jpeg) informed the lobed head and dark jaws of the larger leafcutter. Neither reference is bundled in the game.

The software renderer combines the worker meshes into one indexed draw. On a busy shared machine, synchronized median times over 32 paired frames per worker on the first peach route changed from 94.8 to 100.4 ms for pavement, 98.9 to 110.5 ms for wood, 104.3 to 118.6 ms for harvester and 133.2 to 121.2 ms for leafcutter. In a separate walk by a large leafcutter after two nursery meals the median changed from 93.5 to 96.1 ms. Each comparison used the same simulation states and alternating draw order in Chromium with SwiftShader at 480 × 270 inside a 1366 × 768 desktop window. Rendering remains slower in some cases. The median number of draws went from seven to five. No physical GPU was available.

## Who carries the young?

![Three scouts heading left to Plum hollow. The central scout leads a broad-bodied queen. Each flanking scout carries a pale pupa across her jaws.](field3d-escort.jpg)

This paused desktop capture follows worker 2 on the way to Plum hollow, 660 simulation ticks after the search order. The fixture starts with the mature oak colony and **two synthetic young** to show both carriers. A pupa and a larva were added before the search. By this frame the larva has pupated. The paler passenger is the younger pupa.

The simulation moves three scouts along a shared route. The lens places the queen behind her guide and separates the two escorts so you can follow each passenger. The queen has a broader middle body and a larger abdomen. The spacing, colors and coordinated formation are visual aids. See [the evidence for the quorum mechanic](quorum.md) for the limits of the comparison with real colonies.
