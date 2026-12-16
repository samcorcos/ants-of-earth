# A wet crossing and a dry harvest

At Oak Hollow after the [first migration](branch-harvest.md), visit Rose Garden. Open **Atlas → Lineage → Breeding grounds → Next founding flight**. Compare **Allow gene flow** with **Isolate**. The choice immediately changes the pool of available males for the next queen. No projection is needed. Go back to the oak before granting the garden independence.

An independent branch chooses a mate for low expected climate costs at its intended site. The forecast can be wrong. Try the same branch with both settings before deciding whether to encourage a queen to fly, reunite in time to prevent it or take charge of her daughter.

## Two histories from the same worker

At the start of both trials, Sun worker 3 from Rose Garden had settled as worker 11 at the oak. Both trials visited the garden, made one mating decision, returned to the oak, granted independence and asked the emigrant to send her own Plum 4 loads home. The fruit ran out before she filled the basket in both. A previous [gift trial](branch-harvest.md) sent the shipment without the extra visit.

Why did a visit cost the garden a shipment? Leaving Oak Hollow turned on Auto for Worker 2. She finished digging and joined the harvest. In the paired control we returned to the oak and pressed **T** to take her back before splitting the garden. Both runs started with 19 loads available. With Worker 2 on Auto the last plum went at 115.7 seconds and Worker 11 brought home just four sugar. With Worker 2 under our control, Worker 11 took the last plum at 125.1 seconds and finished her gift. At 180 seconds the oak and garden held 28 and 10 sugar on Auto, or 22 and 16 on manual.

The choice of shipment matters. In **Atlas → Teach a supply line**, workers returning from the chosen patch can pool their deliveries for a managed nest. In **Workers → Invite sisters → Share a fruit patch**, other workers can still take the fruit but only the named migrant packs the gift. The gift can reach a neighboring independent nest. The shared route now warns of that competition before assignment.

The garden first indicated a flight to Willow Creek after 587 seconds. Its first plan lapsed and a new one appeared at 597 seconds. In each history a reunion party dispatched then cost 12 sugar and canceled the departure. In the continued trials we let the daughter establish a nest, took charge of Willow Creek after 707 seconds and relinquished Oak Hollow. The creek flood challenge was complete by the 795-second check in both trials.

| Event | Allow gene flow | Isolate |
|---|---|---|
| Best projected mate at Willow Creek | Canopy walkers, −5% | Local cooler, +18% |
| Founding family’s actual climate cost there | −2% | +19% |
| Depart for Mojave Wash | 1,485 s | 1,440 s |
| Worker 4 leaves the creek for the desert | 1,780 s | 1,735 s |
| Her climate cost at Mojave Wash | +5% | −16% |
| Body size adjustment | 0% | +22% |
| Her combined cost before weather | +5% | +6% |
| Gathering time left when inspected there | 27 s | 86 s |

Isolation produced the higher climate bill in the wet habitat. That branch still launched its desert queen 45 seconds earlier. The climate advantage reversed on dry ground. The larger worker’s upkeep erased her 21-point climate saving over the other emigrant. She can also lift a beetle on her own.

## Make room or keep the chamber

Send Worker 4 on the 40-second walk to Mojave Wash. The migration buttons forecast 32 seconds left to gather after arrival in the open case and 91 in the isolated case. In each run the desert colony is about 265 seconds old when we inspect her. Its ground and the wet crossing use the same terrain seeds in each run. Follow local Worker 2 and open **Workers → Invite sisters → Share a fruit patch**. Plum 4 has nine loads left in both runs. There are five free seed spaces in the open case and four in the isolated one. Choose **Repeat here**. Either queue another chamber immediately in Atlas or keep the original nest.

| Extra chamber | Open family, seeds stored by local / migrant | Isolated family, seeds stored by local / migrant |
|---|---|---|
| No | 1 / 1 | 1 / 1 |
| Yes | 3 / 1 | 3 / 2 |

Both emigrants delivered six sugar over 100 seconds. On her second return the isolated migrant found a full granary without excavation. With more room she stored another seed. The open-family migrant missed her gathering hours in both cases. Without the chamber the desert nests ended on 30 and 28 sugar. With it the nests held 27 and 25 sugar. Excavation used a worker as well as food.

These trials match the strategies and terrain. Positions, body sizes, family draws and the timing of distant events differ. The [common-ground comparisons](grain-window.md) isolate the timing rule. There is no general finding that one mating policy wins.

## What the player can see

The original alert recommended beating kin with a flight from Oak Hollow. It was the only managed nest and could not launch to Willow Creek. The alert now checks actual launch eligibility across managed nests and links to the independent branch. The branch displays the likely mate and the available responses. A trade in progress can prevent a reunion without hiding the queen. After the flight, compare its forecast with the founder recorded in the [family tree](branch-trace.md), then inspect the emigrant. The prediction never samples the future queen.

In desktop Chromium at 1280 × 844 the player could isolate Rose Garden, grant independence and retain that setting. From the open plan the alert led to a successful reunion. From the isolated plan we waited instead, took stewardship of Willow Creek and read **Expected +18% · sampled +19%** in its family tree. At Mojave Wash the open migrant’s second return showed four sugar and one seed alongside her partner’s four sugar and two seeds. In the isolated history both workers had four sugar and two seeds. All four last trips took 19 seconds. Below the pair the same workers’ climate costs back at Willow Creek were −2% for the visitor and +20% for the local in the open case, or +19% and +22% in the isolated case.

## Replay

```sh
mkdir -p /tmp/corridor
node tests/branch-harvest-run.js /tmp/corridor
node tests/corridor.js /tmp/corridor/plum.json /tmp/corridor
node --test tests/kin-choices.test.js tests/kin-flight.test.js tests/kin-transfer.test.js
npm run build
python3 tests/corridor.py /tmp/corridor --screenshots /tmp/corridor/screens
```

These game rules combine simplified [founder sampling and body size](first-family.md), [thermal foraging](grain-window.md), [kin exchange](kin-trade.md) and [isolation](evolution-review.md). The climate cost curve, knowledge of candidate means, automated mate ranking, permanent worker adoption and ability to choose a mating corridor are design choices. None is evidence of an actual species boundary.
