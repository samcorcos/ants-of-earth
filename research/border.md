# The contested plum

An Oak Hollow player could already reclaim Pantry Lane after Red settled. They had little influence over *when* Red tried. The normal regional expansion check starts at 18 minutes. This experiment adds a local competition before it. Only new oak campaigns get the crossing. Mature starts, other layouts, previously saved campaigns and the shared server keep their original rules.

## How to play

Find the plum at the hot slab east of the nest. **See plum** pans without commandeering the worker. The three arcs are mint for your latest sighting, coral for Red and dimmer when no sister has checked recently. **Focus carriers** uses the ordinary colony assignment. You can also gather it yourself. To rebalance, tap **Release** or use Orders → Balance.

A pickup adds one mark or cancels one opposing mark. A carrier picking up at three holds the report. Until she deposits her load, nothing reaches the nursery. A relay porter can deliver the report with the fruit. If a picker is driven off, an ambush destroys the cargo or Red takes the cache, that report never arrives. A newer pickup's report takes precedence even if an older load arrives later. The field and the last report can disagree. Each queen acts on what reached her own pantry.

**Review flight** opens Pantry Lane in Atlas without spending. The shortcut requires four resident workers, 10 sugar and two protein and uses the ordinary queen cooldown. The workers stay home. Only Valley foragers are available on this 26-second route. A conventional founder needs six workers and 35 seconds but can choose a different mate. Both spend the same resources. Starting a regular flight to Pantry Lane also closes the shortcut. If Red gets there first, select the site to compare your party's strength with its defense.

Red learns about foreign marks within 180 units of the fruit. A returning scout can trigger a paired response and raise the sugar target to at least 18 for up to 120 seconds from observation. Guarded trails retain their avoidance score. A scout report alone cannot launch the queen. Red must return actual fruit and pay the same 10 sugar and two protein with four residents. The public announcement is the departure. No remote pantry, private scout report or Red worker identity is exposed by this interaction.

Trail reinforcement and local information exchange inspired this mechanic. The three marks, territory shortcut, delivery requirement, costs and queen timer are game rules. They do not describe a literal founding behavior.

## Scripted comparisons

Run `node --test tests/border.test.js` and, after building, `python3 tests/border.py`. The browser test loads a seed 12 game earned by movement, food, digging and Auto through second 500. It pans, clicks the field badge, reviews the route without spending, pays once and waits for a new nest. It pauses on receipt so a simultaneous birth alert can finish.

`node tests/border-run.js` compares the same opening, then samples at second 1800. The three policies are no flight, regular flight as soon as legal, and focus on finding the plum followed by the earliest permitted shortcut. Focus stays on. There is no fallback if the shortcut fails. Time without sugar is sampled once per second after discovery in the home nest. These seven cases are scripted observations, not player data or a balance target.

| Seed | Discovery (s) | Unopposed Red shortcut (s) | Regular departure (s) | Focus departure (s) | Empty seconds, regular / focus |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 595 | 887 | — | 639 | 47 / 47 |
| 73 | 258 | — | 616 | — | 103 / 10 |
| 1234 | 357 | — | 617 | 536 | 37 / 35 |
| 12 | 501 | 628 | — | 548 | 0 / 89 |
| 15 | 566 | 947 | 664 | 605 | 69 / 69 |
| 293 | 560 | 906 | 620 | 595 | 83 / 48 |
| 124 | 410 | — | 616 | 434 | 64 / 131 |

At 30 minutes, Red held Pantry Lane in all seven no-flight runs. Regular launches held it in five, early focus in six. On seed 73 the focus policy got a complete report but failed to assemble a viable flight. On seed 124 it gained the site three minutes earlier at more than twice as many empty seconds. A player can choose to release fruit workers to seek protein, wait for better reserves or pursue a different nest.

`node tests/border-run.js --reclaim` sends an ordinary party immediately against the four early Red settlements, then sends a regular queen if affordable. Six workers at seed 12 supplied two healthy volunteers, just enough to defeat two defense. Nine workers in the other cases supplied three. All four parties reopened the site. Three secured it by second 1200. Seed 12 spent five of eight sugar on the contest and could not yet afford a queen.
