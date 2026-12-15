# Harvester choices at the first daughter nest

Run `node tests/seed-path-run.js` to replay both branches. Each starts at the earned seed 42 expansion point, sends a queen to Pantry Lane and uses the same game commands available to a player. No other sites are needed. The first completed practice stays with the network. Switching practices before completion restarts training.

## Damp shelf keepers

At Oak Hollow and Pantry Lane, gather at least three dry seeds, assign a Nurse and open a damp shelf in Lineage. Each Nurse must stay underground on Auto through the last eight seconds of preparation and be there when her nest eats a sprouted meal. A second Nurse taking over just before opening cannot claim her predecessor’s time. The replay earned this practice 223 seconds after settlement. Worker 1 tended the shelf at each nest.

Afterward, starting a batch with an underground Nurse costs one additional sugar if you can leave at least one sugar in the pantry. That batch opens twice as quickly while a Nurse is present. The assignment keeps a worker off the trails. Starting early with no Nurse saves sugar, and can avoid opening food long before a small colony will eat it.

The comparison comes from Florida harvesters that exploit seeds after germination splits their coats. See Tschinkel and Kwapich, *The Florida Harvester Ant, Pogonomyrmex badius, Relies on Germination to Consume Large Seeds* (PLOS ONE, 2016). Applying this to red harvesters, paying for preparation and speeding that work with a Nurse are game rules. The workers do not farm the seeds.

## A runner changes nests

Assign a Carrier before she picks up food. Return loads from two distinct patches while cool, then switch to a different worker and open the Atlas. Choose the trained sister for migration to a neighbor with a dug chamber and space. At her new nest, have her deliver another cool load. Practice accepts fruit or prey from dry ground, even when storage is full. A convoy cannot demonstrate the route.

In the replay, Oak Hollow Worker 2 returned from two cricket patches, spent 40 seconds moving to Pantry Lane and made her third delivery there as Worker 3. Training took 210 seconds after settlement. The move costs Oak a worker and one sugar.

Once trained, Carriers on cool fruit trips can leave one sugar behind for a second incidental seed. They need room for both seeds and at least six sugar left after the trade. Return the worker to General duties to keep all the sugar. The practice is learned labor in the game, separate from inherited size and climate traits.

## When the extra cost is worthwhile

Run `node --test tests/seed-path.test.js` for controlled comparisons. These fixtures isolate the two 120-second endings from the longer campaign.

| Ending | Same orders in both runs | Ordinary | Trained |
| --- | --- | --- | --- |
| The damp shelf | Two nests of 16 workers under drought, one Nurse per nest, six seeds at one and three at the other | 6 meals, large batch still closed | 14 meals, victory |
| After the rains | Three cool peach deliveries across two nests | 3 new seeds | 6 new seeds, victory |

The trials test tight windows. Both endings remain available without these advantages. A colony that already has time to prepare a shelf or can make six deliveries may prefer to keep its sugar.
