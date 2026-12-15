# CPU cost of a saved network of colonies

One Node thread advances every active yard at 30 simulation ticks per second. Each campaign has seven sites with local competition, family traits, history and transport. The larger cases run independent copies of these campaigns side by side. They test simulation cost only. They do not measure 668 ants colliding in one yard, synchronization between machines, rendering, real users or server capacity.

## Replay the experiment

Keep a trusted pre-change source directory. For example, from a checkout containing the change, export the appropriate earlier commit into a temporary directory. Use the same saved bytes for both builds. An unrelated rule change in the comparison tree can legitimately stop the test on a state difference.

```sh
baseline=$(mktemp -d)
git archive "$BASE_REVISION" src package.json | tar -x -C "$baseline"
node tests/campaign-run.js trail --alternate --save /tmp/trail.json
for family in guard seed fungus
do
  node tests/campaign-run.js "$family" --save "/tmp/$family.json"
done
node tests/perf-realms.js "$baseline" 180 1,4,8 /tmp/trail.json /tmp/guard.json /tmp/seed.json /tmp/fungus.json
```

The harness staggers warmup by campaign, visits another site and issues a food or movement order every 15 simulated seconds, then releases the worker after six seconds. Both versions run each window in the same process, alternating which goes first. Every window must match byte for byte after serialization, including workers, sightings, active trips and RNG state. Each world reloads from the client’s split active-site and realm format halfway through the run. Timing excludes serialization, comparisons and reload itself, but includes subsequent cold caches. The digest covers every sampled state. Equality at these checkpoints cannot exclude shorter transient differences.

## Findings

The first CPU profile of a 7-site, 84-ant Trail session attributed 19.5% of self samples to step, 12.6% to advanceTick, 6.8% to garbage collection and 5.1% to travel. V8 may charge inlined work to callers. We kept the same actor order, equations and tick frequency. Changes skip unnecessary neighborhood checks when fewer than four carriers belong to one colony, defer entrance checks until a queue forms, skip encounters when no rival is visible, and use axis bounds before calculating exact distances. Worker climate adjustments and history lookup now share existing roster scans. First sightings no longer format the same message each tick.

Measurements used frozen trees on Linux, Node v24.22.3, a four-core quota shared with other workloads. Inputs were archived wins from earlier client versions, SHA-256 prefixes Trail `2b22a190`, Guard `16f04dba`, Seed `46807bc0` and Fungus `723b507a`. The eight-campaign case repeats the four saves with staggered clocks. Freshly generated fixtures will have different digests.

| Campaigns | Sites | Starting ants | CPU ms before → after | Wall ms before → after | CPU saved | Faster windows | Matching SHA-256 prefix |
|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | 7 | 82 | 2,048 → 1,809 | 2,306 → 1,886 | 11.7% | 8/12 | db826348be40 |
| 4 | 28 | 334 | 8,389 → 7,221 | 10,888 → 9,064 | 13.9% | 8/12 | 972792ab16f7 |
| 8 | 56 | 668 | 16,916 → 16,188 | 29,007 → 28,027 | 4.3% | 7/12 | b6dbff6fde1f |

The largest case used 3.0 ms of process CPU per simulated tick, about 11 simulated seconds per CPU second. A different unattended replay with a falling colony, seed 73, saved only 0.9% over 1,800 simulated seconds after a 600-second warmup (9,980 → 9,888 CPU ms, 5 of 8 windows faster). Its final world digest began `2b6c2013859e`. Treat that small difference as inconclusive. These are short samples from a contended machine and include JIT and collection noise.

The integrated build passed 102 focused tests. An additional comparison used identical code on either side of the patch with the concurrent scout and paired-lift changes. Hashing serialized snapshots at every sixth tick matched in the successful three-worker lift and both gate-report timings, including the gate reload at 179 seconds.
