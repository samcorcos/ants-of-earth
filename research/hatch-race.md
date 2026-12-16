# Race Red or leave one to breed

**Foraging orders → Hunting** opens after 75 minutes at a nest. With two protein in store, Rest and revisit can leave one insect alive. That buys a chance at two more. Red can take the breeder first. Harvest immediately, Focus on the insect or make a personal pickup to race them. A packing order can also claim it. Workers can stop waiting below two protein.

In Scout reports, inspect a returning worker. She can report a possible hatch even if she is carrying nothing. Reach an entrance to share the news. Look for the report's age and the projected hatch at the top of Orders. If you have seen the Red entrance, the map can tell you when Red's entrance is closer than either of yours. That comparison says nothing about their current stores or which nest will get there first.

**Old trail**, **Discovery** and **Scout reports** now use a worker's own recent observations or news brought to an entrance. A worker who finds only the last breeder on arrival can return empty. A report can discourage another trip for 120 seconds from inspection, even if Red has already taken the insect. A dated reminder can last until 45 seconds after the expected hatch. Once the count expires, a worker can check the site again. Colony map retains its live count.

## What a remote change used to reveal

On unchanged Oak terrain at seed 5, give an isolated test colony two protein and leave Peach #11 as the only ripe fruit. The ordinary prey pulse at 6600s puts two Moths at #16. Worker 01 walks there, inspects them and retreats. On reaching a gate she is over 900 units from the insects. Her private count is two. Scout reports passes one opportunity. At seed 42 the same fruit attracted insects to Cricket #5, so that setup did not exercise this route. Seed 5 was the first small positive seed to place the chosen breeding group at #16.

In the previous simulation, removing one insect **after** she returned made Worker 02 scout instead of following her report. Deleting the hidden clutch alone switched her back. All three recruitment modes reproduced the error. The test now compares the worker's briefing, first job and planned path across all three conditions. The difference should emerge on arrival. Two insects permit a pickup. A last breeder sends her home empty. A last insect with no breeding opportunity can be taken.

## A controlled contest

```sh
node --test tests/hatch-report.test.js
node tests/hatch-race.js
node tests/hatch-race.js --look rest-carrier direct focus
node tests/hatch-race.js --offset=10 rest-carrier
node tests/hatch-race.js --pause=3 rest-carrier
```

This fixture uses Oak seed 2 with a synthetic late clock and stores. Peach #7 is the only ripe fruit. At seed 1 the nearest empty site on the right side was 824 units away, outside the 800-unit breeding range. At seed 2 it lies 494 units from the host. Red begins with its usual two nearby addresses, including one possible load at the depleted Moth site. The 4800s pulse places one breeder at Moth #8. Both nests must walk to it. Start Red with seven or eight protein and leave the rest of the setup the same. Neither their stores nor their orders appear in our report.

Worker 01 walks toward (2450, 655), then retreats as soon as she has seen the patch. She returns with a projected hatch at +210s. Turn Worker 02 from Nurse to Carrier. Keep Rest and revisit or choose Harvest immediately. In the two Carrier follow-ups, also release Worker 01 to Carrier at the original projected time. The runner separately counts pickups, deposits and hatches through +360s and checks both protein balances.

In both starts the scout reached home at +21.2s with exactly the same report. Each cell below gives the **stored moths in our nest and in Red's**. It excludes insects left on the ground and loads in transit.

| Choice | Red starts with 7 protein | Red starts with 8 protein |
| --- | --- | --- |
| Rest and revisit | 0 and 1 | 0 and 1 |
| Harvest immediately | 1 and 0 | 1 and 0 |
| Rest, then release Worker 01 | 0 and 1 | 2 and 1 |
| Harvest, then release Worker 01 | 1 and 0 | 1 and 0 |

The early Red pickup happens at +169.8s. When Red starts with eight protein, demand comes later. Two extra insects hatch at +210s. Resting alone leaves two there at +360s. Releasing Worker 01 to Carrier at the estimate gives her time to collect two, one on each side of Red's +269.2s pickup. Her deliveries reach storage at +269.5s and +326.1s. Harvest immediately brings one home by +77.6s and leaves nothing to breed.

With `--look`, walk a little farther toward (2490, 655) to see Red's nearby entrance. The report reaches home three seconds later and the warning can now mention the shorter distance. In either start, taking Worker 01 straight back to the site stores the insect at +69.6s. Focus sends Worker 02 and stores it at +80.6s. Neither leaves a breeder. The timed assignment still yields zero or two deliveries for us depending on which Red nest we face.

An eight-second difference in the first delivery looked like an advantage from seeing the entrance. To isolate timing, use `--pause=3` at the earlier report. Worker 02 then leaves at the later time without anyone seeing Red's gate. Her search changes what reaches the nest. In both later departures, Worker 01 checks Moth #8 first at +210s. With the earlier departure, she checks the empty Beetle #3 first. The detour costs time.

