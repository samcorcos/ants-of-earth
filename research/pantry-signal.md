# Can a losing contest save Willow Creek?

The [paid sire comparison](sire-post.md) left the Heavy branch with four large sisters at Pantry Lane and a difficult race ahead. I let Red take eight sugar from Oak. Could I still keep that family on the map?

## Reading the first warning

At 1728 campaign seconds, **Alerts → Kin eye Willow Creek** showed Pantry Lane preparing to launch in 45 seconds. Its six workers had 22 sugar and eight protein. They needed to maintain 22 and four. The Canopy walkers forecast gave 5% lower climate upkeep. The queen would pass on Roam even though I had ordered Fan out locally.

The alert now flags **Red preparing too** when the visible Atlas also shows a Red outpost stocking for the same site. **Review Rose Garden** showed six Red workers, ten sugar and five defense. The proposed contest sent Workers 05, 07 and 10 for 44 seconds, at a cost of five sugar. That left six workers and 14 sugar at Oak. Their strength was only three against five. Even if Rose held, a party arriving before takeoff could delay Red.

The 45-second countdown belongs to Pantry Lane. Red’s takeoff time was unknown. The alert uses the existing public destination and gives no access to the rival’s private cache, plans in our yard or workers out of sight.

## Which choices still worked?

I restored the warning and took one of six actions. On a seventh run I waited for the next warning and then contested Rose. Two additional runs sent sugar earlier, from the first raid alarm or the first whole-second check showing a theft receipt. A trade sends six sugar to Pantry and two protein back, each taking 25 seconds. All runs continued to 2200. The minimum column measures Oak from each decision onward.

| Decision | When | First settlement at Willow Creek | Oak minimum sugar | Oak final workers and sugar |
| --- | ---: | --- | ---: | ---: |
| Wait | 1728 | Red at 1839 | 12 | 10 and 30 |
| Trade | 1728 | Red at 1839 | 0 | 10 and 13 |
| Contest Rose | 1728 | Independent kin at 1911 | 1 | 9 and 17 |
| Trade and contest | 1728 | Independent kin at 1848 | 0 | 10 and 8 |
| Back Pantry, delegate launch | 1728 | Managed at 1778 | 14 | 10 and 30 |
| Reunite, visit Pantry and delegate | 1728 | Managed at 1803 | 0 | 10 and 26 |
| Contest on the second warning | 1755 | Red at 1839 | 0 | 10 and 17 |
| Trade on the raid alarm | 1542 | Independent kin at 1790 | 0 | 10 and 13 |
| Trade after the theft | 1588 | Independent kin at 1790 | 0 | 10 and 13 |

**The first contest bought time.** The pantry fell to 21 at 1737. The flight was cancelled. Our party reached Rose at 1750 and reduced defense to two. The next attempt failed at 1770, again one sugar short. The third took off at 1861. Trading as well supplied six sugar at 1753 and let the second attempt succeed. The faster settlement came with an empty pantry at Oak.

**A later contest failed at the same strength.** Workers 02, 03 and 04 left when the independent queen tried again. Red took off at 1774. Our party arrived at 1777, three seconds too late. The contest still lowered the local defense. The airborne queen kept flying.

**Early trade changed the opening.** Both early trades let Pantry announce at 1695 and launch at 1740. Trading on the first queen warning alone came too late to preserve the original offer. The replacement needed 45 more seconds. Red left before it could depart.

**Taking command changed who stayed independent.** Backing Pantry gave Oak its own government. I immediately spent ten sugar and two protein from Pantry on the same Canopy launch. Reuniting instead cost Oak twelve sugar and delivered six to Pantry at 1753. I then visited Pantry and spent ten sugar and two protein to launch. This kept all three nests under my control.

In every successful branch the new queen inherited one chromosome set from the Heavy sire. Her own mate was different. The new queen’s size markers were 10 and 15, the new sire’s were 8. Creek Worker 01 inherited 11 and 8. She was standard sized. She stored Peach 1 at a nest age of 32.7 seconds, reaching seven sugar. The worker numbers, four size loci, costs, combat and clocks describe the game model. One earned opening cannot establish a universal strategy.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/sire-post.js /tmp/rose strong --prepare
node tests/pantry-signal.js /tmp/rose
node --test tests/kin-race.test.js
node build.js
python3 tests/pantry-signal.py /tmp/rose --screenshots /tmp/rose/race
```

I used Chromium at 1024 × 768 for the first contest and guard post, and 1280 × 800 for the delayed contest and **P → Hold threatened entrance**. I followed the first contest through the Creek worker’s delivery. Waiting for the second warning gave the site to Red. The post and the field party both repelled the first raid. At 8× the client sampled 22 sugar after posting and 25 after Hold. The headless step at withdrawal had 22 and 26. The client checks the reported result after a frame, so it can observe later upkeep.
