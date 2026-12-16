# Will the player leave the peach trail?

**Baseline at `c075315`** — Design documents only. No executable, simulation results or human sessions yet. The timing targets below are hypotheses from the [design brief](README.md) and [review](https://github.com/samcorcos/ants-of-earth/issues/1). Never trigger events on a timer just to hit these marks.

## Observe the opening

Start from a clean save. Use elapsed play time at normal speed, logging pauses separately. Record missed moments and early exits. Keep the player free to surprise us.

| When | What to observe |
| --- | --- |
| First 2 minutes | Does the player follow a clue, find food and know how to get home? Where do they first hesitate? |
| Around 5 minutes | Do they notice a new worker taking their route? Which part of the brood do they think their delivery helped? |
| Within 2 minutes of the new worker's first solo round trip | Do they choose their next job unprompted? Record the choice and what they expect to gain. Repeated hauling could be deliberate or a sign of confusion. |
| Around 15 minutes | Does the player leave a working supply line and return underground by choice? Can they explain what happened while away? |
| By 30 minutes | What discovery changed a plan? If a rival appeared, did the player understand the danger and have a chance to back out? What would they try next time? |

## Exercise the game between human sessions

1. **Play through the client.** Use ordinary inputs from a fresh start. Follow one worker through pickup, delivery, delegation and reassignment. Inspect camera transitions, movement, legibility, command feedback, pause and restart. Capture the moment with the worst friction, fix it and repeat. Record any shortcuts or time compression.
2. **Compare strategies.** Replay one seed twice. Keep a worker on sugar while scouting for protein in one run. Divert both workers to recover nearby prey in the other. Compare stores, brood fed, trips and losses at equal simulation times. Vary one condition, such as starting sugar reserves. Look for a reason to reverse the choice that the player could see beforehand. If one strategy always wins, investigate why.
3. **Test trust.** Leave a route unattended through depletion. Check that the worker's stated reason agrees with her behavior, the obsolete trail fades, and useful work resumes when available. Reconcile the nest's return summary with actual deliveries, feedings and losses. Replay the same inputs with the camera elsewhere and compare simulation outcomes.
4. **Check pacing.** Run a full 30 simulated minutes across several seeds. Record stalls, runaway growth and failed recoveries. Compare against a real-time client session. Fast simulation can expose deadlocks but cannot tell us whether walking feels tedious.

## Human sessions

Give five fresh players the same build individually. Say “Play as long as you like. You can stop whenever you want.” Observe silently. Record any coaching. Leave time for a second attempt without suggesting one. A promising early signal is **three of five choosing to restart voluntarily**. Distinguish curiosity from forced restarts, confusion and players who prefer to keep their first colony going.

Afterward ask “What were you trying to do when you left the nest?” and “What surprised you?” On a repeat trip, ask what they expect to find just before the nest comes into view. Compare predictions with actual changes. Keep human results pending until people play. Continue independent testing in the meantime.

### First five fresh players · human observations only

**Pending.** Use [the facilitator sheet](docs/playtest.md) with the frozen desktop web build `63c5e883d38a3ec3d42d` from the commit introducing [the pre-dig save](tests/fixtures/saves/dig-v10.json.gz). The earlier v2 download belongs to a different test. Use a fresh local browser profile per person. The initial signal is three of five choosing a second attempt before an offer. Count invited retries and forced restarts separately. Note whether leaving the peach line within about two minutes of Worker 02’s first solo departure was an intentional choice. Keep individual records private. No sessions have been assumed.

To reproduce this freeze in a temporary directory from a clone with history, use Node 24 and Python 3. The last line serves the local browser session. The checksum is for all five published files in this order.

```sh
set -eu
revision=$(git log -1 --format=%H --diff-filter=A -- tests/fixtures/saves/dig-v10.json.gz)
test -n "$revision"
echo "$revision"
folder=$(mktemp -d)
git archive "$revision" | tar -x -C "$folder"
cd "$folder"
npm ci
npm run build
(cd dist/web && sha256sum LICENSE app.webmanifest index.html mark.svg worker.js | sha256sum)
# 992452f91f9d07f527b6956d2443af49a6a993e7841e0e440bf024d0c2a74007
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/web
```

| Seat | First meal / Worker 02 noticed | Solo departure / off line within ~2 min | Surprise or stall | Restart before offer | After offer | Coaching / interruption |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

After five sessions, describe the weakest moment, the change made and the follow-up observations here. Keep scripted evidence in the journal below.

## Journal

Append a short entry after each meaningful test cycle. Label evidence **headless**, **scripted client**, **agent playthrough** or **human**. Separate observations from interpretations.

- Date, build, platform, seed, duration and evidence type
- Question, procedure and command or replay path if available
- Observed outcomes, counts, surprises and missing checks
- Biggest weakness, change tried and result of the retest
- Next question

### 15 December 2026 UTC · first playable opening

All sessions below are **headless** or **scripted client** on Linux x64. Browser tests used Chromium through Playwright and read simulation state to decide when to send real keyboard or pointer input. A script already knows where to look. The human study above is pending.

#### First choices · scripted client

- **Discovery.** In an early seed 42 run, the player reached the peach, then walked to the moth without picking it up. A clue could be hidden by the journal or a player could click the animated scent between labels. The improved client moves occluded clues along their bearing and accepts clicks on the scent. At 1440 × 900 in the packaged build, clicking the northwest savory badge at normal speed collected protein at 6.5 seconds and stored it at 20.4 seconds. Pressing N fed the larva by 30 seconds. The original pupa kept developing independently.
- **Continuity.** Restoring during the approach to a scent used to preserve the walk and forget the pickup. The client now saves that intention. `tests/client.py` reloads on the way to the peach, then checks delivery, excavation and another reload. An explicit route could also become a permanent learned detour after clearing it. `tests/clear.test.js` reproduced the error before the fix and now covers clearing mid-trip and after delivery.
- **Control.** `tests/navigation.py` planned, undid, applied and released a trail. Watching the nest with Tab left the carrier following the same marked path in both directions. In a separate 96-second automated comparison, tracking, survey with view switches, and macro view produced identical simulation state.
- **Contact.** `tests/encounter.py` followed a returning carrier to the competing nest, then withdrew at full health. A second attempt ran into traffic and triggered a retreat at 65% health. The worker recovered fully at home. This tests the consequences of two approaches. Whether a newcomer understands the red ring in time remains open.
- **Pacing.** An early 4× session with two chambers delivered 120 loads in 30 game minutes, found the competing nest at 12:27 and won the heat challenge at 26:57. A later run on the atlas revision delivered 121 loads. Both reached ten workers with no losses. At 22 minutes the selected autonomous worker still showed a basic hauling prompt. The current journal prioritizes the reserve goal and estimates how many more fruit loads current staffing needs by cooling. Excavation or a changing workforce can shift that estimate.

#### Would I send both workers? · headless

`node tests/tradeoff.js` clones the same seed 42 position at the second worker's emergence. Only the initial sugar reserve varies between experiments. One plan leaves a sister on the peach while the player searches for the moth. The other commits both workers to one beetle. One minute later, the results were as follows.

| Starting sugar | Plan | Loads | Larvae fed | New patches | Sugar left | Seconds empty |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Fruit and scout | 4 | 1 | 1 | 6 | 0 |
| 1 | Beetle pair | 3 | 2 | 0 | 2 | 23.1 |
| 5 | Fruit and scout | 4 | 1 | 1 | 10 | 0 |
| 5 | Beetle pair | 3 | 2 | 0 | 6 | 0 |

No workers died. The beetle put a second larva into development sooner. A larger buffer eliminated the temporary shortage. A player should be able to predict that difference from the pantry and the nursery before committing both workers.

#### Can the colony sustain itself? · headless

`npm run season` runs five plans across three seeds. On seed 42, balanced work and two rooms yielded ten workers, yet supplies dropped to two sugar during the heat. Sending a scout and stockpiling yielded the same ten workers, four known fruit sites at minute 16 instead of one, and at least 36 sugar throughout the heat. Four rooms grew the workforce to 16 and exhausted the pantry during the heat.

`node tests/policies.js` uses a separate six-policy test across seeds 42, 73, 1234, 12, 20 and 77. Each plays for 30 game minutes or until extinction. A win requires eight workers and three sugar throughout a full hot spell. Repeating the experiment produced the same summary.

| Opening | Heat successes | Surviving colonies |
| --- | ---: | ---: |
| Beneath the oak | 34 / 36 | 36 / 36 |
| A lean summer | 28 / 36 | 35 / 36 |
| At the crossing | 20 / 36 | 36 / 36 |

Rapid expansion lost the lean seed 42 colony. On the crossing it won four of six challenges and all six ran out of sugar at minute 30. The game now preserves the achievement and warns about less than 90 seconds of reserves. In a separate extension to minute 45 (`node tests/policies.js --recovery`), all six recovered at least three sugar within 30 seconds, then emptied again in the third hot spell. Six early-scouting runs each kept six or more sugar through that spell. These policies use privileged timing and tiny samples. They expose tradeoffs without measuring the odds for a human.

Earlier, finite fruit forced even a successful autonomous colony to starve after the opening. New windfalls can appear after minute 30. In an exploratory one-hour extension of the 15 season runs, both nests remained alive in every run. Long-run balance and ecology need further work.

#### Simulation cost · headless

Node 24.22.3, Linux x64, AMD EPYC 9V74. Plain JavaScript, no rendering. `npm run bench` advanced 10,800 total game seconds across six separate games in 3.60 seconds, about 3,000× real time with concurrent browser work. Peak process RSS was 73 MiB.

`node --expose-gc tests/scale.js` advances independent mature yards serially on one thread for two game minutes. In one run, 1, 8, 32 and 64 yards ran at 3,494×, 299×, 92× and 53× real time respectively. At 64 yards with 1,088 total workers including rivals, p95 order acceptance plus a full tick was 1.46 ms. Retained JS heap grew about 8.7 MiB and process peak RSS reached 201 MiB. Other runs reached 39× at 64 yards. This benchmark excludes a single dense colony of that size, rendering, networking and human input latency.

#### At the keyboard · scripted client

`python3 tests/steering.py` checked manual steering, stopping on key release, E to collect, the automatic return trip, E to emerge and WASD to pan in Survey while the worker stayed put.

`python3 tests/render.py` measured the packaged client at normal speed, 1280 × 800, DPR 1, Linux x64 headless Chromium 156.0.8078.79. The late-game fixture was an isolated save generated with simulation commands at 1,005 game seconds. Each scene ran for six seconds.

| Scene | Frame callbacks per second | p95 frame interval | Median pause acknowledgment |
| --- | ---: | ---: | ---: |
| First worker outside | 31.0 | 52.9 ms | 25.4 ms |
| First worker underground | 57.1 | 30.9 ms | 9.3 ms |
| Ten workers, yard | 32.1 | 53.6 ms | 21.5 ms |
| Ten workers, cutaway | 50.2 | 38.7 ms | 18.6 ms |

These numbers describe browser callbacks and time from key event to DOM change under shared cloud load. Physical input, display latency and desktop GPU performance still need measurement. Profile the yard drawing first if desktop players report uneven scrolling.

#### Replay and captures · scripted client

An early **1×** run on seed 42 stayed on a single chamber. It lasted 1,803 wall seconds, delivered 76 loads, fed five larvae and had seven workers, ten sugar and zero losses at minute 30. The seven spaces made the eight-worker challenge impossible. This is a sustainable opening for a cautious player. A second chamber changes what the colony can attempt.

On the forecast build (`6c76aa4b` HTML hash prefix), a two-chamber **4×** run took 458 wall seconds, made 120 deliveries and ended with 10 workers, 48 sugar and no losses. A capture at 22:03 showed the reserve estimate and cooling countdown correctly on the surface. The summer milestone appeared at 26:57.

[First trip](play/first-trip.mp4) is silent footage of the bundled client at 1280 × 720, captured at a controlled 24 frames per second. The scripted player switches to 2×, returns a peach load and a moth load, then feeds a larva. It illustrates controls and animation. The independent real-time runs test pacing.

#### Completed half-hour comparison · scripted client

Run `python3 tests/playthrough.py --speed 1` or choose `--speed 4`. Both runs used seed 42 in the oak opening, dug two rooms and assigned a scout. The client samples the game clock between actions, so different input times can lead to different outcomes. These runs compare observed paths and do not isolate the effect of speed.

| Milestone | Normal speed · HTML 2399c55d | 4× · HTML ddd9dd2d |
| --- | ---: | ---: |
| Wall time for 30 minutes | 1,810 s | 459 s |
| First delivery | 00:17 | 00:21 |
| Sister emerged | 03:00 | 03:00 |
| Two carriers lifted prey | 03:51 | 04:00 |
| Rival first spotted | 12:39 | 12:07 |
| Rival nest discovered | Unseen | 12:28 |
| Eight workers | 13:25 | 13:25 |
| Summer challenge won | 26:57 | 26:57 |
| Final workers / losses | 10 / 0 | 10 / 0 |
| Loads stored / larvae fed | 114 / 8 | 120 / 8 |
| Sugar at minute 30 | 36 | 48 |

The normal-speed colony kept working through the entire session. Sighting a rival did not automatically reveal her nest. On the next uncoached playtest, watch whether the player notices the sighting, investigates or deliberately stays home. Ask what would change that decision.

The normal-speed build predates the atlas, worker histories, additional openings and forecast. The only client change after the 4× run was the underground macro control hint. On the shipped HTML (`eec9289e`), focused Chromium checks passed for both macro views, inspection, manual steering, Auto, discovery, reload in transit, digging, planning a detour, observing the other layer, voluntary retreat and recovery after forced withdrawal. A clean install from Git reproduced the published ZIP byte for byte. All 60 Node tests passed.

### 15 December 2026 · crossing the garden boundary

**Scripted client.** In Chromium, `python3 tests/campaign.py` starts with an earned ten-worker colony (seed 42). The first queen left at 1,638 game seconds. Rose Garden raised a worker at 1,673. She sent six sugar to the parent. A reload preserved the convoy in transit, both nest clocks and worker positions. The parent contested Red at Pantry Lane while the player handled the daughter nest during rain. The site reopened and both nests remained alive. A first screenshot showed “Raise six workers” despite ten workers already present. Initial progress now reflects the imported colony.

**Headless.** The original autonomous pantry target of 12 meant an unattended nest could fail to accumulate the 16 sugar for regional expansion. The Atlas now allows a 32-sugar reserve and one planned excavation. A scripted controller can expand via the house, retake the garden, cross the creek and reach three remote sites. The first balance concern is waiting through two consecutive growth periods once that routine is automated. See `node tests/campaign-run.js trail` for a reproducible strategy.

**Server.** Local HTTP tests cover two players, timed territory races, simultaneous orders, deals, absence, capture, reconnect, backup restore and recovery after territorial loss. See [server measurements](server/README.md). No human playtest has yet measured whether the trip from a local colony into a separate contested economy feels connected.

## Seven nests and a choice of endings

Automated evidence from the 15 December campaign, before dependent founding. Node 24, Linux, desktop Chromium. The established shortcut runs the ordinary opening to 1,638 simulation seconds. Times below count additional simulation time from that point. They exclude human reading, planning and pauses.

| Lineage | First ending | Alternate | Seconds to either win |
| --- | --- | --- | ---: |
| Pavement | Three convoys | Marked trails | 2,117 |
| Wood ant | Three defenses | Shelter escorts | 2,681 |
| Harvester | Share seed | Collect grain | 2,088 |
| Leafcutter | Harvest fungus | Donate cuttings | 2,088 |

Run `node tests/campaign-run.js trail --save /tmp/win.json` with trail, guard, seed or fungus. Add `--alternate` for the second ending or `--qualified` to stop at the choice. These policies use ordinary orders. Seven colonies remained alive in all eight runs. All 12 qualified or winning exports loaded in Chromium. A separate leafcutter client run donated three cuttings through the UI, won, reloaded and continued. Finishing both paths at the same time reflects the scripted two-minute finale, not identical labor.

- The same simulated raid stole eight sugar unattended. A four-sister rally scattered all three invaders. A guard post instead consumed one charge. A second entrance changes the guard bill to two.
- Sending three workers cut time to settle Willow Creek from 723 to 300 seconds in the transfer scenario. Raiding strength at the donor dropped by one third. A large recognition gap requires an introduction before a group moves.
- Review found three simultaneous identical convoys qualified a network. Now three deliveries must use at least two pairs of nests. A directed leg stays busy until arrival. An alternative path is possible through another nest. Releasing a critical branch had also permanently locked the campaign. Reunification now transfers twelve sugar.
- Replayed a saved carrier journey from a qualified campaign, zoomed into the worker, visited the same living patch and opened Lineage and Missions. [Watch the recording](play/atlas-tour.mp4). The replay restores the sampled path on reconstructed terrain and retimes travel by distance.
- Two Chromium profiles exercised the server after restart, loss and recovery, plus a pact and trade. A 203-second voyage lost its departure site, a 202-second alternative delivered. See [server benchmarks](server/README.md) for AI turnover, offline survival, throughput and limits.

Repeat after `npm run package` with Python Playwright and system Chromium. Run tests/campaign.py, tests/archive.py, tests/groups.py, tests/field3d.py, tests/frontier.py --voyages and tests/endings.py with a qualified fungus save. Run `python3 scripts/check_package.py` with port 5173 free. Most timing here measures automated execution. Uncoached play remains the test of whether any of these decisions earns a replay.

## River and lineage comparison

After introducing the Fair Oaks river, reran the eight endings with ordinary gene flow and then repeated each with `--isolate`. All sixteen reached victory. The scripted strategy had to change when the harvesters reached a hot garden with a full granary. Digging storage at cooler sites allowed the planting finale to succeed. The runner uses flood protection. The driftwood route and bonus were exercised separately.

| Species | Gene flow, seconds from established start | Isolated branch, seconds |
| --- | ---: | ---: |
| Pavement | 2,117 | 2,117 |
| Wood ant | 2,681 | 2,767 |
| Harvester | 2,591 | 2,591 |
| Leafcutter | 2,592 | 2,592 |

After the two first flights, the old colony spent five eras in isolation. Only Oak Hollow formed a new species. The open run spent two eras and reached 14% mating isolation. The five-era run reached 100%. Projected upkeep in a wet forest dropped from −8% relative to baseline to −28%. In the desert the same branch became much dearer to feed, rising from +13% to +42%. This comparison changes both duration and gene flow. These are game coefficients.

Additional Chromium checks covered choosing a pin, restoring a local game, comparing seven lineages, changing nests, and leading a remote defense while the camera was in Pantry Lane. The same neighboring raid took eight sugar without intervention and none after the player used Lead defense and ordered four sisters to the entrance. A separate east-shaft test saved twelve sugar. Two wood ant sisters arrived with 17 and 13 earlier deliveries. No human observations have been substituted for these scripts.

Run `python3 tests/intercept.py`, `python3 tests/ancestry.py`, `python3 tests/place.py` and `python3 scripts/check_frontier_package.py` after building. `python3 tests/frontier.py --voyages` also covers earning a charter witnessed by a treaty partner, loss in transit and a successful Bloom trade.

The most useful next observation is the first time a player chooses to leave a successful branch. Does a remote emergency invite personal action, or is the player just clearing alerts? If the player consistently ignores the garden after completing it, prioritize giving that site a continuing use in other colonies.

## The second sister, Red and a blocked supply trail

First cycle after b7e0fa4. All results here are automated observations. A browser playthrough starts from one worker. Other experiments branch an earned or staged checkpoint to isolate a cause.

- **Handoff.** A live inset follows Worker 02 while the player digs or explores. In the 4× opening the player switched to the scout after 24 deliveries. At 30 colony minutes, 10 workers had delivered 121 loads, fed eight brood, lost no workers and held 41 sugar. This verifies the controls. Whether someone elects to leave the first job remains open.
- **Traffic and scent.** At the gate, 10 workers lost 6.37 worker-seconds yielding over a 120-second bench, falling to 3.98 with an eastern shaft. Its shorter route also improved throughput. In the first sister scenario, Old trail delivered in 17.5 seconds when fruit remained. After unseen depletion it took 43.3 seconds versus 33.3 with Discovery. In 36 seeded half-hours, the colony map produced the most deliveries and fewest hungry seconds, so it remains the default.
- **The garden.** Four laden passages attracted a spider near a working route. Ignoring silk lost a load and left nine sugar. Clearing or drawing a detour left eleven. Shifting to honeydew left thirteen. Rain and abandonment break silk. Check with `node --test tests/webs.test.js`.
- **The cost of contesting Red.** On b7e0fa4, a forked human-controlled interface script ended with 21 sugar, 10 workers and 114 deliveries at the oak either way, while only attacking opened Rose Garden. Now a party commits real named sisters. In the repeat, three left, seven remained while Red withdrew, then the three returned with two sugar. The same labor can instead move to the pantry. Try `python3 tests/review.py --migration` and `node tests/review-creek.js`. Packing four migrants into the creek cut the next wait but depleted its donor below raid strength.
- **Shared siege.** In `python3 tests/frontier-field.py --evidence /tmp/trails`, two browser profiles reached one guard at Rose gate at server second 56. Leaving it alone or teaching Moss lost the site at 101. Scouting and teaching Root preserved it with one guard, then an autonomous delivery brought it to six at 135. Both identities and the trail survived restart. A different scarce-stock fixture favored Moss. [Watch the worker](play/scout.mp4). This is a server-authoritative route on a small shared graph. It still needs local terrain variation and deeper interaction with the continuous solo simulation.
- **Offline control.** In `node tests/frontier-balance.js` the automatic outpost policy held some territory at 30 minutes in 41 of 70 seeded openings compared with 13 under Guard. Only 19 retained the original site. A second foothold can save the lineage when a home garrison cannot hold.

The next challenge is making the network worth managing after all sites are full. Four hours unattended showed stable stores, near-permanent full employment slots, two brood feedings and no worker deaths despite repeated raids. A full roster hides a great deal of idleness.

## When does the next sister matter?

On the December 15 development build run `node tests/welcome-race.js` and `python3 tests/welcome.py --race`. Inviting zero, one or three settlers made Pantry eligible for its first raid after 503, 249 or 47 game seconds respectively. A fourth settler requested before brood filled the last space let Pantry settle Willow Creek at +191, ahead of Red at +257. In ten minutes the donor made 19 deliveries instead of 24. Earlier staffing also exposes a colony to earlier attack. A later adversarial browser run found a migration notice could erase the defense action during a raid.

Use `node tests/review-creek.js --flood` to compare creek choices. A dam alone had previously won even with no sugar. Now a preemptive convoy won at +100, log cargo at +116, reactive convoy at +127, dam with foraging at +132, and no intervention did not win through +410.

For a settled world run `node tests/campaign-run.js trail --save /tmp/night.json` then `node tests/endurance.js /tmp/night.json --hours 10`. Before turnover the accelerated ten hours saw 11,796 deliveries, two larvae fed and zero losses. With staggered aging and replenishing prey there were 11,475 deliveries, 333 larvae fed and 331 age losses. All seven nests survived with 49 of 52 adult places occupied. Idleness still ranged from 57 to 80 percent. This measures persistence of demand and does not establish human interest.

The two-client orchard test (`python3 tests/frontier-field.py --orchard`) exercised sprints, bilateral exchange, pact expiry and renewal and restart. With renewed pacts and no additional defenses, exchange delayed the first loss from 19m15s to 32m45s on seed 92 and accelerated it from 28m15s to 10m15s on seed 102. Separately, stacking pacts created free stock even without exchange. Remove that incentive and replay the tournament.

## Following an export to its worker

December 15, 15:28 UTC. Open Atlas from Pantry Lane, select Mojave Wash, expand **Teach a supply line** and choose Jam. From Mojave's own Atlas panel follow a packer back to Pantry. `python3 tests/pledge.py --speed 1 --minutes 15` runs the route from an earned campaign. The first test used an earlier earned save at 4,700 game seconds. Reload kept the standing order, the first load went into the basket after 11 seconds and six sugar left after 19 seconds. The Atlas link selected Worker 7. The full-length client run is still in progress.

In accelerated branches at +860 seconds, the unassisted nest had fallen at +556. The jam line shipped 60 sugar, kept the nest occupied through the sample and left at least 24 sugar in Pantry. It still left Mojave empty for 392 seconds in total. Ordinary emergency relief from Pantry reduced that to 52 seconds but drew the donor down to 15. Try subsidizing a shelter or shortening the trip before adding more workers. A full pantry somewhere in the network does not imply enough throughput.

- `python3 tests/review-alerts.py` compared simultaneous migration, flooding and a raid. Previously the migrant erased the defense control at +113. Ignoring the raid left 23 sugar. Posting a guard remotely after reload left 27. Leading the defense from the Atlas after the migrant arrived left 31.
- `node --test tests/descent.test.js` sampled 1,024 flights per option with eight sisters each. Light selection produced 4,323 small workers versus 1,105 by default. Heavy selection produced 4,206 large workers versus 968 by default. A three-sire choice retained four variable loci versus 2.95 on average. The inheritance model and its limits are in [the family notes](research/descent.md). Chromium desktop and narrow mobile views showed a funded flight, a changed preference without a second charge and the resulting small worker.
- Two matched sets of 1,005 accelerated multiplayer worlds showed that ending passive pact payments eliminated the 80-stock windfall at 75 seconds. Twelve landless pacts now leave 25. Survival counts held steady. Full storage in 88–93% of occupied samples remains a problem. See [server trials](server/README.md).

## Worker choices and a shared patch

The 1× drought run from the previous section completed 900 game seconds in 918.2 wall seconds. Worker 7 led us back to Pantry. A jam line exported 60 sugar. At the end Pantry had 28, Mojave had four sugar and seven workers. Some samples still had zero sugar between deliveries. This earlier save is one result, not a universal strategy.

The [independent field review](research/field-review.md) documents the real-time 30-minute opening and the earlier cost-free raids. During that run the five-worker colony grew to nine without input for over six minutes. The new short shifts let the player risk an alternative. In 4× Chromium, Worker 02 found ten patches as a scout but left two sugar, or brought six loads with no discoveries and left 14. In longer runs the workforce tends to converge. The major question is whether exploration still matters several decisions later.

- In `tests/red-region-run.js` a real occupied Rose Garden made 55 deliveries and lost six workers by +1,200. Three workers remained. A fourth raid no longer left on the old schedule. Contesting at +150 won, waiting until +685 left two defense. In Chromium the older timed alert regression (`tests/review-alerts.py`) timed out since it depended on that fixed schedule. The three simultaneous-alert unit cases still pass. The new regional budgets initially apply to Red settlements. Local rivals still pay only sugar on this build.
- All eight ending scripts reached victory in the stable-ground trial. Waiting one tick no longer changes the queen or moves the food. Tests also checked repopulation and real ladybird approach times at different aphid densities.
- [Offline geographic zoom](play/atlas-zoom.jpg) shows six views of a controlled test world. Natural Earth relief and public hydrography supply the physical context. Vegetation, colony coordinates and worker-level detail are inferred. See [data sources](research/earth.md).
- The static solo release loads at a subpath, keeps saves in the browser and works after a successful first visit without connectivity. The packaged Node server is still needed for shared play. Desktop and touch-emulated Chromium passed taps, first delivery, drag, pinch, Atlas and menus at 390×844, 844×390, 1024×768, 1280×720 and 1366×768. No physical iPhone test.
- `tests/shared-field.py` used two Chromium profiles at Dry creek and Fallen peach. The successful detour earned 16 stock across four deliveries by t=204 and survived a SQLite restart. Sending the only available guard also lost a two-wave defense that recall could save. This is one shared patch with a single controllable worker on each side.
- In 1,005 paired two-hour server worlds, food costs on mature garrisons brought full stores down to 16–39% of occupied samples. Empty stores were below 0.1%. Aggressive uninterrupted survival fell from 196/400 to 136/400. Recovery put aggression and the outpost plan level at 221/400 despite different original-home survival. See [the server experiment](server/README.md).

## Two donors in a drought

In two automated Chromium sessions at normal speed, we followed the same seven-nest network from seed 73 (see [reproduction](research/empire.md)). Over 549 simulated seconds in about 583 real seconds, Creek ran dry. Left alone, Mojave Wash fell from seven workers to three with five sugar remaining. Sharing from Pantry Lane via Alerts preserved all seven through a reload, but the survivors had eaten through their sugar again. The ledger replay led back to the worker who packed for Mojave. See tests/shortfall.py. This comparison used a development build during the shipment changes. It gives no evidence of human enjoyment.

Separately the packaged build passed tests/review-alerts.py with controlled sightings and again with --earned. In the earned run a real three-worker raid left Rose Garden with one worker and six sugar. Ignoring it left Pantry Lane with three sugar, guarding left seven, and sending a party left eleven. Still test whether players notice the cost to the sender in time to take advantage.

## Handing the nest to its workers

Six paired automated trials across Pantry Lane and Rose Garden and seeds 42, 73 and 1234. Ordinary Auto stopped at four workers without a room. Independent care reached ten workers and two rooms in 30 simulated minutes, starting the first after 220–248 seconds. Both approaches survived without hunger. This makes independence attractive, but tests have yet to show when the bigger brood costs too much. The Chromium handover test checked a blocked transfer, then two successful exchanges, worker identity, stores, cargo, careers and a paid reunion. Reproduce with tests/caretaker-compare.js and tests/caretaker.py.

In the clean build a Chromium session restored seed 73 after two simulated hours with pledged exports. At Mojave Wash, one candidate queen showed −23% desert upkeep, +36% in a wet grove and scent 68. Selection cost four sugar and two protein and left all worker data unchanged. The new record and the player's choice to delegate future replacements survived reload. The next question is whether following local costs leads to enough social divergence to disrupt a route.

On the same shortage used above, three search policies kept the network alive over 1,800 simulated seconds. Ordinary search, fanning out and retracing spent 191, 27 and zero seconds without sugar at Creek. Mojave Wash lost four, four and one workers respectively. The faster policy depends on food distribution. In two placements tested on seed 42, return trips first delivered at 73 and 208 seconds versus 259 and 117 for expanding search. See tests/search-run.js and tests/search.test.js.

## Can the world look after itself?

The [relief table](research/relief.md) compares dedicated routes with volunteers on two earned maps. Seed 73 rewarded a network, seed 17 rewarded a single donor. A 7-site Chromium replay at 8× kept all seven desert workers through the drought after a reload. On the shared frontier, three separate browser profiles contested Mill pond. An observer saw the incoming claims, made a pact and sent help, preserving the farmer's two guards. Clearing the scout or leaving the farmer alone let Bluff take over with two guards. These are scripted profiles on a local server.

Two four-hour simulated comparisons started from seeds 17 and 73 with standing pledges. On 73, no change, local selection and deliberate mismatch produced 643 / 524 / 1,266 empty nest-seconds. On 17 the results were 78 / 78 / 238. Local selection made 14 replacements in each network. Worker losses on 73 were 140 / 139 / 141 including turnover. These early runs used a frozen development build before the new scent checks on shipments. Rerun tests/queen-comparison.js on the packaged simulation to measure the social cost as well.

The [leafcutter comparison](research/fungus.md) rewards finishing a nearly ripe crop during famine, but extra nursing makes a dense bed productive over several harvests. [Red's changed approach](research/red-strategy.md) defeats a permanent ambush at the same gate. [A scout's changing search](research/adaptive.md) depends on what carriers observed at pickup and reported on return.

## The new family on the other side

In the [migration and recognition trials](research/refuge.md) a three-worker evacuation preserved identities across a reload. In a separate late campaign the desert's local queens cut upkeep by 27% there. Willow Creek's family would have raised it by 26%. Their workers turned away a carrier after 228 minutes on the campaign clock. A single adoption made the route familiar. A reserved place and a new chamber got her there 81 seconds after the alert. Without digging, the reservation waited 1,668 seconds. These are in-game times on automated trials. All branches survived the next half hour, including the autonomous daughter.

[Crossing 77](research/field-review.md) rewarded following a Red carrier, while Oak 1234 rewarded staying on task. [The satellite](research/satellite.md) took an earned plum trail from 11 to 15 deliveries, but a later attempt at the same strategy dropped from 36 to 35. [Lake Natoma](research/natoma.md) made a detour faster than the muddy shortcut. Pond geometry is mapped. The receding waterline, seed yield and garden response are abstractions.

A player returning from the frontier in two automated profiles got their solo colony back at the same instant. A standing guard order rescued an outbound worker through a cold server restart and let her resume her fig trail. See tests/frontier-alert.py. This is local testing, and an actual human has yet to describe how useful the alert feels.

The complete campaign runner had been trying to mask kitchen scent after a sweep had already cleared the food. It now waits for the next opportunity, matching the disabled button in the game. All eight endings passed from the same species-specific campaign scripts on seed 42. Another opening regression silently canceled excavation for workers carrying protein outdoors. All 32 replayed openings reached two chambers after the fix, up from 27. One of four repeated full heat trials still fell below the food floor.

## From a familiar ant to an alliance

The [Atlas review](research/review-midgame.md) found an immediate four-sugar defense competing with the first meal and different clocks on one screen. The revised opening and established start passed in 1280×800 and 390×844 Chromium layouts. Zooming from a specific worker out to Earth and back now preserves the same sister. The first frame matched the last in the map test.

On [harvester seed 73](research/harvester.md), pacing departures reduced deliveries yet doubled the lowest remaining sugar. On 42, pacing lowered the minimum until the player focused a particular patch. In [Rose Garden](research/wood.md), keeping a patrol loyal to the peach gave 11 escorted loads but lost three aphids. Answering calls for help gave eight escorts and kept the aphids. [Red's new reserve](research/red-reserve.md) helped a real rival survive one of the storms that had consistently erased its nest.

Four independent scripted frontier profiles tried the same aid corridor. Forwarding saved Honeydew stand and lost Rose gate. Keeping the guards preserved Rose gate but lost the other site, refunded five stock, broke the pact and left a public record. Local browser replay used a database fork, a restart and an injected clock. The experiment establishes consequences in one region. It cannot establish social behavior or public service capacity.

## One fruit at two scales

In the local [Vancouver Island experiment](server/README.md#ship-a-salmonberry-from-vancouver-island), one worker collected a salmonberry at 10s, carried it home by 24s and left 24s to spare after the voyage. Three automated profiles resumed after a restart. Eating it at home let an invader take the overseas nest with two guards left. Shipping it saved the ally with one guard. The landscape and seasons are compressed models.

On the same build, a saved Pavement ant summer survivor offered the six nursery orders before submission. All six and the charter passed the normal server checks in Chromium. There were still 20 stock and no claimed territory until the player chose a landing. This optional shortcut is a local recommendation. The server does not authenticate solo victories. The [3D profile](research/field3d.md) still shows low software frame rates. Human readability and play value remain untested.

## Decisions that outlive the flight

* [Border plum](research/border.md) on Oak seed 12 at 4×. In Chromium I saw the report at 547.77s with playback paused, spent 10 sugar and two protein after a separate confirmation and settled Pantry Lane by 573.90s. Oak had two sugar left after launch. This scripted test already knew where to focus the harvest.
* [The trail ending](research/mission-review.md) closes a worn bank. Both 1366×768 and 390×844 Chromium runs earned the new direct Mojave–Monterey connection in 51 game seconds. Two saves, reload and selection from the coast confirmed 25s delivery. On earned seeds 42 and 73 a crew sent via the creek needed 50s. Which donor could save a starving sister depended on the earlier choice of route.
* Worker inheritance now persists through migration and ordinary queen replacement. In two simulated hours from 73-pledge, total nest-seconds with no sugar were 549 holding the queens, 440 using local selection and 631 choosing the worst climate fit. The three Sierra Grove figures were 109, 0 and 191. On 17-pledge, holding queens and local selection both gave 154. These comparisons include changes to scouting and size. They cannot isolate a single genetic cause. In `node tests/queen-witness.js /tmp/empire/results/73-pledge.json forest`, four adults retained their original climate cost when the queen changed at world second 9668. Worker 10 emerged at 9709 under the new queen.
* [Rain's scouts](research/frontier-ai.md) let a following attack depend on observations. The same scripted Chromium profile lost Vancouver Gully when it left the scout alone and kept it when a guard turned the scout away. This test used controlled server time.

## From a daughter nest to the Pacific

- [First kitchen run](research/daughter.md). A phone flight spent Oak’s last sugar at 605s. Inbound loads had restored four by settlement. The daughter collected jam and sent six sugar back. At first inspection she had three jam deliveries and 88% exposure on the north route. The direct route after the same shipment reached 100% and was swept.
- In Sierra Grove on a 390×844 screen, Worker 8 had −18% climate cost and +4% total after size. Worker 10 had −23% on both measures. A new queen’s odds are calculated by enumerating each combination of maternal loci and sire. Select an individual in Atlas or let routine migration choose. In the phone test I sent Worker 10 to Willow Creek, saved while she traveled and inspected her after arrival as #16. She still showed Sierra Grove, original #10 and generation 4. Generate the saves with `tests/queen-witness.js` then `tests/migrant-choice.js`. Run `tests/mixed-family.py` on the mixed save and `tests/migrant-client.py` on the resulting pre-departure save.
- [Leafcutter](research/mission-review.md#does-the-same-garden-work-in-two-climates). In the isolated build, the same wet garden won after a second Nurse joined Mojave Wash. Desktop and touch reloaded, won at 90s and replanted. Biological analogies and fictional varieties are identified in the game.
- [Two Shores](research/globe.md). The touch browser pilot paid for an island watch after victory, followed a worker, saved, reloaded, returned to the mainland and saw the Hilo result at 104.8s against 107s. These are monthly rainfall normals and actual coastline data driving fictional trails. Mainland nests kept simulating.
- In the [late-arrival test](server/README.md), 1,035 of 1,152 late founders had adjacent expansion options and 533 gained another site. The original runs had zero of either. Two Chromium profiles joined after 254 scripted arrivals, chose adjacent Kerala sites and delivered reinforcements. The server reached 26 regions in this example. All of this was local automation.

## Who keeps the crossing open?

Run `node tests/queen-witness.js /tmp/empire/results/73-pledge.json forest /tmp/cohort73` and `node tests/migrant-choice.js /tmp/cohort73-mixed.json /tmp/send-73`. Then run `node tests/kin-relay.js /tmp/send-73-before.json /tmp/check-guide`. These results used the 920256b campaign plus the new guide rules. Shared code can change later trajectories.

| Sister from Sierra Grove | Willow Creek independent | Automatic convoys to Mojave | Live seconds with no sugar | Outcome at +5,000s |
| --- | --- | ---: | ---: | --- |
| None | Closed | 0 | 360 | Fell at +2,168s |
| Worker 9 | Through +2,624s | 8 | 1 | 29 sugar |
| Worker 10 | Through +3,536s | 8 | 1 | 29 sugar |

An earlier count included time after collapse. The corrected experiment stops at loss. A former migrant now permits two-leg transit between her birth nest and another neighbor when managed routes fail. The rule is a social abstraction. No scent barrier is waived. The [touch replay](tests/kin-client.py) grants independence, confirms the original guide is now #16, sends a convoy, reloads and confirms receipt.

In the [shoreline trial](research/shoreline.md), local meals and an east-tip detour delayed the queen by 14s, yet a 25s walk instead of 40s protected two more aphids. The Pacific Atlas crossed from Worker 3 at Monterey to a Hilo worker and back. The same mainland worker still had the same sugar load. The [grain mission](research/mission-review.md) served 14 meals in 111s on both desktop and touch after a saved game. A different mix of storage worked best during a later drought.

The [away experiment](server/README.md#absence-measurements) measured 954 of 1,170 eligible colonies holding sites with an eight-hour nurse shift versus 370 on ordinary Guard. At 24 hours that reversed to 201 versus 282. A controlled 72h restart in Chromium showed paid escort holding Rift Trail at +60s where ordinary settlement lost it. The permanent sanctuary and private record survived either result. These are local server and scripted client observations.

In a ten-hour run with 17-pledge, climate-first replacement incurred 888 empty nest-seconds, 11,487 lifetime deliveries summed over the seven current nests and 344 deaths during observation. Including body size in replacement choices gave 209, 11,380 and 345. The death count includes old age. Under the Node CPU profiler, `tests/perf.js` on 73-pledge ran 1,200 seconds at 8× after 180 seconds of warm-up with 99 ants across seven sites. CPU cost was 9,139ms, elapsed 25,247ms on a busy machine. Rendering and saves are excluded.

### First fork and field observations

Checkpoint 14. On Oak 42, taking the closer sugar paid at 17 seconds versus 27 for the distant plum. Sister 02 copied the distant route. In a launch-focused run the distant start sent a queen at 410 seconds against 620 for the closer start. Banking reserves at three minutes reversed the order to 410 and 449. The closer start had 11 sugar left, the distant one 21. Both survived heat. [Routes and limitations](research/fork.md). Chromium delivered from patch 18 at 390×844 and 1280×720 and patch 1 at 844×390. Automated input leaves unaided discovery untested.

In two saved Rose Gardens the notebook recorded four aphids at 34:48 and four loaded passages at 59:05. Both observation plates passed the phone navigation test. [Trail camera](research/field3d.md) kept the upcoming route visible in 107 of 109 samples on a turn, up from zero, but median frame time in software rendering rose from 138.3 to 152.8 ms. Keep the mode optional. The [17-second Pacific recording](play/atlas-pacific.mp4) uses browser frames sampled at 24 fps with captions added. The Atlas pauses play. Recall restored the identical Monterey state and worker before resuming.

The [opening tournament](research/tournament.md) began on an earlier build. In the first 579 pairs, adaptive search survived heat 430 times against 427 for rotating fixed policies. The split where only one side won was 51 to 48. All had five workers and two rooms by 09:00. There is no convincing aggregate advantage in this sample.

### A living outpost and a risky promise

Checkpoint 15. On the [Wood ant mission](research/mission-review.md), a worker had to reach the stem to report its inhabitants. Both desktop and phone clients observed a ladybird, held a living herd for 60 seconds, drove one hunter off and tested reassignment after a save. At 92 minutes, releasing the patrol, leaving one Guard or staffing two on seed 42 meant 0, 3 and 45 sugar, with 6, 1 and 0 deaths. On 73 the same orders ended at 0, 14 and 57 sugar with identical losses. Two Guards dominated during these droughts. This fictional outpost combines real insect behaviors in a simplified habitat.

Four local profiles followed the [fig agreement](server/README.md#replay-the-same-second-decision) twice from cold SQLite restores after the first run. At second 155 the worker’s colony could see traffic toward the existing sponsor but could not see its stores or intentions. Staying cost Fallen peach. Switching saved it with two guards left. Switching to a sponsor that kept the fruit cost it again. Each agreement covers up to two shipments. A public diversion record requires fruit actually arriving.

On the second ten-hour trial, 73-pledge, climate-first replacement led to 761 empty nest-seconds, 11,812 lifetime deliveries across the current nests and 342 deaths including old age during observation. Size-aware replacement gave 478, 11,391 and 348. All seven nests stayed alive under both policies, as with 17-pledge. Less time hungry came with less throughput and slightly more losses on both seeds.

### Kin competition and late nursery failure

Checkpoint 16. See [A queen at Willow Creek](research/branch-race.md) for the six matched comparisons. An independent population can found another independent nest. Having a player take direct control without any further orders stalled both families at four workers. Independent care supported ten and another flight in all six cases. A shorter race to the creek is a real opportunity to claim territory, but this comparison alone cannot attribute the difference to evolved traits.

In the [Rose Garden replay](research/empire.md), the first alarm from the +71,100s save appeared at campaign time 21h 02m 42s. The test was pinned to build 14. At the warning there were six workers, three searching and one larva. The following game hour gave these outcomes.

| Response | Seconds with larvae and zero stored protein | Meals | Workers left |
| --- | ---: | ---: | ---: |
| Wait, or visit without issuing orders | 3,363 | 3 | 3 |
| Dispatch three protein | 1,383 | 7 | 6 |
| Fan out, whether staying or returning home | 33 | 7 | 7 |
| Dispatch and fan out | 24 | 8 | 6 |

The dispatch had a 25-second travel time. In the combined response the first actual meal came at 58s against 44s when waiting. A delivery does not instantly feed a larva. These experiments used the older ecosystem and measure one hour of relief. Revisit after the next drought.

Chromium at 390×844 verified inspection, remote search persistence, stock deduction and real shipment arrival after reload. The first automation attempt timed out waiting for the restored game to paint. A second selector hit the transient View button under the open Atlas instead of the place tab. Extending the startup allowance and selecting the Atlas tab explicitly let the two saved races finish on the same build. A Pantry Lane flight founded player-controlled Willow Creek. Waiting left it to Rose Garden.

### A delegation decision and a shared landing

Checkpoint 17. [Delegation](research/branch-race.md#keep-control-and-delegate) let all six remotely managed landings reach the requirements to send a queen. Three spent time hungry. The phone test loaded a real Pantry Lane landing, turned care on for Willow Creek, reloaded, saw its decisions and turned it off without leaving the pantry.

[Fair Oaks Park](research/fair-oaks-park.md) uses 23 satellite measurements of vegetation. The exact layout, changing shadows and insect physiology are modeled. The sun made the green rim faster in the first trial. With clouds overhead the shorter path won. Verified survey, taught delivery, 3D and restart plus all five starts. [A queen on foot](research/exodus.md) turned a distant scout discovery into a change of territory. On 90477 Red delivered 95 loads if allowed to settle and 78 if intercepted by two workers. On 47392 its move freed fruit at the old entrance. Both screen sizes turned back an escort after reloading.

Using a local Node server and a 390×844 browser, the shared founding screen opened and closed without sending a command, then explicitly connected and used normal server nursery orders. After paying for a live landing, the worker returned the first seed and taught the route. The safe campaign remained unchanged and the shared worker could resume later. A static solo server offered local launcher instructions. This handoff keeps the worlds separate economically. A solo save grants no territory on the server.

### Turning points

Checkpoint 18. Menu → Turning points opens an in-memory campaign and pauses at the decision. Chromium at 390×844 and 1366×768 intercepted a moving queen, inspected the outcome, rewound to identical state, launched a queen at Willow Creek, marked a larva and changed the search at Rose Garden. Each profile then returned to its own unchanged campaign and reopened it after a refresh. The archive was unchanged. These are four saved positions from automatic runs with no personal data.

- [Queen on foot](research/exodus.md) uses the 90477 escort sighting.
- [Race for the creek](research/branch-race.md) uses the preflight alert on 42.
- One strong sister or two uses the 42 leafcutter nursery in `node tests/nutrition.js --save`. The desktop test fed twice and followed the marked worker through emergence. The mobile test canceled after the first meal, reloaded the decision point before cancellation and checked the remaining protein. On three runs, two ordinary workers returned two beetles together. A single large worker delivered one earlier. This models nutrition as a developmental influence without changing heritable traits.
- A nursery goes quiet uses the Rose Garden alarm at 21h 02m 42s. Future behavior can change as the simulation evolves.

[The full opening comparison](research/tournament.md) observed 1,527 heat passes from 2,048 runs on the earlier pinned build. All had five workers and two chambers at nine minutes under the scripted opening. Across 175 matched reversals, adaptive search won 98 and fixed strategies won 77. No opening extinctions. The early predictability is a design risk.

On the [shared server](server/README.md), a stale order now returns without replaying the unrelated players' orders. Mixed traffic CPU fell 73% at 512 synthetic identities and 70% at 1,024. These were stress fixtures beyond the 256 admission limit, using one machine. No higher cap or public deployment.

### Old trails and new families

Checkpoint 19b. From the Atlas, select a recorded trip and Locate. Replay it on the ground and review the old worker’s route if there is still food at that site. The draft fits at most eight bends and rechecks current terrain, heat, known rivals and webs. The historical worker remains a record. Directing today’s workers requires a separate confirmation. In Fair Oaks Park the green rim took an estimated 27s compared with 49s across the bright clearing. The order reversed with cloud cover. Phone taps canceled and adopted the route at the same paused tick, then reopened it after saving.

On two screen sizes the map distinguished Worker 1 from a failed Pantry Lane settlement and Worker 1 in its successor. The test imposed the first extinction and then paid for a normal flight. A prior shipment could also be traced across a broken supply route. [The optional 3D camera](research/field3d.md) kept matching triangle counts and improved software rendering in paired runs. Input latency remained sensitive to host load.

The first transfer run used the wrong save and had no Visit Pantry Lane control. Regenerating the actual incident with `node tests/review-creek.js --incident` reproduced a destination with three free beds. The phone Move 3 action was 323 pixels above the visible bottom, compared with 723 below in the older layout. The [shared harvest](research/harvest.md) followed a Mojave migrant to the same fruit as a local, reserved a place, reopened the save and followed a second arrival. The colder site favored the local family in upkeep. In the live comparison the two workers delivered equal amounts.

Initial kin horizon check from a three-nest 42 save. The independent Rose Garden branch settled Willow Creek at +97s, Sierra Grove at +1,044s, Mojave Wash at +5,035s and Monterey Dunes at +6,282s. Mojave fell at +6,822s and Sierra at +8,435s. Both sites were later resettled. Earlier builds did not retain journeys under independent control.

### Two sisters and three plums

Checkpoint 20b. These are automated trials. Reproduce the six-minute problem via Menu → Turning points → The last two sisters. The Rose Garden save came from an unattended seven-nest campaign at about 22 hours and 21 minutes. Two old workers, five larvae and no vacancy. In four runs from this one branch (`tests/last-shift.js`), waiting lost the nest after 208s with 29 sugar still in storage. Sending protein alone lost it at 215s with 27 sugar, three pupae and three larvae. Digging, then adopting Worker 101 from Pantry Lane, left one adult with eight larvae after six minutes. Sending protein, digging and adopting left four adults and five larvae. The donor lost that sister for good. She set off at 47s and took 40s to arrive.

On a loaded 390×844 client the first 8× test sometimes missed Alerts. Updating an age range rebuilt the entire control under the finger. Only the digits change now. `tests/rescue-story.py --phone` runs the full rescue and `--only-food` repeats the loss on desktop.

In **Three plums before the raid** from minute 25 of Oak Hollow, Red arrives in 36 seconds and the slab cools at 117. Seven sugar buys little time. Focus on the rich peach and Red takes six. Buy a post and the next meal breaks the reserve after two seconds. Auto alone broke it at 77s. Sending just one worker to that peach or focusing on the last three nearby plums both kept five sugar or more. `node tests/heat-story.js` compares five plans from the bundled story and its earned source. `python3 tests/heat-client.py` tapped Focus on the peach, saw Red take six, rewound, tapped Go on the same fruit and held through the heat on mobile.

See [field parties](research/clash.md), [nurse timing](research/nursery.md) and the [two 50-hour campaigns](research/empire.md). Four of the five stories have short-term outcomes that are easy to compare. Long-term opportunity cost and whether players discover the alternatives unaided still need human play.

### Learning from a failed settlement

Checkpoint 21. The previous three-nest seed 42 fork lost its first independent Sierra Grove at +8,435 seconds. The record had 401 deliveries, 18 larvae fed and 20 workers lost. The final worker died when sugar ran out. Four recent deaths involved rivals. At collapse, there was no protein, sugar or developing brood. The most recent recorded trip was a peach delivery. The panel describes observations and a suggested response. It does not assume a fight or one bad trip caused the collapse.

For a replay, use the earlier horizon save at +7,200 seconds, apply the loss record and journey changes without the new behavior and run `tests/empire-replay.js` to campaign seconds 11,608 and 13,608. `python3 tests/fall.py first.json second.json` opened both records on a 390×844 client. Worker history stayed attached to the first settlement after the new queen arrived. Trips can eventually roll out of the bounded journal. Past saves cannot reconstruct missing evidence.

[Pulling wet litter](research/litter.md) now lets an individual worker open the vent or teach later shifts. The actual rescue test passed on touch and keyboard. On the earlier save the independent colony learned after a loss of food and kept eight workers. Starting again from the three-nest fork, the revised Grove held ten workers at +9,000s when the earlier site was empty. The desert still failed twice in the first four hours. A longer run continues.

The [shared region](server/README.md) now lets a player restore damaged land, at the risk of an opponent taking the harvest. Three local Chromium profiles exercised two takeovers and a database restart. Seven days on one simulated region reduced observed Peach ownership changes from 4,618 to 105 at one-minute sampling. Across four other seeds only 11 of 48 late arrivals held a full day under a conservative script. This is an unresolved opening problem.

The [challenge review](research/mission-review.md) included eight fresh wins after a fractional-second start and repeated saves. On an exact 120s closing tie the delivery now counts. A carrier one tick behind still arrives with goods after losing the challenge. Full integrated checks passed with 581 tests, both launchers, offline reopening, the phone archive, restoration and two vent controls.

### One male, two different families

Checkpoint 22b. [Cross review](research/cross-review.md) compares the effect of one haploid male from Willow Creek. At Monterey Dunes the first new worker emerged 564s later with ordinary carrying pace instead of a 22% penalty. The same flight predicted 100% large workers at Sierra Grove, where the full chambers prevented any new family births for at least 40 minutes. The preview now warns about vacancies. Sons draw only from the donor queen. An outcross also shifts the timing of subsequent mating flights. Existing brood keep their original parents on replacement, including a pupa one tick from emergence. Existing saves cannot reconstruct earlier unrecorded parents.

In an additional three-hour comparison starting at the two-hour mark of the seed 42 kin experiment, the Pantry Lane daughter carried 0111 / 1110. With her Valley mate she produced 12 ordinary workers, 440 deliveries and 13 losses by the end. A Rose Garden male carried 1100 and yielded six large and six ordinary daughters, 454 deliveries and 13 losses. The preview gave 25% large for this cross. Twelve births cannot establish the long-run rate. Both nests ended with six workers. Use `node tests/kin-succession.js SAVE 3` on the +7,200s fork. Desktop clients chose a mate, paid both costs, reloaded and read the ancestry from Lineage.

[Sunrise crossing](research/sunrise.md) ties the map to an actual worker. [Watch the desktop run](play/sunrise.mp4). In a Fair Oaks Park campaign, scout from Willow Creek, return to the Atlas, then compare Direct and Ledge. On the rising river a direct load was lost. The longer crossing returned sugar at 155s. Starting early reversed their order, with a direct delivery at 72s versus 89s on the ledge. The map uses public geographic data. The ledge, ant-scale placement and flood timing are game rules.

The [sandhopper](research/hopper.md) offered a two-load meal at low tide and was lost to surf on a later approach. Moving around it from the water side kept the catch inland, losing the beach bonus. Both keyboard and mouse players can chase it. [Hunting orders](research/hunting.md) compare taking prey now against returning for later hatches. Neither plan consistently produced the largest colony.

In the shared region, three claims took Okinawa Verge while a defender on a worker-taught detour kept Rift Pool with four guards. In four simulated day-old worlds the bolder opening expanded 39 of 48 newcomers and held 16 overnight. The conservative plan held 11. In one seed it beat the bolder opening three to zero. The advice is restricted to public evidence. These are local profiles and scripted decisions. The [simulation performance study](research/optimization.md) matched all 60 paired state checks over 10 simulated hours and reduced CPU time from 162.843s to 151.245s.

### First field assignment

The desktop 23 client offered a real choice after the second worker found heavy prey. With 1536×864 mouse and keyboard, **Orders → Scout**, then **L** on her discovery brought two workers to the beetle. No credit until the pantry received each load. A reload preserved the active pair. Clicking **Keep scouting** at 1280×720 left the second worker on her original shift through the reload. A simulated cancellation blocked both deposits. The journal also distinguishes a single large worker from a pair.

`node tests/paired.js` compares four choices on seeds 42, 17 and 73. All started at second 211 with an earned peach route. In seed 42, pairing brought protein at 233s, fed a larva at 244s and produced the next sister at 484s. Letting the scout complete the shift delayed those events to 405s, 415s and 655s, but revealed eleven patches instead of three by eight minutes. Taking a small insect while she continued searching produced the third worker at 592s with eleven patches known. Hauling fruit stockpiled 14 sugar. All four had four workers at twelve minutes. The advantage was temporary. Reproduce with `node tests/paired.js /tmp/first.json` then `python3 tests/paired.py /tmp/first.json`.

A different opening, choosing the border plum first, showed how to reach 3/3 in Orders. Both mouse Go and Focus with Auto brought the third mark home by 86 seconds in desktop Chromium. Neither could launch a queen with only one worker. The first heat can pass without ending the campaign. A new note explains later opportunities.

An additional 1× run from the live desktop build chose the nearby peach, excavated two chambers, brought another load, then gave Worker 02 a scouting shift at 201s. Joining her for a beetle brought two protein. By 242s one larva had eaten and one protein remained in store. The session continues. These are agent and script observations.

### An order that survives a held key

Checkpoint 24 desktop. With a direction held, **E** now takes the peach and retains the pickup after key release. At a different crossing in seed 69 a visible rival threatened the loaded return. The direct trip dropped the load. Right-clicking a western waypoint or using Shift and a direction brought it home. An earlier southern detour on the same map led into Red. Press **H** to return directly. A lone worker stranded at a beetle can now [backtrack](research/solo-lift.md). Both desktop recovery tests passed and one reached a first meal in 49 seconds.

A 60 Hz camera comparison at close zoom reduced standard deviation of apparent follow motion from 5.45 to 0.16 pixels per frame with the same state hash. The wheel preserves the point beneath the mouse during surveying. Middle-drag pans without issuing a move. Positions can trail the simulation by one tick. The [desktop dialog comparison](research/optimization.md) used approximately four background paints per second under Orders and the Atlas. The new shortcut took a scout back to Sunrise on the same worker and the ledge brought the peach home.

Three local desktop profiles used complementary scout routes to tend a shared aphid patch on damaged ground. The patch endured a database restart and four claims, then the fifth broke it. Across nine pairs a five-minute shortage test improved from nine of eighteen colonies below 17 stock to none. Seven pairs remained intact at eight hours in both plans. By a full day only one cooperative pair remained versus two without the investment. Repeat with `tests/honeydew-pairs.js` and `tests/server-honeydew.py`. This is an early opportunity with real risk.

### 18:42 UTC · eight practices, real meals and the first shared shift

- Frozen checkpoint 25 passed all 676 Node tests, both extracted launchers, a cold shared restart and the offline browser restore. The static launcher correctly declined a shared join. Desktop Repeat worked at 1024×720 and 1440×900 including a loaded shift-click, two deposits and remote release. The nursery test tracked one egg into Worker 04 and identified Worker 01 feeding her at 1440×900.
- Earned two-nest practice runs using ordinary orders. Pavement +140/+321 seconds, Harvester +223/+210, Leafcutter +334/+667. Both Wood practices also completed through the desktop Missions panel and survived restore. From the same colony Stem protected three more aphids while Traveling covered seven of seven deliveries versus four. The comparison script needs the pre-choice traveling.json from wood-path-run.js --fixtures. Reran with that input after an invocation without it failed.
- Five minutes with protein and no fungal servings left larvae waiting. The existing pupa emerged. After restoring the garden the colony could feed again. Three ordinary Auto openings reached 12–13 workers by 1400 seconds. Seed 73 waited 54 seconds for a crop. See research/biology-review.md for the AI source audit and limits.
- Two local pavement endings suggested different shared shifts. Each required demonstrated shared work and a separate player decision. Four authenticated local profiles replayed both threats through SQLite restarts. Keeping workers nearby held the home route where repeating a trade lost. The distant outcome reversed. One paired seed cannot establish general balance or player interest.
- These runs establish working branches, not completion of the campaign design. The two-era chapter can be cleared without a single descendant at a distant site. Several alternate endings are too easy with routine orders. Further adaptation, staffing feedback and stronger ending checks are being tested separately.

### 18:58 UTC · working the first thirty minutes at normal speed

Lead-operated desktop, 1366×768 Chromium, fresh seed 42 on the earlier bad96f5 build, ordinary keyboard and mouse at 1×. Times below are the game clock. The clock stopped in menus. This is an agent playthrough with knowledge of the rules.

- Near peach clicked at 12 seconds, loaded by 16 and deposited by 22. Two chambers by 111s. The first sister emerged around three minutes. I followed her scouting report, paired up for the beetle and left the job to Auto. Marking a plum route eased the shortage before sending a Canopy queen at 10:54.
- At Rose Garden I ordered a tender and another chamber. Both orders silently waited for a second worker, costing the original six aphids. The colony recovered, protected the next colony of aphids and met its honeydew goal. The revised Atlas shows the staffing requirement. In a separate desktop comparison, digging and inviting a sister staffed the stem about 100s earlier and lost four aphids instead of six.
- Red reached Pantry first. I ordered three workers to contest it at 18:36. They drove Red out and I sent a Sun queen. I opened a chamber manually, invited #02 and kept nine workers at Oak for the heat. The daughter later supplied Oak. At the 30:03 save, Oak had ten workers and had survived the heat. Garden and Pantry had seven each. Total 161 local deliveries and five convoys. No losses among the three crews. Rose Garden ran out of sugar when Red took eight. Relief arrived before hunger killed a worker.
- I lost two breakfasts. Focus overrode Hide and kept sending a visible line across the counter. I finally banked seven loads and switched back to Balance before exposure. I later intercepted the next Rose Garden raid by sending four workers to the threatened entrance. Red lost three workers. After I delegated Oak, its reserves rose from four to 29 with one six-sugar shipment.
- On a matched replay of the second breakfast, Hide now pauses new focused departures at second 47. The route reopens at 115. Hide ended with 33 sugar and a safe kitchen. Risk ended with 39 and a wipe at 74s. In both, four workers lived, one larva ate and the same relief order went out. A late order cannot erase existing exposure.
- Separate normal-speed endurance check using tests/seasons-client.py. The earlier client (SHA-256 prefix ae86d2f330f8) advanced an earned seed 73 world from 4499 to 11999 game seconds. Five reopens, 8534s wall time, zero page errors. Seven living nests, 52 workers and 476652 bytes on the final restore. This is an older snapshot, not evidence for subsequent rule changes or human retention.

### 18:58 UTC · living branches and shared descendants

Frozen checkpoint 26. 696 Node checks passed along with launcher, shared restart and offline reopen. Chromium tested the four mission trees, active wet and dry goals, veteran reassignment, Rose staffing, 72-hour returns, both store choices after reload and redirecting away from a watched Peach. Wood, seed and fungus mastery controllers finished each practice and won both associated and alternate endings on copies. Deliberate failures and paid retries included. These are scripted runs, with one established starting seed for the mastery cases.

In two shared profiles a Shade granddaughter returned six stock in Bloom and nothing in Dry. Sun returned zero then two. The rival could change the outcome with a shorter trail. See research/shared-inheritance.md. Only worker posts participate. Takeover ends that local line. No claim of public deployment or general multiplayer balance.

### Dec 15 · 19:06 UTC · Can the map, workers and campaign tell the same story?

Built the staged tree e428744, 704/704 Node tests. Rebuilt the 650 × 460 offline background from four hash-checked Landsat bands. Desktop at seven sites, opposite shipments, worker follow and geographic transitions passed. [The Fair Oaks view](research/fair-oaks-desktop.png) is from the packaged game. Ground-level WebGL2 and fallback checks passed including cargo, river and mud. Solo ZIP, cold SQLite frontier, offline reopen and save restoration passed.

Ran node tests/delegation-diff.js with a single campaign fork. At 30 simulated minutes without delegated care, Pantry had four workers, no rooms, 60 deliveries and no heat win. With care, ten workers, two rooms, 98 deliveries and heat won. Home camera, resident camera and repeated visits with care had identical normalized world states after reloads. Desktop delegation survived a reload, a visit and explicit cancellation.

In tests/trail-mastery.js mesh, marking alone failed at 2,029s. After recruitment two nests qualified at 2,149s. Trunk packing sent late failed at 1,890s and the earlier express run won in 117s. Both plans recovered with a 56s retry. On desktop the first attempt exceeded a six-second Playwright click timeout during concurrent suites. Repeated with a 24s action timeout. Two distinct Plum workers at each site delivered in sequence using Orders and the worker list and won. The desktop test uses an earned advanced save. No human fun verdict.

### Dec 15 · 19:08 UTC · Sugar watch

Continued real-time desktop at 1× on bad96f5. At 37m29s Rose sent its first pair toward Willow Creek. Three successive sorties reduced Red from five defense to zero. At 39m55s the player dispatched Canopy walkers with just one sugar left at Rose. At 40m25s the nest was empty and ten seconds later all seven workers were still alive with seven sugar. That difference between an empty store and imminent loss matters.

Reviewed and packaged the new watch against five desktop saves, including the late heat run. A manual Pantry dispatch paid six sugar once (25 to 19), preserved a separate relief order through reload and left the third nest active. Another urgent dispatch gave a 25s arrival. The clock estimates current staffing without future food and reports actual loads and incoming aid separately. Four new unit tests, 708 total. Desktop delegation, Earth, offline browser, ZIP and SQLite restart all passed.

### Dec 15 · 19:11 UTC · District contests

714 Node tests passed with the new district fields including every landing for 256 test profiles. Desktop tests/frontier-habitat.py ran three profiles at Folsom from the same restored comparison. A direct dry trip paid zero, a dry detour paid five and a direct wet trip paid two. Each used the same finite supply and live movement. These local terrains are game layouts based on regional climate. They are distinct from the USGS solo layer.

A separate 24h in-process tests/load-grounds.js experiment with 256 generated profiles produced 44 active groups, 78 trained workers initially, and 27,663 trips with 168 workers remaining after 24 simulated hours. This measures simulation state, not concurrent networked players. Empty gates still need native competition and inheritance returns vary with departure time and pantry capacity. Cold package checks, offline first delivery and solo save reopening passed.

### Dec 15 · 19:19 UTC · Choose a place and follow its family

Staged tree 185db88 passed 724 Node checks, extracted frontier and solo, first delivery and offline reopen. All 771 selectable windows map to finite samples and back. At 1335 the first real direct run took 40.63s versus 23.60s along the northern rim. At 1480 the same comparison was 16.30s versus 39.23s. Under cloud at 1335 it flipped to 16.30s versus 18.80s. Browser checks used arrows and clicks, selected the detour, delivered and reloaded. The steady-light carrier forecast differs from a real first run with changing conditions. The five named starts remain available.

Three desktop founding saves passed. The untouched wood ant bud ended with four adults and zero new eggs. After digging just after establishing honeydew it reached seven, three from local eggs. Read [the founding comparison](research/biology-founding.md) and [the anatomy review](research/biology-anatomy.md). Ground-level WebGL2, fallback and worker movement passed. Restoring a post-win collapse initially showed a fresh Oak on the test runner. Rerunning from the same saved fixture with more time for browser assertions yielded a restored world, a chamber order, relief, a migrant and a new Mojave colony at 5,553s after a tab reload. Initial failure remains unexplained.

On the older 1× live game, a last-store Canopy flight from Rose landed in Willow Creek at 40m45s. Raised a dam, saved supplies at the peak, saw a new sister at nest age three minutes and sent Worker 01 for cricket when the pantry had no protein. Digging at the chamber after a late egg freed space. By one wall hour gameplay was 45m34s, with Atlas pauses and desktop overhead. A single live operator is weak evidence of player enjoyment.

### Dec 15 · 19:25 UTC · A mate, a working daughter and a neighboring colony

733 tests and both extracted launchers passed. Replayed tests/mate-choice-run.js on the established colony. With a heavy sire, letting sister 02 handle a beetle on Repeat while other sisters focused on honeydew gave nine protein and success in 32 seconds, versus six and 72 on Auto. [Conditional inheritance](research/first-family.md) still left 124 of 1,024 sampled families without the possibility of a large daughter when selecting a heavy sire. Auto is a useful baseline. First flights without sire investment can leave much sooner.

The 250-generation switch now tests a climate projection on the current family. Verified a veteran under model generation 250 and a current worker under model generation 501 in desktop Chromium. A real queen replacement preserves existing parentage. Individual histories, migrant traits and earlier eggs no longer become current just by projecting.

Desktop profiles on a live local SQLite server with a controlled clock found a one-second difference when a ground beetle competed for food. Departing at 65 paid zero versus two at 66. Across six races with a rival leaving one second earlier, the first Sun generation returned 15, the second 30. The extra succession was costly against simultaneous starts and failed against a three-second lead. See [shared inheritance](research/shared-inheritance.md). The day-long challenge remains open.

### Dec 15 · 19:26 UTC · The missing convoy

On the first drought after a seven-site victory at second 3519, Willow's fourth patch ran dry at 4549. The shipment was only 2/6 full. Left alone, the pledge was in reserve for 617 seconds and Mojave lost its last worker at 5324. Inspecting the route identifies a larger problem than the recipient's stock alone. The sender itself is running out. Enable an additional source of emergency aid in the sugar watch.

From the same earlier checkpoint with the same weather and orders, tests/first-drought.js recorded these forks on 1cb2cd6. The choice remains a standing order and any other nest can make the earlier call.

| Additional donor | Start | Mojave seconds empty by 5999 | Mojave losses | Donor sugar sent across the network |
|---|---:|---:|---:|---:|
| Sierra | 4550 | 389 | 3 | 78 |
| Rose | 4550 | 188 | 0 | 216 |
| Rose | 4659 | 247 | 0 | 144 |
| Rose | 4849 | 256 | 0 | 180 |
| Rose | 4969 | 373 | 2 | 120 |

Sierra's 25s bypass was fast, but the closer nest itself went empty for 92s. Rose's 50s trip worked here despite the distance. The desktop panel showed both options and the retained two units after a reload. During rain, assigning real workers to restore washed-out trails changes when long prepared shipments can leave. Nearby emergency orders can travel while preparation is unfinished.

The integrated build passed 743 tests, both launchers, offline restore and the desktop scenarios. [Compare overhead sisters, the queen and a real load](research/overhead-workers.jpg). Frame slip 0.0001 world units, 0.16px follow jitter. In the [late landing](research/late-arrival.md) desktop test an exact choice lost site 148 before 75s. Committing to a scouted region from the same public view retained 153. The scout can also choose poorly.

### Worker 02 and the origin of a drop · 19:26–19:34 UTC

On seed 42, dig two rooms in Oak. Let Worker 02 choose Peach and the next feeding completes at 229 seconds. Teach her Moth while digging and she feeds at 211 seconds. With another moth already stored, Auto beats either errand at 191 seconds. In Lean, Moth saved 20 seconds on feeding at the cost of 30 more seconds out of sugar in the first 400 seconds. Try following her, taking over with T and queuing N during her return. The desktop replay kept the correct worker on the receipt. These comparisons are scripted.

A Garden worker could collect before protected aphids renewed a drop, then arrive after renewal and get credit for guarding. The new test carries the origin of each drop through a relay and distinguishes a stolen load from an ordinary drop. See [timings](research/biology-rose.md), [liquid transport](research/biology-cargo.md) and [relocation evidence](research/quorum.md) for where the game borrows from other species. Independent AI review, no expert signoff. Verified 3D peach, plum, jam and honeydew loads for both pavement ants and leafcutters. Food remains visible until the worker deposits it. Protein and unseen sources have separate checks.

### Can a daughter leave before her mother rejoins? · 19:35–19:40 UTC

Start with the earned [Rose Garden split](research/kin-trade.md). The 25-second reunion party arrives before departure if you dispatch with 25 seconds to go. With 24 seconds left the daughter takes flight. Reuniting later leaves her in charge of Willow Creek. Both choices cost twelve sugar. A blocked trail still allows a free change of stewardship.

On the local server, three separate desktop profiles taught a seed trail each, made a watch at Boulder and restarted SQLite. The members returned to six guards. In paired attacks, sharing protected a wing and seizing saved the center. Partners saw the betrayal after another restart. A separate deterministic [day on watch](server/README.md#a-harvest-watch-for-three-colonies) filled 160 open sites alongside 32 AI. Survival depended on site choice. Clients were scripted. The first combined suite caught stale reunion wording in the ancestry panel, now corrected to preserve both cost and route.

### Moving a colony with something to lose · 19:41–19:45 UTC

[Fresh Oak, six choices](research/relocation.md) starts from the same worker at 8:32. The desktop run at 1280 × 720 used Orders → Move nest → Inspect Stone lip, watched Workers 02, 03 and 05 escort the queen and brood at 8:51 and reloaded the new site after settlement at 8:55. The [close view](research/field3d-escort.jpg) uses a separate example with two added young for visibility. In the fresh colony, a scout after the second chamber turned a failed heat watch into a win. Digging earlier offered a different way to win.

On the established start, run `node tests/relocation-run.js - 1500`. Staying delivered 77 loads with 90 seconds of empty pantry. Stone lip delivered 86 with 45 seconds empty. Plum hollow delivered 48 with 541 seconds empty and six losses. Travel estimates describe currently known food. Choosing the nearest fruit alone cannot predict these results.

The desktop projection test kept veteran traits through the simulated era. [New workers](research/evolution-review.md) require space for an egg. In wood ants, [responding to full crops](research/biology-cargo.md) after a flight fed a larva at +63s versus +93s with uninterrupted jam Focus. In exchange it left 77 sugar versus 128 at +150s. Biology review is AI-assisted. Cross-species analogies and timing are described in the notes.

### Two playable comparisons and a second chance · 19:45–19:53 UTC

Esc → Turning points now includes Three scouts and a queen, earned via `node tests/first-move.js stone both --save=/tmp/first-move.json`, and A pantry full of jam from `node tests/crop-run.js /tmp/first-crop.json`. Compress with `gzip -n -9 -c` to the corresponding move or crop file in src/turns. The first desktop replay timed out after the speed key wrapped to 1×. Accounting for the pre-Atlas 4× limit restored the comparison. Stone lip delivered eight loads and had twelve sugar after 90 seconds. Jam Focus fed at 93 seconds and left 128 sugar. Enabling Full crops fed at 63 seconds and left 77. Local storage matched before and after.

At ground level in the 3D lens a mouse click on the peach used to dismiss the view. The same worker now responds and can repeat. Verified the full return, detour, unloading and release. Matched software frames measured 99.3 vs 100.85 ms on a loaded host. The targeting volume can miss edge clicks. Hardware frame rate remains unmeasured.

All eight endings remained reachable after limiting passive forest prey recovery and offering leafcutters a clipping. After eight simulated hours from the same saved Sierra nest, old salvage grew 22 protein to 147 and revised salvage used the surplus down to six. Both had zero seconds with larvae waiting on protein. These are single-seed results.

Three recovery choices on a local persistent server produced different outcomes. In two profiles, eating a seed lost the sponsored site and scattering the seed retained it after a cold restart. Over 14 days in a broader scripted workload, ordinary settlement retained 25 of 112 observations, sponsored planting 18 and skipping the seed none. See [the server notes](server/README.md) for limitations.

### Which information reaches the next worker? · 19:53–20:02 UTC

[Scout reports](research/scout-reports.md) delays recruitment until someone brings the news home. A late return sent Worker 02 to an older plum route. In 12 paired openings it passed 11 heat watches to Colony map’s 12. On seed 77 Lean, releasing the Scout at 20 minutes instead of 14 minutes recovered the watch. It remains a choice. [Founder comparisons](research/clade-compare.md) found the opposite climate advantages across Mojave and Sierra from the same parent.

A 256-profile read-only test on the local server improved p95 from 2.05 s to 0.78 s. Mixed orders still exceeded two seconds. The comparison included all 1,792 serialized views from admitted and larger synthetic worlds. The admission cap remains 256.

The first frozen desktop story check timed out in the jam trial under heavy load. Re-running on the same build with timing, screenshots and speed diagnostics verified both meals at +93 and +63 and a clean return to the original save. The separate sponsored return test passed both outcomes across SQLite restarts. Measured actual Chromium stereo samples for the approaching kitchen footsteps in each heading, with silence on mute and pause. This is a player cue, not a model of ant hearing.

[Review #13](https://github.com/samcorcos/ants-of-earth/issues/13) arrived during this cycle. At 19:59, reprioritized the solo sequence. First replication of #2, before changes, found time out of sugar at Oak on four of the five Rose departures. All five daughters still had zero new rooms at the end of the visit.

## Two workers at the beetle · automated desktop and simulation

Worker 01 kept the peach run while 02 scouted. With 03 free to help at +364 s, the first lift split the load and fed 04 at +372.3 s. Continuing to scout took until +394.4 s but found the plum, leaving 16 sugar versus 13. The lift now asks for an available helper. Check whether a new player recognizes the opportunity cost. Chromium in the 3D field passed steering, camera turn, pickup, detour, delivery and exit. Distinct prey cost 25.15 vs 22.95 ms across 24 paired samples. No new human sessions.

## Desktop steering and Survey · issue #3

Held D at the pantry with no dig or sugar expense. E followed by held D brought the worker safely outside and steered east. K starts an excavation. V fit the yard's four corners around the desktop HUD and both V and F restored the prior zoom. Measured follow jitter 0.16 px/frame at 60 Hz and zero survey drift. Verified in Chromium with yard-keys, steering, navigation and desktop-motion. Automated only.

## Issue #2 · unattended colonies, 15 December

Automated runs on identical opening orders. Auto stayed on for 30 minutes after mature(seed). The reserve now scales to 270 seconds of normal upkeep once a colony can support a flight. An explicit 12 or 32 overrides it. Spare generalists search one leg at a time or guard a loaded worker briefly. The first nest still needs a player decision to dig. New daughters can open their first room when the nursery fills unless the player opts out. No prior save inherits the order.

| Seed | Former idle | Idle now | Lowest sugar | New fruit sightings | Deaths | Lowest Oak sugar after flight |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 66% | 16% | 21 | 14 | 0 | 16 |
| 7 | 58% | 25% | 25 | 13 | 0 | 22 |
| 17 | 73% | 27% | 25 | 13 | 0 | 7 |
| 73 | 67% | 15% | 22 | 14 | 0 | 13 |
| 101 | 73% | 22% | 23 | 14 | 0 | 16 |

Idle is sampled each second while sugar remains available in the yard. A sighting requires a worker finding an unseen source or returning to spot a fresh windfall at a depleted patch. Zero empty ticks in either trial. The flight runs last 16 minutes from launch and switch to Rose Garden at landing. Each daughter opened one chamber without an order. Automated Chromium at 4× spent 15 minutes at Rose after visiting. At minute seven it had a chamber. It ended with 7 workers, 22 sugar and 43 deliveries. Oak kept 10 workers and ended with 29 sugar. No starvation. A trial with no temporary escorts lost a worker on 17.

### Retuned checks

- History used to assume this 1,650-second summer run fell below 90 seconds of food. It now checks for a reserve above that boundary, then tests the same low-food warning and retained medal with one sugar.
- Contact uses Crossing 77 instead of 69 to exercise the unseen peach, immediate return and failed 16-second delay. In 69 the peach is already visible and delaying 16 seconds succeeds. The pre-offer browser snapshot is half a second before the sighting so the scout assignment at 540 seconds has already happened. Crossing 69 now demonstrates the cost of a successful detour previously checked on Oak 1234. The full 90-second comparison captures the report when it appears instead of assuming it is still visible at 45 seconds.
- In the two guard tests and the east-gate drill, the returning leader and spare carriers prepare at home. Unassigned scouts otherwise intercepted Red before the rally or posted guards could intervene. The drill still requires 38 seconds for the shaft, three seconds for deployment and exactly 12 saved. It now compares the identities of the four responders. The single-gate raid still takes eight unopposed.
- Migration sets the same two-defense, three-sugar Red Garden for both branches because natural expansion can fail. Both must now raid and refound it. At +80 two workers were still away, silently preventing one flight. +101 allows the full round trip. Three migrants reached Creek in 300 seconds versus 655 unaided at the cost of lower raid power.
- The wood-ant crop replay leaves at age 749 instead of 750. At 750 the flight tied Red, who left first. The player still chooses at age 750. The feeding and reserve comparisons are unchanged.

Verification on the isolated candidate included 804 Node checks, both extracted packages, offline browser restore, season, tradeoff and 108 policy runs. The policy suite held summer and survived in 107 of 108. Lean Rapid on seed 42 was lost. The first browser campaign attempt exceeded its 6-second click allowance on Visit home during concurrent tests. Increasing only the click and game-state wait ceilings to 30 and 150 seconds let the same checks finish through rain, raid, rescue and reload. The separate 15-minute visit used ordinary control inputs.

## Progressive controls, Orders and the summer gate · #7, #15, #6 phase one

Verified on Chromium with the packaged desktop build and local server. Fresh HUD 16 visible buttons, six Esc actions, neither an Atlas button nor a multiplayer invitation. At the sixth worker, a single Atlas notice opened the map with home and two neighbors. Reload did not repeat the notice. The new nest goal stays visible underground. Show everything expanded the solo tools without opening the frontier. The first worker's optional teaching order moved to Brood so the choice is available before her sister emerges.

At 1280 × 720 with ten workers the first three food rows were fully visible. Held Send me repeated a route, changed recruitment under Standing orders, checked the alarm and idle worker cost before Send colony. The summer gate passed the fresh and earned-save tests, including an explicit connection prompt. Two separate profiles resumed after a server restart and recovered from a siege. A local test cannot establish an audience or public capacity. Keyboard shortcuts and emergency aid in the restricted Atlas need the next pass.

## Following a queen · #4

Automated Chromium at 1366×768. Oak paid ten sugar and two protein. The queen reached Rose at 1673, the first worker emerged at 1685. Reopened the same emergence save and chose two paths. Honeydew took 27 seconds and peach 15 seconds. Both taught a source and left seven sugar. With the aphid route, a protein delivery, larval meal and a chamber, the queen laid three eggs at age 140. The 35-second clip uses the real controls and a labeled time skip. Delegation and losing the race have separate regression tests. See research/biology-founding.md for species qualifications.

With the new Red launch costs the Creek was still wild at the kitchen attack in tests/crop-run.js. Removed the unnecessary raid, asserted the open site and restored the departure at 750s. Regenerated the crop save from played commands. The first Full crops feeding shifted from 63s to 62s. The alternative remained 93s. At 150 seconds the respective reserves were 76 and 130. Both paths replayed in Chromium without changing the private campaign.

### #5 · Red provisions its flights

The original policy benchmark advanced only the yard. The separate pressure table in `node tests/policies.js` now advances a genuine campaign under the same Auto opening and records Red’s first settlement against a player who never contests the Atlas. `python3 tests/red-flight.py /tmp/red-flight.png` clicks the exposed protein cache in a packaged desktop browser build. This is a visible game abstraction for disrupted provisioning, not a claim that real ant queens pack parcels.

Retunes with the 270-second reserve from six adults and scouting when known fruit falls to eight loads per worker:

- `tests/border.test.js`, seed 12. The former fixed assignment at second 501 assumed Plum #18 had been found. The earlier reserve trial with scouting from four workers pushed discovery to 528 s and the permit to 578 s. The test now waits up to 80 seconds for actual discovery. Starting the reserve at six workers preserves the original 501 s assignment and 548 s permit. Both had five workers, both pay ten sugar and two protein, both retain the 26-second player shortcut. The Red report test previously sent a queen instantly after four residents and three marks. It now checks six residents plus prior nest discovery or Atlas unlock. A returned mark can begin preparations but never pays for a flight.
- `tests/red-strategy.test.js` previously charged three sugar at home and five at an outpost without a protein or readiness check. Both now require six residents, ten sugar and two protein, with 145 seconds between queens. A faster rematch keeps its two-sugar surcharge plus two left behind, raising the outpost threshold from nine to fourteen. A partial regional raid now prevents takeoff for the existing 120-second disruption.
- `tests/red-flight.test.js` plays and saves seed 42 under worker orders. At second 1123 the cache appeared at the known entrance. With no response Red settled Rose Garden 91 seconds later. Moving an empty worker onto the cache took one real protein at second 1138 and delayed settlement to +179 seconds. Guards may repel a raider. Only an empty worker under direct control takes the parcel. The 40-second countdown is the earliest launch, subject to the nest still being able to pay.

#### Red’s first settlement against a passive player

The campaign pressure table in `node tests/policies.js` uses the Auto opening in Oak Hollow. Workers gather food and the player commissions chambers, with no Atlas contest or cache raid. Red settled one site in all six campaigns before minute 21. These are times of first settlement, rounded to the nearest simulated second.

| Seed | Site | Time |
| ---: | --- | ---: |
| 42 | Rose Garden | 20:13 |
| 73 | Rose Garden | 19:30 |
| 1234 | Rose Garden | 19:43 |
| 12 | Pantry Lane | 11:34 |
| 20 | Rose Garden | 20:14 |
| 77 | Rose Garden | 19:30 |

The separate seed 42 cache comparison uses the opening in `tests/border-run.js`, which includes a dedicated scout. Its results describe that paired decision. Neither replay shows how often a human would catch the warning.

### #14 · One order at six adults

Run `node tests/policies.js --standing --details` for three matched branches from the Auto opening. These are isolated yards over 30 simulated minutes with seeds 42, 73, 1234, 12, 20 and 77. Each fork begins at the first whole second with six workers and a known sweet source with food remaining. Auto receives no new foraging order. Focus sends free carriers to the nearest known fruit once and naturally ends on depletion. Fixed 32 sets a sugar target once. Every branch keeps the same room-building policy.

Survival and heat wins count colonies. Loads count all deposits including the common opening. Sugar values show average inventory three minutes after the order and at minute 30. Losses count individual workers across the six seeds. Empty measures average seconds sampled without sugar after the decision.

| Yard | Order | Survived | Held heat | Loads | Sugar +3 min | Sugar end | Workers lost | Empty |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Oak | Auto | 6 | 6 | 107.5 | 24.0 | 24.5 | 0 | 0.0 |
| Oak | Focus | 6 | 6 | 108.0 | 28.7 | 26.0 | 1 | 0.0 |
| Oak | Fixed 32 | 6 | 6 | 106.3 | 28.7 | 22.2 | 0 | 0.0 |
| Lean | Auto | 6 | 6 | 101.8 | 22.0 | 19.5 | 3 | 0.0 |
| Lean | Focus | 6 | 6 | 100.7 | 25.3 | 17.2 | 2 | 0.0 |
| Lean | Fixed 32 | 6 | 6 | 100.2 | 23.7 | 16.8 | 3 | 0.0 |
| Crossing | Auto | 6 | 6 | 98.7 | 22.3 | 7.5 | 2 | 0.0 |
| Crossing | Focus | 6 | 6 | 99.3 | 25.0 | 8.8 | 1 | 1.8 |
| Crossing | Fixed 32 | 6 | 6 | 99.5 | 28.3 | 9.2 | 1 | 0.3 |

Auto returned at least 91.6% of the most deliveries in each matched trio. The largest gap was Crossing 12. Crossing 42 exposes the timing tradeoff. With three minutes of orders, Fixed 32 had 29 sugar, Focus 27 and Auto 23. At minute 30 the stores had reversed to 0, 6 and 12. On Crossing 12 the same orders ended at 16, 24 and 6. All six colonies survived. The adaptive target rises from 22 sugar at six workers to 36 at ten. Fixed 32 can build an early buffer but falls behind later. A Focus can send free carriers through an alarm and leaves fewer generalists for scouting and escorts. Assigned Scouts and Guards still do their jobs.

This comparison measures one decision each, without queen launches, regional raids or reassigning Focus to each new patch. It does not compare expert intervention or establish a win probability.

### 2026-12-15 · Three plums before the raid

This turning point is an archived position earned at commit `668b7a87a601c5685ddb6839bc06586182af5bc2` on 2026-12-15. The original simulation sent a new Oak worker to Auto and dug two chambers through ordinary orders. At 25 minutes, ten workers had seven sugar and 36 seconds to a raid. Today the same opening has 27 sugar at that instant. Preserve the original decision by replaying the archived position under the current rules. The compressed save remains unchanged.

`node tests/heat-story.js` verifies the SHA-256 of the decoded save and checks the setup, then plays all five responses. Auto used to fall below three sugar at +77s. It now holds with a minimum of six and finishes the two-minute replay with 23. Focus on the nearby plum also holds with 23. Go to the distant peach holds with 19. Focusing everyone available on that peach still loses six sugar to Red at +36s. A guard post still costs enough to fail at +2s. Continuing the simulation past the outcome for three minutes total gives 23 deliveries and 29 sugar on Auto against 31 and 39 on peach Focus. The extra fruit arrived too late to protect the pantry.

For historical regeneration, from a checkout with dependencies installed, run the original controller in an isolated copy. This reproduced the decoded save byte for byte.

```sh
tmp=$(mktemp -d)
git archive 668b7a87a601c5685ddb6839bc06586182af5bc2 src server tests/heat-story.js package.json | tar -x -C "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
(cd "$tmp" && node tests/heat-story.js --save earned.json)
gzip -dc src/turns/heat.json.gz | cmp - "$tmp/earned.json"
```

In a separate Oak 42 campaign replay (`tests/fork-run.js`), the old generalist flight runs with Near and Far first meals spent 81 and 33 seconds empty and both missed heat. They now spend 22 and 8 seconds empty and both hold. Fixed 32 from second 180 still prevents all empty seconds in these two runs. It finishes at 14 and 5 sugar against 1 and 7 for Auto. The earlier reserve can buy a safer launch without guaranteeing higher stores at minute 30.

### Checkpoint 43 · desktop saves, earned controls and room risk (automated)

- 825 Node tests. Replayed fresh, established, two-nest and incubating saves. Ran both packaged launch checks, the offline subdirectory/reload check, and Chromium save/recovery, shortcut, unlock ladder, orders and repeat tests. Verified first delivery through Brood, Follow, remote Release and two loads at 1024×720 and 1440×900. Tests that previously invoked hidden keys now earn tools or use the explicit veteran option. Direct rescue still works before the first new chamber.
- With two guard posts and zero sugar at Garden, Oak could send six of its 24, arriving 25 seconds later. A local sister still has to be available. For a costly early room on Lean 42 the preview showed about 85 seconds of fuel remaining. That is a forecast at current consumption, with no guaranteed next delivery.
- Save v2 keeps the existing browser key, accepts earlier unversioned data, and offers recovery of the original bytes if validation fails. A seven-site serialization sample took 3.494 ms median and 4.898 ms p95 on this host. Storage restrictions and corrupted nested state get a separate follow-up.

### Checkpoint 44 · simulation parity (automated)

Compared full seeded states and drawing commands in six habitats at baseline and after each of eight extraction steps. All nine snapshots matched. Replayed the hopper fixture and checked the headless dependency boundary. All 828 Node tests passed. Packaged launch, frontier restart and solo offline restoration passed. In Chromium the hopper trip succeeded at 1536 and 1280 width. The litter trip pulled the vent, taught the path with Shift and banked protein at 1280.

### Checkpoint 45 · teach the way home, playtest dry run and storage faults

- **Simulation and Chromium.** On Crossing 69, bent Worker 01’s loaded return out of Red’s path. At 5:01 Orders offered the delivered detour (49s versus 47s direct). Canceled it, reopened, marked the route and restored it after reload. With immediate dispatch Worker 02 delivered two loads versus one in 105s. Waiting three simulation seconds before dispatch flipped the first trip. Only the original trail delivered within 49s. The offered path is temporary, so a failed trip or stale draft cannot change an order.
- **Scripted dry run only.** Opt-in recording at Oak logged the first delivery at 0:18, dig at 0:24, departure from the line at 1:04, Worker 02 foraging at 3:00, Follow or Inspect at 3:04 and a restart at 0:54 wall time. Tested independent profiles, export and erasure. The event timeline cannot establish intention. The five human rows remain blank.
- **Headless.** Reproduce 18 openings with `node tests/policies.js --space`. Lean 42 failed at a three-room rush after 180 seconds without sugar. Waiting for full rooms survived with 13 workers, 20 sugar and one worker lost. Stopping at two early rooms left 10 workers and 43 sugar with no losses. Oak and Crossing survived all six policies each. These are seed-specific outcomes.
- 835 Node tests passed, both ZIP checks and the offline reopen passed. Corrupt nested campaign state and denied storage were tested separately. A second review found another issue with archive swaps near the storage limit. Hold the participant build until the fix lands.

### Checkpoint 46 · site replay and desktop route checks

Replayed Lake Natoma, Park, Sunrise, shoreline, mesquite, windfalls and web crossings through the registry. The stored digests compare whole states against direct dispatch, including restored trips. The desktop test taught the 49-second detour again after moving Park's route comparison. At Sunrise the sheltered path saved a load on seed 68 and cost time on 127. At the shore a guard repelled one aphid predator. This scripted check uses Show everything for an early Trail memories visit. 841 Node tests, both packages and offline reload passed. Consolidate the download with the archive fix.

### Checkpoint 47 · automated desktop review and first-trip recovery

- An anonymous scripted desktop session caught two conflicting requests at 1:22. Brood chooses a first destination, while Orders edits a route. We now confirm the destination and suggest an optional scouting trip. Both an explicit fruit and Let her choose passed. The campaign browser test left Oak at 27:18, reached Garden at 27:53 and recovered at 35:10 after a convoy, raid and rain.
- Filled Chromium storage to within 100 characters of quota. When a switch failed, both the 6,823-character active record and 36,178-character archive were unchanged. After freeing space the same archived run resumed at 27:18. A separate stale-tab problem needs its own test.
- 844 Node tests, both package checks and offline reload passed. The first frontier package check mistook a pending join response for an order. The revised test waits for join and each order separately, and passed with two qualifying profiles and a cold restart. Four independent desktop cases (assignment, detour, archive, Orders) passed simultaneously. All ten smoke cases passed with two workers. The longer suite on an earlier snapshot identified failures involving an unearned second-profile Atlas and matching one guard against eleven. Follow-up checks are still running. No hosted CI run has been verified.
- The site registry now covers border cargo and kitchen invitations. A visual mechanic needs a registration on each side to keep drawing out of headless tests. The one-line extension target in #8 remains open.

### Checkpoint 48 · carrying together, a search tendency and losing the race (automated)

**Cut two or pull three.** Run `node tests/portion-choice.js`. Oak 42, two different earned moments in the opening, then a paired comparison at each. Counts are larvae at dispatch and time is seconds since the order.

| Dispatch | Hungry | Method | First two meals | Third meal | Worker 05 |
| --- | ---: | --- | --- | ---: | ---: |
| 3:00 | 2 | Cut | 25.8, 27.2 | 88.9 | 328.8 |
| 3:00 | 2 | Pull | 34.3, 40.3 | 102.1 | 342.1 |
| 4:30 | 3 | Cut | 25.8, 27.2 | 56.8 | 296.7 |
| 4:30 | 3 | Pull | 34.2, 40.1 | 40.2 | 280.2 |

The two start times also differ in available sugar and egg timing. At 1280×720 two free sisters could recall, change jobs, carry the same rigid piece through a reload, let go via the 3D view, dock and Orders, and retrieve exactly three portions. An independent fresh player simulation found a gap when one worker was already waiting for the other at the beetle. Address that next.

**Flight.** With an earned Oak 42 queen, keeping ordinary size odds and investing two protein in a search tendency got Pantry Lane its first protein at 91.9s versus 300.7s for the free choice. At ten minutes Fan out had five workers and two patches versus four workers and five patches for Roam. Rose had eight loads versus ten after five minutes. Same initial family and habitat draws. This models a tendency. The new workers still have to find local food.

**Recovery.** Lost a race to Red at Rose. After reload, View and the Atlas led to the occupied site. Contest spent exactly five sugar. Saving in a second tab prevented a stale tab from replacing newer bytes in the tested sequence. Simultaneous writes are still a risk. Also checked that restarting into a locked yard stops frontier polling.

855 Node checks passed. Both extracted packages and offline restore passed. All six integrated Chromium cases passed (save, beetle, lost flight, scouting, Earth, frontier alerts). The Earth test now explicitly opens advanced tools in the second independent profile. Save v3 includes in-flight loads and investment choices. The frozen five-player kit remains at its pinned v2 URL.

### 21:14 UTC · Can the last worker outlive a protein shortage?

Agent and scripted desktop observations. On the earned seed 17 fixed-reserve Pledge run in research/empire.md, Mojave had hungry larvae and zero protein at campaign second 18,934. Starting from the same save with Coast active, run the three arms of `node tests/protein-cover.js <save> 19024 25999`. The ninety-second warning is a chance to intervene.

- No intervention lost Mojave by 25,430 to old age with 33 sugar and six hungry larvae. Delegation cannot manufacture local prey.
- One order to Willow Creek (six protein down to three, 25 seconds in transit) barely held. At 25,431 only one worker remained. A Moth found at 25,317 had already fed another larva and the replacement emerged at 25,585. Two survived to 25,999.
- Repeated aid sent at 19,024 and 22,397 only. By 25,950 six workers were alive with 28 sugar and one larva. Repeat needs explicit consent, a donor with six, and an open route. Old saves keep one-time orders. No evidence yet that the donor can afford this indefinitely.
- If the player waits until 25,300, the last worker has 126–202 seconds left and rearing a new adult takes at least 271 seconds. In the desktop replay, dig a chamber, reopen Alerts, move Worker 36 and arrange protein from Willow Creek. The new worker arrived while the elder was alive. The feeding alone would have been too late.

A second test challenged marker value. From the same Pledge run at 6,890, watch the next 630 seconds after the wash. With zero markers, four trips, 108 seconds empty and 171 below four sugar both before and after. With one, the new vacancy check increased trips from four to five and reduced empty time from 74 to 50 seconds. With two, trips rose from five to six and empty time fell from 12 to zero. Both workers left at 6,919. Follow the chosen marker to see whether its remaining life covers the trip. A recalled marker stays recalled.

In Oak at second 182, Worker 01 at the beetle and 02 approaching used to be unable to pull. Order the joint haul there and three portions reach storage by 210. Separate cuts yield two by 199. The early Pacific link also opened the watch 202 seconds after winning with 16 sugar and three protein at Creek, versus 433 on the slower route. Biology notes cover how search tendency and transport simplify the evidence.

Desktop regression changes preserve outcomes. Groups, Intercept, Mission tree and Living road now use the visible controls after the unlock changes. Frontier field distinguishes worker 1 from 11. Beetle client initially failed by requiring v3 after migration. It now checks the current schema while still loading the original v2 fixture.

### 21:27 UTC · Who is doing the work?

Opening and Orders (#2, #7, #14, #15). Scripted desktop trials and matched simulations, no human scores.

- A fresh Worker 01 can trace Red while no other scout is available. Following at second 37 survived a reload and returned with Moth at 68 with manual control intact. A delayed trace could run into Red or find empty prey. A depleted patch now says it is empty. The Sunrise board fingerprint changed only in one worker’s find count (four to three) and the Moth report at 102.6. The saved crossing still delivered one load.
- Brood now explains what happens if the emerging worker takes a trip. Without stored protein, a Moth order fed the next larva at 211 instead of Peach at 229. With a spare Moth, leaving her free to nurse won at 191 versus Peach at 206 and Moth at 211. In Lean, sending for Moth fed earlier but left the sugar bin empty for 31 seconds. The first-minute Orders panel keeps the planning choice in Brood. Queue colony tells the player the colony waits for emergence. On a ten-worker save three full rows fit at 1280 × 720.
- At 09:44 on Oak 42, four of five workers were idle with 10 sugar and six protein. The status had claimed supplies inbound while Worker 01 was still heading to Plum. The list and inspector now report the actual trip. By minute 30, leaving the workers alone except for the next room had delivered 99 loads with ten adults and four sugar. Sending everyone to Plum delivered 96 and lost one adult. A single two-minute scout shift delivered 105 with ten adults and 24 sugar. This is a reason to keep spare labor available. It is one comparison and does not prove idle workers always choose well.

Race for Pantry Lane (#4, #5). Replay red-plum-race.test.js seeds 90477 and 15. Before the fix, a regular launch one second before Red made a faster rival abandon the race. Now a nine-second lead ties and first launch wins. Eight seconds loses. With one second to spare a regular launch loses, and the shortcut wins. On the same 1280 × 720 desktop checkpoint the slower arrival found two defenders at Red territory, with Contest available. The shortcut found one worker at our new nest, with Visit available. A lost 10 sugar and two protein remain spent. The loss branch contested and resettled at +145s. Only a visible Red cache reveals the risk.

Wood ant regression. The regular founding comparison had dropped its 3/4 occupancy label. It now shows both 3/4 and 4/4. A manual room opt-out, a default daughter and a planned chamber now have three separate tests. Two founding brood emerged but no eggs were laid with opt-out. The default opened its first chamber and laid at 351. The planned room opened at 38 with the first egg at 100. Additional client corrections use earned access to Projection, a real Red encounter at Rose, the worker list for invitations, and a free satellite courier at 787 rather than 780 when four workers carried sugar. The solo heavy-prey case checks Backtrack while no sister is available to call.

The old replay of one big piece began within 29 pixels of the nest and showed a single carrier. The new Atlas selection shows both workers and their shared path, broken at lost grips. Cut at gate and an actual delivery are separate. In the desktop trial three drops and recoveries consumed only the original three portions. A v4 save already in motion cannot reconstruct the unobserved first leg. It begins at the loaded position. Recovery can call back workers already heading for the same beetle.

Performance. In the seven-nest first-route benchmark, deferring visibility checks reduced median CPU for seven blocked paths from 19.7 to 1.2 ms. The 180-second replay matched state at each 30-second checkpoint and did not show a sustained speedup. Separate movement and route-recorder changes matched state across 1,200 seconds each on Rose and Mojave. CPU was 8,019 to 7,219 ms and 8,755 to 8,655 ms. An interactive 60-second test went from 2,160 to 2,301 ms on the shared host. No general frame-rate claim.

### An autonomous branch after 200 simulated hours

Historical source 025ea35, seed 42. Use the three-nest setup from research/branch-race.md with tests/kin-horizon.js, 200 hours, release. The initial active site was Pantry Lane at tick 92,640. Rose Garden was independent. The simulation resumed from saved checkpoints after interruptions. Creek became kin at +97s, Sierra at +1,044, Mojave at +5,035 and the coast at +6,282. All seven were held at the end, with 65 workers. Counting the final sites hides nine losses and refoundings at Mojave. Sierra held 1,293 protein. The later passive salvage cap means this is historical evidence only. None of this measures human engagement.

### Web build and away orders

15 December 2026, 23:15–23:24 UTC. Development resumed at `3e2dff8`. The owner chose a desktop browser build and PolyForm Noncommercial 1.0.0 for original work. Retire the tracked ZIP without rewriting history. The frozen kit in #12 still identifies the old build. Keep any future human playtest cohort on one revision. No human sessions inferred.

- On a clean export of the staged web changes, `npm ci` and `npm run test:browser -- web launcher frontier-restart --jobs 2` passed all three cases. Site version `2bb825592dcecf274e17`. The new solo build supports a subpath and cached reload after a meal. A restored summer winner can open Missions and Atlas without seeing a flight into an unavailable server. Two separate synthetic profiles qualified locally and reconnected with their own names after SQLite restart. The optional Python launcher served the same build on a free port.
- Baseline at e828152 passed 895 Node tests, `npm run season`, `node tests/policies.js`, `node tests/tradeoff.js` and `node tests/heat-story.js`. In Three plums before the raid, a guard post left two sugar at +2 seconds. Sending free workers to the peach left the nest exposed and Red took all six at +36. Auto held with 23 after cooling. The status note “After the last plum” described a proposed experiment. The available story is “Three plums before the raid”.
- A separate review exposed an order lost on switching nests. From two-nests.json click the NW savory scent outside Pantry Lane. Staying brought a moth home by second 40. Visiting Oak and returning while still paused sent her back to nurse first. The later Auto pickup could obscure the missed order. Recheck with the precise same save in three profiles and test overwrites, retreat and cold reload.

### A reason to leave a shared patch early

23:24–23:27 UTC. Ran the staged browser game with `npm run test:browser -- frontier-wait frontier-restart --jobs 1`. Both passed. In paired synthetic Chromium profiles a taught watch earned eight stock from two figs after a server restart. A rival instead took the exposed nest with one guard remaining. Following Guard recalled the worker in time to hold it with zero to spare. A feint let the rival take the second fig. See [the four branches](research/frontier-watch.md) including the previous failure to repeat the player's timing. These are local synthetic clients using a controlled clock. They say nothing about actual player interest, live latency or capacity.

Verified and closed #2 after all five unattended-seed tests, the 15-minute parent and daughter check and the policy runs passed. A player can still assign away every forager at Rose. Tested the new launcher and closed #11 after the browser and license change. Last GitHub issue sweep 23:24 UTC.

### Taking a trip off camera

15 December 2026, 23:27–23:52 UTC. Verified the new shared harvest commit `4bdaa37` remotely and in CI. A second profile now sees a worker waiting for the fig only while it has sight. For the integrated candidate `7e077fc4e739f395010f` on top of that commit, exported the Git index, built the game and ran `npm test` (935 passed) and `npm run test:browser -- away-scent red-silk canopy grain-window desktop-orders rose-orders client frontier-wait --jobs 1` (8 passed). Synthetic inputs only. Four strategies worth disputing in play follow.

- **Leave a sister to finish.** At Pantry Lane, Worker 01 followed the same savory scent and stored one protein between 31.2 and 31.8 seconds whether the player stayed, returned immediately, or stayed at Oak. Previously both visits discarded the trip. The first repair lost queued jobs or left the next worker stranded. The [review](research/integrated-review.md) describes the failures, a v5 save, a reload offline with Feed and Dig still queued, and open objections. `tests/chamber-order.test.js` caught another regression on switching the selected sister. Preserve the trip while clearing that manually queued job on a switch.
- **Choose a road.** In a [Fair Oaks clearing](research/canopy.md), release a Repeat carrier after a shaded return. With cloud cover the next trip took 19.2 seconds on Auto, 26.8 renewing the rim in the browser. Direct exposure reversed that advantage in sunlight. The planted ground and local slope remain inferred.
- **Choose a shift.** The [harvester run](research/grain-window.md) compares families on the same garden crop. Six trips in each fork at garden age 270 yielded six extra seeds for Sun and none for Canopy. At 610 the counts reversed. The intermediate Valley family kept two options open. Modeling heat as a daily curve simplifies actual circadian biology.
- **Divide scarce work.** At Rose, releasing a tender saved a trip but cost another aphid. A single personal trip kept the tender and delivered a load. [Reserve choices](research/reserve-choices.md) revisits #14 and the [single-order table](#14--one-order-at-six-adults). Repeated orders after the sixth worker still beat Auto on sugar across all 18 isolated openings. Do not infer balance. In the [silk comparison](research/red-silk.md), observing a snag let a worker exploit the reset. A new counterexample on seed 2 showed that learning a food's location could cause a web to form on Red's route. Remove that dependency and repeat.

The baseline suite at e828152 is still running. Earlier browser failures include an interception that ended before the test clicked Retreat and timeouts during a pledge and local raid replay. A private candidate kept the interceptor at normal speed and verified manual withdrawal. The full suite needs a new run at the integrated revision. Issue checks at 23:29, 23:40 and 23:51 found no new tickets.

### A normal-speed half hour

15 December 2026, about 23:17–23:54 UTC. Baseline web client `e828152`, HTML SHA-256 `69e0dc483d8b52816e32b7c40ca90b6dccd4085ab2812e6272c024269ed27051`. Ran `python3 tests/playthrough.py --speed 1 --screenshots /tmp/aoe/opening` at 1440×900. A fresh Oak campaign on seed 42 used Show everything, ordinary mouse and keyboard actions, two personal loads, two chambers, Auto, one scout assignment from 09:00 to 15:42 and fruit orders above minute 16. This script checks the pantry every 30 game seconds during its final phase. It cannot tell us what someone would enjoy or understand at this pace.

| Event | Simulated time | Observation |
| --- | ---: | --- |
| First sugar | 00:16.6 | Six stored after unloading. |
| Dig and first feeding | 01:14.8 and 01:23.8 | One chamber. Worker upkeep followed very close to the dig. |
| Worker 02 and paired lift | 03:00 and 03:59.7 | A real second worker helped move a beetle. |
| Red entrance and eight adults | 11:29.4 and 13:25 | Red identified. Ten adults by 18:01. |
| Summer held | 26:57.1 | The next heat had a countdown. |
| Journal | 30:00.3 | Ten workers, 14 sugar, two chambers, 107 deliveries, eight feeds and zero workers lost. |

Wall time was 2,256.4 seconds including controls, screenshots, panels and CPU contention. The last 120 game seconds had **no new deliveries** while sugar fell from 38 to 14. The colony lived, but a falling reserve after the first victory is a reason to revisit the yard. Replay with a saved continuation and keep the camera away through the next food shortage. This run didn't save its final state.

### Spoken feedback

At 23:43 UTC the owner requested play with spoken feedback. Supplied a desktop solo HTML file, then a build with an opt-in microphone. An owner-only preview process is available on 3000 while this workspace runs. The environment exposed SSH only at the last check. No public deployment. The managed browser rejected file navigation. Tested the downloadable HTML over a local HTTP origin.

First candidate `87a192b2b77e1c46e9be` recorded a synthetic microphone and the game in Chromium. A 261,046-byte download contained Opus and 1280×720 VP8. Decoded video showed the opening, minimap, pointer and subsequent menu. The first proof missed the minimap until the secondary canvases were copied. Playback, audio alone, keyboard stop, local reload and deleting both clips passed. The tests never used a physical microphone. No real recordings received. A second reviewer found that Escape closed the shared world under the recorder and that scrolling could hide Stop. The repair intercepts Escape only inside the recorder and pins the recording header. Keep speaker-specific permission, voice intelligibility on real hardware and non-Chromium compatibility open.

16 December, 00:03 UTC. Revised offline build `17e1de058c4a163cd12b` passed `npm run test:browser -- narration playtest ui-ladder --jobs 1` from a clean index export. The separate Chromium permissions exercise covers a blocked microphone, cancelled prompt, device loss, unavailable storage, an interrupted writer, and the Stop button during shared play. All audio in this work is synthetic. The app makes no upload. Share a downloaded clip deliberately if you want somebody else to see and hear it.

On the 15 December baseline, 895 Node cases and 83/87 desktop cases passed. In addition to the earlier order timing and pledge failures, the second Rose detour opened a fresh game instead of the 1,351s save. Rejoining the shared game took longer than the client allowed. These are open regressions pending a new run. No inference about human retention follows from these scripted runs.

### A path through the blockade

16 December 2026, 00:04–00:21 UTC. The prior client lost the second 72-hour reconnect during the standard suite and reproduced it in a separate three-case series. The first request expired while the server was still computing. [Returning to a crowded frontier](research/frontier-capacity.md) records the limits. Replaying a simulated full day on a busy host took all 1,024 paired reads past eight wall seconds. Each finished inside 30s. Synchronous simulation still blocks other players. Twelve paired replays reproduced the server state, all regional views and restored receipts. The direct replay CPU results were mixed. This is a local capacity measurement with synthetic clients.

Twenty server checks passed. On the first clean candidate the two parties reached opposite outcomes after 72 simulated hours. Ordinary relief lost Mekong Harbor and advance relief kept it. A delayed join displayed a warning with no duplicate request. The [crossing](research/frontier-entry.md) qualified two clients through workers taking different sides. The six-turn alternative is still open and can be scripted. The 00:13:52–00:14:48 Cloud reconnection stopped the first subsequent blockade replay and the combined Node run after 861 output lines. Saves and files survived. The private solo site restarted on 3000. The owner-enabled HTTP preview was available at 00:14:52. No public service was launched.

Rebuilt as `52c615269f5586e2ce84`. `npm run test:browser -- navigation frontier-blockade narration narration-access --jobs 1` passed 4/4. Two clients in [the Rose gate experiment](research/frontier-blockade.md) saw Root blocked. Keeping it lost the nest, keeping Moss lost to a later claim, and switching twice held with 21 stock after restart. A separate evidence capture preserves 35 sanitized commands and seven outcomes. Frame capture was sparse on this host. No recording in Git. The intervention still uses a bounded crossing and instant relief.

GitHub Actions 49679767469 failed its desktop step on a140804. The log and artifact hosts returned 403. A local replay reproduced an inspector test expecting the final role on Shift+Tab, where the new Feedback button was now focused. Closing Feedback could then lose keyboard focus. Its return now keeps the focus inside the current menu. The new test checks the exact new Tab order, opens Feedback by keyboard and verifies both layers close independently. Recheck CI on the next push.

### First account from the owner

At 00:19–00:21 UTC the owner reported mistaking the overlapping selection and unloading rings for a stuck worker, wanting an ordinary moth click to keep harvesting, and disliking the 30-second wait for one chamber. These are direct observations of friction during play. They do not establish fun or retention.

16 December, 00:24–00:44 UTC. At 1× in a real Chromium client, Shift-click the first peach and press K while unloading. The pantry advanced from “Unloading sugar · 3s” through 2s and 1s, showing the worker’s progress below the count. Digging began at 22.67s and ended at 27.67s. One sugar paid for three spaces. Progress survives a partial dig. A second chamber or daughter’s chamber still takes 30 seconds. Older first digs keep their finished fraction. These are pacing decisions, not biological durations.

After building, run `python3 tests/unloading.py` and `python3 tests/moth-loop.py`. On build `03b9b4618c94004ccdd7`, V exposed an unfamiliar savory scent northwest of home. A single normal click followed by 4× delivered one protein each at 28.5, 50.7 and 73.37 game seconds. The patch had two, one and zero loads left. Worker 01 resumed colony duties without a second order. A first attempt at reading counters after a screenshot missed the second pickup. Sampling every rendered frame caught all three deposits. The controls retained the single-trip option, a shipment already on its way home and the option to take over.

The targeted Node runs passed all 65 checks plus two later timer and pantry checks. The repeat cases include an unseen scent, rescue when a sister empties the patch, alarm, queued feeding, redirect, reload, lone beetle and worker death. Across desktop clients the first parallel attempt passed 13 of 15. Navigation missed the marked bend at 4×. A second test timed out at page load and then during three commands issued in the short exit walk. Both passed on replay, watching the marked bend at normal speed and pausing the exit while sending conflicting keys. The worker still had to emerge, accept D steering and respond to a remote dig. The repeat controls passed in the regular and 3D views.

The clearest counterexample to repeating every route was in Fair Oaks Park. From the same post-delivery save, the free carrier reached her next deposit after 19.5 game seconds in cloud cover. Keeping her on the rim took 26.8. Test whether players notice the opportunity to release her, or interrupt a repeating moth run to nurse the brood.

**Normal speed replay.** In the same private build the first worker delivered her three moth loads after 23.17, 45.80 and 68.43 game seconds at 1×. “Patch empty” ended the order at 68.47. At 00:49 UTC GitHub Actions run 49686339480 failed in the Node step on `e38f732`. The log host returned 403. Locally, `node --test --test-concurrency=2 tests/*.test.js` reproduced a stale handoff expectation. Worker 01 dug from 188.8 to 193.8 while 02 carried protein from 187.23 through 201.07. The previous check required a dig still in progress after 02 unloaded. The repair checks both the overlap and the completed chamber. All 19 focused Node cases passed. In Chromium the first handoff capture also missed the short window. From a pause on emergence, `python3 tests/handoff.py` verified both workers, the pantry, switching sisters and dismissal across reload.

### When to abandon a load

16 December, 00:46–00:56 UTC. From a clean candidate, `node --test --test-concurrency=1 tests/server*.test.js` passed 151/151 including v4 migration. `python3 tests/frontier-carrier.py` ran three separate Chromium profiles against the local server with a stepped clock. Root outbound beat the approaching scout by one second. Staying on Root lost the worker. Changing the trip home to Moss delivered the recruits at second 89 and held Rose gate with zero guards left. The successful route survived a server restart. One second later on departure, the same scout took the worker. A resident colony can still take the undefended site.

The [repeat branch](research/frontier-carrier.md) used `--repeat`. At 165 a taught trip spent a guard and eight stock. Against one attack arriving at 182, dropping the cargo or keeping the worker home saved the nest. Against two at 184, those choices lost it. Bringing the recruits back at 183 held with two guards. These are synthetic clients and deterministic timings. Play under real network delay, time to read the threat, durability at population scale and human interest remain open.

### When a quick route arrives late

16 December, 00:57–01:07 UTC. `e38f732` finished at 952 of 955 Node checks locally. The handoff and two [Lake Natoma checks](research/shoreline.md) failed. The second CI run failed on `b2df22b`, which already contained the handoff repair. Its log host had been inaccessible. In the earned north-first case at Natoma, nobody could leave the parent after the daughter dug. The first available departure at garden age 45 missed a ladybird. The worker still took 25 seconds on the short route.

`node tests/shoreline-run.js` compared five openings. Two nearby meals before going north gave both walks a free donor at garden age 37. All six revised Node checks passed on the carrier build, including the missed opportunity. `python3 tests/shoreline.py` in Chromium reached the real 25-second trip and saved the first honeydew, with six aphids, one lost and one ladybird repelled. A connected Fair Oaks Park comparison failed separately on the upcoming solo candidate. Investigate clouds and worker availability there.

A second controller interruption from approximately 01:05:17 to 01:05:31 dropped the command handles. The existing web listener and long simulations kept running. The owner-only preview returned the exact expected index. No screen, audio or player state was read from the owner's session.

### A day of field work

On the same local server rules, `node --test --test-concurrency=1 tests/server-resume.test.js tests/server-carrier.test.js tests/server-habitat.test.js tests/server-wait.test.js` passed 23/23 after combining event scheduling and supply runs. The [full paired experiment](research/frontier-first-read.md) restored 256 synthetic profiles, 32 AI colonies and 64 in-flight carriers from one backup. The two revised runs used less CPU on this busy host, but all four simulated returns exceeded 30 seconds. The gameplay and view digests matched. Next test a resumable replay with a client waiting on the request and another arriving during recovery.

### Reopening a sleeping world

16 December, 01:00–01:19 UTC. On a local world with synthetic clients, `python3 tests/frontier-replay.py` exercised progress reads overtaking the join, a 49.4s opening with 24 updates, a stale click while polling and one deliberate retry after killing the server. Only two reviewed orders were committed. The same browser had one profile. The older no-progress timeout and explicit retry still passed `python3 tests/frontier-grace.py`. Source and test files matched clean index build `2d845d43e73d6d9c4574`. The combined Node run passed 61/61 across server-cooperative, server-batch, server-resume, server, load-retention and load-replay. Correctness checks include a second writer, restart from a checkpoint, corrupt files, backward clock correction and final commit failure.

The [paired first-read results](research/frontier-recovery.md) were slower by 2.588 wall seconds and 0.900 CPU seconds in a 256-profile, one-day replay after adding progress and checkpointing. Both versions ended at the same tick with identical world and normalized view hashes. The change let the browser wait and recover safely in the tested cases. It did not fix the underlying long delay. A fresh profile can still get stranded if its cookie is lost after commit. Do not infer population capacity or human tolerance from these local runs.

The previous solo release `0ec4278` passed GitHub Actions 49689827352, including the opening and expansion. On a separate, unreleased candidate, a resident scout offered a Red trail over the end of a shift, a flooded-garden replay timed out with the clock at 33:09, and a fresh navigation took over 30s. Keep those failures open until replay.

## Keeping the yard while opening it faster

**16 December, automated.** Four concurrent clients plus the running simulation experiments exposed repeated 30-second navigation timeouts. The previous ground painter sampled three fields independently at all 7,040,000 pixels, then returned to the fine grain to cast shadows. I kept the random stream, interpolation and colors, and reused each pair of horizontal rows up to the next grid boundary.

Run `node --test tests/soil.test.js` for exact channel values, revisiting earlier rows, four-pixel shadow sampling and the random value used by the next detail. The independent Node comparison below ran the old sampler from `db9477e` and the new `soilPixels` at 3200 × 2200. Start with the same yard generator on each side (seed XOR `0x43c20827`), allocate the two clamped RGBA buffers before timing, measure `process.cpuUsage` over the fill and compare their SHA-256 digests and next random values.

| Ground seed | Previous CPU ms | New CPU ms | Matching digest prefix |
| --- | ---: | ---: | --- |
| 42 | 1,391.2 | 518.1 | 24ade130943f |
| 77 | 1,359.7 | 696.5 | 103af80033dd |
| 1234 | 1,515.9 | 805.3 | e2689bb185e0 |
| 12 | 1,919.4 | 550.6 | 951ea23dd1c4 |

Full digests and the next random value matched on all four. The fill used 58.4% less aggregate CPU in this pair of runs. These are single samples for one part of loading on a busy shared machine. They cannot predict total browser startup, frame rate or server capacity.

In the same Chromium process, load the previous offline solo site and then build `4069768b87414648fe27` in separate fresh pages at 1280 × 720. Capture the entire static 3200 × 2200 yard on its first draw. The final RGBA hashes including canopy and shadows were identical (`3d766c5aef3952b3ec60995e908311f96ada2cf841ed764ce0f06ae71a896401`). Page creation through a live clock took 21.4 and 11.4 wall seconds respectively. Browser warm-up and changing machine load make this observation unsuitable as a speed ratio. In the new page, pause, survey, click the northwest savory scent once, choose 4× and resume. Worker 01 brought back three loads and stopped at “Patch empty” at 67.4 simulated seconds. No browser errors.

### Remaining failures on the separate integration build

From 01:11 to 02:34 UTC, `python3 scripts/test-browser.py --jobs 4` on `12ce08e48b587992d7c4` passed 92 of 116 cases. Sixteen page openings or reloads exceeded their limits, two input deadlines elapsed, the summer scenario timed out before its rain, and the seven-colony pledge ran out of wall time. One HTTP seed run lost a pooled connection while placing 254 profiles. The remaining three failures were an obscured result, a starvation archive that left no time to act, and a test asking for two hungry larvae when there was one. This build predates the terrain change. The desktop run must be repeated from a clean checkout including the gameplay fixes.

For the population setup, limiting simultaneous training to 16 still lost a connection. A diagnostic log showed older idle connections timing out during a later group of writes. Fresh HTTP connections then finished all 254 independent sessions in 443.76 wall seconds under contention. Keep the separate concurrent load experiment. Neither successful fixture setup nor opening a crowded map establishes throughput.

## What happens to a supply worker’s lost load?

**16 December, two local Chromium profiles and a synthetic clock.** In [the Rose gate trial](research/frontier-spill.md), the direct run hit a stump. Walking around it secured the ration at server second 101, but storage did not rise until the return at 125. Restarting the server mid-carry preserved the worker. Teaching the detour let her claim the second ration at 177, for a total of six. From the same database at 169, the owner left the near gate at 170 and arrived at 174. This saved three stock and denied the rival three. Neither path replaced the lost guard or restored the original eight stock.

Reproduce with `npm run build` and `python3 tests/frontier-spill.py`. The initial browser check expected one other nest and found three neighbors. The replay checked for nearby nests while allowing resident AI. A separate tie test at 101 reversed order submission and restored around the pickup. Only one side earned food. A v5 cargo save replayed for a minute without changing the carrier's scheduled arrival. The clean index passed `node --test --test-concurrency=1 tests/server*.test.js tests/soil.test.js` (166/166) and the desktop inventory. A two-person synthetic contest cannot establish scale, fairness across all spawn points or returning human interest.

## Teaching a shared forager when to turn back

**16 December, 02:39–03:02 UTC.** Two fresh local Chromium profiles, ordinary client orders, synthetic server clock. In [Dry creek](research/first-route.md) a worker delivered a fig and was taught to wait at the crop and answer Guard. Sending a raid at 31 brought her off the crop. The screen said the attack was 11 seconds away and she would be at the gate in 8. The rival then left at 40. At 59 both players had brought home 4 stock. The coaching line about a player's earlier Repeat appeared only on the profile that had personally worked two loads on the old summer save. It changed neither permissions nor the default selection.

The matched server experiment repeated teaching after the same first trip, saved at 27 and reopened. Waiting by the crop won 8–0 without the feint, but two claims took the exposed nest. Following Guard cost half the harvest on a feint and held the nest on an actual claim. Leaving her at home protected it too. See the three-way table and timing boundary in the linked note. The before-pickup rule matters. A worker carrying a load still completes her trip. A turn or flooded leg must never promise arrival at the gate.

Reproduce with `node --test tests/server-first-route.test.js`, then `npm run build` and `python3 tests/frontier-first-route.py`. The staged server and save suite passed 188/188 on Node 24.22.3. The two-profile run used the same server, field client and script alongside other solo changes. A separate replay from the isolated checkpoint is queued. The field guidance can still mention the last delivery after a later failed walk. Test a seed followed by a flooded fig trip before trusting the teaching banner. These controlled runs say nothing about human coordination, retention or capacity.

### Camera cuts during a repeat

16 December, agent playthrough. macOS, headless Chromium at 1280 × 800, 1×, fresh profile. Clicks were chosen from screenshots and game time was read from the simulation.

**Before.** One click on the near sweet scent picked up sugar at 10.6s and started a repeat. While she looped, the view cut underground on every delivery, about every 18 seconds. At 91s a click aimed at the savory scent landed in the nest view after a cut. It ended the repeat, she went idle with no prompt, and roughly 50 seconds passed before the protein trip began. At 3:45, K in the yard view did nothing because digging was bound to the nest view only. The queen's egg delay grew from 14s to 106s. Sister 02 emerged at 3:00 regardless of the 13 sugar delivered. At 5:00 four of six colony members reported "Reserves full · waiting for demand."

**Change.** After a repeat stores its first load, a following camera stays in the yard. The first delivery still shows the nest. K queues a dig from either view. A worker under the player's control who becomes idle shows "Worker NN is idle · choose her next job."

**After.** In 75 seconds of looping the view entered the nest at 13.8s and returned at 18.3s, then stayed in the yard. A paused click on the savory label at 77.5s took effect, so she left the loop for the beetle, which proved too heavy alone. K from the yard queued "After delivery · dig" and the chamber opened at 135.4s.

**Review.** A Codex review found two regressions. With the yard in view and the worker underground, WASD sent a steering order that released the repeat before being rejected. The idle message also replaced the result of her last job, or an alarm, on the same frame. Steering now checks her actual location. A 0.3s D press underground kept the repeat with one load stored. The idle message now waits two seconds and lets the current message expire: "Stored 2 sugar" showed at 16.7s and the idle message at 20.3s. A second review found that a dig which cannot start, such as with all chambers dug, still released the repeat, because the simulation dropped the route before checking the dig. The simulation now checks first, while a sugar carrier can still queue a dig on an empty pantry. `tests/repeat-dig.test.js` covers both and fails on the previous simulation. A third review found the dig check still ran after a rejected order could drop a shared carry or end a shelter search, and that an order cut the camera underground before the next frame corrected it, indefinitely while paused. The dig check now runs before any other effect of the order, and every follow path uses the same yard rule. Paused, with the worker unloading and all chambers dug, K reported "All chambers excavated", kept the yard in view and kept the repeat. A fourth review found that clicking a rival while she unloaded underground released the repeat before the shadow order was refused, and that a restored save opened in the nest. Shadow orders she cannot start are now refused first, and a save restored mid-unload opened in the yard with the repeat intact. A fifth review of the whole branch found the idle timer carried across restarts, colonies and workers. It now resets when any of them changes. The ten smoke cases and desktop-repeat, desktop-first-trip, handoff, unloading, moth-loop and yard-keys passed.

**Still open.** Scent labels are hidden while the worker is underground, even with the yard in view. The first sister's timing ignores the player's deliveries, and full reserves leave most of the colony idle by minute five.

## Keeping the load in view

16 December, 03:03–03:34 UTC. Agent observations on a private build, following Fable's playthrough above. I integrated revision `f21c74e` of [#16](https://github.com/samcorcos/ants-of-earth/pull/16). The first delivery takes you into the nest. Repeating workers keep the yard in view on later deliveries, even across save and restore. While the worker unloads, the surface still shows the scents. D moves east. K orders the dig from either view.

**A result too short to read.** Twice I lost the chamber result before the idle prompt. A trace showed the browser setting and clearing “Chamber opened” in the same frame during a slow first paint. Start its reading time on the next frame. In a fresh Chromium profile at 1280 × 800 and 1×, the first trip cut to the nest at 13.77 s. By 18.20 s the yard was back. At 31.57 s she was underground again with the yard still visible. I saved, reloaded, followed and held D until she unloaded. Repeat continued. K from the yard made room for three. The confirmation preceded the idle prompt by 4.18 wall seconds. Final observation at 52.4 game seconds had two deliveries, seven sugar and one chamber. A separate test keeps a carrier unloading when a rival visible to a sister is out of her personal reach. The focused simulation group passed 51 checks. Run `python3 tests/camera-repeat.py` after building.

**Two live profiles.** A polling update could detach a site between mouse down and mouse up. A previous run timed out on site 5. In the separate four-job browser run the same problem appeared on Claim, and also on an unrelated field control. Preserve the board and unchanged order card. The new `tests/frontier-first-route.py` run passed the raid and early recall cases. In `tests/frontier-map-polls.py` a stationary press survived a harvest countdown tick and a changed guard replaced the pressed site safely. On the next run a second Claim submitted successfully across a moving first wave at seconds 45–46. On reconnect a lost site updated its owner and legal actions. These are local clients with a controlled server clock. Practice still needs a separate fix.

**Corrections to the five-minute diagnosis.** At 1× seed 42, after the near sweet click at five seconds, the four workers reporting full reserves at 300 seconds were Red. Both home workers were foraging, with 21 sugar after 16 deliveries. See the forthcoming paired opening runs for the effect of a protein meal. A larva can eat. The older pupa cannot. The number of workers standing still was misattributed in the first report, but a player did spend long intervals watching a route happen without a new decision. That experience remains open.

## Press and release in the field

16 December, 03:29–03:47 UTC. Local agent trials. The old four-worker browser run repeatedly detached the Roads button in the field. Only replacing unchanged sites on the map did not cover that separate panel. The client now keeps identical shift controls through polls and redraws them on new terms. During `python3 tests/frontier-generation.py`, pressing Roads, waiting for a live response and two frames, then releasing, started one job. Both player profiles stayed in the same world. The Shade branch delivered 6 at t270 and 0 at t300. Sun delivered 0 and 2 respectively. Only local clocked replicas were involved.

**Failure and replay.** GitHub reported a failed job for abdc3ec. The detailed remote log was inaccessible. The local first-aid check failed on a case-sensitive match after I changed an instruction in Atlas. At the visited nest the instruction now explains returning to the yard or nest before pressing K. It disappears when digging is queued. The original test and 18 companion checks passed unchanged. The full old revision is being replayed to catch other failures.

**Separate failed route.** Preparing the frontier practice replay with `node tests/campaign-run.js trail --save base.json` delivered the Last Crossing in 1,891 simulated seconds. With `--alternate`, Roads began at 1,831 s but seven deliveries counted at only one of two required nests. A loss is a valid game outcome. Investigate whether the test driver, labels or rule prevented the second trail from contributing before relying on this fixture.

## Following a hand-walked trail

16 December, 03:44–03:56 UTC. Agent play, private build bd94f008409b510cf035, fresh seed 42, Oak, 1366 × 768, speed control at 1× for the whole run. Five simulated minutes took 641 wall seconds on a busy software-rendered host, including page load and screenshots. No clock replacement or game state injection. This run records input and response. It cannot measure human satisfaction.

I walked north then east around the boulder and pressed E for one load. The peach label covered the worker as I approached. At 30.33 s I stored two sugar, used Teach route, surfaced and picked the savory scent northwest of the nest. I queued a nursery stop while returning. Protein arrived at 59.03. Worker 01 served a meal at 68.70 and finished digging at 87.23. I rejoined the peach trail. My outbound crossing nearest x1290 was (1293, 1003) at 11.80. At 180.13 the pupa emerged. While 01 finished unloading, 02 walked through (1290, 1003) at 185.10. She delivered at 199.70 while 01 was carrying protein. At five minutes I had 18 sugar, 13 deliveries, three meals and two workers. The larva had eaten too late to emerge by then. Having a choice at the pantry helped. Much of the next minute still passed without a new decision.

I saw the nursery clock disappear into the dark background, a corner of the queen button under my objective and a redundant repeat notification on top of the east entrance. A later build lightens the readout, moves the overlapping controls and keeps the live worker inset. A second attempt to redirect at the fruit clicked *bare ground*, well outside scent range. Returning near the gate before picking the anonymous scent worked. In build 65694d611ef7b03b31a7, after save and restore 01 served two meals, emptied the moth, and had eight receipts at 180. Worker 02 began repeating Peach. The focused group including route geometry, queued meals, failed lessons and the last load passed 53 checks. Test full delivery, save migration and the taste of the opening again before release.

## Keeping a failed test legible

16 December, 03:44–04:00 UTC. The previous copy of the Atlas aid test failed locally on the same instruction after the 19 corrected tests passed. [The next CI run](https://github.com/samcorcos/ants-of-earth/actions/runs/49712964681) reached browser testing but failed there. Downloading the desktop artifact returned HTTP 403 twice. Simulating reporting with the two local assertion failures identified redirect.py line 49 and pass-route.py line 36. These were new local test cases. Neither is part of the remote ten-case smoke set. Record the case, traceback line and exception type as a check annotation without copying browser state. No hidden retries or changed pass criteria.

The earlier Living Road failure also reproduced. A rich, distant source left too little time to pass on a trail. Starting from the same earned 1,831 s world, the driver now prefers a shorter walk among patches with enough for two pairs of trips and a margin. Rose Garden got deliveries from 03 and 05 by +67 s. Pantry Lane got 02 and 04 by +96 s. The 120 s trial finished on the first attempt. The result is a playable saved branch for the shared-world comparison. The simulation and its victory conditions were unchanged.

## Same clock, different campaigns

16 December, 04:01–04:22 UTC. I committed a steering test that depended on an uncommitted HTTP helper. The import failed from a clean copy of 27ebc02. A second isolated checkout with the helper passed `python3 scripts/test-browser.py --jobs 1 steering client yard-keys`. [GitHub passed on fa80da3](https://github.com/samcorcos/ants-of-earth/actions/runs/49715875994). The previous full Node run on abdc3ec finished at 991/992 with the known Atlas wording failure fixed in 948c78c.

**Returning from two different endings.** Agent, Chromium, local server, synthetic players and controlled server clock. After building, use `python3 tests/frontier-practice.py relay.json roads.json` with the two successful Trail campaign saves from `tests/campaign-run.js` (ordinary and `--alternate`). Both home records say 19.17 s for the first delivery. The time alone cannot identify an ending. Check the saved winner, active site, visible invitation and recommended order. The first Roads invitation and its reconnect opened at Coast. Relay reopened at Creek. Neither join changed its solo world. The partner's acceptance replaced a disabled Relay control with an enabled one.

An early run timed out waiting five seconds for a changed control. The next passed Roads but hit a 30 s navigation timeout opening Relay under contention. The replay at 04:18:55 gave page loads 90 s and three checks dependent on subsequent polls 30 s. No game deadline changed and no orders were retried.

From one database at tick 300, use authenticated local HTTP clients to attack nearby or far away. Roads kept Vancouver Ridge against the nearby attack but lost the ally's Ridge in the distant one. Relay produced the opposite pair. Each result followed an actual choice in the browser. The attacks and all four outcomes used scripted opponents. This says nothing about how often people choose either job.

### Who keeps the gate while I am away?

16 December 2026, 04:43 UTC. Local synthetic profiles. Built the shared world from the proposed index on d9113bf, web build `012bea3b5ddda042cffe`. All 210 Node cases passed with `node --test --test-concurrency=1 tests/server*.test.js tests/frontier*.test.js` in 796 s, including both v6 saves. The full game suite is separate.

* **An invisible order mattered.** A tiny walk cancelled at home used to send a rival out to forage despite an approaching raid. [Watching the gate](research/frontier-rival-field.md) now gives the same chance as walking and turning back. Cinder stayed home when warned at 6. A raid at 17 caught her on the fruit trail. Only the later raid let a partner take Oak knoll at 33. Distant AI fields are still approximated.
* **A day failed.** The first integrated replay lost its three-member watch before the 3,500 s check. In the seed 42 world with 160 players and 32 AI, nine guards and a relief call failed to stop two claims reaching Ridge at 1,901. Teaching Root got past the first crisis but Dam fell at 54,552. Replay `tests/server-harvest.test.js`. At 12, teach Ridge the Moss detour through 1, 2, 3 and 6. All six relief workers regrouped by 3,500. After a saved restart the watch lasted to the end at 86,412. No further human orders. One simulated day says little about retention.
* **A loaded turn mattered.** In Chromium at 1024 and 1366, three profiles on a controlled server clock raced a claim at [Lake Natoma](research/frontier-natoma.md). Turning around the mapped point brought the seed back at 21 and held Cove. A direct return due at 29 lost it at 27. In Late Dry the direct leg pair won 10 s to 12 in the simulation. Reproduce with `python3 tests/frontier-natoma.py` and `node --test tests/server-natoma.test.js`. The shoreline is measured, the mud and gates invented.
* **Two separate decisions.** Run `python3 tests/frontier-assignment.py` and `python3 tests/frontier-aid.py` after building. In the first I kept [Verge’s Worker 2](research/frontier-assignment.md) with a click at 1366 and switched to Worker 3 with Enter at 1024. A different birth time reversed which worker could win the race. In the second an evicted colony chose [East bank](research/frontier-aid.md) near a partner. Five guards got there in time and the gate still had 29 stock at 600. The partner can lose its own home. These were agent-run browser checks, with the last assignment labels rechecked separately.

Next, interrupt the learned trip during a server restart, challenge the distant AI approximation at first contact and compare turn latency while many fields compete.

## Paying for an orchard during a siege

16 December 2026, 05:04 UTC. The [GitHub run for 1c91dbf](https://github.com/samcorcos/ants-of-earth/actions/runs/49720638471) failed before browser results. Its log download returned 403. I had tested 210 cases by filename and missed an importer. In a clean export, 70 of 71 additional cases passed. The failure was in `tests/orchard.test.js`. With the stronger neighboring foragers none of the original seven worlds gave Exchange a gain of **more than** 300 s. Seed 92 tied that threshold. No assertion was loosened.

Run `node tests/orchard-pairs.js` with resident AI and synthetic players. Each side qualified, held one side of the crossing and renewed the pact every 300 s. Sample every 15 s until one bank falls or at 3,600 s. The 35 seeds are 42, 52, …, 382. Rest and Exchange get exactly the same opportunities. The ceiling hides what happens later. The seven original cases helped tune the change.

| Exchange relative to Rest | Earlier loss | Same endpoint | Later loss | Median difference | Both banks still held at 3,600 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1c91dbf | 31 | 1 | 3 | −1,440 s | 1 vs 13 |
| Pause exposed labor and use food when first besieged | 26 | 4 | 5 | −1,080 s | 4 vs 13 |

Keeping five guards in reserve gave exactly the old result in the first seven pairs. Holding back the last complementary load did not restore a large gain either. Instead, Exchange pauses new shipments during a siege. The attacked bank keeps its tenders at home. The other bank can still harvest. A player can insist on Tend or pay for a sprint. A new siege can consume one pair of foods already at the gate. Later hits in that siege wait for the ordinary meal clock.

* Seed 42 still favors resting, 2,355 to 1,155 s. Seed 82 favors exchanging, 3,045 to 1,815 s. Only 82 and 312 gained more than 300 s. Rest remains far stronger in this sample. Next, test a player who stops exporting after a shipment reaches the exposed gate.
* In a controlled attack from site 14, two claims land at Bluff at 86. A sprint from Mill pond puts honeydew there at 80. The gate has five guards after the attack instead of two, before the next common harvest. See `node --test tests/orchard.test.js` for the same sprint exposing the donor and a saved replay. The scenario is synthetic.

### Repeated turns on a busy field

[The paired pressure run](research/frontier-tiles.md) compared response bodies, committed worlds, a restored server and retries. Reusing the same membership lists during local turns still reads the live sites. In two runs at 128 profiles, with 32 AI, 15 districts and a new wave every 75 ms, transaction CPU fell from 4,569 and 4,699 ms to 1,768 and 1,483 ms. Active p99 fell from 14.32 to 2.59 s. Both missed **all 16 scheduled waves**. At 64 profiles the active median got worse. This is an overload result on a shared machine. It establishes no operating capacity.

## Which worker did the first meal buy?

**Agent play, 16 December, 03:56–05:15 UTC.** Fresh Chromium profiles on the built game, Oak seed 42, 1366 × 768. The speed display stayed at 1×. Use `python3 tests/earned-opening.py sweet /tmp/first-peach --log-only` after building, changing the route and output directory for each run. Use `--dist` for the older build. The script uses normal controls with prior knowledge of the food and checks outcomes in memory. It records the displayed objective and each colony separately. It cannot tell whether a new player could find these choices.

Before is the build with #16's camera fixes. The next three rows are the same opening build 65694d611ef7b03b31a7. The last row is 8576746a9a27de2ea0b1, the private preview at 05:01 UTC. Times are **seconds on the game clock**. Each pantry cell gives **sugar / protein**. The final column counts adults, deliveries and completed meals at the first observed frame at or after 300 s.

| Fresh run | First store | First meal | Pantry at 120 s | 02 first store | 03 emerges | Pantry at 300 s | Adults / stores / meals |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before, one click on sweet | 21.83 | 210.80 | 15 / 0 | 201.10 | After 300 | 21 / 2 | 2 / 15 / 2 |
| Sweet, same input | 21.53 | 210.73 | 15 / 0 | 201.13 | After 300 | 21 / 2 | 2 / 15 / 2 |
| Teach Peach, switch to Moth, feed | 21.70 | 59.13 | 5 / 2 | 196.37 | 299.17 | 19 / 1 | 3 / 13 / 2 |
| Moth, feed, finish Moth, switch to Peach | 23.80 | 33.27 | 7 / 2 | 295.27 | 273.20 | 21 / 2 | 3 / 15 / 2 |
| Teach Peach, switch to Moth, feed and dig | 21.60 | 61.60 | 4 / 1 | 196.37 | 301.53 | 18 / 0 | 2 / 13 / 3 |

The first four five-minute runs took approximately 745, 614, 705 and 734 wall seconds respectively on the busy software renderer. The last run continued to 310 game seconds in 518 wall seconds including start and captures. It then had 20 sugar, no protein, three workers and 14 stores. Chromium screenshot timing can affect live input. Only compare sweeps with matched command ticks for small differences.

* Worker 02 was already a pupa. She emerged at about 180 s in every run, and made six stores by minute five on the taught run. The moth-first worker got her younger sister earlier but 02 had only made **one** store by then. See [the boulder crossing](#following-a-hand-walked-trail) for the hand-steered version.
* In the preview I queued the meal and dig at 43.13. I saw 01 serve, finish the room by 69.33, go straight back to the northwest patch and store her third load at 136.20. An earlier check had mistaken the last pickup for a payment. The replay now waits for the pantry. The 120 s row comes from the frame log even though the screenshot after that last delivery was already late.
* The one-click control still leaves a long stretch with no new player input. Its ~15 sugar at 120 s does not resolve that. None of these home workers reported a reserve hold. The first such holds were **Red** workers at 201.77–202.10 s. Home workers spent up to 1.13 s each awaiting orders across transitions, in addition to time awaiting the opening click. We do not have a no-idle result. A worker can be busy while the player is bored.
* The separate scout run saw the two-minute assignment start at 66.13 s, Plum #18 at 84.20, a repeat on it at 86.53 and a payment by 120.67. In the same-tick comparison (`node tests/first-scout-run.js`), keeping the moth yielded 20 sugar, 2 protein, 3 meals and 16 deliveries at minute five. Scouting found nine patches including a beetle and left 12 / 0, 3 meals and 10 deliveries. Breaking off to repeat the new plum left 24 / 0, **one** meal and 14 deliveries. 02 still paid in six times. More visible growth in one pile can mean a hungrier nursery.

### Testing the cause

Build replayable saves with `node tests/opening-brood-run.js /tmp/oak-brood`, then run `node tests/opening-beetle.js /tmp/oak-brood`. The first meal was served at 28.77 s on one trip with N, 30.57 on repeat with N and 75.87 on repeat with no N. Worker 03 emerged at 268.73, 270.53 and 315.83 respectively. Delaying the order until 70 moved emergence to 340.53. Starting with only sweet and leaving Auto to find protein took 450.67 to produce 03. Denying all protein left two workers at 480. Nothing feeds a pupa. A pantry receipt alone does not start this clock.

The early and later fed saves at 300 had 21 sugar and 7 protein and the same visible beetle. Digging and sending the colony gave a paired lift at 307 versus 348.47 and deposits at 318.80 versus 358.80. This is an opportunity to spend the earlier worker on something the first worker cannot carry alone. In `node tests/first-reserve-run.js`, letting 01 take the last fruit at 182.07 instead diverted 02 to Moth. Redirecting 01 during the return left enough for 02 to make the expected Peach receipt at 196.4.

### A route we should never have taught

A separate developer tried the southern savory scent, used C to backtrack from a beetle and then chose the northwest moth. That failed excursion left **34 turns** in the next learned trail. Both sisters took the detour. Coming all the way back to the gate empty now starts a fresh walk. The replay served the first meal at about 53 seconds. A cancelled repeat also kept claiming to repeat. Now it says which remaining leg the worker will finish.

At the same beetle 02 later gave up at 294.37 even though C had already called a partner. Replaying the saved position at 256.37, releasing 01 at 264 and trying C at 273, 283, 291 and 293 now paired them at 296.33. Two portions left the beetle and made it home. Waiting only extends for an actual helper coming to this beetle. `tests/crew-lift.test.js` covers recall and the no-helper case. This challenge used 1× to 117 s and speed changes later. It also exposed a Scout offer changing workers while the pointer stayed still, and dead time around feeding and before emergence. Those are separate follow-ups.

### Does one standing order win?

**Headless.** Run `node tests/policies.js --standing --details`. In three openings and six seeds, the same first worker found the nearest sweet scent, returned and got the colony digging when necessary. At the first whole second with at least six workers and known fruit, branch the saved position. Auto keeps its scaled reserve. Focus once calls free foragers to the nearest known fruit until depletion. Fixed 32 changes the reserve without choosing a patch. Continue to 30 minutes of simulation. No region, landing race or outside aid in these isolated yards.

All 54 colonies lived and held the hot spell. Each cell shows **final sugar / deliveries / workers lost**. Higher stores need interpretation alongside deaths and the cost of lost work.

| Opening and seed | Auto | Focus once | Fixed 32 |
| --- | ---: | ---: | ---: |
| Oak 12 | 27 / 109 / 0 | 18 / 104 / 0 | 20 / 105 / 0 |
| Oak 20 | 31 / 111 / 0 | 30 / 110 / 0 | 28 / 109 / 0 |
| Oak 42 | 31 / 111 / 0 | 29 / 110 / 0 | 25 / 108 / 0 |
| Oak 73 | 29 / 110 / 0 | 30 / 110 / 0 | 28 / 109 / 0 |
| Oak 77 | 21 / 106 / 0 | 27 / 109 / 0 | 21 / 106 / 0 |
| Oak 1234 | 23 / 107 / 0 | 27 / 109 / 0 | 25 / 108 / 0 |
| Lean 12 | 10 / 103 / 0 | 13 / 104 / 0 | 12 / 104 / 0 |
| Lean 20 | 24 / 98 / 1 | 20 / 96 / 1 | 12 / 92 / 2 |
| Lean 42 | 25 / 110 / 0 | 15 / 105 / 0 | 25 / 110 / 0 |
| Lean 73 | 7 / 101 / 0 | 16 / 104 / 0 | 11 / 103 / 0 |
| Lean 77 | 12 / 101 / 0 | 13 / 102 / 1 | 16 / 103 / 0 |
| Lean 1234 | 9 / 101 / 0 | 15 / 104 / 0 | 11 / 102 / 0 |
| Crossing 12 | 13 / 101 / 0 | 13 / 101 / 0 | 11 / 100 / 0 |
| Crossing 20 | 4 / 98 / 0 | 6 / 99 / 0 | 8 / 100 / 0 |
| Crossing 42 | 8 / 99 / 0 | 6 / 98 / 0 | 8 / 99 / 0 |
| Crossing 73 | 4 / 98 / 0 | 6 / 99 / 1 | 5 / 98 / 1 |
| Crossing 77 | 26 / 109 / 0 | 0 / 94 / 1 | 8 / 100 / 0 |
| Crossing 1234 | 13 / 103 / 0 | 5 / 99 / 0 | 0 / 96 / 0 |

Auto ended with less sugar than at least one equally viable choice in 9 pairings. The corresponding figures were 10 for one Focus and 14 for Fixed 32. Mean stores were 17.6, 16.1 and 15.2. Auto's weakest delivery ratio was 97.1% of the best single policy on Lean 73. This is a narrow comparison. Equal survival leaves the survival tradeoff open. Reissuing Focus after each depletion is a different policy.


[Renewed orders and the daughter race](research/reserve-choices.md) challenge that result. Reissuing Focus four to seven times still ended richer in all 18 isolated openings. With a landing deadline (`node tests/policies.js --standing --race --details`), seed 42 Auto had 26 sugar from 606 deliveries and launched at 610, landing at 645. Repeated Focus had 89 from 795 but lost the site to Red at 966 without launching. A single Moth trip before returning that worker to Auto left 83 from 779 and secured the site at 885. These comparisons expose an opportunity cost. They leave a strong case for repeatedly focusing when only local stores matter. See also [timing a regroup](research/regroup.md).

### First receipt after expansion

**Agent run, 16 December, 05:05–06:04 UTC.** Clean index, Node 24, `npm ci --no-fund --no-audit`, `npm run test:all -- --jobs 2 --timeout 900`. The suite reached Chromium after 1,355 passing simulation and server checks. Under concurrent rendering on a four-CPU quota the first campaign run timed out after a minute of wall time. A seed-42 summer at t=1638 sends a queen to Rose Garden. At the first timeout only about 27 game seconds had elapsed there. Following the same summer in the simulation showed the new worker tending brood first, then prospecting and choosing honeydew. Arrival at t=1673.03, two sugar on the shelf 52.8 seconds later, from 5 to 7. A separate client reached the receipt and dispatched six sugar at t=1726. It then exceeded the click timeout on the way back to Oak.

Only the static ground is reusable. Switching between two sites used to repaint seven million pixels plus detail on every change. Keep two backgrounds keyed by terrain, habitat, entrance and obstacle geometry. Relocation or a new passage must invalidate the old view. Two additional rendering regressions passed. The tradeoff is up to about 27 MiB of extra bitmap storage. The revised first-receipt check still fails if the simulation takes over 80 seconds. It allows 240 wall seconds here. Keep measuring actual performance separately.

A return from the archive timed out on the first build too. On web build `177916e0a9b31fbb9a62`, `python3 tests/archive.py` exercised extinction, restart, reload and both directions of restore successfully. `tests/save.py` passed storage errors and competing tabs on the earlier build. `tests/encounter.py` passed through recovery after allowing more time for navigation. The first `tests/frontier-crowd.py` timed out joining after a simulated day. A retry measured **13.69 s** on the first join, then Rift Pool held with four guards and Okinawa Verge fell after three claims. Longer wall allowances on startup say nothing about acceptable service latency. The longer run is still open.

## Who gets the moth?

**Agent play, 16 December, approximately 05:12–06:08 UTC.** From the first delivery, teach Peach, follow the northwest scent, press N and K on the way home with protein. While 01 is underground, trade her future assignment with the pupa’s, undo, or let her finish the moth. Neither a swap nor a shortcut earns any food. The sisters must still reach the patch, take the load and get home.

`node tests/nursery-runs.js` tries four continuations of each of three starts. The following seed 42 comparison starts at t=43.6, serves the first larva at 53.2, opens a room at 61 and produces Worker 03 at 293.1 in all four. Times in seconds. At t=180 the columns count only sugar and protein already in storage.

| Plan | Sugar / protein at 180 | 02’s first load home | Second meal | Sugar / protein / deliveries at 300 |
| --- | --- | --- | ---: | --- |
| Keep 01 on Moth | 9 / 1 | Peach 196.4 | 175.6 | 20 / 2 / 16 |
| Swap, 01 to Peach | 15 / 0 | Moth 201.2 | 233.5 | 20 / 1 / 15 |
| Undo the swap | 9 / 1 | Peach 196.4 | 175.6 | 20 / 2 / 16 |
| Swap then free 01 at 201.2 | 15 / 0 | Moth 201.2 | 219.3 | 16 / 2 / 14 |

There was a hidden cost. In a fresh 1366×768 Chromium game 01 had already taken several steps east to the peach before I turned northwest for the moth. 02 copied this false start all the way past x=1375. Her first two loads came home at 208.0 and 237.2. Meals at 59.9, 246.8 and 283.8. Worker 03 emerged at 299.7. 310.07 game seconds took 653.4 wall seconds on the busy host. Use `python3 tests/earned-opening.py swap /tmp/walked --seconds 310` after building.

On the next run (`python3 tests/earned-opening.py swap /tmp/cut --shorten --seconds 305`), I compared both walks, marked the shorter path, restored my walk and marked the shortcut again. The pupil went straight northwest, her first two loads arriving at 201.17 and 223.60. Meals at 60.53, 233.1 and 284.43. Worker 03 at 300.43. At 305.1 there were 20 sugar, one protein, 15 deliveries, all three workers moving. 967.9 wall seconds, both clients at 1× simulation speed. These live inputs vary slightly. Use the paired simulation for equal starts. The map uses actual boulders and tells you when the change will affect other carriers.

The first route graphic was almost invisible because the icon rule squeezed it to 21 pixels. After the fix, Chromium on web build `0a36a2a7d60c86436df4` loaded the paid route at 71.03 from the same experiment. The map measured 426×187 at 1366 and 1024 wide, 454×199 at 683×512. I marked the shortcut, reloaded, restored the original walk from Brood and reloaded again. Both stuck. In a detached 1024×768 Rose view the raid warning ended at y=219.5. The Peach label moved from behind it at y≈167 to y=297.85. A canvas trace on four real site visits counted two full ground rasters total. The first visit to Oak took 17.85 wall seconds on this busy host and the next visits took 2.04, 2.70 and 2.56 seconds. Initial loading remains expensive.

The separate expansion replay from [first receipt](#first-receipt-after-expansion) finished at 06:08. At t=2078 Oak launched a raid and Rose had lost the peach to rain. I visited Rose, called the worker home, selected another food from Orders, watched her bring back a load and checked both nests after saving and reloading at t=2110. The first three wall timeouts now have passing individual replays. The full clean run continues. These are agent results. The interval after choosing a trail can still leave a player without a decision for too long.

## A seed lost in the river

**Agent play, 16 December.** In the private shared frontier choose American River and Ford. Weather and cache locations are game rules. The course of the river and location of the bridge come from [mapped data](research/shared-sunrise.md). In Chromium the first loaded crossing lost its seed at t=60. On the next try I clicked the gold ledge, then the east cache. The worker delivered at t=104. I taught the route, restarted the local server with the returning worker loaded, and saw her second delivery at t=148. `npm run build && python3 tests/frontier-sunrise.py` on build `cdd7e9cabe2f798c8b8e` with the same earned summer as the expansion run.

Later, a full pantry could actually keep a student home. In a separate paired HTTP experiment a planted turn survived to t=89070. Teach at +3, scout at +44 and the worker earns the route by +58. Scouting at +45 misses the harvest. A real raid at +59 changes how much food the remaining guards can store. The new capacity fills before the next departure. Calling nurses instead can reopen the route. [Eight continuations](research/shared-sunrise.md) include restart, a missed order and the later recovery. A one-second reversal is a poor opportunity to react if the client learns about the risk too late. The warning uses visible parties.

[Nearby AI now contest a newly exposed patch](research/frontier-contact.md) even when settled between harvests. Checking a map must never move a guard. [Distant field decisions](research/frontier-field-distance.md) still preserve causal neighbors. I reran `node tests/orchard-pairs.js` on the combined rules. Exchange held longer in five of 35 pairs, tied five and lost earlier in 25. Median difference **−1620 s** within a 3600 s window. On 82 it gained 510 s. On 382 it lost 2985 s. The second exception greater than five minutes was 312, where Rest fell at 2985 and Exchange lasted through the cutoff. Identify a warning before the player commits, and test leaving the orchard after the first payment. The existence of reversals leaves the overall imbalance unresolved.

[Local admission and worker latency](research/frontier-local.md) include 1,142 scheduled requests and a repeat failure at four residents plus four arrivals. P99 worker input reached 2161 ms in one burst. [Cold restart and first join](research/frontier-dormant.md) reached 76.791 wall seconds for one day with no human settlements on this loaded host. After twelve synthetic settlers and another 10,815 s, nine sites still had their original side and eight parties were moving. The next join took 14.161 s. Restoring the backup reproduced the first view and duplicate receipt. Cheaper empty-field simulation did not secure a deadline. The [observer experiment](research/frontier-observer.md) failed to overlap two current-world handlers. Real population scale, geographic distribution and human retention remain unmeasured.

### Two missing starting worlds

At 06:19 UTC the GitHub job on aea5166 returned exit 1. The signed log download returned HTTP 403 on both attempts. On the integration copy the 75 focused cases and 198 other shared cases passed. I tried the new failure reporter with the 16 relevant checks on the shared checkout. It pointed straight to lines 40, 62 and 211 of `tests/server-spill.test.js`. I had transferred only text changes for the last integration. Two compressed pre-contact starting worlds had stayed in the private copy. This reproduced three missing-file errors. The original, unmodified worlds now travel with the tests. This is a test input issue, independent of the server’s save format.

I exported the corrected Git index to an empty folder. All 16 passed with the Actions reporter. A deliberately failing local example still exited 1 and emitted only its test file and line in the annotation. The ordinary test details remain in the job log. Repeat a clean index verification after merging any binary-bearing patch. Keep the full run against the earlier tree separate. The earlier Follow queen and Red flight browser timeouts passed on individual retries, with the latter on a candidate build allowing longer navigation.

## Who hears about the hatch?

**Agent replay.** A worker got a stale forecast about a ripe fruit. I could spend a worker’s time going back to count it, abandon the count for a raid, or keep others away from the host plant and wait for the hatch. In the [1024×768 run](research/hatch-race.md#a-second-worker-in-chromium) the camera followed 10 after a change of worker. The trip to inspect Peach #11 survived saving at 4903.57, counted seven loads by 4965 and freed her to answer a threat. At 4993.4 the raid took priority over the hatch. Three attackers scattered by 5033. At 5065.13 there were 33 sugar and nine protein.

[Matched host plots](research/red-prey.md) exposed an unrelated problem. Leaving Red on a plot by itself used to make insects ignore the missing fruit. Now in either case the t=4800 clutch starts at one, grows to three beside two fruit loads, stays at one beside a single load. The Red scout recorded her count at 4806.2, picked up the last insect at 4818.53 and brought it home by 4834.17. A replacement colony could still reset ecology and create food. Continue testing through vacancy and settlement.

### Moving the worker rules

Build `533f2420b6d9d5de8ccf`, 06:13–06:27 UTC. The [ordered mechanic registry](src/mechanics/README.md) loads browser views from the same registrations as the simulation rules. Four species replayed matching SHA-256 state digests across a mid-run restore. A first version carried an obsolete variable into the hunger calculation and failed its first simulation. I fixed the stale reference. The combined candidate passed 61 focused cases including the paired host evidence. `python3 tests/red-flight.py` reached a raid at game second 1138. `python3 tests/fruit-sweep.py` reached ten searchers with no listed fruit. `python3 tests/web.py` ran the built page below a subpath, saved a delivery, went offline, reopened, restored and opened Atlas. No external resources or shared API leaked into solo play. Direct file navigation was blocked by the managed browser. The standalone HTML served over loopback and the installable web version both ran. ZIP packaging is retired by owner request.

## Spend one of the first two sugar

**Agent observations, 16 December.** While carrying Peach on Repeat I can now spend the return digging. Normal-speed Chromium, 1366×768, at t=10.67 the goal offered the two sugar and showed the cost in work and the loss of Repeat. I paused and chose Dig. At 33.10 I had five sugar after earning two and spending one. Three places out of seven were occupied. **Teach** still worked after the dig. E brought 01 out of the nest by 40.87 with 02 set to repeat Peach. The chamber announcement competed with the new objective. The scene still had room to hit Teach and E. Ignoring this offer leaves Repeat working.

Headless replays on 42, 8 and 73 found a narrow alternative. At 15 s the first nearby savory clue was 570 pixels away. At 16 it was 528, inside the 530 range. At 17 the worker was underground. Queuing that direction at 16 and feeding at 30 led to a meal at 53.2 and emergence of Worker 03 at 293.1. Dig first, teach at 33, surface at 35, seek protein at 43 and feed at 51. The meal landed at 73.6, Worker 03 at 313.5. The first room gives three more spaces in exchange for the later worker. Compare with `node --test tests/fruit-job.test.js tests/wait-help.test.js`.

A waiting worker at t=300 on 73 was holding a beetle. Her partner reached her by 305.57 and they delivered at 317.17 and 317.30. Canceling would have lost the protein. Earlier, at 272, **Call** could not interrupt a nurse who was still feeding. Staying on Auto abandoned the first beetle just before the nurse could respond. Taking control kept that lift available, moving the pickup from 305.57 to 294.77. The hint now names the action the player can take.

### A daughter and a neighbor

[At Rose](research/first-release.md), choosing a chamber personally at 690.8 made it possible to give the daughter independence about 321 seconds earlier than Auto. In a 1024-wide client I gave up direct control while at Rose, returned to Oak, paid twelve sugar and saw one reunion party. Reload preserved the two managed nests. The short notice during the Auto case expired during a click on this host. That scenario still needs replay. The separate built-in story counted a living independent branch as a loss. Keep it open until retested.

In a [two-founder contest](research/shared-sunrise.md), an observer can discover the arriving claim at +152 and join the contest for Laurel. The student reaches the east seed a second sooner than her teacher. A missed pickup still leaves a west seed that can shorten recovery. The stock and defense of the neighbors determine whether raising yield will be worth it.

### One choice, one receipt

For a fresh delegated shared nursery only, the six stated actions and charter can now travel in one order. The server validates the entire sequence. Interrupting it, changing the last action or retrying an acknowledged order cannot earn a partial or duplicate payment. A manual start still permits a decision at every step. In [the paired trial](research/frontier-lesson.md) eliminating 12 round trips across two arrivals shortened the wait to qualify. The worker deadline still failed in all four runs. In [the one-minute established test](research/frontier-established.md) even the easier case missed 38 deadlines. A second run missed 109 despite fewer writes. Both the incentive and the infrastructure need further work.

The combined build `372090cfb06a3eabedf1` passed 89 focused tests. `node tests/campaign-run.js trail --at 0 --save /tmp/oak.json`, then `python3 tests/frontier-flight.py /tmp/oak.json` exercised the invitation, real commands, a taught trail, resume, a late thirteenth profile and the offline launcher. The first attempt timed out settling an empty day at 30 wall seconds. The next measured the first landing separately at 34.07 seconds. The other requests retain their short timeouts. The private game stayed intact throughout.

## Independence is not extinction

*16 December, 06:52 UTC. Automated Chromium and controlled replays on build `b8ee056f74e2c332e9d9`. Synthetic colonies only.*

In **The last two sisters**, visit Oak Hollow, select Rose Garden, grant independence and press Play. The old ending reported that Rose had fallen at tick 2,414,701. All five young and both healthy workers were still there. The story now follows the same colony through a change of control and requires a local birth for its emergence report. A visiting worker, a migrant or a replacement queen cannot take that credit.

The real controls kept the story active on Oak at tick 2,414,723. **Back this branch** returned to the same garden, still in play at 2,414,738. Returning home left the prior campaign and archive unchanged. Reproduce with `npm run test:browser -- rose-release founder-link earth`. The Earth fixture formerly showed a raid from an allied nest. It now sends actual Red workers. I repeated the Atlas journey down to a named worker, through both shipments and across the creek.

At 1024 pixels I could compare the Sun prediction (+15% upkeep) with the actual founder’s first worker (+17%). At 1280 the delegated family matched its −7% estimate. [A separate flight](research/conditional-flight.md) showed why nearby control still matters. Rose could not sustain 22 sugar until departure. At 21 it withdrew. A second attempt launched a queen to Willow Creek unless a reunion arrived in time. One tick changed who owned that daughter. Equal inheritance survived all three histories.

On the [American River](research/shared-sunrise.md), a worker bringing back a seed had five seconds to change the last planting. Finishing made Laurel rich enough to attract another attack. Waiting kept it safe here. Calling the nurses at +800 also held it. Waiting until +833 failed. The field now points out the visible guards and what a defense costs.

The focused run passed 46 checks. The full run at the earlier broken commit aea5166 ended with 1,401 passes out of 1,404. All three failures named the omitted compressed frontier inputs restored in a1bfb3b. Two other campaign failures remain under repair. Releasing both endpoints can lose an inbound relief worker, and a precisely timed change of government can erase a breach.

## Keep command during the flight

*16 December 2026, 07:07 UTC. Agent tests, matched scripted orders and Chromium controls. No player sessions.*

An earlier browser run timed out after pressing **Follow queen**. In the reproduction the command had already spent ten sugar. Painting the ground blocked the next frame for most of 28.289 seconds. When we painted a lower-resolution yard first and finished it in a worker, the first long task fell to 3.157 seconds. At Rose it went from 27.051 to 1.999. **Fly over** worked before the finishing pass. [The rendering measurements](research/first-ground.md) give the CPU, limits and tested hardware conditions.

On integrated build `03c1ca55e82f35924e9e`, the yard and radar both used the 800×550 draft, then the same 3200×2200 image. Under contention the first appeared at 8.165 wall seconds, the finished image at 50.203 and the radar 51 ms later. With Worker unavailable the old synchronous renderer first drew at 25.428 seconds. The two final samples differed by 0.0044 per channel on average on the 0–255 scale. Loading all detail still costs time. The guided flight delivered both honeydew and peach on separate paths. The early meal and chamber branch produced three eggs.

[One dig or two at Rose](research/first-clutch.md) explains why the same food and two digs left a Canopy worker with two eggs and a Sun worker with one. The first room opened at 61.6 seconds. Rain was only 44 seconds away even though laying was 79 seconds away. A peach before rain beat both on egg count. **Sugar** now includes the actual extra egg payment. The price was already deducted. Only the receipt changed.

In shared play, [a pact at the ford](research/shared-sunrise.md) could save a neighboring colony with one second to spare. The same supply order tying two earlier claims lost. The aid client passed. An older full browser run still hit the 30-second limit on a day-old world before the first player could land. All three day-old landing checks now measure the replay separately on their first request. On `f5ca241000ec2f636a88` the first join took 10.26 wall seconds. Three browser contexts then contested the aphid bed, restarted the server, reconnected and held off four claims. The fifth broke it. The 30-second limit on ordinary orders stayed in place. These times measure this machine under varying load.

The two focused Node runs passed 57 and 24 checks with overlap. The older broad browser run also timed out navigating the routed localhost pages for biology and border. Repeat through the runner’s HTTP origin. A 401 interrupted GitHub access from 06:55 to 06:58. The issue page still showed the same six open tickets at 06:56. Authenticated GitHub confirmed them at 06:58 and 07:06.

## Teach a stop and walk away

*16 December 2026, 07:14 UTC. Agent controls and matched simulations, no human sessions. Solo build `49b8a4a67606c85fc476`.*

A nurse who learned the trail used to copy only the walk. What if I also teach her what to do with the load? I started the browser from an earned v7 save at t=71.03. Worker 01 had brought a moth piece, fed a larva, dug and traded routes with the future 02. **Compare trails** showed a seven-second saving. I took the shortcut, taught the stop, canceled it in Brood, taught it again, saved and reopened. The first attempt at this test had clicked a hidden control under the panel. The replay used the open panel. I took 01 off Peach at 91.47, accepted Plum with 19 left at 105.47 and checked back at 212.33. Sister 02 had delivered protein and served the second meal. The first larva's line still correctly credited 01. The scouting prompt repeated its warning about leaving Peach. The test used 4× for the wait and paused to inspect, so it cannot settle #17's normal-speed pacing question.

Reproduce with `node tests/meal-school.js`, `node tests/scout-meals.js` and after building, `python3 tests/teach-meals.py`. For each comparison restart from the same earned state. Times below are game seconds on Oak 42.

| Order for 02 | First moth delivered | Meal 2 | Final moth pickup | Worker 04 |
| --- | ---: | ---: | ---: | ---: |
| Haul only | 201.20 | 233.47 | 210.00 | 473.43 |
| Teach the stop | 201.20 | 210.80 | 223.17 | 450.77 |
| Skip the first stop | 201.20 | 233.43 | 210.00 | 473.40 |

The stop advances 04 by 22.66 seconds, at the price of a slower harvest. On seed 8 it advanced the second meal but delayed the third from 278.10 to 286.03. On 73, 01 fed the larva at 182.57 and the lesson made no difference. The existing pupa 02 still emerges at 180. Only larvae eat. A demonstrated delivery and a subsequent feeding on the very same trip are required. A matching patch name alone cannot earn the stop.

With the lesson active I sent 01 scouting after a fruit return at 85.1, leaving six sugar in store. Continuing to haul left 15 sugar and no new patches when 02 emerged. The full search found eight new patches and left five sugar. Taking the fresh fruit trail at 98.2 found two and left nine. All three got 02's meal at 210.8. The result is sensitive to the rest of the colony. On 73 the early switch brought 15 loads by five minutes against ten for staying and 01 fed before 02 could. This small sweep cannot rule out a dominant policy.

The same v8 migration also addresses [vacant ground](research/red-prey.md). Abandoning four harvested sources and founding there again had duplicated 24 sugar loads and 11 protein portions. A replacement colony inherits the surviving sources and their local ecological clock. It must learn what is left. No worker, order or report is inherited. A v7 ruin never recorded those amounts. Its first replacement uses the original board.

Two additional pre-change v7 fixtures cover a taught route with no consent to feed, and a garden before abandonment. The combined v8 browser run passed save failures, archive exchange, lesson and offline restart. Integrated Node checks passed 93 with a separate 21 opening checks. The later browser run reproduced serving after reload and brought the border case back through the shared HTTP test server. The earlier 128-case run still has failures, including the caretaker trip wait, a cold server response and a missing sweep action. A separate clean-index full Node run is in progress.

The biology-turn test now loaded via HTTP but missed its 90-second wall deadline while waiting for the move at game time 602.2. Inspect the actual simulation clock, speed and pause state before attributing the failure to the busy host. A fresh far-gold click still left the first prompt asking for another click at t=7.07. Doing so switched off Repeat. Keep that input as a toggle and repair the instruction.

## Eight active hours

**16 December 2026, 07:16:40 UTC.** Published progress to the owner 13 seconds after the minimum. The run started on 15 December at 23:15:06. Excluded three reconnects totaling 81 seconds. Git and the origin both point to 65b0720. A clean install and build from the staged tree gave matching page, worker and manifest bytes at the private HTTP preview. No public release, real player data or paid capacity was used.

The player can follow an individual from a first pickup to a delivered lesson and leave that job behind. A player who wants to feed earlier can also be the one who loses a race for the last piece. Daughters can become competitors, flood and heat can invalidate a rescue, and an abandoned fruit patch no longer refills just because a new colony arrived. The opening has a visible control failure on the farther scent. An earlier brood chamber or more sugar can be a bad exchange under attack. For reproducible comparisons follow [the nursery lesson](#teach-a-stop-and-walk-away), [a release](#independence-is-not-extinction) and [the shared crossing](research/shared-sunrise.md).

The scope remains open. In the older full browser run, 37 cases had passed and 12 had failed when sampled at 07:16:01. Reruns on later builds are separate. Some timed out on navigation, one waited for a trip that never appeared in time, another missed a rival scout, and waiting for a first server day exceeded 30 seconds. The clean full Node pass is pending. The earlier multi-client results are local synthetic evidence. They cannot establish shared population capacity. There are no new independent findings on enjoyment, voluntary return, long-run dominance or integrated end-to-end review. Preserve these exclusions.

Next follow far-gold through its first receipt, replay hostile raids after releasing a daughter, send an empty-patch report home before redirecting exports, profile the long server day, and verify the client failures against game time and response ticks. Continue independent work while external evidence remains absent.

## The message reaches the gate

*16 December 2026, 07:34 UTC. Matched simulations, earned campaign saves, local HTTP sessions and Chromium control checks. These are agent observations.*

**A sister leaving the tunnel.** In an isolated full-pantry trial the colony had reports of one load at the near Plum and a richer trail farther away. Reversing the two real counts without any worker visiting made the old standing supply line switch from the distant plum to the near one. At first the fix on its own sent a second sister onto empty Peach at 109.63. Worker 02 had already reached the entrance with the bad news while she was underground. Now an autonomous forager checks the latest news at the exit. She can change jobs there. A sister already out cannot hear it. On Scout reports, Old trail and Discovery, each test now gets a single return with news of empty Peach, a switch to the reported richer trail and one actual six-sugar convoy. The direct colony map and an explicit migrant's gift have different rules. Run `node --test tests/pledge-news.test.js`. This controls the reports, worker supply and known sites to isolate the decision.

A separate [flight to Rose Garden](research/honeydew-news.md) tied the same mistake to a real job. Worker 01 was 697 units from home and saw the last three drops. Worker 03 at home knew only about the earlier four and left to collect. An assigned Scout carries a change across that threshold home. Raising a low count from one to three without crossing the threshold leaves her exploring.

**Independence during an emergency.** At campaign 2582, three seconds before a theft, releasing Oak used to erase the consequence. With no intervention, its defenders keep 30 sugar and posting a guard leaves 26. Focusing on a distant patch takes local workers away. In that fork, posting a guard leaves 26 and holding leaves 22. Buying the same post is worth it only in the second case. Releasing the branch and taking it straight back or waiting four seconds cannot erase the battle. In Chromium the warning preceded release and the eight-sugar loss at Oak survived reload beside the real flood loss at Willow. [Reproduction and worker identities](research/kin-journey.md) include returning to independent kin when both ends of a migration change hands.

**How many workers to send.** In the heat story, the two-worker party at +56 takes Rose while leaving eight at Oak. Sending the queen at +108 loses summer. Waiting until +118 costs one delivery at Rose and still wins summer. Starting the party twelve seconds later lets Red repair. The small force misses, but a second pair at +113 earns a queen and Rose's first worker at +187.03 and keeps summer. [The five timelines](research/rotation.md#when-can-oak-afford-the-daughter) are reproducible with `node tests/heat-party.js --queens`. Players can now see time to entry separately from the theft deadline and the number left at home for the heat watch. A worker inspector credits a founding clutch only when the local age, brood and nursing records exclude a later batch.

**A public landing.** In the two Chromium forks the first check had looked for a Sweep button on the old tick. Waiting for the live server response at 822 exposed Rain's scout. Sweeping kept Vancouver Gully at 882. Inaction lost it. Order and rendering checks retain their own deadlines. [The longer paired replay](research/shared-sunrise.md) follows a surviving seed, a pact and a claim on more than one public route.

The integration passes on builds `dfca27a21928b9824c84` and `13f0e3bfe9b0262f9a7d` covered 77 and 86 overlapping Node cases. A separate exit and recruitment run passed 38. The first build passed the seven-site Atlas and Vancouver checks. Three daily polls or joins in the restart case completed in 13.98, 18.81 and 23.70 wall seconds under contention. The history assertion then failed. It expected Cinder and four guards. The real record and a fresh server replay both show Sable at 4002 and 48 guards for 132 stock. The outcome after rejoining is still under review. Another test mistook the local terrain worker's object URL for a network request. Verify the actual worker identity on a fresh offline installation before accepting that fix. The older suite also exceeded 30 seconds navigating the fungus campaign. The suite, general balance, capacity and human response remain unresolved.

### A farther scent at normal speed

A separate uninterrupted Chromium run for #17 started fresh at 1× with the farther gold clue. At 0.67 the click was accepted, but seven seconds in the game still requested another click. The second click canceled Repeat. Teaching Plum at 32s and reaching the marks for Pantry showed a flight review before the player could possibly pay. At 166s there were still no sisters and no protein left. The missing four-worker threshold was discoverable only in Atlas.

Worker 02 emerged at 180 and the two workers were visible on the same trail at 192. Her first Plum cargo arrived at 207. Feeding after a Moth run at 241 led to 03 emerging at 323.8. The first call for help on Beetle failed because 01 carried fruit. After deposit, help succeeded. The selected 02 spent 296.6–304 idle under hand control until T. At 335.5 all three were busy with 13 deliveries, 15 sugar and one protein. This is evidence against declaring the first five minutes idle-free. Correct the prompt and flight advice, then try a different start and repeat the disfavored choice. This was an agent playthrough, with game seconds recorded separately from host time.

## The map and the return after three days

16 December, 07:35–07:54 UTC. Agent and Chromium observations. The two profiles, summer saves, sessions and positions here are synthetic. No human sessions. Times for loading and polling are wall time on the busy four-core machine. Times for ants and wars are simulation time.

The first map test could spend more than 30 seconds drawing ground on the main thread and miss the next zoom press. `tests/earth.py` now watches the actual layer drawn by the map through zoom and worker follow. Willow Creek first appeared with an 800-pixel draft in 15.073 s. The same layer painted full detail 37.723 s later. On the follow-up build `6edd749ddc4491dbfcfb`, first view took 5.51 s and replacement took 24.489 s. Worker 02 was still selected with her sugar. These are two observations under contention, too few for a speed claim. The finished map had to remain reachable, and a delayed paint for the old gate could not repaint a relocated colony. Three cache tests passed. A separate real web session at a nested path restored the saved colony offline, used the local painter and declined an unavailable server. The web request check admits only observed painter object URLs from the right origin. Independent Handoff, Fungus, yard worker with fallback, and desktop Orders cases passed with HTTP. Two of these had timed out while intercepting the initial page in the older run. A separate interception test recovered from a click timeout, showing eight sugar lost without a response and three Red workers lost with a counterattack.

`python3 tests/server-return-browser.py` used two clients and SQLite. Earlier checks hit a 30-second harness limit on a whole day, then failed on the old Cinder account, then timed out on a menu click under low CPU priority. Only the explicit day gaps now cover the client’s full catch-up deadline. On the successful run the day jumps took 26.47 and 26.91 s and the third day with a restart took 14.86 s. The diary after return named the ally, lapsed pact, both teams spent, 48 guards called for 132 stock and Sable taking Mill pond at 01:06:42 on Day 1.

The former ally resettled at site 123. With the server stopped we copied that complete world and synthetic sessions to two isolated branches, restarted both and rebuilt at 126. Both sides pressed the same ordinary claim controls at Cape Clearing. Grove 1 always sent two waves as soon as it could and Grove 2 sent one after its first harvest. A normal landing kept 72 stock and sent waves at +15 and +45. Grove 1 held Cape Clearing at +60. Spending 12 stock to send both waves immediately let Grove 2 keep the site instead. Both clients and the authoritative state showed the reversal. This establishes a cost of acting early for these opponents. It does not measure real retention, large-world capacity or the best response across other sites.

Next, reduce the catch-up delay while preserving that loss and both outcomes. Finish the suite on a combined revision. Replay the opening with a real second worker who is already busy when called.

## Following the first scent and paying for a detour

16 December 07:52–08:13 UTC, agent play and headless experiments. Production candidate `b001a3ae9c693c4607a3`. This session lost 12 seconds to a transport reconnect at 08:02:02–08:02:14. The preview page and browser experiments were still running afterward. No other people or player data.

In the [1× visit](research/first-click-review.md), pressing the same scent again at seven seconds stopped Repeat because the objective kept telling the player to click. Replayed at accelerated speed with a fresh context using `python3 tests/scent-order.py`. The near and far scent now have different receipts. The far order was still visible as Peach appeared. The first named Plum showed the actual price of Pantry Lane. When the three marks came home without enough workers to launch, the field sent us to Brood. The northwest protein choice remembered a sighting the worker had already made. The one-click moth order and the option to interrupt it remain.

The combined rerun passed the same control sequence, then `ui-ladder` and `border`. The opening had 17 visible HUD buttons in total, at most six menu buttons, no Atlas. Six workers revealed Atlas with one notice, including across reload. The older colony focused at 507.2, returned at 548.2, launched and settled Pantry at 575.67. This different start could pay. Check the second worker, alternative openings and lingering manual idle before closing #17.

On Lean 73 the fruit Focus also had a staffing price. Workers 01 and 02 could lift Beetle #10 at +8.6. Switching them immediately to Plum #18 produced 13 deliveries by +180 and 104 by minute 30. Waiting until +9 let them lift first and produced 17 then 107 deliveries. A different direct path before immediate Focus broke the pair but delivered 23 then 111. Orders warns about both sisters leaving or the risk that one will leave. Neither the warning nor this one case makes delaying every Focus correct.

[Garden replay](research/silk-repeat.md) from the earned age-317 save uncovered four consecutive failed trips by one worker while other fruit got through. A trapped carrier now releases her Repeat. A witness outside the nest cannot tell her about other hazards until they meet at a gate. She can still take a direct order. The [last load](research/silk-last-load.md) needs a warning even when a patch is exhausted. At age +202.57 in that separate 1024×768 browser run, selecting another Focus, following Worker 01 and bending her laden return saved the last load by +220.13. Without intervention it hit silk at +207.8.

I repeated `node tests/silk-repeat.js /tmp/crossing.json --only marked-focus` on the working build using the saved Garden crossing. Worker 01 paid at +21.17, +48.60 and +76.03. The colony had 54 sugar at +80 but no Plum left, a new warning at +59.33 and one lost load elsewhere. An earlier bend saved only one trip. Compare the same traffic after a shift change. Also check the [descendants of an extra dig](research/clutch-workers.md) when incoming workers reserve egg space. These observations do not establish a universal best opening.

58 focused Node cases passed. The v7 broad run remains useful for finding failures. Its tests for Living Road, choosing a place, Missions and Nursery Lens timed out on activation or page load. The new biology run reached the 602.2-second target and passed. A separate alert expected a divider where the compact card now reads “5 larvae, no protein”. Correct that rendered-text check independently. Full combined and human evidence are still open.

## A call from the beetle

16 December, 07:48–08:21 UTC, build `da3bfdc5bf6d6fbd5e10`. Agent and scripted recovery from a real 1× client session. The earlier failed call was at about 268s. I forked the closest preceding earned save at tick 7965 (265.50s). This is an explicit choice at the same situation, not a fresh first impression. Run `node tests/lift-call-run.js`. All seven policies cover the next 45 seconds and use ordinary commands on both clocks.

| Orders for 02 | 01 stored sugar | Lifted | 02 waiting | 02 idle | Sugar | Protein |
|---|---:|---:|---:|---:|---:|---:|
| No call, or C then cancel | 274.23 | — | 45 | 0 | 16 | 0 |
| Wait until 280 to call as before | 274.23 | 285.07 | 19.57 | 13.70 | 14 | 1 |
| C before unloading | 274.23 | 280.10 | 14.60 | 18.67 | 14 | 1 |
| C then T, or C then follow 01 | 274.23 | 280.10 | 14.60 | 0.03 | 14 | 1 |
| T alone | 274.23 | — | 2.30 | 0.07 | 18 | 0 |

An early call alone converted waiting into **more manual idle**. Worker 02 can hand the next job to the colony while keeping the lift. Auto alone left the beetle to continue earning sugar. In the 1024×640 browser replay, I used the goal to call, cancelled on the dock, pressed C and T, then saved and reloaded with no elapsed ticks. The status kept both orders. 01 stored two sugar before turning back, both workers carried protein and they resumed by 292.23s. The run used the actual v8 autosave. `python3 scripts/test-browser.py --jobs 1 save archive lift-call` also exercised this on the joint build. A visible cost remains, including the initial wait and missing a fruit trip. The 1× session still had other waits. Keep #17 open.

The other v8 fixture has a queen announced for Pantry Lane. The exploit was switching to Oak, switching back immediately and restoring care at 1132.03s while paused. That pushed 1157 to 1178 with no time or provisions spent. `node tests/clutch-reunion.js DIR shade-fruit`, after the [earned worker histories](research/clutch-workers.md), now launched once at 1157 after the same reversal. If I backed the richer Oak at 1112, I could instead spend 12 sugar, lead both colonies by 1137 and restore care at 1138. A migrant blocked control until 1151.1, leaving 5.9s to decide. With no intervention the queen departed at 1157 and kin owned Pantry by 1192. Holding actual control through the deadline cancels her plan.

The two v8 saves load without invented calls or holds. All 37 cases in `tests/save.test.js` and 63 focused cases passed, including interrupts, malformed saves and commitments before a third sister arrives. Follow up on the stale inspector text during a call, controls when a relay crew is the only available labor, the wider browser run and live kin controls. No evidence of real retention.

## One guard short at Sunrise

16 December 2026, 08:21–08:48 UTC. Scripted local HTTP clients, seed 42, with a controlled server clock. The lead ran the first two-client build at 08:28, a map repair at 08:31 and the two subsequent versions after 08:39. The final solo web hash for this group is `9d645a7101cc7bf1762b`. Actual people have yet to try these choices. [Reproduction, costs and loss receipt](research/ford-guard.md) · [first seed race](research/seed-race.md) · [locator and exposure](research/frontier-locator.md).

Two qualified colonies spent stock at Ford and Heron. Ford paid for a daughter, taught the ledge and sent the next worker toward the east seed after paying for another daughter and dispatching five guards. At 213 the player saw **one guard short** on both the World card and the actual ground. Heron’s paid claim made the return time matter.

| Worker 2 at 213 | Claim | Observed by 224 |
| --- | --- | --- |
| Take east cache | Due 223 | Return at 223 loses the tie. Heron takes Ford. The former owner alone can read which worker was due back |
| Home, empty | Due 223 | Worker home at 219. Ford survives with its daughter and zero guards |
| Take east cache | Due 224 | Seed arrives at 223 and pays for real. Ford survives with zero guards |

A one-second delay by the rival reversed whether taking a seed cost the whole nest. The buyer can see the current footing and the time left from a USGS aerial of the American River. Lake Natoma and Sunrise use mapped locations. Flood clocks, trails, nests and rivals are simulated. The narrow locator passed at 390×844. The wider world still needs a crowding pass.

I saw three defects on the way. An Atlas update detached the route while I was following the worker. After a held press survived a countdown change, another refresh detached the landing map. I extended the same protection to the landing choices and held a lake marker through a poll. A changed gate or occupation still replaces the action. Also, the banner promised five guards home after a real defense had spent them all. The replay now shows zero, the six needed for Auto and a completed return. The take, empty recall and delayed attack all passed again.

A prior terrain change left the Lake Natoma descent calling the painting function without its colony. Chromium reported an undefined obstacle list. I repaired the live layer and replayed five locations, the lake scouting and route decision, reload and random choice. Other HTTP replays covered the veteran projection, moving to Stone lip, the four mission trees, a nest viewing tool and the two aging worker alert. Focused groups of 73, 17 and 35 Node cases passed on successive candidates, with overlap. The older full browser sweep still has failures, including a stale setup for a Red warning, a Living Road using a depleted plum and an overdue campaign run. A targeted replay does not erase the suite failures.

### Two limits on multiplayer response time

[Three days after losing territory](research/frontier-contact-gap.md) used three one-day returns and compared 2,160 replay slices. Skipping impossible new AI searches retained the two different owners after resettlement. Removing the pending claim exception broke the result at second 90. [Eight local profiles](research/frontier-carrier-window.md) sent four timely choices, three stale ones and a returning client. Testing stale orders before scheduling payment cut the required writes from four to one in a shared burst. The expiry control took 448.0 ms against 193.4 ms previously. Day three also cost more on the wall under load. Neither test measures public capacity or latency at scale. The next check should overlap a returning colony with local and distant worker orders.

### Following the second worker to the pantry

At 08:49 UTC I replayed the first attempt of Living Road through Chromium in the same 9d645a7101cc7bf1762b build. Use `node tests/trail-mastery.js mesh --snapshot /tmp/mesh.json` then `python3 tests/living-road.py --snapshot /tmp/mesh.json`. The fixture starts from the earned established colony and uses orders to reach seven nests. The client accelerates at 8×. The separate headless retry occurs 120 game seconds later.

At 1,962 seconds into expansion, Pantry Lane's old plum had no fruit. My first recovery, two richest safe patches, left only one nest ready after 120s. The nearby plum pair also broke up. By +12s Worker 05 was escaping Red, 08 was escorting 03 and only 06 kept her cricket order. I chose 06 to lead that route and 08 to follow, leaving 05 the riskier plum. Rose Garden credited 03 then 06 at Plum 9. Pantry Lane credited 06 then 08 at Cricket 5. The final client confirmed both names. This particular strategy survived the first attempt. The client still needs to explain the cost of an exposed Repeat before the player loses it.

The staged terrain and server build matched the final two-client build byte for byte on the main page and service worker. Its combined 39-case group passed. The prior full-sweep Red alert setup needs new field observations. Its 1,351s now measures expansion time, with an additional 1,638 seconds from Oak Hollow. The old Garden warning was absent.

## A picker, a porter and a missing load

**16 December, 08:50–09:13 UTC.** Parallel preparation began before the previous checkpoint. Cloud reconnected from 09:11:32 to 09:12:03. The previous commit eeb80e0 passed GitHub run 49757334420. Issue and pull request review at 09:05 found the same six open issues and no open pull request. Agent observations below, without human participants.

At 1024×768 in Chromium, opening Orders on the earned [Rose Garden crossing](research/relay-silk.md) showed a 12s / 12s relay at Plum 18, with a web at the cache. I put a trail mark at (1240, 1020). Now the choice was 14s / 14s automatically or 15s / 13s at the bend. Worker 02 would pick and 04 would leave Honeydew 4 to haul. I chose the bend and followed them. The restored game reported two pickups at 352.70s. A separate client on the Oak approach saw the Red warning on Turn 1 and still lost a load at 5.8s. The field then said Red retreated. It took opening Orders to discover the interrupted relay, a misleading omission to fix.

[Paired controls, commands and times](research/relay-cache.md) cover two starts on the same fruit, the timing reversal, three approaches to guarding, and losing sight of the cache. A marked stop won the pantry comparison against Auto at 840s and lost at 820s. Focus equalled or beat both in those two histories. Keeping a scout out instead of assigning her to Nurse made the theft visible about three quarters of a second sooner. These narrow forks do not answer whether one colony policy dominates over a season.

- Replayed `node tests/relay-choice.js`, `node tests/relay-defense.js`, `node tests/relay-witness.js`, then `node tests/relay-silk.js FILE` and `node tests/relay-road.js FILE` with the earned save from `node tests/rose-spillover.js --save FILE`. A porter's collection after a leader's payment used fruit picked *before* that payment. It could not count as a follower's fresh pickup. Stopping the relay after a pass allowed 05 to pick again at +39.27s and pay at +55.97s for a genuine 01 → 05. A first assertion wrongly expected a released picker to stay busy. Checked the extra independent pickup and the later pantry payment separately.
- On a taught fruit route, a rush from three to six outbound workers for three remaining loads delayed feeding from 665.03 to 682.77s. Orders now warns of the egg about to hatch. An immediate raid still takes precedence. In a separate Lean 73 Chromium control, `python3 tests/focus-pair.py DIR` on the v9 comparison build, the plum order moved 01, 02, 04 and 06 onto fruit and left two protein carriers walking home.
- [Inviting three early](research/first-invitation.md) and [meeting again](research/clutch-reunion.md) were played through real controls at 1024×768. The welcome decision showed the reduced egg space. After the invitation the hint showed one free egg space and how to queue digging while fetching upkeep. An actual migrant and a paid reunion both survived refresh. The three-portion shortcut still depends on keeping its reporter and rations.
- The v10 cache ledger can lag behind the physical stack. `node tests/relay-save.js FILE` with the v9 engine at d168b03 and the new opening helper earned the pre-change archive at tick 25794 with a cached load. The old count stays intact. The build before final duty cleanup passed 136 focused Node tests. `python3 scripts/test-browser.py --jobs 1 --timeout 900 lift-call save archive clutch-reunion relay-cache` passed five cases including failed-save recovery. Ran the invitation case on the same earned Rose history. A later duty pass found a released carrier invisible to sugar reports and a working porter free for weather orders. The revised build 4609d949baac113e4f35 passed 162 of 163 checks on first run. The arrival test had added a room without increasing capacity. Fixed the test colony to seven places, then 15/15 relay-cache and marker tests passed. The browser sweep on an older build continues to hit navigation timeouts under CPU contention.
- The opening is still under challenge in #17. In a fresh review, Dig on an outbound Plum run canceled Repeat, brought her home empty, then encouraged choosing food during her walk back. Also pressing N too early at Moth canceled Repeat even though feeding was refused. Fix those before assessing opening pace.

## One more trip before the fruit ripens

**09:13–09:28 UTC, 16 December.** Cloud reconnected from 09:27:09 to 09:27:31. The simulation and map work ran in parallel with the previous checkpoint. GitHub verified 2d7bb26 on run 49761439713. Issues checked at 09:13 and 09:22. No new issues or pull requests. The relay duty expansion passed all 127 checks in 21 files. One 1024×768 Chromium pair now reproduces the first and third approaches from [the cache comparison](research/relay-cache.md). Leaving the pair alone lost a load at +5.83s. Standing on the approach and returning to Auto at +7.10s produced two porter receipts before the loss at +57.63s and ended with 31 sugar.

On the local shared server I could teach a second route, watch the daughter worker head toward a seed, and see her map still highlighting the previously taught fruit. The field, World and pin preview now distinguish the spare trip from the primary. [Six timed controls](research/frontier-spare.md) at the Ford changed both sides' next choices. Dispatch at 182 and the seed returns exactly in time for the automatic fruit check. At 183 Heron can win the fruit. Hoarding the pantry stops Worker 4 from leaving at 360. Paying eight stock and two guards to rear another daughter at 355 can send her back out.

- A narrow screen exposed a line crossing the list. Clipped the routes to the map, replayed the five sizes in `python3 tests/frontier-spare.py DIR` on the staged 92f0aaf3f0d7f3fe5481 build, and held the American River pin over a forecast update. The pin kept the right destination. At 09:26 the 183 branch finished in Chromium with Heron winning the fruit and Worker 4 on the same ledge. See [public anchors and actual distances](research/frontier-locator.md). The dots and nest locations are schematic.
- [A pair of orders after a day away](research/frontier-close-return.md) took 44.06 and 43.85 wall seconds on a contended host. The comparison took 82.38s on both clients. Gate checks now skip full garrisons and some impossible contacts within a single advance. Matched world, backup and 17 receipts. A different prior run had lower thread cost than this candidate. No general latency or capacity gain established. The delay before useful feedback remains too long.
- Passed 15 local server checks on contact, settlement, arrival and recovery, and 34 combined region and client rules in the staged export. Use `node --test tests/frontier-{spare,pins,flight,guard,natoma,sunrise}.test.js` and the server command in the paired record.
- Local HTTP with synthetic rivals tests message order and outcomes. Open problems include earlier return feedback, retention of an old route after conquest, persistent concurrent competition and independent capacity evidence. On the solo candidate an early N after a sugar pickup still destroyed an order. Retesting the correction along with the opening.

## Can I trust her to come back?

16 December, 08:50–09:43 UTC. Agent play, Chromium and command replays. Times below use the game clock. See the [skeptical review of the opening and both briefs](research/opening-review.md) and the [West Bend playthrough](research/west-bend.md).

### Give up the next peach

A passive first click left the same Brood invitation up for 98.5 seconds of the first two minutes. At 120s the colony had six deliveries, fifteen sugar and no larva fed. An ordinary click still repeats. The new offer after a second delivery pairs a route for 02 with a *visible* savory scent for 01. The player can ignore the offer and keep the fruit.

On a fresh seed 42 at 1×, `python3 tests/earned-opening.py turn DIR --seconds 120` showed Teach route at 21.47s and Teach & turn NW at 39.13. I accepted by 45.93. 01 carried protein at 55.03. I queued one meal by 62.13 and she had fed 03 by 78.33. She returned to Moth. At 120.07 she had made four deliveries. Seven sugar and one protein remained. The run took 216.5 wall seconds with this host's load and captures. This gives up two receipts and eight stored sugar for an earlier meal. Pupa 02 still emerges at three minutes. Feeding changes the future of larva 03.

At West Bend, pressing Seek while surfacing used to issue another exit command and leave 01 idle. The repaired order checks what is visible when she surfaces. A manual turn wins over the suggestion. Replayed the saved tunnel on a one-trip run. The worker turned northwest at 38s and delivered by 57s.

### A refused meal and a real stop

I reproduced the earlier [twelve results](research/rejected-meal.jsonl) byte for byte by copying `tests/rejected-meal.js` into an export of eeb80e0. A refused N just before a legitimate N on pickup left one delivery and 89 manual idle seconds on every seed. On the candidate, run `node tests/rejected-meal.js`. With or without the refusal the pairs match at 30, 60 and 120s. With N on pickup, seeds 42, 77 and 110 finished with 3, 4 and 4 deliveries, one meal each and zero manual idle seconds.

Round two exposed two more losses. N could replace a chamber on a sugar return with no stored protein. A valid meal from stores could also erase excavation already underway. A refusal now leaves both jobs alone. Z stops the worker. I changed the egg forecast test that used a failed Feed as a substitute for Stop. It now checks each separately. All 17 cases in `node --test tests/{first-dig,egg-window,nursery-dig}.test.js` passed. The broader run had already started with the old assertion.

### Two ways to pay for a chamber

Staged web build `63c5e883d38a3ec3d42d`. Run `python3 scripts/test-browser.py yard-food return-dig dig-meal save archive`. An earlier run read the game before the page had initialized. These tests now wait for a live colony. On the first return test “Your first plum” also obscured the accepted job. The journal now describes the active dig order before offering another trip.

- At 8s on the old v10 distant sweet trip I queued K. Choosing Return empty opened the first chamber by 23s, without a food delivery. A fresh attempt kept the queue through reload. 01 was carrying Plum by 14.97 and digging by 38.43. The matching tick replay puts the start at 38.37s and the opening at 43.37s. She had delivered twice and was still repeating Plum at 78.23. Each branch paid one sugar for three spaces. Digging takes five seconds at the work site. Travel takes additional time.
- With the moth I pressed N while digging at 28.67. A reload preserved progress. I skipped the meal, restored it and resumed. She was feeding at 35.77. At 67.73 she had delivered twice, fed once and dug once. The job still pointed to Moth.
- With the scent overlay initially off, Y then Tab and Enter chose the northwest of two savory scents from four visible labels. The worker made a second delivery by 57.17 after one meal. The test checks the pointer targets against the keyboard choices. Screen reader comprehension is untested.
- The v11 migration keeps real v10 nursery stops and rejects impossible queued digs. The fixture comes from `tests/dig-save.js`. An earlier five-case Chromium run passed save failure, archive, unloading, meal-stop and redirect. A separate 96-case focused simulation run passed.

None of this measures whether a new player wants to keep playing. The opening still has long trips and little evidence that people notice a better task while Repeat is active. The next challenge is the first shift change at three minutes. Will the player actually watch a sister repeat a deliberate turn, and what is worth doing while she works?

At 09:47:45 UTC all five staged Chromium cases passed in series. In addition to the three outings, the run checked corrupted and newer saves, restart, download, two tabs, extinction and restoration in both directions. The full Node run and a separate older browser sweep were still running. GitHub had six open issues at 09:41. The human observations table remains empty.

## When the last place goes to a migrant

**09:48–10:01 UTC on 16 December.** The frozen first-session build at cd57abd rebuilt identically in a fresh Git export. The first attempt could not create the home npm cache in this workspace. With `npm ci --cache /workspace/.npm-cache --prefer-offline` the five-file digest matched. I verified the pushed SHA and all three files checked on port 3000. [GitHub run 49768171243](https://github.com/samcorcos/ants-of-earth/actions/runs/49768171243) passed. Checked issues at 09:49 and 09:59, with no changes.

### Sending a queen and bringing others to her

On the next staged game `465affb1544276171e18`, `python3 scripts/test-browser.py --jobs 1 --timeout 1050 compare-flights relay-defense first-invitation` passed 3/3. The index build matched the tested page and service worker. 133 related Node tests passed during assembly and 23 passed on the exported index. All observations are agent play.

- **Willow Creek.** The old comparison hid the third family below the fold and Tab could stall in a closed disclosure. At 1024 × 768 the three offers, 10 sugar cost and empty pantry after launch all fit. Tab reached Canopy walkers. Enter paid the cost. The paused story stayed at 3089 through launch and choosing a patch. After Play, the camera reached Willow by 3151.23. The new worker made a delivery. Returning home restored the original colony's controls. This trial starts from a built-in turning point. Ordinary flights continue once launched.
- **Rose Garden.** At the same age of 61.6, after a meal and one dig, Sun's expected upkeep before laying was two sugar and Canopy's was one. This made another dig risky for Sun. Inviting three occupied three places immediately. The preview showed one place left for the next egg. [Follow the early and late invitations](research/first-invitation.md).
- **The same fed pupa.** The old simulation drew size genes from the number on a worker's badge. Inviting three could turn an ordinary worker into a beetle lifter. Now the [three Canopy branches](research/native-arrival.md) give the same 0011 / 1110 at 268.7, regardless of whether she is 03, 04 or 06. These are game inheritance rules. The change affects future emergences and keeps existing adults intact.
- **A migrant at Oak.** Rose 03 became Oak 11. At 3843 she had delivered 15 times. At 5508 she had delivered 29 times and the nest was on its third queen. The [family record](research/family-record.md) distinguishes her from the new queen's own daughters even if the generations match. A [vacant job](research/field-turnover.md) covered by a living Auto carrier can now spare the next recruit a redundant assignment. That calculation is checked again on emergence.

### Moving a worker can break a promise

The relocation list used to offer a picker and porter who still had work at a cache. On the 2424s wood ant turn, Move, Contest and bud offers now tell me who is still working. Stop frees the picker once her last load is clear. The porter finishes the stack. A separate replay lost both Plum portions to a field interruption by +2.23s even when I kept the crew together. A protected assignment does not protect fruit from Red. Run `node --test tests/relay-departure.test.js`.

From an earned 820s Oak, I marked the bend at (1786,1054). Leaving the crew alone gave a report at +7.03s showing one missing and one uncollected. The link opened the right report in Orders. Moving 01 to (1752,1088) protected the approach long enough for a first pantry receipt by +31.47s. By +63.17 the relay had handed over two loads, lost one and left one uncollected. Turning the workers loose earlier would have freed them for other jobs.

The [Lean 73 replay](research/lift.md) adds another challenge to #14. Ordering a fruit rush immediately interrupted a beetle pair. Waiting nine seconds for them to pick up gave four more loads over the same first three minutes. The direct trail changed the result again. This is one case. The study across opening types, seeds and patch choices is still running.

## Four seconds to change the fruit run

16 December, 09:51–10:19 UTC. Scripted local play. The old browser test looked for a raid at 1351 on the wrong clock. I could not reproduce its Plum #18 claim. I followed a new start from the established colony at 1638 through 1,632 more seconds of play. At world time 3270 in Willow Creek, Red saw 02 carrying Plum #9. Worker 05 was still approaching it. Free carriers could change course. A committed Repeat needed its own order.

```sh
npm run build
node tests/campaign-run.js trail --seed 42 --legacy-start --at 1632 --save /tmp/creek.json
node tests/creek-warning.js /tmp/creek.json
python3 tests/red-region-alert.py --save /tmp/creek.json
```

The first version named 05 and still hid both other fruit choices below the fold. Now click **Your trail was spotted**. Orders shows the sighting on the map, the exposed patch and the alternatives. Inspect 05 to take over. Focus changes only free workers. These are last sightings. A red ring gives no live position for a hidden scout.

| Response | Second report | Raid departs | Red workers | Nest deliveries by +95s, cumulative | Sugar at +95s |
| --- | ---: | ---: | --- | ---: | ---: |
| Keep Balanced | +4s | +26s | 01, 04, 06 | 71 | 29 |
| Take 05 and repeat Peach #11 | +20s | +38s | 02, 03, 04 | 71 | 29 |
| Focus Peach #11 | None seen | None seen | | 78 | 43 |
| Focus Peach #13 | +65s | +74s | 02, 03, 06 | 74 | 35 |

All four forks repeated those outcomes with reloads at +2 and +32 seconds. No worker died in these 95 seconds. One detour helped, the other drew a different party. This says nothing about the next harvest. In Chromium at 1000 × 650 the three Focus and Balanced branches had the expected parties at +32 and +85 seconds. The exposed patch and both alternatives were visible together. The final staged build was `7a128d2f7db9309c16cd`. The run finished at 10:19:01.

### An invitation buried by the unlock

The older v7 combined run ended at 10:02 with 1,355 Node checks passing and 98 of 128 browser cases passing. Some failures involved page navigation under load. The Creek test assumed an old raid. Rose Garden exposed an interaction. On a four-way retry, Solo lift, UI ladder and Played founding passed, while Shoreline waited for an invitation covered by the first Supply routes lesson. I reproduced that at age 39 with the game paused. Workers → Invite sisters still worked.

Choosing Dig here from the receiving panel now carries that intention into the single supply lesson if there is still an eligible donor. The button reopens the choice without spending anything. Ordinary and remotely dug rooms retain the Atlas link. No save format change. On a second four-way Chromium run from 10:13:48 to 10:16:59, Shoreline offered an invitation via the lesson. I accepted one worker by the learned 25s crossing. The rose repelled a ladybird, stored fresh honeydew and met the habitat objective. Grain window, Scouting sire and Founding passed alongside it. Run `python3 scripts/test-browser.py --jobs 4 shoreline grain-window scouting-sire founding`. The 49 focused Node checks passed. The earlier full v11 Node run had one stale Stop expectation in 1,665 checks. The corrected Stop test is in the focused run. The full suite still needs a clean replay.

## She remembers the turn after losing Ford

16 December, 09:29–10:24 UTC. Local synthetic clients. In seed 42 I taught (712,76) to the east seed. Heron took Ford at second 223, with Worker 2 at the post. After a cold restart, Laurel paid to retake Ford at 266. **Revisit Ford** showed the old route to the returning owner. The new worker had earned no lesson yet. A direct trip home at 280 made the first delivery four seconds sooner, then failed in the flood. Rewalking the old bend paid at 284 and again at 329 and qualified a daughter at 387 for eight stock and two guards. The old drawing alone could never earn her.

- [Repeat the cold return](research/frontier-memory.md). The local shared world is now v8. Only a future loss can carry a private drawing. The v7 fixture starts one second before the occupation changes. Its 60-second migration test checks what each owner can see. Existing solo saves remain v11. The two-client Chromium replay passed on the combined candidate, including a reload, reoccupation, live commands and family cost.
- [Return after a full simulated day](research/frontier-resettle.md). On two starts the same two players lost their gates to different rivals. Rebuilding can put their workers on the same crop or on separate plants. An empty plant no longer automatically blames a rival. The recovery comparison uses game geography and inferred terrain. It doesn't establish local natural history.
- [Earlier confirmation on a cold server](research/frontier-close-return.md). The first reverse replay failed on a reset. Missed progress reads now consume attempts. The primary reply remains required. The replay agreed on 17 receipts, backed-up state, accepted movement and a refusal after conquest. In the profiled pair all three clients got confirmation within 1.85s. Final replies took up to 155s versus about 99s in the control. This remains a serious latency problem. A held order with fresh state sent no extra probe in Chromium.

## Following a specific sister

At 1024 × 768 I followed Rose 03 from the [family record](research/family-record.md) as Oak 11. The camera followed her with sugar and her job stayed Auto Carrier. Delivery 15 became 16. The later archive at 1280 × 800 showed 29. I restored the earlier count and repeated the handoff. The worker's origin and traits persisted. [Choosing which sister to move](research/last-place.md) now includes the lost egg before a crossing. A large worker brought Beetle 06 in 4.8s sooner. Excavating during her trip can recover the egg at a sugar cost.

In the guided Canopy arrival the daughter first took a solitary worker to a beetle. Backtrack led home. A savory scent northwest offered Feed, then Skip meal while carrying. After feeding she resumed Repeat by 44.7s. Dig warned it would end that run. Leaving the trial restored the original live Peach order and unchanged save slots. Run `python3 tests/daughter-review.py`.

At second 2424 on the two-bend Plum trail the second cache lost both portions by +2.23s. The first cache paid at +32.3s and reached 30 sugar by +39. No relay also reached 30. The hint uses visible approach direction and stops the prediction at the fruit. It missed the off-axis loss of a picker. Try `node tests/relay-approach.js` and `node tests/relay-sight.js`. In `node tests/relay-move.js`, sending three left the crew at work. Releasing the workers let them finish the stack before emigrating.

### Looking closely at the nest rim

On a 314-tick approach in the 3D lens the original head, rear, food and foot links intersected raised stones for 13, 15, 12 and 19 ticks respectively. The revised walk cleared them. I rejected a version that stretched a foot to twice its length. In a wider synthetic sample 18 of 4,800 lower legs still crossed the surface. The paired browser control turned east with D and returned with H. Both versions delivered at tick 462. On shared software rendering the median of 14 synchronized samples rose from 119.8 to 130.5 ms. Both had five draw calls and 12,135 triangles at the median. No hardware performance inference. Run `python3 tests/field3d-rim.py` with `--compare` pointing to the previous build's dist directory for a paired comparison.

### Checks and an open ending failure

The combined candidate passed five browser cases covering the daughter, cold recapture, slow join, archive and failed saves. I ran focused groups of 92 and 46 Node tests and 111 on an export. With the family changes the 30 family-related checks and the real archive follow passed. The final clean index install produced `e518b0e8ecf99b637b48` and passed 40 overlapping checks, desktop first trip and Frontier replay. The latter rejected a stale order, took the reviewed one once and kept the identity through interruption. I started `npm run test:all -- --jobs 2 --timeout 1500` at 10:23:37.

The independent review found a real contradiction in Living Road. Two workers could ignore a newly marked bend on their returns and still finish the sharing objective. My local pre-fix run failed all four H and manual-bend cases for leader and follower. Both honest controls passed. Keep food credit and repair the shared trail condition separately. This checkpoint still has the defect.

## Two shortcuts and one honest road

16 December, 10:17–10:38 UTC. Independent agent challenge, local clients. The original rule promised that a second worker would pick up after a Repeat delivery and follow the same marked trail home. In the seven-site Mesh campaign it actually checked a stamp from pickup.

```sh
npm run build
node tests/trail-mastery.js mesh --snapshot /tmp/mesh.json
node tests/road-return.js /tmp/mesh.json /tmp/return
python3 tests/road-return.py /tmp/return /tmp/shots home follow early both
node --test tests/living-road-return.test.js tests/practice-return.test.js
```

The reviewer and I earned identical Mesh starts on the old and new rules. SHA-256 starts `7fd77a41b3a90819`. These are campaign seconds from starting Living Road. The common deadline is 120.

| Rose Garden on Plum #9 | What reached the pantry | Old result | New result |
| --- | --- | --- | --- |
| Start 04 at 56. Both follow (550,1490) | 02 at 65.33. 04 still unloading at 120 | 1/2 | 1/2 |
| Same pickup for 04 at 91.90. Press H | 04 via shortcut at 108.77 before the change, 111.90 after | Won | 1/2 |
| Start 04 at 50. Both take the bend | 04 at 113.40 after 02 | Won | Won |
| Mark (2480,1200) after both leave. Both press H | 02 at 43.17 and 04 at 72.10. Neither touched the bend | Won | 1/2 |

Real loads still pay. Replacing a loaded path now removes the marked trip, practice and speed bonuses for that load. Changing the next standing route while a worker carries the previous one leaves her alone. The first repair still gave the 25% speed boost. The next disqualified an honest H just 1.70 units from the correct entrance after taking the bend at 98.90. After repairing the last segment all five arrival timings qualified, including that H with a receipt at 113.37. H near the same entrance while a full loop is still due fails. Controls also cover a retreat, one-load detour, collinear stops, Trunk and Mesh training.

One browser replay started an empty Oak instead of the pickup and hit its 120s timeout. The test now installs its earned slot before game startup and verifies the initial world. All four Chromium arms above passed on `b1b4509dd61c46459df3`, including both shortcut results after save and reload. The export passed 105 overlapping checks and the nine separate practice regressions passed. A second valid seven-nest win via 03 and 06 at Rose also passed on the preceding candidate. The Atlas can still forget the decisive trips in favor of newer deliveries. A victory record does not yet let the player revisit every winning trail.

## Would you always pick the same order?

16 December, 10:26–10:43 UTC. Agent experiments for [issue 14](https://github.com/samcorcos/ants-of-earth/issues/14), starting with `8f53a91`. In an isolated yard with local rivals, take the nearest sweet scent, let the colony work and use the same rule to dig up to two chambers. At six adults with known sweet food, copy the yard. Leave Auto alone, Focus once on each known stocked source in turn, or set a fixed reserve. Selecting 12 takes two clicks while paused. No worker acts on the intermediate 32. Each branch ends at minute 30 from founding. No regional attacks, replacement orders or special treatment of depleted patches.

Run `node tests/policies.js --standing --all-sources --reserves --details`. The original 88 branches matched the earlier run with `--reserves` omitted. The [106 outcomes](research/standing-30.csv) include 18 extra trials at 12. Read the middle columns as **deliveries / sugar remaining**. All survived. ! means the summer objective was missed. The last column includes every single Focus, even on prey. A is Auto, N is nearest sweet Focus, F is another source by its displayed number (one above the CSV index). Ties share a cell.

| Opening and seed | Split at second | Auto | Nearest | Fixed 32 | Fixed 12 | Most deliveries |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Oak 42 | 606 | 111/31 | 110/29 | 108/25 | 96/3 | 111 A |
| Lean 42 | 609 | 110/25 | 105/15 | 110/25 | 99/4 ! | 115 F10/F16 |
| Crossing 42 | 606 | 99/8 | 98/6 | 99/8 | 92/0 ! | 107 F12 |
| Oak 73 | 653 | 110/29 | 110/30 | 109/28 | 98/5 | 110 A/N/F3 |
| Lean 73 | 646 | 101/7 | 104/16 | 103/11 | 96/0 ! | 112 F10 |
| Crossing 73 | 606 | 98/4 | 99/6 | 98/5 | 95/0 | 103 F10/F15 |
| Oak 1234 | 628 | 107/23 | 109/27 | 108/25 | 96/3 | 110 F5 |
| Lean 1234 | 608 | 101/9 | 104/15 | 102/11 | 99/7 ! | 111 F10 |
| Crossing 1234 | 607 | 103/13 | 99/5 | 96/0 | 93/0 ! | 107 F10 |
| Oak 12 | 606 | 109/27 | 104/18 | 105/20 | 98/5 ! | 109 A |
| Lean 12 | 606 | 103/10 | 104/13 | 104/12 | 97/4 ! | 112 F10 |
| Crossing 12 | 618 | 101/13 | 101/13 | 100/11 | 94/0 ! | 106 F5 |
| Oak 20 | 606 | 111/31 | 110/30 | 109/28 | 99/7 | 117 F5 |
| Lean 20 | 839 | 98/24 | 96/20 | 92/12 | 87/2 ! | 112 F6 |
| Crossing 20 | 608 | 98/4 | 99/6 | 100/8 | 93/0 ! | 109 F12 |
| Oak 77 | 621 | 106/21 | 109/27 | 106/21 | 94/0 | 109 N |
| Lean 77 | 659 | 101/12 | 102/13 | 103/16 | 98/6 ! | 116 F6 |
| Crossing 77 | 608 | 109/26 | 94/0 | 100/8 | 94/0 ! | 109 A |

Auto delivered at least 87.1% of the best on every start, even letting hindsight choose the other player's food. Its worst share after removing common deliveries was 82.5% on Lean 20. Short bursts tell a different story. Auto fell below 75% in ten first-three-minute windows after the order and managed just 16 against 32 on Lean 77. The CSV tracks prior deliveries in `before`, deliveries over that window in `first180` and its final sugar in `soon`. Empty pantry and Focus time are one-second samples since the split. Scouting and exposure count worker-seconds. Nearby counts all known sugar portions, regardless of distance.

Among the four common choices, there was another living colony with more final sugar in 9, 10, 14 and 18 starts respectively. Even requiring no worse results in heat, protein, adults, losses, deliveries, empty seconds, meals and sugar at three minutes gave 7, 4, 5 and 18 counterexamples. See Auto against Fixed 32 on Lean 73, then reverse the same comparison on Crossing 1234. Nearest won outright on Oak 77 and ran out of sugar on Crossing 77. Holding 12 left more fruit in the field than Auto in seven yards, yet missed heat in twelve.

### Is the fruit still there when we need it?

Run `node tests/policies.js --standing --reserve-late`. The [54 continuations](research/reserve-45.csv) start at minute 30. The two starting states per opening matched the corresponding earlier outcomes for every shared measurement. One Fixed 12 copy resumed Auto then. All survived. Totals below count new deliveries, empty seconds and outdoor worker-seconds over the **next** 15 minutes. The other columns measure the colonies by minute 45.

| Plan | New deliveries | Empty seconds | Outdoor worker-seconds | Sugar left | Workers | Cumulative losses | Summer wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Auto | 1,175 | 191 | 139,012 | 537 | 180 | 3 | 18 |
| Keep 12 | 1,088 | 671 | 129,458 | 133 | 180 | 4 | 12 |
| Resume Auto | 1,302 | 533 | 140,389 | 551 | 179 | 4 | 18 |

The switch beat Auto on final sugar in nine yards. It also left pantries empty for 342 more seconds in total. On Crossing 20 it avoided two losses. A permanent 12 never beat Auto on that measure of sugar. Neither the thirty-minute comparison nor this later switch covers real campaign raids, repeated Focus, every possible moment to change policy or what interests a person.

At 10:26:41, Chromium `python3 tests/desktop-orders.py` checked the visible costs before committing. Focus ignores alarms and pulls workers off scouting and escorting. The panel named eight available workers, Red 16s away and the open gate risk. The reserve button showed less buffer going down to 32 and 12, then more trips going up to 32 or resuming Auto at 36. It passed again in the clean combined run. On the newer Living Road build the Lean 77 comparison and Crossing 20 continuation matched these rows exactly.

## A missing plum, a returning sister and one second at Ford

16 December, 10:38–10:51 UTC. Agent replays with synthetic profiles. The new solo build is `11f2011ed2b9fd3b1e9d`. The first integrated build before the final muster correction passed 202 targeted checks. The staged export passed 422 targeted checks, including old saves. These sets overlap.

- In the earned wood yard at 860s, I clicked the Plum 18 cache at (1750,1062). Red now walks over to investigate an unguarded load within sight and reach. Leaving Worker 01 on escort resulted in a theft at +16.63. Moving her to (1718,1116) instead gave the porter time to collect both loads. The Chromium report said one collected and one missing versus two collected and zero missing. No global report of an unseen thief. Recreate with `node tests/relay-scent.js`. For Chromium, run `node --input-type=module -e "import {opening} from './tests/relay-yard.js'; process.stdout.write(opening(860))" > /tmp/Oak-860.json` then `python3 tests/relay-scent.py /tmp/Oak-860.json`. Test a posted guard and the cost of pulling her off escort next.
- [Return post](research/return-post.md) follows Rose 03 through Oak as 11 and back to Rose as 12, still with 17 deliveries and the same two parents' traits. Waiting for her to unload opened the Carrier post for Oak 17. Sending the elder instead left a vacancy on arrival. Travel warnings now price the trip in time left. Migrating before the first age sample used to replace 6,228 with 5,882 in one branch. A worker at zero seconds could still board at muster even after relocation was fixed. In the replay Guard 12 died at 4014.03 while 10, 07 and 01 actually left. Existing flights keep their original data.
- [Fine turn](research/frontier-aim.md) lets the player aim inside the marked turn with F, arrows and Enter. In two local clients, choosing (705,111) allowed the load to get back at 222. Ordinary alignment to (712,107) got back at 223 and lost Ford. Sending the spare at 183 earned a return at 195 and both crops. Also ran [the sap route](research/frontier-sap.md) through restart. Cottonwood taught a Moss return under a watch. Both payments and the public aphid bed persisted.
- Q also hides the ground-level scent in the 3D field. The older build let a following worker overlap her sister at the rim. The paired software-rendered run kept the same worker, cargo, position and receipt at tick 5979. At the measured sample, five draws stayed five and median triangles rose from 12,308 to 12,581. Median synchronized frame time went from 30.4 to 35.8 ms on this busy host. This does not establish performance on ordinary hardware.
- [Expired scout orders](research/frontier-sweep.md) took 17 writes instead of one for a burst across 16 regions. The planner now declines an expired sweep before charging it. Timing remains a separate problem. In a longer run at eight synthetic profiles, an order due at 3,703 ms arrived at the listener at 4,103 ms. A returning worker could no longer accept it. Two further decisions changed and all 800 replies still fell within 750 ms. Response time alone missed a real gameplay difference. Recheck through an independent listener and the browser's actual refresh cycle.

The larger run on 8f53a91 exposed three failures by 10:43. A ration disappeared correctly but the old test ignored the new moving rival. The corrected check passed the contested return and restart. Biology turns canceled a new story by leaving before decompression. Verifying the actual loaded story passed normally and with an extra 850 ms per decode. At the plum, pausing for the corner card could freeze first contact over it. Waiting for the card instead missed the affordable window once in two trials. The same plum badge changed to Review Pantry flight on the real return. Clicking it worked three times and again in the staged build. That export also replayed both biology outcomes, feeding at 93 and 62 seconds.

## Stay for the next peach or leave now

16 Dec, agent play only. Issue [#17](https://github.com/samcorcos/ants-of-earth/issues/17) remains open. The old one-click repeat is still available. Test what a second order can buy. From a fresh Oak Hollow at 1×, click the near sweet scent at about five seconds and wait for two receipts. The green line retraces the paid walk. Choose **02 · Teach Peach** for another load with 01. Or choose **01 · Seek protein** to teach the same walk and turn 01 toward a witnessed scent, then queue a meal with N at the moth. The short coral line gives the bearing only. Y offers both choices by keyboard. If 01 is already carrying something, she delivers it first.

Two uninterrupted, separate Chromium profiles at 1×, with no speed changes, on successive opening candidates. The turn used the earlier wording, the control the revised choice. Neither required a hidden source coordinate. Use `python3 tests/earned-opening.py turn /tmp/turn --seconds 324` and `python3 tests/earned-opening.py sweet /tmp/sweet --seconds 506`. Wall time 10:49:43–10:55:22 and 10:58:24–11:07:11 UTC. Times below are the game clock in seconds.

| Observation | Teach and turn | One click only |
|---|---|---|
| First order, first receipt | 5.93, 21.53 | 5.43, 21.27 |
| First feed | 74.7, after turn at 42.97 and N at 53.10 | 210.7 |
| At 120 | 7 sugar, 1 protein, 4 receipts, 1 fed | 15 sugar, no protein, 6 receipts, none fed |
| At 180 | 10 sugar, 1 protein, 7 receipts, 2 fed | 20 sugar, no protein, 9 receipts, none fed |
| 03 emerged | 314.67 | 450.7 |

Pupa 02 still emerged at 180 in both. Her first paid Peach in the turn run was at 196.30. Protein advanced **03**, the first feedable larva, by 136 seconds. The control stopped paying at 359.5 and was still at 20 receipts at 506. A choice at the gate helps. It leaves long stretches with nothing required of the player, including a 131-second gap between actions on the earlier text-only route. These observations do not establish a fun opening.

`node tests/window-plan.js` (11:02:30–11:02:50) used the real controller for 48 branches. Teach after two, turn after 2/3/4/6/8/9, or teach and stay, or keep hands off. In the turn branches queue both a meal and excavation at protein. Seed 42 at 520 seconds had four adults for two loads and five for six, despite the two-load plan feeding at 71 instead of 142.2. Seed 73 reversed those counts. Seed 1234 had only two with teach-and-stay and four with hands off. This compares whole plans. It does not isolate one button.

The first layout lost a compass glyph and crowded the scent with a receipt. Moved the receipt and checked the rendered choices. At 11:07:02–11:09:18, site `555e6d800270fe0e4d23`, `python3 tests/opening-split.py` used the actual painted choices and Tab/Enter at 1366×768 and 1024×640. At 4× both fed, dug and returned to the moth. Keeping load three finished with four receipts and eight sugar at 93.13, the earlier turn with three and six at 75.10. The launcher and same-frame keyboard checks also passed.

### What escaped the focused runs

From 10:23:36 to 11:07:41 UTC, clean install at 8f53a91, `npm run test:all -- --jobs 2 --timeout 1500` failed. Simulation passed 1,712/1,712 and Chromium passed 143/152. The following are individual follow-ups, not a green rerun.

- The plum hit target, travel story timing and frontier spill text passed after the corrections recorded above.
- The local launcher denied its own generated terrain worker and recording playback. Allowed blob URLs only for workers and media there. Replayed a restored delivery and played the actual video with synthetic microphone input. The terrain case increased 800 to 3,200 and its synchronous fallback reached 3,200.
- A same-frame Q then Y left the wrong food menu. It now checks the current scent state. Verified a denied N and two paid loads. The camera test had assumed K abandoned a trip. Checked both queuing and choosing Return empty. The restored Peach prompt hid the route comparison and nursery. Replayed comparison, teaching, stopping, reloading, scouting and the first feed at 210.8 on the repaired candidate.
- Two failures still under investigation at this checkpoint. Harvester tried to hash a path. The relay web timing changed with the worker lineage. Reproduce with a witnessed passage before changing the expected outcome.

## The next pickup can cost a gate

16 Dec, synthetic profiles and solo agent replays. No public server. Exact index build `cf6fba2911465405572c` matched the combined preview candidate. 337 focused Node checks passed by 11:16:40 UTC. The combined browser run from 11:12:53 to 11:14:50 passed frontier-correction, frontier-rotation, frontier-crossing, park-grain and harvester. With the tide wait and the new earned spider warning, frontier-rotation and relay-cache passed from 11:15:13 to 11:15:31. All nine failures at 8f53a91 have now passed individually. The expanded suite still needs a clean rerun.

* [Willow Creek to Ford](research/frontier-crossing.md) shows the actual local return at the same river bend. Land at Ford and take the ledge or cross directly. The first ledge order at 60 returned the east seed at 74. In a second profile Ford was occupied. Heron left at 103 and paid by 112. A later direct crossing from Ford at 114 paid at 124. The map and bridge point are measured. The ledge, food and flood are game rules. No private trail or selection entered the shared command.
* [After this load](research/frontier-rotation.md) costs one shared stock and changes the next trip only. With a later attack, paying to switch held Ford with 49 against 46 for staying. One second earlier the paid plan lost Ford. Recall held it with 45. On seeds 5 and 7 switching lost a stock even with the later attack. Four of nine compatible openings in a sixteen-seed scan gained stock. The other seven had an occupied site or missed the training window. The two clients used temporary accounts and a stepped clock through restart.
* [Timing under load](research/frontier-crowded.md) failed for 4 profiles over 75 seconds and for 16 over 36 under host contention. Preserving every receipt still left a late player seeing a changed result. A refused steering or sweep order now prompts a read, limited to one per 750 ms. Both false controls disappeared promptly with the refusal intact. No duplicate order. This tests scheduling. Capacity is open.
* [A harvester's gathering hours](research/park-grain.md) turn a local detour into a choice of which sister to send. River north at 232 gave Direct seven dry seeds and the rim five. At 585 the same routes gave five and six. Six can pay for a damp shelf. At River south both gave six. The independent harvester driver now hashes file bytes. The original failing build passed through 441 holds, 75.12 worker-seconds saved and a release.
* On the current lineage, Worker 05 waited for a beetle partner at +60.4 and lifted at +60.8. The fourth spider passage happened at +149.8. The v10 setup at +133 could no longer show an active warning. The driver now requires the witnessed web, available crew and real cache warning, first valid at +150. In 85 seconds, direct, Turn 1 and Auto paid 1/4/5 porter trips and lost 3/0/0 loads. The combined Chromium replay saw 15.8 seconds left, reloaded and paid through two handoffs.

## Watch the carrier before changing the reserve

16 Dec, local campaigns in clean Chromium profiles, no human data. Build `c43fa67ff5d3e7292f57`. Started 11:15:47 UTC with 60 focused Node checks, earned both regional starts and the Willow Creek choices with ordinary orders, then ran reserve-carrier, reserve-region, search-flight and pantry-signal in sequence. All four passed by 11:20:26. Rebuilt the staged files separately. Identical web page, browser inventory passed and 101 related simulation checks passed by 11:20:59.

[Follow a returning worker](research/reserve-region.md) after the first settlement. Use Atlas to fix the sugar target at 12 directly, see the upkeep estimate and change it back to Auto on Red's warning. Orders showed Peach 13 with three loads at Crossing 20. Worker 10 paid while defending. South Hook had one load at the only known fruit. Worker 09 arrived with sugar at +38, fled empty at +43 and had five lifetime deliveries at +50. Red took eight and left two sugar. Post 02 and 07 with P from the same pause. Worker 09 paid her sixth load, the nest had twelve sugar and Red took none. Reload and repeat at 1024×768 with the two browser scripts. The longer study includes all 28 combinations across four campaigns to 45 simulated minutes. A reserve policy cannot guarantee a defense.

[What a daughter inherits](research/search-flight.md) now distinguishes her family's search from an order that stays at her mother's nest. From Rose, Creek 01 returned with Plum 9 at 50.27 seconds in the free branch. With a paid scout sire she brought Peach 1 at 33.87. Overriding the search produced Plum 9 at 50.50. In the headless follow-up Fan out got 04 out sooner but she delivered 39.7 seconds later. Pantry Lane reversed which family reached Sierra first.

[Keep the Heavy family in play](research/sire-post.md) and [race Red for the same ground](research/pantry-signal.md). At 1728 the shared destination was already visible in the Atlas. The family warning now names the competing outpost. A losing three-against-five contest bought enough time for kin to settle. Waiting for the repeated announcement let Red settle. In the combined browser defenses, Post and Hold both repelled the first attack and left 22 and 26 sugar when sampled. Reaching this position assumes specific timing, choices and families. It does not establish what players would notice.

## Which route did her sister actually learn?

16 Dec, agent play. Save version 12 keeps a second hand walk pending until storage, can attach a Guard to a relay and retains the decisive journeys of a Living Road attempt. No retroactive score or invented routes on older saves.

* Teach Peach with a northern bend. Make one more trip around the other side and stay in the entrance at 177. Before this change 02 could learn the unpaid trip. Reload, let her emerge at 180 and inspect Brood. In the new run she followed the northern bend at y993 and paid at 199.17. Once 01 returned to storage, later departures could use her new route. Red interrupting a second load at 54.2 kept the first path. A mark or explicit clear can still overrule the worker. The v11 fixture keeps the route it already recorded. See `tests/first-revisit.test.js` for the separate controls.
* At the Wood ant relay, the same two Plum loads went down in all cases. Leaving 06 on escort or posting too late let a scout and thief take one. Posting her near the cache and seeing her walk there protected both. An earlier posting exposed a different escort. Compare the regular route with the bend, where protection at the cache can delay an arrival at the garden. Run `node tests/relay-watch.js --save /tmp/wood.json` then `python3 tests/relay-watch.py /tmp/wood.json --build dist/Ants-of-Earth.html`. In Rose Garden the loaded [silk warning](research/rose-traffic.md) now tells the player how an empty worker can intervene. Stop alone left the current load moving. An order to clear the strand at +11.00 reached it in time. One tick later missed.
* At Rose, 02 picked Plum at +27 and stored at +65.3. In the successful return 04 picked at +81.9 and stored at +113.4. In one failure she reached the entrance before the deadline but missed storage. H in another branch got the food home off the marked path. Missions and Atlas now replay what actually happened. All four decisive journeys survived reload and nine more foreground deliveries. Retry clears the proof for that attempt. In a browser retry sending 06 at +46.10 won both roads, at +65.17 just one. No first delivery means no replay to offer. The extinct-screen check uses an explicitly synthetic loss.

Reproduce the road from the repository root after a build.

```sh
node tests/trail-mastery.js mesh --snapshot /tmp/mesh.json
node tests/road-return.js /tmp/mesh.json /tmp/road
node tests/road-replay.js /tmp/road
python3 tests/road-memory.py /tmp/road /tmp/road-views early after follow home default extinct
```

The first combined pass failed at 11:21:37. The legacy v10 Rose fixture was an earned two-nest game. The migration test incorrectly expected one. Added the two-nest expectation and checked tick 59701, active garden and 14 portions on known Plum 18. From 11:22:11–11:23:50, 192 simulation checks, road branches, current Rose traffic and Guard and road browsers passed. The final silk hint changed the web build to `0552029518d0b3b10a4d`. Archive, failed-save recovery and relay-cache passed at 11:24:45. Rebuilt the staged tree independently and matched the page. Browser inventory and 192 checks passed at 11:25:15, including a minute and round-trip for the new v11 road, Guard and pending return saves and the v10 archive.

## Full pantry, no known sugar trail

16 Dec, issue #17. Fresh oak 42, one near sweet click at tick 60, no follow-up until the comparison. Reproduce from a build with `node --test tests/next-fruit.test.js` and `python3 scripts/test-browser.py next-fruit`. To keep the pictures, use an empty folder with `node tests/next-fruit-run.js DIR` then `python3 tests/next-fruit.py DIR --shots DIR/images`. The run earns all three saves with real deliveries and the regional clock.

Before the change both workers waited at 290.33 seconds with 21 sugar, 7 protein, all four beds taken, one exhausted Peach and no replacement. No further delivery until 584.63. A slow reserve check was not the cause. No order wanted food. With no chamber, an otherwise free General on ordinary reserve now uses a full pantry to look for a backup. At most two search together. One tests an unproven trail. No automatic dig, new role, Focus, paid reserve or repeat order. A fresh discovery can still arrive empty. Setting both to Carrier or fixing the reserve can deliberately leave them inside.

At 300 in the new game both were scouting. At 327 Worker 02 was bringing home Plum 4. At 344.60 she had stored one sample. Both waited again. Over the first five minutes the pair no longer had a simultaneous idle interval, though individual transitions into idle still totaled about 0.6 seconds with at least one idle worker after 02 emerged. This is a single timing. An earlier dig, different click time, role, danger or another seed changes the opportunity.

The first trial paid but still left a long wait. The next prompt told a player in the nest to click a fruit they could not see. I changed it to **Teach & dig**. Once both are free, 02 repeats the fresh fruit and 01 earns three places by digging for one sugar. Press K to dig alone. Both orders use existing movement and eligibility rules. If a worker has been reassigned, the alarm changed or only one portion remains, the combined command refuses before taking either worker.

Worker 02 had learned a 2,339-unit search walk for an 837-unit direct trip out. My original assertion for two loads at 440 failed. She was still outbound on load two. The first chamber now offers the same comparison as Orders for a long learned trip. The violet dotted trail shows her route. Set trail marks both directions for future departures. Her active walk stays intact. At 446 from identical saves, the shortcut branch had paid twice and keeping the search path had paid once. That second trip is where the 56 versus 34 second projection matters. In the later tick-150 run the first Plum route was already direct. Avoid offering a shortcut when it barely changes anything.

Chromium at 1024×640 on `6af91e6ab6e08b828317` finished all four branches by 11:38:26 UTC. With the compact map adjusted and the comparison limited to a worker under direct control, independent staged build `f6a9cb086353b1c74e3c` ran from 11:40:11 to 11:42:46. 234 simulation checks passed. In Chromium at 4×, digging from 300, 327 and 349 finished at 318.9, 345.63 and 361.57 respectively, including travel. Splitting at 349 and shortening after the chamber opened reached 23 receipts at 439.1 with 23 sugar and three brood. None of this measures how many people would notice the offer or choose to repeat the opening.

The clean archive of ad47f8d started `npm run test:all -- --jobs 4 --timeout 1800` at 11:30:34 UTC. All 1,818 simulation checks passed. 60 of 158 browser cases had passed by 11:43:10. Do not count this as a complete run yet.

## A queen between two generations

**16 December, 11:39–11:53 UTC. Agent play and command comparisons.**

I let a fresh Chromium game run at 1× from near sweet scent at 2.4s through the first backup fruit. No prepared colony. The compact candidate before `c639ba5` took about 494 wall seconds for 437 game seconds with a pause to compare routes. Six loads and 15 sugar by 2:00, ten loads by 3:05 and both workers scouting at 5:00. At 344.60s Plum reached storage. **Teach & dig** at 348 sent 02 back and gave 01 a chamber, finished at 359.27. **Compare trails → Set trail** at 362.10 left 02 on her old walk. She unloaded at 403.77 and 437.43. The shorter return took 33.66s. This does not pass [#17](https://github.com/samcorcos/ants-of-earth/issues/17). I could ignore the same choice for over a minute and watch an empty entrance on later drops. Worker 01 waited after her chamber.

I then followed two decisions further into earned campaigns.

- The old [family record](research/queen-parentage.md) jumped from generation two to four. It now shows Willow Creek's paid replacement, her Sierra mate and the descendant at Rose. Open Worker 01 from that record. The Sierra and Canopy branches both estimated −4% and sampled −5% climate upkeep. The first worker stored Moth at 19.17s and 21.83s respectively. Ambiguous records stay unknown.
- [Leaving Oak for one second](research/release-queen.md) gave the independent colony a different choice of queen. At 2201 both paid four sugar and two protein. Worker 14 reached Plum at 2561.7 in both games. Valley stored first at 2586.2 against Canopy at 2591.8. Canopy finished with 44 sugar at 3000 against Valley's 41. Switching away and straight back while paused used to reset [Pantry's review clock](research/care-clock.md) and save jam. After the repair both paused histories matched through 3000 and finished with 31 sugar there.
- On the [South Hook crossing](research/river-bends.md) the 36s Scout reassigned 4.3s after arrival saved the fresh drop. The 43s Carrier missed it. Leaving the Scout alone also failed. With room at home, career `38620524/6` returned in 51s as Oak 10 after two reloads. At West Bend, changing flight time reversed which route was shorter. The real map provides the three river points. The nearby dry landing cells are modeled.

My first isolated river test failed on a circular import. Reading the crossing at draw time fixed it. All 119 combined checks passed, then the river, parentage and succession clients ran on web build `f6143971d44835220c97`. My first succession run stopped after two choices because `--prepare` only writes the early save. The complete v12 replay supplied both load saves and all four browser paths passed by 11:52:34. These use accelerated or checkpointed synthetic campaigns. No new save fields. The [preceding CI run](https://github.com/samcorcos/ants-of-earth/actions/runs/49788733711) passed. GitHub check 11:52:39 found no new issue or PR.

## Choose fruit before the bend

**16 December, 11:26–11:58 UTC. Local network trials using synthetic accounts.**

I kept the server's immediate grouping. With 64 active clients and 32 observers on sixteen grounds, two rapid trials accepted 1,337 orders each. Collecting nearby requests for up to 8 ms roughly halved writes, but all-input p95 went from 30 to 37 ms and from 54 to 117 ms on repetition. Both settings crossed 112 intended service seconds in the delayed schedule. [Measurements, adverse cases and the unshipped experimental patch](research/frontier-busy.md) use loopback and synthetic delay. Rebuilt both variants from the archived code and matched server sources. No public capacity claim.

Instead, click a turn on an ordinary shared ground and **choose the next pickup** before reaching it. The rival can see your present bearing and timing. The later destination remains private. A redirection cancels it. A late choice cannot reach back in time. In the [Heron and Ford trial](research/frontier-next-turn.md), a click at 6950 ms won 3–0 nearby and lost 0–3 with 80 ms each way. Committing at 4950 ms restored 3–0 until Ford left a second earlier. Switching to seed salvaged one, or an earlier direct cut could still win fruit. Among 96 races the queued worlds matched punctual play except activity timestamps. Waiting one more second cost stock in 46. Cutting early beat planning in five and lost in eight.

103 focused cases and both controls passed. I replayed all five two-profile paths on `2ff07f5c18fe3c2f0294` with a stepped server clock. Stale instructions were refused. The clean full run on `ad47f8d` exposed a selector shared by two groups, now three. Scoped the width check to the visible teaching row containing the plan, kept both viewport assertions and replayed the guard recall through both clients. Passed 11:58:20. The same run also caught **Seek protein** disappearing in a compact window. Repair and full replay still due. [Previous master CI](https://github.com/samcorcos/ants-of-earth/actions/runs/49790321204) passed.

## Follow the load below the yard

**16 December, 11:55–12:06 UTC. Agent play, no human data.**

The first full clean run of the current save generation, `ad47f8d`, exited 1 after 11:30:34–12:02:00 UTC. 1,818 Node tests passed. 156 of 158 browser cases passed on four workers. See the [teaching row correction](#choose-fruit-before-the-bend) for one failure. The other was a real disappearing action at 1024 × 640.

I clicked Near sweet scent and watched every paint across receipts two to four at 4×. On the outbound and inbound Peach runs the journal and left edge blocked every candidate position for **Seek protein**. 45 of 139 sampled frames with the action in the objective lacked the label. Putting it below the journal or against the upper left edge left one missing frame in 159. Both ground actions were still reading the last frame’s card. Drawing after this frame’s objective gave 244 samples with both visible. Counts vary with frame rate. The regression exercises three observed worker and camera positions. In the real compact client I kept the third Peach and queued a turn northwest by keyboard, feeding and digging by 91.97. Turning early instead reached that point by 76.07 with two less sugar.

A second failure was visible on repeat trips. The gate emptied while 01 unloaded. Now click a repeat return below **Nest** to watch the whole pantry, then press **F**. The yard stays in place for an ordinary return and the cutaway yields to food labels, visible workers and cards. I saw a carrier hold sugar away from her pile on the first try. She now pivots and leans toward the matching pile while the stock stays unchanged until credit. This only changes rendering.

128 focused tests passed. Both earlier failures, unloading and camera repeat passed by 12:05:32. The final 1× pass on `65336cb8abd921bf5d4d` cleared an obsolete observation hint after F. Saved and reloaded with sugar, clicked the work, returned to the yard and saw the countdown. Two receipts, seven sugar and a chamber by 52.57. GitHub 12:03:32, no new tickets. [Prior CI](https://github.com/samcorcos/ants-of-earth/actions/runs/49791358694) passed. Still need the clean parallel replay and a stronger protein-first opening.

## Would you stake the first fig?

**16 December, 12:04–12:11 UTC. Synthetic local colonies.**

An unprotected shipment could spoil after its sponsor sent guards elsewhere. At Fallen peach a picker can now compare sponsors, the timing of a rival approach and the cost of changing pacts against [five stock set aside in advance](server/README.md#replay-the-same-second-decision). The terms apply to the first fig only. The price and occupied pantry space are real. A sponsor can still keep the fruit and break the pact.

At second 57 after a diversion the picker held four without protection and nine with it. Sending five immediately saved West hedge at second 71 by one guard. Waiting for the next harvest lost it. In another opening the sponsor needed the same five at second 50 to win Mill pond by a second. Paying later let the sponsor take it and still send help from the next harvest.

333 server and frontier checks passed before moving the shipping cost beside the button. 47 focused cases passed afterward. Four Chromium profiles, real orders and SQLite restores ran all three branches both ways by 12:10:39. Staying lost Fallen peach to 36. Switching to Root bridge held it for 34. The secret diversion still lost it, even with compensation. The server migration includes a v8 fixture with an existing pact and hidden intent. The private yard stays at v12. This shows a cost for trust in a controlled race. Human negotiation, real return and load under long-term competition remain open.

12:03:32 GitHub check found no new issues or PRs. A fresh archive run of `b0a75c2` started at 12:06:22. A separate fresh review reproduced a starving worker collecting protein despite a nearby sweet scent. Next, test both emergence and a real taught Moth trip with an empty pantry.

## Leave the last Moth for a sister

16 December, 12:09:50–12:18:30 UTC. Automated Oak Hollow 42, Chromium, new profiles. [Reproduction and fourteen branches](research/moth-pass.md). The earlier protein opener could teach 02 where to go, then let 01 exhaust her food by 79.33. At two minutes it held 2 sugar and 2 protein. On the new fruit turn, after feeding 03 and digging, 01 followed a sweet scent instead. At two minutes the colony held 10 and 0. By 215 the new sister had brought protein and the two nurses had served one meal each. Opening with protein now gives a reason to leave the repeat before it runs out.

A first attempt left a Scout instruction up for nearly 90 seconds. Another found Orders wrongly told a loaded worker to unload before queuing a trip. On the repaired web build `2d8a9a7b30a709bcbc80`, 1366 × 768, I used the northwest savory scent and queued a meal and chamber on the way back. I took **Leave Moth for 02?** at 41.87 and **Teach stop** at 52.87. On the second Peach at 73 I chose the unnamed sweet scent to the east. At 95.30 I queued one Moth in Orders while carrying Plum. At 119.30 I surveyed and chose Plum again. Stores read 8 and 0 at 120.07. I pressed N at 155.23, then sped up from 1× to 4×. 02 emerged at 180 as usual and delivered the last Moth. At 215.20, 01 had fed both meals. Four workers and 19 sugar and 3 protein at 411.33 gave me a choice. I spent 10 and 2 on the Pantry Lane shortcut. The daughter settled by 437.4. Matched fixed-step runs reached the flight at 411.20 versus 450.77. A later switch could earn more sugar and miss the shortcut entirely. No food is reserved by teaching.

172 focused tests passed on the staged build. CI passed on [the prior pantry fix](https://github.com/samcorcos/ants-of-earth/actions/runs/49792621104) and [the shared fig](https://github.com/samcorcos/ants-of-earth/actions/runs/49793588125). The clean full replay of the pantry build was still running. #17 remains open. These inputs do not establish discoverability, continuous engagement or a better summer. The existing pupa still emerges on schedule. It is her younger sisters that food can accelerate.

## Can she smell fruit before the pantry fails?

16 December, 12:14–12:34 UTC. [Commands, controls and failures](research/empty-pantry.md). Automated fixed steps and Chromium. The independent review reproduced a false promise in the first lesson. At zero sugar 02 would skip the assigned Moth Repeat but choose protein anyway. She died while unloading her first sugar at 270.03. With only two early digs the whole Oak 42 nest failed at 330.07.

A generalist without higher-priority work now checks a nearby sweet scent at the gate if the colony is hungry. The first trial let a stopped worker suppress search from 820 units away just by carrying sugar. Holding Plum or standing empty at exactly the same place now gives identical first trips. With Scout reports 02 finds Peach and pays at 196.27. With shared sightings she takes the known Plum instead at 212.27. A moving sister 96 units away still comes home first. Rechecked both modes across a reload.

At 480 seconds, six plans on four seeds and all four species gave 96 comparable runs. Compared with the prior rules, worker deaths fell from 35 to zero and colony failures from nine to zero. Results changed in 36 arms. All 48 arms where 01 brought sugar had unchanged summaries. This deliberately samples the failure and is not a population estimate.

Counterexample to a free win, and a risk for the opening. In 15 Oak 42 branches through 1800s, two digs then no further input reached ten workers and passed summer at 1617.13. Red took both neighbors. Taking Garden at 869 also passed and held a second nest. Keeping the Moth lesson by getting sugar home by 179.90 sped up 03 to 284.57 compared with 619.07 after two digs alone. With a 630s Pantry Lane flight, saving that lesson later lost one home worker. Waiting three extra seconds for the original fruit trip missed the lesson and lost none. Neither strategy always wins.

307 focused checks passed. The 1280 × 720 client on web `2ab49952efdb70fdb5f4` resumed real orders at 145. It showed the revised warning, a nameless scent at 180.37, sugar on the way at 187.03 and two stored at 197.10. The staged build matched byte for byte and passed 20 repeat checks. [Moth CI](https://github.com/samcorcos/ants-of-earth/actions/runs/49795372558) passed. The latest GitHub scan at 12:34:14 had no new tickets. Still open are long waits on deeper chambers and the value of a guide in the last crossing.
