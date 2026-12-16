# What did Worker 11 inherit?

Start from the [shared Plum harvest](branch-harvest.md). After the shipment, open **Atlas → Lineage → Compare branches → Rose Garden** at Oak Hollow. The founding flights follow the queen's recorded ancestry. The worker card follows an emigrant who actually settled at your active nest. Use **Inspect #11** to compare the record with her current job, climate cost and gathering window.

## Read the evidence

* Rose Garden began with a Sun mate. At the garden, that pairing predicted 15% higher climate upkeep. The founding draw gave 17% higher upkeep. A queen from that garden family later founded Willow Creek with a Canopy mate. There the forecast was 5% lower and the draw was 2% lower. These comparisons use each founding habitat. Where a missing generation leaves the parent's trait unknown, the tree omits the forecast.
* Worker 3 from Rose Garden became Worker 11 at Oak Hollow. On oak ground her climate cost was 4% higher than baseline. Her body size added no further cost. She could gather for 49 seconds longer after the morning heat began, then had to wait 49 extra seconds after cooling to gather again. Her standing role was Carrier. She was scouting when inspected.
* The migrant stored six sugar and one seed from Plum 4. Local Worker 3 stored four sugar and no seeds. Each worker found the granary full at her last return. The player assigned that patch to both of them. Voluntary route preference cannot be inferred from those totals.
* The comparison for two managed nests uses the actual residents of each on both grounds. Each percentage is the mean climate adjustment to upkeep before body size and weather. Independent nests withhold their crew breakdown. An emigrant at a managed nest can still be inspected even after her birth nest disappears. A new settlement at the same site has a separate identity.

## Change one order

At 180 seconds the emigrant had finished Repeat and was already searching. In the same saved moment, use **Review orders → Standing orders → Search → Fan out** or leave inherited scouting in place. The current leg continued in both runs. Frame 217, about 7.23 seconds later, was the first new destination in both.

| Search setting | Worker 11’s next report | Reachable destination on the yard grid |
|---|---|---|
| Inherit | Searching for fresh supplies | (15, 1514) |
| Fan out | Sweeping unvisited ground · northeast | (2400, 155) |

Both workers retained the same inherited Roam tendency. The change was a colony-wide search order. It did not rewrite her family, move her instantly or give her a food location. This comparison explains one changed decision. It does not establish that the new order feeds more brood or wins more often.

The first review found two misleading paths through the queen panel. It called a generation 1 emigrant an earlier family than the generation 0 residents. It could also offer Inspect for a worker in an independent nest, using a number that belonged to a different local sister. The panel now distinguishes migrants from earlier local brood and limits inspection to the active colony. A stronger migrant cannot displace the earlier local worker from the comparison with newly emerged sisters.

Desktop Chromium at 1280×844 and 1024×844 opened the managed crew comparison and both independent generations. At each width it followed the tree to Inspect, matched Worker 11’s status and gathering window, set Fan out through Orders and matched her next reported sweep in both views. Those automated replays verified the controls. They did not evaluate a human player’s understanding.

## Replay

```sh
mkdir -p /tmp/branch-trace
node tests/branch-harvest-run.js /tmp/branch-trace
node tests/ancestry-mixed.js /tmp/branch-trace/plum.json /tmp/branch-trace
node --test tests/ancestry.test.js
npm run build
python3 tests/ancestry-mixed.py /tmp/branch-trace --screenshots /tmp/branch-trace/screens
```

These are simulation records. The model's controlled choice of a sire's search tendency, climate cost equation and 49-second phase shift are game rules. See the [earlier review of inheritance](evolution-review.md), [scouting controls](adaptive.md) and [thermal biology](grain-window.md) for species limits.
