# Can a late arrival keep a foothold?

Run `node tests/late-arrival.js 12` for 312 scripted trials. Add `--details` for the individual results. Run `node --test tests/scouted.test.js`, then build and run `python3 tests/frontier-arrival.py` to replay the late Mekong flight in Chromium.

Four registered rivals settle at Folsom Lake with different orders. The fifth profile enters either immediately at site 21 or 30 minutes later at the public recommendation. The two groups use different sites, so compare policies **within** a group. All native AI keeps playing. Each policy gets the same starting world for each of 12 seeds, 42 through 152 in steps of ten. The trial lasts two simulated hours from arrival or until the player loses all territory. A second attempt would still be possible in the game.

| Plan | Fresh footholds held | Late footholds held |
| --- | ---: | ---: |
| Guard only | 2 | 7 |
| Teach a seed route | 3 | 6 |
| Teach the district crop | 2 | 7 |
| Crop and reserve shift | 2 | 7 |
| Try the crop, switch after losing a race | 3 | 7 |
| Nurse shift | 3 | 8 |
| Nurse, crop and reserve | 4 | 9 |
| Automatic outpost | 5 | 8 |
| Outpost with crop | 6 | 7 |
| Root relief route | 2 | 8 |
| Root and nurses | 6 | 9 |
| Root, nurses, crop and reserve | 6 | 10 |
| Let scouts choose in the recommended region | — | 8 |
| Same scouted flight plus Root, nurses, crop and reserve | — | 11 |

The field scripts give workers three minutes to teach the first paid route and enable recall under Guard. A local resident can compete for the district crop when a player is active on that ground. The fresh seed route was taught in all 12 trials, the central crop in six. Among late arrivals, the seed route averaged 63 credited stock up to loss or the time limit, yet one fewer player survived than with Guard alone. Stock never substitutes for a worker who cannot return in time. The samples do not establish the cause of every loss.

## Choosing a region or an exact clearing

A precise landing can be worth more than immediate safety. A scouted flight spends eight stock to let the server choose within the selected region. Scouts prefer sites without hostile claims due within 75 seconds, then fewer occupied neighbors and higher yield. They still settle if all sites are exposed. No guards or immunity are added. Recommendations and map previews remain functions of public state. Refreshing the page cannot reveal an approaching expedition.

On seed 152 a claim was already heading for Mekong Jetty. Sending one guard for food immediately lost the site in 12 seconds. Staying home held it for 72 seconds. The scouted flight landed at Mekong Landing and held for the entire trial. The two-branch browser replay uses four simpler incumbent profiles and the same incoming claim. It verifies the private route is absent before settling and that ownership differs after 75 seconds and a server restart.

On seed 62 the district had just one opening. Teaching Pebbles → Root → Stores delayed a loss from 72 to 855 seconds. Even the combined support plan lost that site in 2,895 seconds. In a separate resident-only probe on seed 90, the precise landing at Cairns Landing lasted at least ten minutes and the scouted alternative fell after 435 seconds. Scouts cannot predict a future attack. The results describe synthetic policies, with no human retention or network capacity claim.
