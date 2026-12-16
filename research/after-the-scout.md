# When the scout does not come home

At 30:03 in [the saved summer](../tests/fixtures/saves/summer-v6.json.gz) Red sent three workers from Rose Garden to Oak Hollow. Worker 05 was on the northwest trail at 42% strength. Two more defeats could kill her. I sent her to (815, 750) and used Orders to focus on Cricket #12. Her sisters headed west. The pantry had 16 sugar and seven protein.

## Fight for the garden or cover the entrance

I replayed from that warning using the campaign and yard clocks together at 30 ticks per second. The garden had five defense. Two paid posts and a three-worker expedition cost 13 sugar. The expedition took Workers 01, 02 and 03 away for 44 seconds. The garden opened for settlement halfway through their trip.

| Choice at the warning | Garden at +46 s | Worker 05 | Sugar at +46 s | Total deliveries |
| --- | --- | --- | ---: | ---: |
| Continue foraging | Red | Survived | 10 | 110 |
| Hold the gate with two workers | Red | Survived | 10 | 109 |
| Contest immediately | Open | No contact | 1 | 108 |
| Contest at +6 s | Open | Died | 0 | 108 |
| Contest at +6 s and hold the gate at +7 s | Open | Survived | 0 | 107 |
| Contest at +6 s and hold the gate at +29 s | Open | Died | 0 | 108 |
| Contest at +6 s and take 05 inside at +26 s | Open | Survived | 0 | 107 |

With an immediate launch, Rose Garden fell at +22 seconds, three seconds before Red could enter the yard. With the delayed launch Red arrived first. Worker 05 lost a one-against-three encounter at +25.6 seconds. She was retreating when Rose Garden fell at +28. Theft was canceled, but the raiders had already arrived. At +31.8 the main entrance added two to her side’s strength. Three against three forced a tie. Both sides broke contact. The injury killed 05.

An earlier version dismissed the two-worker watch when the garden fell. That cost 05 her life even when I had committed sisters at +7 seconds. The watch now stays until the visitors withdraw. The warning reports that the pantry is safe but workers can still be hurt. Waiting until +29 seconds failed because every other local worker was carrying protein.

Pressing **H** after the first wound took 05 below ground. **R** stopped at the entrance. **C** summoned a sister but did not prevent the second injury. Choosing a different trail also mattered. Without a counterattack the same scout died with Focus on Cricket #17, and avoided contact with Focus on Beetle #10.

## Take over or change the work

I replayed from the fatal tie, with Worker 04 still carrying protein toward the entrance. She inherited the camera. On the earlier build that also removed her from Auto. She stored the protein, then waited underground while her sisters kept hunting. The camera now follows her without changing her job. **T** or **Take over** in Field party puts her under direct control.

| Decision after the loss | Sugar after 40 s | Sugar after 96 s | Total deliveries after 96 s |
| --- | ---: | ---: | ---: |
| Take over and wait | 0 | 1 | 114 |
| Keep Auto and the current Focus | 0 | 1 | 114 |
| Repeat Peach with 04 after her delivery | 1 | 2 | 118 |
| Restore balance and take over 04 | 15 | 24 | 127 |
| Restore balance and leave 04 on Auto | 17 | 26 | 128 |

These recovery branches used explicit Auto or manual control from the same saved loss. After the fix I replayed automatic handoff with Restore balance from the earned raid. Worker 04 completed two deliveries over the next 40 seconds including the protein already in her jaws. The checks in [stranded.test.js](../tests/stranded.test.js) cover the early watch, late response, shelter and successor from the same summer fixture.

This is one headless campaign. The exact strike was chosen to expose a timing failure. A human playtest should check whether a player can distinguish shelter from retreat, notice the threat after the garden falls and recognize which order 04 inherited.
