# A daughter feeds the garden from Oak Hollow

Found Rose Garden with a Red harvester queen and the Sun family. Give the growing garden time to raise its own workers. Dig another chamber at the oak and use the Atlas to bring one named Carrier home from the garden. She occupies a place where the oak could have raised another daughter. The garden loses a forager and pays one sugar for the walk.

At Oak Hollow, open **Workers → Invite sisters → Share a fruit patch**. Two healthy workers on Auto take up Repeat. Following an available worker selects her for one of the places. Otherwise Carriers have priority over Generals. A current load, a manual order, another Repeat or a nursing duty can keep a worker out. The other workers keep making their own decisions, so a patch can disappear while the pair is still on the trail.

Choose whether to keep everything here or let the migrant contribute a shipment to the garden. Only her own deliveries on this patch can fill the basket. A batch costs six sugar and the pantry keeps six. The first three loads may suffice. The colony can still run short, lose contact, or meet an alarm before the third return. Replacing the worker, interrupting the route or exhausting the patch before she fills the basket releases unshipped stores. A full basket already paid for can leave after the last fruit is gone. A dispatched load can still be lost.

## What happened in the field

The headless trial uses an established seed 42 colony. It follows the first Sun flight without paying for extra sires, waits 270 seconds at Rose Garden, then goes back to the oak. Rose Garden sends Worker 3, who settles as Worker 11. The two nests continue to forage throughout. Each row starts again from that history. The morning and evening use the same two individuals, at the same nest, with the same climate preferences.

| Oak clock in this day | Patch | Observation |
|---|---|---|
| 143 s | Plum 4 | The migrant completed three loads. Local Worker 3 completed two. The basket left after 146 seconds and Rose Garden received six sugar 25 seconds later. |
| 263 s | Peach 13 | Worker 1 finished her first load after 49 seconds. The migrant took 52 seconds. Only the migrant returned during her family's gathering hours and stored a seed. An alarm then interrupted both workers. |
| 583 s | Plum 14 | The migrant finished a load after 80 seconds and the local sister after 90 seconds. Only the local sister stored a seed. Rose Garden had already refilled its own stores, so packing stopped. |

The garden worker cost 4% more to feed on oak ground. The local worker paid the baseline cost. Their loaded pace was the same. On the morning fork, omitting the last dig left the granary full. The pair still delivered two loads each but neither worker added a seed. The route panel records the actual cause on each sister’s last return, including a full granary, wet fruit or a delivery outside her gathering hours.

At 180 seconds on Plum 4, Oak Hollow held 22 sugar and the garden held 16. Keeping the harvest at the oak instead gave 28 and 10. Both runs produced the same five loads and the same single seed from the pair.

Two results are easy to misread. The shorter sugar return did not always earn a seed. The changing weather, position and other workers also varied across the three forks. The controlled same-patch test in `tests/branch-harvest.test.js` starts the same two worker types at one entrance and checks the reversal with identical sugar returns. The [gathering time trials](grain-window.md) separately compare Sun, Canopy and Valley daughters on the same ground.

The first Plum 4 replay exposed a bug. The automatic end of Repeat on an empty patch could fall between the last unload and the next convoy check. Six paid sugar became ordinary pantry stock again. After the fix, the final load dispatched a single convoy. The tests also cover a partially packed basket, an interrupted shipment, a new settlement at the same destination, a manual role change and replacing Repeat on the same patch.

## Granting independence

Grant independence in the Atlas **after** Worker 11 settles, then repeat Plum 4. The emigrant can still send her own harvest. A gift may fund a competing queen, even if the garden has already replenished its stores. It sends no protein back and earns no managed supply credit. A trade or reunion already on the trail takes precedence. A scent refusal costs two of the six sugar. Review the recipient from the shared route to decide whether to reunite, back the branch or let it govern itself.

Both earned forks began at the same instant with 16 sugar at the oak and 8 at the garden. Only the choice to share changed. The two nests kept working on their own.

| Time since choosing Plum 4 | Send the migrant’s fruit | Keep it at the oak |
|---|---|---|
| 180 s | 22 sugar at the oak, 16 at the garden | 28 at the oak, 10 at the garden |
| First queen preparation | 592 s | 587 s, canceled two seconds later when stores fell below the threshold, restarted at 597 s |
| Flight to Willow Creek | Launched at 637 s, settled at 687 s | Launched at 642 s, settled at 692 s |
| Reunion attempt at 720 s | Oak had 7 sugar and could not pay 12. Rose Garden remained independent. | Oak had 45 sugar and sent the party. Rose Garden rejoined at 745 s. |

In both runs the garden’s Sun lineage chose a Canopy mate for the creek. The climate component of worker upkeep on creek ground was +20% for the garden family and −2% for its daughter. Those are the model’s inherited climate costs on equal terrain, separate from weather and size. Both runs founded the same branch. Sending the fruit advanced its departure by just five seconds. The later pantry difference includes hundreds of seconds of divergent foraging and spending. It is a counterexample to treating the gift as an automatic win.

A second, controlled test isolates a shortage. An independent garden with four near-mature pupae, two adults and no fruit starts with 23 sugar. After 170 seconds only the funded garden has launched a queen. That setup demonstrates a possible threshold crossing. The naturally played Plum history above shows why the threshold test alone would overstate the advantage.

Chromium replayed all three earned starts and the independent Plum fork through ordinary controls. The managed Plum replay reloaded with two sugar packed, received the full batch and followed Worker 11. The morning and evening replays showed the opposite seed results and both interruptions. The independent replay granted independence in the Atlas, received six sugar without delivery credit and opened the still-independent garden from the receipt. The longer flight and reunion comparison used the headless simulator.

## Reproduce

```sh
mkdir -p /tmp/shared-fruit
node --test tests/branch-harvest.test.js tests/harvest.test.js tests/pledge.test.js
node tests/branch-harvest-run.js /tmp/shared-fruit
node tests/branch-queen.js /tmp/shared-fruit/plum.json
npm run build
python3 tests/branch-harvest.py /tmp/shared-fruit --screenshots /tmp/shared-fruit/screens
```

## Scope of the model

See [the harvester timing sources](grain-window.md), [the earlier common-trail comparison](harvest.md) and [the review of adoption and competing branches](kin-trade.md). The timing studies concern foraging conditions. The player's decision to route an emigrant's returns back to another nest is an invented logistics rule. It makes no claim that real *Pogonomyrmex barbatus* workers track or subsidize an ancestral colony after adoption. The family timing shift, body-size costs, exact storage limits and one-shipment agreement are design choices. These observations do not establish reproductive fitness, a species boundary or human enjoyment.
