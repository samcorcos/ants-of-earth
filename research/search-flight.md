# Can I get the same scouts for free?

At my first flight I could keep two protein and teach one nest to **Fan out** later. Or I could pick a sire whose family would keep that search pattern through future flights. I tested both ways of settling Willow Creek and followed the next queen into Sierra Grove.

## What to try

1. Open **Atlas → Rose Garden → One sire · free**. In this seed, the scouting offer reads **Roam → Fan out**. The new queen keeps the free size odds. Choose scouting and **Delegate founding** to Canopy walkers. The first worker can already follow the new pattern.
2. Try **Orders → Standing orders → Search** at Rose. You can change how she searches without changing what her family passes on. The free Roam family first gets this menu at four workers. Set Fan out and grant independence from Rose’s Atlas when ready.
3. When Rose announces a flight, open its page from Oak. The notice now says which pattern the next workers would inherit. In the free line the order stays at Rose. Watch for a withdrawal if stores drop.
4. After the independent queen settles Willow Creek, choose **Back this branch instead** to inspect her first worker. This hands your active nest to its own workers. You can switch back. In the paid family try a Roam order before that worker starts searching. Compare her first load and the next queen’s family.

## Who got to the creek first?

All times here use the simulation clock. I earned the first flight at 618 seconds on the ordinary seed 42 pavement ant opening. Oak had six workers, 11 sugar and seven protein. The free flight left one sugar and five protein. The scouting sire left one sugar and three protein.

I first let the two Rose colonies act on their own search patterns and released each as soon as its first room opened. With Fan out, Worker 01 discovered food at a nest age of 20 seconds. With Roam she needed 31.6. Yet the Roam colony opened its first room 32 seconds sooner and reached Willow Creek at 1636, against 1671 for Fan out. Faster discovery alone did not predict the flight.

## Same orders, different daughters

Next I set the paid colony to Roam on landing. Both colonies used Roam until they had at least four workers and the campaign clock reached 1150. Then I gave both a Fan out order and released them. For a second route I chose Pantry Lane and Sun runners. Neither Pantry colony had four workers at 1150. I waited until 1203.3. At each handoff I checked worker counts, sugar, protein, brood, meals, deliveries, losses and the number of patches seen. All matched within each pair.

| First daughter | Sugar and protein on release | Announced flights | Left | Settled Willow Creek |
| --- | --- | --- | ---: | ---: |
| Rose Garden | 11 and 7 | 1462, 1484, 1508, 1547 | 1592 | 1642 |
| Pantry Lane | 9 and 7 | 1585 | 1630 | 1680 |

Both Rose colonies withdrew their first three offers. On each route the two queens finally took flight with matching ground, climate, family size genes and first-worker build at the creek. Neither inherited a food map. I backed Willow Creek and then Oak while paused in each trial. I also branched the paid save and set Roam at Willow Creek before switching back.

| Route to Willow Creek | Creek search | First load stored | Sugar at first flood | Worker 04 emerged | Worker 04 delivered | Departure for Sierra |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Rose | Free Roam | Plum 9 at 50.3 | 6 | 526.6 | 544.1 | 2491 |
| Rose | Paid Fan out | Peach 1 at 33.7 | 10 | 430.0 | 583.8 | 2468 |
| Rose | Paid, order Roam | Plum 9 at 50.3 | 6 | 525.7 | 694.6 | 2487 |
| Pantry | Free Roam | Peach 1 at 32.7 | 10 | 424.4 | 667.5 | 2508 |
| Pantry | Paid Fan out | Peach 1 at 33.7 | 10 | 430.0 | 450.8 | 2519 |
| Pantry | Paid, order Roam | Peach 1 at 32.7 | 10 | 424.4 | 667.5 | 2515 |

The load, flood and worker columns use seconds since Creek settlement. Departures use campaign time. Worker 01 fed Worker 04 in all six cases. In the Rose pair, Fan out got Worker 04 out of her pupa 96.5 seconds sooner. Roam still got Worker 04’s first load into stores 39.7 seconds earlier. In the Pantry pair, Roam reached Sierra first despite Worker 04 storing a load much later.

Overriding the inherited style reproduced the free worker’s first pick, first delivery and first flood exactly. Later outcomes diverged. Orders can change how the independent keeper sends help. Oak’s two-protein purchase also changed its own foraging and encounters. At 2200, Oak in the paid Pantry trial had lost one worker and 27 sugar to four Red thefts. Its free counterpart had no worker loss or recorded theft. Both Pantry colonies had ten workers, 35 sugar, six protein and 90 deliveries. The losses at Oak cannot be attributed to Creek’s scout.

The next queen settled Sierra with the family search pattern even in both override trials. At 100 seconds of local age the Fan out colonies all had 12 sugar. The Roam colonies had six via Rose and four via Pantry. These are two routes on one map. The reversal at the creek alone says little about another map or a human player’s preferred campaign.

The game treats search as a heritable tendency separate from worker size and learned food locations. The controlled choice of a mate, guarantee of that tendency, four-worker menu threshold and costs are design choices. See [the search experiment](adaptive.md) and [size inheritance](first-family.md).

## Replay

Use the same directory for all commands. The paired commands save the offer, landing, local choice, final warning, Creek arrival and end states. The early trial allows each family to choose its own first search.

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/search-flight.js /tmp/rose garden
node tests/search-flight.js /tmp/rose house
node tests/search-flight.js /tmp/rose garden --early
node --test tests/flight-search.test.js tests/scouting-sire.test.js
```

For a real-controls pass, build the local client and load the paired Rose checkpoints.

```sh
node build.js
python3 tests/search-flight.py /tmp/rose --screenshots /tmp/rose/search
```

Chromium showed the two-protein offer and the free queen’s forecast at 1024 × 768. At 1280 × 800 I checked the paid forecast and changed a paid daughter to Roam in Standing orders while paused. At 8× speed I saw Creek Worker 01 bring Plum 9 home at 50.3 seconds, Peach 1 at 34.3 with Fan out and Plum 9 again at 50.5 after the override. The client sampled after delivery, so these readings can trail the exact tick in the table. Each branch reached seven sugar. This pass used earned checkpoint saves and the ordinary buttons and keys between observations. It tests the offer, handoff and first receipt separately from the full headless run.
