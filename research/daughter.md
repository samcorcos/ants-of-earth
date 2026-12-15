# The first kitchen run

A player won the plum race and spent the last sugar. Was that reckless? In the seed 12 flight at second 605, Worker 02 and two other carriers were already bringing sugar back. Oak Hollow had four sugar by the time the queen reached Pantry Lane. The review and hungry journal now identify real carriers without promising they will survive the trip. The sixth worker appears during this flight. Atlas previously announced that a queen could fly while her replacement was still 134 seconds away. It now checks the real flight requirements.

## Following the daughter

On the first visit after a shortcut flight, the player can follow Worker 01 from tending brood to a sweet scent east of the entrance. The button appears when a worker can actually follow that scent. It takes over the selected worker through the ordinary movement and food commands. The player can dismiss the invitation at any time. The sister does not hand over six sugar or return to Auto without an explicit choice.

The first successful jam delivery opens a decision. Keep the stores or send six to Oak Hollow in an ordinary 25-second convoy. The pantry estimate reflects consumption at today's staffing level and excludes future deliveries. The direct route must be open and familiar. Older shipments in transit keep their lane. The regular Atlas remains available. A route choice can then set an edge and explicitly release the worker to Auto. Heavy traffic can bring attention to that edge. Watch the chair warning and change lanes in Atlas if needed.

## Paired observations

I played the same earned launch twice in Chromium at normal speed, starting with a pause in the Atlas. Each time I opened Pantry Lane on landing and inspected the daughter’s habitat orders. The baseline also included toggling underground, following the worker and looking through trail orders. The second replay led Worker 01 to the sweet scent, sent the convoy when eight sugar were stored and selected **North + Auto**. At 143 seconds after departure the kitchen had just finished its first breakfast.

| Outcome | Leave Auto alone | Lead, share and go north |
| --- | ---: | ---: |
| Successful jam deliveries | 0 | 4 |
| Exposure | 11% | 88% |
| Oak Hollow sugar | 6 | 10 |
| Pantry Lane sugar | 8 | 12 |
| Inspection passed | No | Yes |

The daughter dropped from eight to two sugar on dispatch. She ended with more because depleted reserves encouraged another trip. The mother survived both sessions. Her initial panic was brief. The more serious problem was that her daughter could keep ignoring the very food needed to secure the habitat.

A controlled simulation isolated the cost of sending six. After the same first jam delivery, keeping the sugar and using Auto on the direct route passed inspection at 44% exposure. Sending six and using Auto on the same route reached 100% and lost the jam. Sending six with the north trail passed at 77%. These are examples from one seed and timing. Small changes in when workers cross the tiles can change the result.

## Reproduce

- `node --test tests/daughter.test.js` checks the earned opening, actual delivery, lane choice, duplicate spending, reload and dismissal.
- `node tests/daughter-run.js` writes the earned flight save to standard output.
- After building, run `python3 tests/daughter.py --realtime` or `python3 tests/daughter.py --phone`. The latter uses a 390 × 844 viewport and touch taps for choices. The script pauses on the first jam deposit to make the transaction easy to check.
