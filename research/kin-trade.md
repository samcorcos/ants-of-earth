# Bring a branch back before its queen leaves

Willow Creek is still open. Rose Garden is preparing to send a queen. You can let her settle it, race her with your own founder, switch to Rose and release your current nest, or send a reunion party. A party needs 25 seconds per open trail. When time is short, the nearby pantry can act where a richer distant nest cannot.

## Reproduce the decision

```sh
node tests/campaign-run.js trail --seed 42 --hold-creek --legacy-start --at 1450 --save /tmp/fork.json
node tests/kin-race.js /tmp/fork.json
node --test tests/kin-transfer.test.js tests/kin-flight.test.js tests/shipment.test.js
npm run build
python3 tests/caretaker.py
```

The runner starts with a mature colony and uses the older mission sequence to keep the same unoccupied site. From Pantry Lane, grant Rose independence, wait for her 45-second warning, dispatch, then save and reload five seconds into the trip. These are simulated outcomes from one earned game.

| Seconds waited | Time until takeoff at dispatch | Rose after 100 seconds | Willow Creek after 100 seconds |
|---:|---:|---|---|
| 19 | 26 s | Managed | Open |
| 20 | 25 s | Managed, 34 sugar | Open |
| 21 | 24 s | Managed, 26 sugar | Independent, founded by Rose |

Arrivals resolve before departures on the same tick. A queen already in flight remains independent even if her mother rejoins you. Both of the last two runs ended with 30 sugar in Pantry Lane after the projection update. Backing a branch instead can still change which nest you control without transferring any stores. This remains available from an uncommitted nest even if the supply network breaks.

## Costs and counterplay

Reunion spends twelve sugar. Six support the journey and joining the nests, six travel as provisions. Trade sends six sugar and two protein in opposite directions immediately. Each leg reserves a directed trail and either party can lose its route independently. The branch keeps two protein plus its announced queen's ration. Unfamiliar scent costs one load per affected party, two sugar or one protein. A previously adopted worker can still guide a crossing through an independent relay while alive. A party bound for an independent nest does not open through traffic or earn supply mission credit.

In a separate desktop run at 1440×900, trading from Pantry Lane during Rose's countdown left both parties in transit across a reload. Rose received six sugar and Pantry Lane received two protein at 25 seconds. In a saved Roads victory, releasing both Willow Creek and Mojave Wash had previously allowed an instant transfer of 18 sugar and two protein between Rose and Mojave across the cut route. Repeating those orders now preserves both stores and reports the missing trail. A test covers the same break and a free switch of stewardship at zero sugar.

This is a campaign transport model. Travelers represent loads on Atlas trails. The exchange costs and timed agreement are game rules, not measured ant behavior.
