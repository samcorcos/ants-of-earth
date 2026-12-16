# Can the same worker lose four loads in a row?

> This comparison uses the earlier Garden family. See [the 16 December replay](rose-traffic.md) for the new worker pairing, a later web and the rescue window.

Use the outside walk in [the Garden comparison](rose-spillover.md).
At Garden age 317, Worker 01 is already heading to Plum #18. Four
laden passages have attracted a spider. In eight seconds the silk
will hold a returning carrier. Peach #1 crosses the same threads.

```sh
gzip -dc tests/fixtures/saves/rose-traffic-v10.json.gz > /tmp/crossing.json
node tests/silk-repeat.js /tmp/crossing.json --save /tmp/stopped.json
```

For one comparison add `--only repeat`, `--only mark`, `--only bend`,
`--only focus`, `--only marked-focus`, `--only repair`, `--only insist`
or `--only ordinary`.
The full comparison saves the first failed Repeat and also resumes that
save, keeping both colony clocks running across the rest of the walk.

## The failure

Start Repeat on Plum. On the previous rule, the first worker picked
up at +4.47s. At +8 the warning named another worker headed for Peach.
The loaded worker had no warning of her own. Her Plum catches came at
+9.6, +29.6, +49.6 and +69.6. She healed by the time she set out again.
Repeat sent her on a fifth trip at +76.63 despite four losses and
zero deliveries.

This was easy to miss in the pantry. Her sisters could cross during
the spider's resets. Losing four Plum loads still left the colony with
31 sugar at +80.

## What the worker learns

An exposed Repeat now shows the returning carrier before a worker
who has yet to pick up. Follow her and right-click a bend. If she loses
the load to silk, only that worker's Repeat ends. She keeps her ordinary
role and the game records the reason and how much she managed to store.
The other workers' hand orders still stand.

When that worker next chooses her own trip, she can check other food
against visible silk at the same crossing. On Colony map, any worker
can spot it. With Old trail, Discovery or Scout reports, she needs to
see the web or meet an eyewitness at the nest. A safe route remains
available. Out of sight she avoids only the line that failed, for up to one reset
of 18 seconds. A new planned route can replace that line. A hand pickup,
a new Repeat or colony Focus can still send her straight back. Auto
can search, work elsewhere or wait while the pantry is full.

This small memory uses the existing latest Repeat receipt. The next
ended order replaces it. It expires after at most 86 seconds, the longest
a web can persist. The danger window is a game rule. The worker does
not gain a map of unseen spiders.

The controlled checks in `tests/silk-repeat.test.js` include an empty
crossing after a wait, an alternative safe source, another worker's
standing Repeat in each of the four lineages, a save made after the
loss and two unseen crossings that differ only in whether the spider
has left. A worker at the nest hears about a second affected line only
after another witness comes within reach of an entrance.

## Overriding the warning

After the change the first warning arrives at +4.47, on pickup. That
leaves 5.13 seconds to bend the line. The `insist` branch deliberately
orders Repeat when Worker 01 is free again at +15.10, +35.10, +55.10
and +75.10. Four Plum loads fall to the spider on the original schedule.
Her next one reaches the pantry at +99.40. By +80 the colony has still
made seven deliveries and has 31 sugar. All seven deliveries came from her
sisters. The runner lists each `openings` entry by the time another
worker crossed the capture radius during a reset, her number, the food
number and the time she stored it. A trip that failed later is excluded.

## Who benefits from the crossing?

These are the first 80 seconds after the save. Every branch uses the
same sisters, stores, spider and weather. The detour mark and the one
hand bend use the same point (1240, 1020). In the repair branch, mark
the trail and start the Repeat again on the tick of the first loss.

| Choice | 01 stored | 01 lost | All stored | All lost to silk | Sugar left | Plum left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary Auto | 1 | 1 | 7 | 3 | 31 | 11 |
| Accept the stop | 0 | 1 | 6 | 3 | 29 | 11 |
| Override each stop | 0 | 4 | 7 | 4 | 31 | 8 |
| Bend her first return | 1 | 1 | 6 | 3 | 29 | 7 |
| Mark before pickup | 3 | 0 | 7 | 1 | 34 | 9 |
| Repair after first loss | 2 | 1 | 7 | 2 | 31 | 9 |
| Focus on Plum | 0 | 3 | 12 | 3 | 41 | 0 |
| Mark and focus on Plum | 3 | 0 | 13 | 1 | 54 | 0 |

Stopping Repeat costs a delivery by +80. Worker 01 turns to another
patch, #9, at +58.43 and pays at +90.20. Saving on the failed trip and
resuming gives the same result. A bend lets her store the first load at
+21.13 but the second falls at +35.60.

Focus costs her three loads. Eleven other loads bound for the pantry
crossed the capture area safely during resets in this branch. The first
time was +13.80, when Worker 05 passed with Plum and stored it at +23.70.

**Mark and focus wins the short sugar comparison.** This pavement-ant
colony runs a trunk trail, so consecutive deliveries on the same marked
route earn extra sugar. The new line also drew another spider web. At
+45.8 a visible web formed at (1312, 1027) after four passages. At
+59.33 it put Worker 01's marked return at risk. One sister lost a load,
and the Plum was exhausted by +80. The trial does not establish whether
the early surplus offsets this depletion over another season.
