# When to leave a productive tree

In a **red wood ant** colony, assign a Guard on Auto in Workers. Open **Wood ant patrol**, choose a fruit trail the colony has learned and select **Watch guard**. In Rose Garden the known honeydew stem is available even between drops. A single Guard returns to that source between escorted trips. Other Guards still roam. Contact, deliveries and the choice of Patrol or Shelter work as before. Standing near fruit earns nothing on its own.

**Delegate relief** permits her to abandon this route temporarily. She responds first to a live entrance alarm, then to a tender actually at the rose facing two ladybirds, then to a loaded sister near visible Red. If she reaches the fruit while the pantry holds at most four sugar she may bring a load home herself. She cannot earn an escort bonus for her own haul. A field party or a direct change of role takes precedence. A different available Guard can take the post. An exhausted fruit source releases its patrol when the Guard visits and sees no fruit or returning loads. A later windfall needs a fresh order.

## A counterexample from a grown colony

I started from the ordinary seed 42 expansion opening, budded to Rose Garden, protected the aphids, collected peach, dug a chamber and moved three workers from the parent. Worker 03 became the Guard. At 220 seconds after expansion started, I focused the peach and compared the next 90 seconds from the same save.

With two six-sugar shipments from home, the daughter was rich enough that the carriers left honeydew on the stem. The crowded rose attracted two ladybirds. A tender can stop one, so the second worker's location mattered.

| Assignment | New escorted deliveries | Aphids eaten | Ending sugar |
|---|---:|---:|---:|
| Roam | 7 | 3 | 32 |
| Hold Peach 1 | 11 | 3 | 36 |
| Hold Honeydew 4 | 1 | 0 | 24 |
| Peach with relief delegated immediately | 8 | 0 | 31 |
| Peach with relief delegated at +253s | 9 | 1 | 34 |

The peach patrol was best for supply over this interval. Delegating early protected all six aphids while still making eight escorts. Watching the same worker walk to the second leaf made the cost visible. She missed carriers while she was away. Waiting until after the predators appeared preserved one more escort but cost an aphid before she could arrive.

Without either shipment, sisters collected honeydew on their own. One ladybird visited and the existing tender held it off. Both peach configurations gained nine escorts and ended with 25 sugar. The delegated guard received no call. These are deterministic outcomes from this branch, not a general ranking of strategies. A player can also manage the crowding directly with **Collect at 4 drops** as described in [the rose study](rose.md).

## Biological scope

Wood ants in the *Formica rufa* group can show persistent fidelity to familiar foraging sites. Honeydew from sap-feeding insects is an important food, and ants attending aphids can interfere with their predators. The assigned escort, precise timing, patrol premiums, alarm order, four-sugar threshold and second leaf are game rules. A worker sent to a fallen peach is an analogy for revisiting a food tree. These California sites are a hypothetical transplant. The game makes no claim that a natural colony appoints a dedicated guard with these instructions.

Background reading includes R. Rosengren and W. Fortelius, “Ortstreue in foraging ants of the Formica rufa group — hierarchy of orienting cues and long-term memory” (1986), and J. A. Stockan and E. J. H. Robinson, editors, *Wood Ant Ecology and Conservation* (2016). See also [the founding notes](budding.md) on worker-assisted queens and variation in wood ant social organization.

## Reproduce

- `node tests/wood-run.js --save /tmp/wood.json` runs both provision levels and all five policies, and saves the provisioned decision.
- `node --test tests/wood.test.js tests/lineage.test.js tests/rose-field.test.js` checks ordinary contact, duty changes, visibility, food costs, alarms and reloading.
- After building, `python tests/wood.py --screenshots /tmp/tree` compares Workers → Wood ant patrol → Peach 1 with the same orders plus Delegate relief. Both use Watch guard in Chromium.
