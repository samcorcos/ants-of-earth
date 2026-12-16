# The next load at Ford

A worker carrying food has to finish her return. That used to leave her owner with two poor ways to change the next primary food. Take over a later trip, or change the whole colony to Harvest and hope the spare runs at the right moment. Now the owner can spend one stock during the return to put the other taught path first. Both foods must have been brought home and taught at this gate in the shared world. The offer appears on ordinary regional grounds while returning with a load from the primary trail. The current cargo, queue and travel time stay fixed.

A selected solo worker on a repeat of two or more loads after summer suggests waiting beside a main crop. A gate watch in her local nest also suggests recall if the shared policy is Guard. Otherwise the default is home. This applies to switching, leaving first-time teaching unchanged. Check the selection and click the priced button to commit. Any player with the same two taught foods has the same options. No selection alone spends stock.

The private suggestion lives only on the current invitation. The worker number, solo positions, loads, watch and save stay local. The existing shared order carries the chosen policy, server pickup tick and public crop index. A stale return or another colony's request fails without charge. The server computes the actual path. A flood can destroy the cargo after payment. The promoted path remains, subject to ordinary safety, staffing and retry rules. Capture removes the assignment. Neither outcome refunds the stock. Existing saved fields suffice.

## A three-second counter

Run `node --test tests/server-rotation.test.js`. These are synthetic players with ordinary orders in seed 42 and the resident AI. Ford leads one fruit home, then one seed along the gold ledge. The automatic seed pickup at second 81 leaves seven seconds before the gate. Ford scouts Heron and sends a raid. Compare the switch at 86 to continuing the seed trail. Restore mid-return. Heron walks toward fruit at 89 and orders two claims in the same second, either 92 or 95. At 119 the entries show Ford's original owner's stock, gate outcome and Heron's own worker earnings.

| Ford choice | Claims arrive at 104 | Claims arrive at 107 |
| --- | --- | --- |
| Stay on seed | 46 held, 4 | 46 held, 4 |
| Pay and wait at fruit | 42 lost, 0 | 49 held, 0 |
| Pay for fruit with recall | 45 held, 4 | 45 held, 4 |
| Free Harvest and follow policy | 46 lost, 0 | 52 lost, 0 |
| Four free orders at 90 | 43 lost, 0 | 50 held, 0 |

Ford picks at 100, one second ahead of Heron, when the worker commits to fruit. The earlier pair of claims takes Ford before she returns. Recall responds before pickup and loses the fruit. A player present at 90 can briefly adopt Harvest, turn policy-following on and off and restore Guard to take one spare trip. That saves the fee and requires being there at departure. Paid switching changes the primary trail through absence.

## When the preset matters

Instead of raiding, Ford sends a claim to Laurel at 81. Heron leaves at 88, turns at 94, sends the two claims and wins the fruit tie at 100. Both versions of Ford paid to switch. Choosing home returns a guard by 119. Following the selected repeat worker's preset leaves **zero** guards there, yet the worker holds the next ripening through siege. At 163 her field earnings reach 8 versus 5 and colony stock reaches 58 versus 55. Both keep Ford in this branch. A private repeat grants no automatic earnings. A player with the default home selection can choose the identical wait.

## Two local Chromium profiles

After `node build.js`, run the following from the project root.

```sh
for branch in late early recall stay wait home
do
  python3 tests/frontier-rotation.py "$branch" || exit 1
done
```

An optional second argument names a screenshot directory. The setup uses normal HTTP orders and earned summer saves. `tests/first-route-save.js` plays the repeat for worker 2. The clients use real field and region controls for the switch, rival steering and claims across a SQLite restart. The shared clock is stepped. These cases check outcomes, privacy and controls. They do not establish how frequently people will notice the brief offer, react to a departing worker or enjoy that pressure.

## A late claim is no guarantee

Replay the same orders and clicks on two other seeds. In seed 5 at 86 a resident AI worker is already carrying fruit and the patch shows 44 seconds until the next ripening. In seed 7 the visible fruit is 20 units farther east and Heron wins the simultaneous pickup at 100. Even with the later claims, paying and waiting finishes one stock behind staying on seed in each world. The first 16 seeds were a useful check against fitting a strategy to seed 42. Four already had an occupied landing and three failed the scripted training timing. Of nine compatible openings, only four paid off with extra stock at 119. That convenience sample cannot estimate how often a person should switch.
