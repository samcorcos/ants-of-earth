# One large sister at the beetle

The first family decision is available from Atlas before launching a queen. Open **One sire · free** at an available site. It shows the chances of small or large workers in the next family. Selecting a paid option reserves two protein immediately. The Atlas leaves enough protein for the flight itself. Change a paid selection before departure without paying twice.

Each forecast uses the same candidate queen and males as the flight. It enumerates possible maternal combinations across four variable positions in the game model and gives each sire equal weight. It never samples the workers who will actually emerge. Numbers round to the nearest percentage point. Climate choices are separate. A bud transfers two living adults who keep their bodies, and a second larval meal can affect size in leafcutters. The simplified loci, frame cutoffs, labor costs and choice of mates are game mechanics. See [biology review](biology-review.md#genetics-and-behavior) for limits on interpreting them.

## Try a split assignment

In seed 42, begin with an established pavement ant colony. Select **Rose Garden**, compare sires and choose **Heavy sires**, then send **Canopy walkers**. Visit at landing and select **Protect aphids**. The first worker is medium despite an 88% chance of being large. Watch the next sister. If she is large and available, look in **Orders** for **Repeat #2** by a discovered beetle. Leave that duty with her and **Focus** the other free haulers on honeydew. Inspect her career to check how many heavy loads actually reached home alone.

A single controlled comparison started 290 game seconds after launch. Worker 1 was tending aphids. Worker 2 had already stored three heavy loads alone. The table shows 160 more seconds from that same moment, using the 15 December 2026 working tree with the initial sire controls.

| Order | Garden goal after orders | Sugar left | Protein left | Further solo deliveries by Worker 2 |
| --- | ---: | ---: | ---: | ---: |
| Balance | 72 s | 10 | 6 | 2 |
| Focus beetle | Still open | 10 | 9 | 4 |
| Focus honeydew | 32 s | 18 | 2 | 0 |
| Repeat beetle with Worker 2 | Still open | 10 | 9 | 4 |
| Repeat beetle with Worker 2 and focus honeydew | 32 s | 10 | 9 | 7 |

The extra eight sugar from honeydew focus could keep a hungry branch alive. A nursery short of protein benefits from the split. No party received extra food, labor or a boost in the comparison. With a free sire on this seed, all three early workers were medium. The same beetle required a second worker.

## How often does the opportunity arise?

Across the first 1,024 tournament seed IDs, these are **conditional draws** for a first ordinary flight to Rose Garden. They assume the queen arrives and the first three workers develop. They do not measure how often a human player can afford the trip or finds an intact beetle.

| Sires | Large first worker | Any large in first three | Any small in first three | No chance of large |
| --- | ---: | ---: | ---: | ---: |
| Free | 138 | 219 | 233 | 686 |
| Light | 0 | 0 | 788 | 1,021 |
| Heavy | 512 | 739 | 0 | 124 |
| Three | 108 | 253 | 303 | 378 |

Run `node tests/mate-odds.js` for the draws and `node tests/mate-choice-run.js` for the earned comparison. Pass an existing directory to the second command to save the parent and Rose Garden before the split. These fixtures exercise the normal campaign and the seed-specific route can change as ecology evolves.
