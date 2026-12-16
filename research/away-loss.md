# Why a worker came back empty

Visit Oak Hollow while Rose Garden is busy. Open the Atlas and choose **Locate a saved journey**. Pick a lost load from the garden. Drag the distance slider to the end. The cross marks where the worker lost her cargo. A worker who survived walks away empty. If the colony still occupies that garden and the fruit is still available, review today’s trail. The editor starts from the colony’s current plan. You decide whether to change it.

## Two incidents

Before this change, both of these trips ended with **Load lost**. A clash involving an unselected worker left no personal debrief to explain it.

- In the [crowded garden](red-silk.md) on seed 64, wait for silk to catch Red before taking the last eastern peach. Switch workers after pickup and visit Oak Hollow. Worker 1 meets Red at 76.4 seconds and both sides scatter. Her final loaded position is (1694.4, 1149). The replay shows **Tie with Red · load lost**. There is no fruit left to order. Taking an earlier peach at 34 seconds leads to a delivery instead.
- In a stocked seed 42 garden with two workers, assign one to the western peach and automate the other. Visit Oak Hollow when a spider builds near the entrance. At 58 seconds a carrier loses sugar at (1412.7, 1099.8). The replay shows **Spider silk · load lost**. One peach remains. Opening the current route reveals that it crosses the silk. If you bend the trail north before the first snag, the spider abandons the crossing and no load is lost through 104 seconds.

## After the snag

Return to the same saved moment at 58 seconds. Keep the direct route, bend it once at (1380, 960) or (1380, 1310), or assign Worker 1 as a guard. Visit Oak Hollow again and let the garden run through the next bloom.

| Response | Initial route estimate | Deliveries at 104 s | Deliveries at 254 s | Sugar and protein at 254 s | Loads lost to silk by 254 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct | 18 s | 9 | 20 | 22 and 7 | 2 |
| North | 21 s | 8 | 19 | 24 and 7 | 3 |
| South | 23 s | 8 | 20 | 27 and 7 | 2 |
| Guard | 18 s | 7 | 16 | 24 and 2 | 1 |

Both detours avoid the first web. The shorter northern detour later draws new silk. At 220 seconds the direct route leads both bends by two deliveries, but the southern route has lost one fewer load. By 254 seconds their delivery counts match and the southern route has five more sugar in storage. The guard clears two webs. She costs the colony a gatherer, and protein ends at two instead of seven. All counts include the original setback. This is one staged garden. The results do not establish which policies win across habitats, staffing levels or longer campaigns.

## Reproduce

```sh
node --test tests/away-loss.test.js tests/flood-walk.test.js
node tests/away-loss-run.js --season
node build.js
python3 tests/away-loss.py --screenshots /tmp/away-loss
```

The browser run opens saved campaigns in Chromium at 1366 × 768 and touch 390 × 844. It scrubs both records without changing the world at ticks 1740 and 2400. On desktop it visits the garden, adds the southern bend, checks that the crossing warning disappears and applies one bend. On the phone the depleted fruit offers no order. The first desktop attempt aimed at the northern bend behind the top controls. The southern point is reachable from the initial camera. An earlier, shallower bend at y = 1250 still crossed the web.

The records use a worker’s own return path and the encounter at contact. They never reconstruct Red’s route or reveal a spider’s current position. The same recorder distinguishes a fatal clash, a larger Red group, an encounter near the Red entrance and a Sunrise flood. A pickup lost immediately without a recorded walk creates no journey. Earlier generic losses stay generic. These are simulation and automated client checks. Human interpretation and the value of the decision still need to be tested.
