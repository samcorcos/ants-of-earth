# An empty report and a live trip

A route on the map can outlast its food. Under Old trail, Discovery or Scout reports, sisters away from an entrance can be acting on different evidence. You can inspect the disagreement and decide which worker to follow.

Delegate care at a nest and check its card or the sugar pantries. With no more than a minute of base upkeep and no incoming sugar load, look for a General still heading to fruit last reported empty. The card uses the most recent conflicting report brought to an entrance. The age starts at inspection. It expires after two minutes or when a new crop replaces the old one. It says nothing about unseen fruit or new reports in the field. Specialists, direct orders, Repeat, a harvest pledge on that route and independent nests keep their own plans.

**Follow** leaves her on Auto. She may find something new. If she's hurt, Retreat (R) brings her back to recover. Resume Auto (T) when you're ready. A Guard may help another carrier. Use **Review sugar aid** to check the other nests. Urgent first on a donor can buy time but spends six sugar per dispatch and can reach a different nest first.

## Willow Creek under drought

The starting campaign is the historical wood-ant checkpoint used for [paired relief](paired-relief.md). At 3,024s Willow had founded Mojave Wash and its first fruit shipment was under way. Switch Willow to Old trail and Fan out, delegate its care and continue stocking Mojave. No food, workers or pheromones are inserted.

At 3,219s Willow was short of sugar, with three real loads in transit. There was no conflict alert. At 3,369s Worker 01 was still checking a peach the gate had heard was empty. At 3,380s the latest conflict concerned Worker 05 and Plum #4. She had 71% condition. The empty report was 26 seconds old. Four workers were heading to fruit. None was carrying sugar back. Seven sugar remained in storage, about 49 seconds at base upkeep.

The next fruit, Peach #13, was still undiscovered at this fork. Letting Worker 05 continue led her to a pickup at the peach at 3,415.9s. An encounter with Red cost her the load at 3,416.2s. Assigning Worker 07 as a Guard did not save this particular load. Calling Worker 05 home to rest delayed her pickup until 3,455.1s. This time she reached storage with sugar at 3,483.1s.

## Compare decisions

These forks use the same save and stop at 3,700s. Each follows Worker 05. Empty seconds count one sample per second with no sugar in storage. Empty visits count arrivals at exhausted food. Loads include protein. Deaths include both hunger and encounters. Pantry stock is the donor's closing balance after its own foraging, spending and shipments.

| Decision | First sugar stored from a field trip | Incoming shipments | Empty seconds | Empty visits | Loads | Deaths | Willow workers | Pantry stock |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Follow | 3,567.5 | 0 | 271 | 63 | 4 | 4 | 6 | 32 |
| Rest | 3,483.1 | 0 | 272 | 67 | 6 | 3 | 7 | 32 |
| Urgent first | 3,567.5 | 10 | 0 | 72 | 4 | 0 | 10 | 29 |
| Urgent first and rest | 3,483.1 | 9 | 0 | 66 | 6 | 1 | 9 | 28 |

The follow branch lost two workers to hunger and two in fights. Worker 05 herself survived. Rest brought the first deposit forward by 84.4s and left one more worker alive. It also meant four more failed trips, one more second empty and no larval meal instead of one. Neither exhausted sites nor pheromones alone explain those losses. Red was foraging, the landscape was drying and an existing export order had already sent 30 sugar to Mojave.

**The survival result reverses with aid.** Pantry Lane started with 35 sugar. Its first convoy arrived at 3,406s in both aid branches. Following Worker 05 without recalling her kept all ten workers alive. Resting her cost one life in a fight at 3,575.8s, while saving one convoy and gaining two field loads and one larval meal. The donor finished with less sugar even after sending fewer loads. It was also foraging and spending food.

Willow was empty again at the end of both unsupported branches. With aid, Willow had 11 sugar after following and eight after rest. Mojave Wash finished with nine sugar and no deaths across these trials. More food was needed beyond this window.

## Replay

Use unused save paths. The first command rebuilds both the three-carrier control and the warning from the historical campaign. The second repeats the choices from the warning. With Node and Playwright Chromium available, the client check opens both saves while paused. It compares the supply map, care card and pantry, follows Worker 05, requests help and returns her to Auto after rest. Use `--earliest` on the first command to stop at Worker 01's earlier warning for the simulation only.

```sh
node tests/care-route-run.js --save /tmp/willow-empty.json --loaded /tmp/willow-loaded.json
node tests/care-route-run.js --from /tmp/willow-empty.json follow rest urgent urgent-rest
node --test tests/care-route.test.js tests/spare-scout.test.js
node build.js
python3 tests/care-route.py /tmp/willow-empty.json --loaded /tmp/willow-loaded.json --evidence /tmp/willow-ui
```

These are scripted simulation results. They do not measure whether players noticed the disagreement, enjoyed intervening or came back.
