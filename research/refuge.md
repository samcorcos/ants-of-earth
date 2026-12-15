# Can a worker save her relatives?

The reference [seed 73 pledge network](empire.md) starts this experiment at campaign second 4499. Both the Mojave and Willow Creek nests are full. Each has seven workers. An incoming sister must have a real vacancy. Sending sugar alone leaves a scarce donor responsible for two colonies in the same drought.

## Make a place before the drought

Visit Willow Creek and plan a second chamber. Visit Pantry Lane and choose to share sugar with the most urgent nest. At Mojave Wash, inspect neighboring Willow Creek and open **Emergency migration**. Reserving three future spaces postpones eggs there. Existing brood remains safe.

Two returning or resting workers at home must notice the shortage within 35 seconds of one another. The departure needs sugar, a healthy worker on Auto and an open host with twelve sugar. The nest can send up to three workers, retaining at least two. Each spends one sugar and takes 40 seconds. This is a simplified decision inspired by collective relocation. It represents adopting workers into another established nest. The queen stays.

In Chromium after reloading the reservation, Workers 02 and 03 called for help. Worker 02 left at 5289. In the headless replay the other two followed at 5438 and 5488. Open the migration entry again to follow a named migrant after her number changes. The browser check followed a survivor at Willow Creek after all three arrived.

| Orders | New migrants | Mojave seconds empty | Deaths there | Mojave / Creek workers |
| --- | ---: | ---: | ---: | ---: |
| Existing pledges | 0 | 334 | 4 | 3 / 7 |
| Reserve without digging | 0 | 334 | 4 | 3 / 7 |
| Dig only | 0 | 379 | 1 | 6 / 10 |
| Dig and reserve | 0 | 324 | 0 | 7 / 7 |
| Dig and have Pantry Lane respond | 0 | 72 | 0 | 7 / 10 |
| Dig, reserve and have Pantry Lane respond | 3 | 18 | 0 | 5 / 10 |
| Dig and stop the pledge | 0 | 481 | 7 | 0 / 10 |
| Dig, reserve and stop the pledge | 3 | 302 | 4 | 0 / 10 |

All trials ran for 1,200 game seconds or until Mojave fell. Empty seconds alone can mislead. Brief arrivals reset the starvation clock. Reserving room without spare capacity did nothing. Building a room alone added mouths at the donor. Prioritizing refugees saved three worker histories even when the source colony fell. In the best supplied comparison a reservation reduced time hungry and left fewer workers at home.

```
node tests/refuge-run.js /tmp/empire/results/73-pledge.json default hold dig dig-hold dig-hedge dig-hold-hedge dig-stop dig-hold-stop
python3 tests/refuge.py /tmp/empire/results/73-pledge.json --evidence /tmp/migration
```

## An estranged daughter

Restart the same network, leave the nursery open and delegate succession at each of the seven nests. The first reduced shipment arrived at campaign time 228:07 during a replay of the acd2b31 simulation. Willow Creek had scent 83 and the local population had 58. Mojave's family had 27% lower upkeep there, and the donor family would have had 26% higher upkeep in the same habitat. A carrier turned away, costing two sugar. These are separate social and environmental consequences. A scent gap is not evidence of speciation.

At that moment both nests had zero vacancies. Introducing a single worker restored passage without replacing a queen or altering genes. Digging at Mojave allowed a worker to arrive 81 seconds after the warning. Reserving a vacancy alone took 1,668 seconds. Leaving things alone cost a second refusal but no starvation in this half hour. Independence ended shipments and the autonomous branch grew to nine workers. Saving every load was unnecessary in this particular season.

```
node tests/estrangement.js /tmp/empire/results/73-pledge.json /tmp/kin73 10
node tests/crossing.js /tmp/kin73-before.json 1800 dig hold adopt split
python3 tests/crossing.py /tmp/kin73-before.json --evidence /tmp/crossing
```

These are automated trials. The campaign scripts and simulation continue to change. Recreate long-run inputs using the versions in the linked study, then compare strategies from exactly the same starting save.
