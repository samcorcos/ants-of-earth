# When a faster commute costs the colony

On fresh Oak seed 42, a move to Stone lip shortens the direct trip to the last known fruit from about 29 seconds to 11. The pantry refills faster, then the colony runs short during its heat watch. Putting a scout in the field changes the outcome. Keeping the original entrance is competitive too.

## Try it

Follow the near sweet scent, return, then follow the northwest savory scent. Feed the larva and dig one chamber. Teach Worker 02 the moth route in Orders while digging. Release Worker 01 to Auto when the chamber opens.

At about 8:32 there are five workers, two young to carry, 12 sugar and three available sisters. Open Orders → Move nest. Compare the number of loads left with the trip times. On this route Plum #18 has 18 loads left and Cricket #5 has five. The nearest familiar fruit at Stone lip is finite and three inspectors temporarily leave other jobs.

Choose Stone lip. Follow #2 as the inspectors meet for four seconds, return for the family and leave with the queen. They spend eight sugar on departure and settle at 8:55 with two sugar remaining. At 9:18 direct the followed worker to dig a second chamber. When it opens either release her to Auto or assign her Scout duty. For another variation select Stockpile 32 sugar in Atlas standing orders as soon as the sixth worker unlocks the campaign.

## Reproduce

Run `node tests/first-move.js` to compare six branches through 30:00, starting from a single earned state at 30 Hz. The shorter `node tests/first-move.js stone both --save=/tmp/first-move.json` checks the reversal and saves the pre-choice state. The selector `--two-rooms` tries a second dig before the first emergence. That postpones inspection until about 13:25 because there are often three young to carry.

The following counts start at 8:32. Sugar, workers and deaths refer to the end of the run. Heat seconds count continuous qualifying time in the first heat watch reached by these branches. A full watch takes 354 seconds here.

| Choice | Deliveries | Seconds empty | Sugar | Workers | Deaths | Heat seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stay | 77 | 0 | 8 | 10 | 0 | 354 |
| Plum hollow | 63 | 201 | 0 | 8 | 2 | 321 |
| Stone lip | 69 | 159 | 0 | 10 | 0 | 75 |
| Stone lip and scout | 79 | 0 | 5 | 9 | 1 | 354 |
| Stone lip and reserve | 79 | 60 | 4 | 8 | 2 | 354 |
| Stone lip, scout and reserve | 83 | 0 | 13 | 9 | 1 | 354 |

The reserve helps the colony withstand a gap in supply. It also commits more carriers to patches earlier. The strongest pantry still cost a worker, and the original site kept all ten. A player who wants to keep the whole family alive has a reason to stay. This is one deterministic opening, with the controlled worker doing the second dig in each branch. It establishes a playable tradeoff. Additional seeds and human timing may produce different outcomes.

## Later departure

`node tests/first-move.js --two-rooms stone` opens the second chamber immediately. With three young, the scouts wait. The move first becomes available after the eighth worker emerges at about 13:25. Stone lip settles at 13:48. This time ordinary Auto completes the 354-second heat watch and keeps all ten workers, though the pantry is empty at 30:00. This branch changes the room timing and the colony's entire development, so the difference cannot be attributed to the departure time alone.

## Desktop check

In checkpoint 35, a 1280 × 720 Chromium session restored the earned 8:32 save, opened Orders with O and expanded Move nest. Both shelter rows showed Plum #18 with 18 loads and Cricket #5 with five. Stone lip showed 29 → 11 seconds and 39 → 22 seconds respectively. Clicking Inspect Stone lip followed Worker 02 alongside 03 and 05. The queen and brood were visible crossing at 8:51. The new entrance appeared beside Plum #18 at 8:55 and survived pausing and reloading. No browser errors were recorded.
