# When to leave a spider alone

In Rose Garden, look beyond the first peach. Watch a Red carrier head back to her nest. Busy traffic from either colony at a discovered patch can draw a spider. An empty worker can pull down the silk, and a guard can protect both colonies. Before clearing the crossing, check who needs it.

The spider samples a loaded return once near its entrance. Four close passages in 85 simulation seconds can attract it. The first worker caught loses her load and escapes. There is an 18-second gap while the spider resets. A Red carrier can bring a warning back to the gate. The warning expires 35 seconds **after the snag**, including her walk home. Workers that have already left can still reach the patch. Look for movement back toward the food before committing.

## What changes the decision

Run `node --test tests/red-silk.test.js tests/webs.test.js`. The following are automated simulation comparisons at 30 ticks per second.

- **Red’s return line.** On garden seed 12, move Worker 01 to a point 120 units west and 70 south of the eastern peach, food index 6. The spider appears at 70.4 seconds and catches Red at 87. At that instant the carrier knows about the hazard and the nest does not. Pick up fruit ten seconds later. The trip succeeds. Remove only the warning from the departing survivor’s memory and replay. Ten loads still remain at the moment of the order, but a returning rival scatters the player. The warning changes who comes back. Red can harvest this source again after the warning expires.
- **A crowded garden.** Give Red seven workers, eight sugar and six protein during weather stress. Keep the same scouting order. On seed 2, four visible workers are approaching the fruit when the silk appears. Rushing in loses the load. Waiting for the spider to strike leaves one load, which the scout brings home. On seed 1, the first gap is wide enough to take a load. Wait for a snag and the patch is empty. These are staged pressure tests. They do not establish how frequently such an opportunity occurs in a normal campaign.
- **Your return line.** Seed 42 in the older garden test has a web near your gate. Leaving that silk in place costs one load. Clearing or rerouting preserves it. Sending a guard to the web takes her away from other work.

## Biological boundaries

Some cobweb spiders use sticky threads that contact the ground. For background on the adhesive mechanism, see Sahni, Blackledge and Dhinojwala, [Changes in the adhesive properties of spider aggregate glue during the evolution of cobwebs](https://doi.org/10.1038/srep00041). The [ant memory review](biology-memory.md) covers individual avoidance in desert ants and responses to chemical cues in laboratory assays. Those observations do not demonstrate a pavement ant reporting spider danger to her colony or predict how quickly a different species would return.

The spider, the four-passage threshold, visibility at a discovered source, a dropped load instead of capture, recovery times and a shared route warning are game rules. The model has one spider per board. It represents neither all predation in a California garden nor a complete food web. No human field or player validation has been recorded for this encounter.
