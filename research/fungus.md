# Leafcutters and the deep bed

Press **Tab** to look underground. Select **Fungus garden**, the chamber between the pantry and nursery, or open **Lineage**. Fruit deliveries add leaves. A Nurse working underground grows a crop from a leaf. The ordinary crop is safe to leave unattended and continues from its saved progress when a Nurse returns. Choose **Brood crop** for two protein per harvest or **Adult crop** for three sugar.

## When food is urgent

If an ordinary crop is nearly ripe, let it finish. Compare the two first harvest times in Lineage. With three spare leaves and at least one Nurse underground, you can start a deep bed. Each grower works 2½ times faster at the cost of exposing the whole batch to mold. Ordinary crops pause. The current policy determines all three potential harvests. Changing policy sets up the next ordinary or deep crop.

White strands spread through the leaf fragments, with food at the tips. Watch the gray patch and the growth and mold percentages. If mold reaches 100%, any unfinished leaves in that batch spoil. Already harvested food and loose leaves in storage stay safe. The forecast assumes current staffing stays in place. Options include the following.

- Put a second Nurse underground. She weeds instead of increasing growth speed. This slows mold, but costs the labor of a possible forager. Additional Nurses can grow food if there is space. Every pair of excavated chambers opens another growing position.
- **Trim one leaf** to remove up to 55 percentage points of mold. Trimming is available once while two or more leaves remain. The next crop keeps its growth. This can save a second harvest in a wet forest. Sometimes it just brings ordinary production back earlier.
- Accept a loss. A single grower can finish three crops on the dry desert board but may lose two in the moist forest. Withdrawing everyone stops growth while mold keeps spreading.

Loose leaves also pay for [starter gardens](budding.md) and for donated cuttings during *A garden in exile*. Planting a deep bed spends them immediately. A saved game stores the committed leaves and their condition. New queens start their own gardens.

## A difficult decision from an earned colony

At 430 seconds after the expansion test begins, seed 42 Oak Hollow has ten workers, one underground Nurse, eleven leaves, no sugar and an ordinary crop 86% grown. For each replay, visit Oak Hollow and choose **Adult crop**. The table shows arrival times rounded up within the next 100 seconds. These are all garden harvests, including ordinary ones before or after the deep bed. The sugar column includes ongoing worker deliveries and consumption.

| Choice | Harvests in seconds | Sugar after 100s | Deep bed outcome |
| --- | --- | ---: | --- |
| Stay with ordinary growth | 9, 69 | 13 | No new bed |
| Plant immediately | 24, 48, 70 | 16 | Third leaf spoiled |
| Finish one ordinary crop first | 9, 33, 57 | 16 | Third leaf spoiled |
| Plant immediately and trim at 25s | 24, 48, 57 | 16 | One leaf removed |
| Plant immediately and assign a second Nurse at 25s | 24, 48, 72, 77 | 17 | All three harvested |

Waiting delivered the first food 15 seconds sooner. Staffing the bed saved the third crop. Both original campaign endings remained achievable with ordinary beds alone. These are scripted comparisons, with no human preference data yet.

### Reproduce

```sh
node tests/campaign-run.js fungus --at 430 --save /tmp/earned.json
node tests/fungus-earned.js /tmp/earned.json
node --test tests/fungus.test.js tests/lineage.test.js tests/entrances.test.js tests/budding.test.js tests/endings.test.js
npm run build
python tests/fungus.py --fixture /tmp/earned.json --screenshots /tmp/fungus
node tests/campaign-run.js fungus
node tests/campaign-run.js fungus --alternate
```

### Model limits

The design uses the broad idea of a fungus-growing ant cultivating food on plant material and removing contamination. The illustrated species, comparative biology and limits of founding behavior are discussed in [the founding notes](budding.md). Counting a leaf per sweet delivery, assigning cultivation and weeding to the Nurse role, treating the garden as a chamber staffed by workers anywhere underground, and converting the crop into either of two food counters are gameplay simplifications. The multiplier, worker requirements, modeled climate effects and contamination thresholds are invented. The simulation is not a species-specific field account.