Without the extra walk, delaying the Carrier assignment ten seconds preserves both sides of the result. With seven initial Red protein, there is no insect left to claim. With eight, Worker 01 stores her second moth at +337.4s.

One trial stopped at +330s. To include returns from the delayed assignment, the replay extends the same accounting window to +360s for every choice. Early instrumentation read a worker's source after depositing and missed stored loads. The runner now records the source before the tick and checks the increase in her career deliveries.

The competing nests' opening positions, food supply and protein reserves here are controls. They do not show how often a campaign reaches this situation or whether people enjoy it. The clocks and group sizes are game rules. See [the longer hunting study](hunting.md) for biological limits.

## A summer earned from Oak Hollow

The late clock, workers and food positions in this comparison all come from ongoing play. Start with the historical Oak summer at 1800.33s. Leave the nest on Auto until Hunting opens. At 4500s switch to **Scout reports** and **Adapt** and give the youngest available General, Worker 13, the Scout role. Observe without further orders.

Moth #15 appears at 4800s. Generalist 12 finds it at 4882.4s. While heading toward Plum #18 she scatters in a tie with Red at 4888.8s. Retreat brings her within range of the entrance at 4894.2s, still at 65% health. Her report reaches the nest even though she carries no food. Worker 06 is selected. The colony has nine live workers, seven earlier losses, 31 sugar and six protein.

From the field, open **Foraging orders** on the hatch reminder. Orders also shows the dated report while paused, above the map and outside Standing orders. **Check once** sends your selected worker to inspect the old site and take one insect if present. If the site is empty she learns that on arrival. A current alarm blocks this shortcut. A new alarm during the walk leaves you in control. Use **R** to retreat. An already loaded worker keeps her cargo and no other worker substitutes for her.

The dated report and the trip use the last observation even if the insect has gone or two more have hatched. The ordinary food list and player map still show live stocks for discovered sites. A click on a visible empty patch keeps its usual behavior. The reminder gives way to immediate dangers, a low pantry or a standing focus. Orders stays available.

The estimate is 5010s. The pantry already meets Auto's six-protein target. Switching to Harvest immediately allows a future pickup but sends nobody here. Compare the same starting report through 5100s. Peak counts simultaneous outward trips to this moth site. Total loads cover every food source.

| Choice | Peak | Moths stored | Total loads | Sugar left | Protein left | Red loads |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rest and revisit | 0 | 0 | 13 | 32 | 6 | 13 |
| Harvest immediately | 0 | 0 | 13 | 32 | 6 | 13 |
| Check once | 1 | 1 | 13 | 30 | 7 | 13 |
| Repeat | 1 | 1 | 11 | 26 | 7 | 12 |
| Send colony | 8 | 1 | 14 | 32 | 7 | 11 |
| Check once at 5010s | 1 | 1 | 12 | 28 | 7 | 13 |
| Send colony at 5010s | 7 | 3 | 19 | 30 | 9 | 13 |

Check once matched the ordinary Once command in both cases. Worker 06 stored one at 4939.1s with none left, or at 5049.5s with two left if she waited. Immediate Focus put eight workers on the route to collect one insect. Worker 16 stored it at 4942s. Waiting before sending the colony let Workers 11, 12 and 10 bring three insects home. Earlier Focus left two more sugar and two fewer deliveries for Red. There were no additional worker deaths or meals in this short comparison. The results give no basis for a general survival claim.

On the earlier, local observation, take over Worker 12 instead. **Once** picks up the insect at 4884.2s and stores it at 4913.7s. An immediate retreat leaves the site alone. That comparison starts 11.8s earlier and should be kept separate from the table.

### Reproduce the summer

```sh
node tests/hatch-summer.js --save /tmp/hatch.json --seen /tmp/seen.json
node tests/hatch-summer.js --from /tmp/hatch.json rest harvest once check repeat focus due-once due-check due-focus
node tests/hatch-summer.js --from /tmp/seen.json once retreat
```

The runner stops on the first delivered estimate. The check at 5010s uses the original forecast, without consulting a later stock count to decide when to act. The count of insects and the comparison with Red are observer measurements.

### Play the report in Chromium

With Playwright and Chromium available, use the saved report from the previous commands.

```sh
node build.js
python3 tests/hatch-report.py /tmp/hatch.json --evidence /tmp/hatch-client
```

At 1024 × 768, **O** opened the report at 4894.2s without scrolling. Standing orders stayed closed. After pressing **Escape**, setting 4× and resuming, clicking the field reminder held the clock at 4899.93s. **Check once** sent Worker 06 to Moth #15. By 4912.97s she was bringing protein home. By 4943.5s her lifetime count had risen from 36 to 37 deliveries. Frame timing can shift departure. This check exercises one keyboard and pointer sequence, so it cannot establish whether a new player would find the report unaided.

## The fruit under the forecast

