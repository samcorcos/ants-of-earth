# Who has heard how much honeydew is left?

A worker can see an almost empty rose while her sisters at the nest
still expect plentiful drops. In **Scout reports**, walk the witness
back to either entrance to correct that news. Her inspector shows what
she can tell the nest. The collection order shows the gate report and
how long ago the plant was checked. An old report can cost a trip that the colony needed to find new food.

The standing **Collect at 4 drops** order on the rose or mesquite can
give one free hauler a reason to visit even after the pantry fills.
In Scout reports the rich category means at least four at inspection.
The report may send only one worker. Capacity and richness answer
different questions. Old trail and Discovery keep their existing
inspection counts. Switching strategies retains the uncertainty of a
coarse report. A nearby worker can check the plant for herself.
Observations expire after 120 game seconds, including the walk home.

If an Auto Scout revisits a known stem and sees the count cross four
in either direction, that change can bring her home on her next leg.
Extra collection must be on. A change from one to three or four to six
can wait. You can still take over before she reaches the gate. The
paired walks in `tests/honeydew-scout.test.js` use controlled sightings
in both habitats, then let the Scout choose and walk the return herself.

The player's Colony map keeps its live count. A personal food order
still overrides speculation. Food focus pauses extra harvesting.
A trail alarm can block the extra rose trip and a mesquite colony
stops the extra harvest at 60 sugar, including expected returns.
No worker at an entrance can learn that an unwatched stem lost or
gained a drop just because the player can read its label.

## Reproduce the decisions

Run `node tests/honeydew-learn.js` from the repository root. The
comparison starts in the established campaign fixture. It flies a queen
to the Garden, digs, transfers three workers, sends six sugar and
visits the rose using `flight()` in `tests/rose-trace.js`. The Garden is
96.97 seconds old at the fork. Worker 02 tends the aphids. Workers 03
and 04 nurse. Both colony clocks keep running.

Use `--only news`, `--only stand`, `--only supplied` or `--only late` for
one experiment. Add `--save /tmp/dew` to the full run for two playable
saves just before assigning a Carrier. To skip the flight in development,
`--from` accepts a save at the initial fork, before Scout reports.

### A costly report

In `news`, turn on Scout reports and extra collection, send another six
sugar and have Worker 01 collect. Release her to Auto after her first
deposit. A second later on her next return, her private inspection says
three drops while the gate remembers four or more. At Garden 129.1
she is 697 map units from home and the pantry has 15 sugar. Change
Worker 03 to Carrier. She follows the old news to the rose. Before this
change she started searching for new food because the distant stem had
already slipped below four. She had no way to know that yet.

The paired tests in `tests/honeydew-intel.test.js` hold the workers,
their reports and their pantry fixed, then change only the amount at
the remote stem to 0, 1, 3, 4 or 6. This isolates information flow.
The campaign comparison uses only ordinary game commands.

### Who meets the two hunters?

In `stand`, return Worker 01 empty and leave her under direct control.
Make the fifth worker a Scout. The sticky stem warning appears at
156 seconds, before the second ladybird joins. At 184 the pantry has
four sugar, six aphids feed on the stem and only one tender is there.
Wait until 233 to compare. Loads below are all Garden deliveries.
Regrowth can mask an earlier loss if only the final aphid count is read.

| Choice | First pickup | First deposit | Loads | Aphids eaten | Sugar left |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stay home | — | — | 0 | 3 | 0 |
| Gather at the alarm | 192.00 | 210.60 | 1 | 3 | 2 |
| Stand empty until they turn, then gather | 194.03 | 212.63 | 1 | 0 | 2 |
| Release Worker 01 to Auto | 189.10 | 200.23 | 2 | 3 | 2 |
| Release her with extra collection | 194.77 | 213.37 | 1 | 0 | 2 |
| Gather at the sticky warning | 164.00 | 182.60 | 2 | 0 | 4 |

A quick pickup during the alarm leaves only the tender to face both
hunters. Holding the leaf with empty jaws for a few seconds protects
the colony. The earlier warning offers a different solution. Clearing
the crowded stem before the pair forms leaves only a single hunter.

### A taught trip

In `supplied`, brief the gate before leaving the stem, then send two
additional six-sugar shipments at Garden ages 109 and 136. The daughter
has 16 sugar at the alarm and Oak has seven. Without those shipments
Oak had 19. Keep Worker 01 home and change Nurse 03 to Carrier at 184.

| Choice | Worker 03 leaves to | Hunters turn | Aphids eaten | Garden loads | Sugar left |
| --- | --- | ---: | ---: | ---: | ---: |
| Demand alone | Scout | 212 | 2 | 0 | 12 |
| Extra collecting with the report | Gather | 199 | 0 | 1 | 14 |
| Extra collecting after missing the report | Scout | 212 | 2 | 0 | 12 |

The extra collector reaches the leaf at 198.43, still empty as the
hunters turn. She picks up at 199.73 and deposits at 218.33. The `late` branch switches on Scout
reports at 110, after Worker 01 already left the plant. The same order
then fails to recruit the needed worker. The standing order relies on a worker bringing news back.
The campaign demonstrates one deterministic Garden. Real insect rates
and human enjoyment need separate evidence.
