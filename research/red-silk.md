# When to leave a spider alone

In Rose Garden, look beyond the first peach. Watch a Red carrier head back to her nest. Busy traffic from either colony can draw a spider. An empty worker can pull down the silk, and a guard can protect both colonies. Before clearing the crossing, check who needs it.

The spider samples each loaded return once near its entrance. Four close passages in 85 simulation seconds can attract it. The first worker caught loses her load and escapes. There is an 18-second gap while the spider resets. A Red carrier can bring a warning back to the gate. The warning expires 35 seconds **after the snag**, including her walk home. Workers that have already left can still reach the patch. Look for movement back toward the food before committing.

## What changes the decision

Run `node --test tests/red-silk.test.js tests/webs.test.js`. These are automated simulation comparisons at 30 ticks per second.

- **Red’s return line.** On garden seed 2, move Worker 01 to a point 120 units west and 70 south of the eastern peach, food index 6. The spider appears at 64.2 seconds and catches Red at 80.6. At that instant the carrier knows about the hazard and the nest does not. Pick up fruit ten seconds later. The trip succeeds. Remove only the warning from the departing survivor’s memory and replay. Ten loads still remain at the moment of the order, but a returning rival scatters the player. Red can harvest this source again after the warning expires.
- **A crowded garden.** Give Red seven workers, eight sugar and six protein during weather stress. Keep the same scouting order. At 34 seconds on both seeds 63 and 64, eight loads remain. On 63 two visible workers are moving toward the peach. Rush in and Worker 01 scatters. Wait until a snag at 41.6 seconds and two loads remain. She can take one home. On 64 loaded workers are leaving and the direct trip succeeds. Wait for the snag at 50.2 and Worker 01 takes the last fruit but drops it in a clash on the way home. These staged runs show why timing can matter. They cannot establish how frequently such an opportunity occurs in a normal campaign.
- **Your return line.** Seed 42 in the older garden test has a web near your gate. Leaving that silk in place costs one load. Clearing or rerouting preserves it. Sending a guard to the web takes her away from other work.

After building, run `python3 tests/red-silk.py` for the crowded gardens in Chromium at 1366 × 768. A first attempt to click the center of the fruit selected a rival standing over it. Click the peach label instead. The client paused and reloaded after the seed 63 snag, then stored one load at 79.4 seconds. On seed 64 the scout set out immediately and stored a load at 75.2 seconds. The rival’s loss while the scout was away produced no report, hint or Orders entry. Exact times vary with input timing.

## Traffic beyond sight

An earlier version counted Red trips only after you discovered their food. This made a map marker change the ecology. On seed 2, leave the scout at home and compare a garden with the eastern peach marked against one without it. The same Red workers followed identical paths for 93 seconds. Only the mapped garden had a spider. By rain, Red had made 11 deliveries there and 12 in the other garden.

The spider now follows actual traffic. Both replays have a web at 77 seconds and a snag at 93.4, with identical routes, deliveries and Red warnings. The player receives no report. A scout passing near the web can see silk before she can identify the food. The field book describes the threshold for a spider to appear. It does not count unseen workers.

There is one spider per garden. On seed 12 a busy moth route now attracts it before activity builds on the peach line. It abandons that crossing without a catch. Across seeds 1–120, a lone scout stationed near the eastern peach before rain saw 17 of 117 first webs form. The moth drew 101 of those 117. Previously she saw 83 of 85. With seven Red workers under weather stress, the same scout saw 96 of 116 first webs. Exploring a different return line can reveal more, and this encounter may be easy to miss.

## Biological boundaries

Some cobweb spiders use sticky threads that contact the ground. For background on the adhesive mechanism, see Sahni, Blackledge and Dhinojwala, [Changes in the adhesive properties of spider aggregate glue during the evolution of cobwebs](https://doi.org/10.1038/srep00041). The [ant memory review](biology-memory.md) covers individual avoidance in desert ants and responses to chemical cues in laboratory assays. Those observations do not demonstrate a pavement ant reporting spider danger to her colony or predict how quickly a different species would return.

The spider, the four-passage threshold, the limit of worker sight, a dropped load instead of capture, recovery times and a shared route warning are game rules. The model has one spider per board. It represents neither all predation in a California garden nor a complete food web. No human field or player validation has been recorded for this encounter.