The summer report also poses an earlier decision. Moth #15 lies 503 units from Peach #11 and 763 from Plum #18. Both are close enough to be candidates. In this run Peach #11 attracted the insects. That last fact comes from the observer log. The workers' report never names a confirmed host.

If a fruit is within 800 units on the discovered map, Orders can name it as a possibility. A rush to one of those fruits brings that candidate forward. **Inspect #11** takes your selected worker there without picking anything up. The fruit rush continues. Look for her count on arrival, then open Orders and choose **Restore balance** to stop the rush. **T** returns her to Auto. Other foragers, personal orders and Red can still claim the fruit.

The distance rule is a clue with real errors. In the controlled comparisons a plum closer to the insects could have fallen later. It remained a candidate even when the original peach was the host. With the peach undiscovered the report missed it entirely. Changing unseen quantities, swapping the real host and removing the clutch left the candidate list alone. At exactly 800 units an otherwise plausible fruit drops out. Walking to the same site with zero, one and eight loads left gave the same route and three different counts on arrival.

In **Field notes → What drew the moths?**, the second wave represents prey gathering at fruit. The insect clock and thresholds are game abstractions. When a group settles near fruit the game picks the closest ripe source with at least four loads. That same source needs two loads at the forecast time, with at least one insect left. A sufficiently large aphid group can also support a wave in the garden.

### A race at two entrances

Use the same 4894.2s starting save and 5100s endpoint as above. Both Peach #11 and Plum #4 have 18 loads, and neither has a trail alarm. Send the colony to one fruit, then to Moth #15 at the original 5010s estimate. The rival party warns at 4988s, approaches from the northeast at 5013s and leaves at 5033s. Peak counts outward moth trips. Final stores include every delivery, raid cost and ordinary expense.

| Choice before switching to the moth | Peak | Moths stored | Total loads | Sugar | Protein | Result at the entrance |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Finish Peach #11 | 6 | 1 | 19 | 42 | 7 | Red lost 3 workers |
| Finish Plum #4 | 8 | 3 | 21 | 34 | 9 | Red took 8 sugar |
| Restore balance with 2 left at Peach #11 | 8 | 3 | 20 | 32 | 9 | Red took 8 sugar |
| Walk to Peach #11 and stop the rush at 4 | 8 | 3 | 20 | 32 | 9 | Red took 8 sugar |
| Same walk and stop, call 2 guards | 5 | 3 | 17 | 34 | 9 | Red lost 3 workers |
| Same walk and stop, pay 4 sugar for a post | 8 | 3 | 18 | 32 | 9 | Red lost 1 worker |

The first two rows collected all 18 loads from different fruits before the estimate. Picking the more distant Peach #13 instead left the breeder alive too, for three moth deliveries and 34 sugar with 9 protein from 17 total loads. More moths need not mean safer stores.

In the walk, Worker 06 saw 18 loads on arrival at 4908s. By 4977s her sisters had taken 14. Restore balance and return her to Auto. Red's warning takes priority over the countdown. **P → Hold threatened entrance** deploys two free workers. This changed who collected the moths. Workers 10 and 14 each delivered at 5045.2s, then Worker 11 at 5055.3s. Without a field party Worker 06 delivered first at 5043.6s. A paid post protected the pantry but tied up sugar. Red's losses came from Pantry Lane in this campaign. The comparison ends without a further death or brood meal in our own nest. It cannot settle the longer-term value of the defense.

```sh
node tests/hatch-summer.js --from /tmp/hatch.json fruit-11 fruit-4 fruit-13 fruit-11-leave-2
node tests/hatch-summer.js --from /tmp/hatch.json fruit-11-leave-4-walk
node tests/hatch-summer.js --from /tmp/hatch.json fruit-11-leave-4-walk-gate fruit-11-leave-4-walk-post
```

The runner samples fruit on whole seconds with a worker in sight. The walk requires the selected worker herself. The other stop uses any nearby sister. The defense comparison responds to the first announced raid. The fruit, release threshold and estimated switch time are selected before the walk.

### A second worker in Chromium

Run `python3 tests/hatch-report.py /tmp/hatch.json --fruit --evidence /tmp/fruit-walk` after the build. In the 1024 × 768 replay Worker 06 opened Orders with the report. Switching to Worker 10 kept both on Auto. At 4×, a rush to Peach #11 offered **Inspect #11**. Saving and reopening at 4903.57s kept that order and the colony's focus. The inspector stood beside the peach at 4965s and saw seven loads with 45 seconds until the possible hatch. She took none.

**Restore balance** left enough fruit for the second wave. The announcement replaced the hatch suggestion. Opening Field party at 4993.4s and guarding the entrance scattered the raiders at 5033s. After returning Worker 10 to Auto and focusing Moth #15, stores reached 33 sugar and 9 protein at 5065.13s. This run used UI timing and stopped earlier than the fixed-tick table. It establishes one viable response in the client. It cannot establish whether a new player will notice the opportunity in time.
