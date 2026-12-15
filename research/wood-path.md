# Two jobs for the same wood ant

In a Red wood ant campaign, the first two workers let you choose a practice.
Change your mind before the proof and the unfinished attempt is lost.
Completing it commits your managed nests to the same practice and cost.
Both endings remain possible.

## Stem keepers

Establish Rose Garden and turn on aphid protection. Leave a free General
or Carrier on Auto to tend the stem. When honeydew builds up, a second
ladybird can join the first. Stop collecting at four drops, keep free
carriers busy on another patch and leave the tender in place. Put another
worker beside her. A Guard on Honeydew in Tree patrol can hold that spot.
A Guard on a different trail with Delegate relief will answer the tender’s
call, if she can get there in time. The practice needs both workers present
when the two predators turn back.

Afterwards, an Auto Guard at her station on the rose or Mojave stem can
deter the pair alone. Staffing the post costs the energy of an extra worker.
A moving escort does not hold a post. An opposing
worker at the stem can still upset a watch.

## Traveling guard

Move a worker to Rose Garden, Pantry Lane or Willow Creek, or send a queen
there with a founding party. Set a settled migrant to Guard. Send a second
worker to a productive patch. The Guard must come within 110 field units
of her assigned carrier while the carrier is still at least 110 from home.
Bank that same load in the pantry. A passing visitor, a guard waiting at
the entrance or a dropped load cannot qualify.

A Guard accompanying a loaded worker can now cover other carriers within
110 units of the Guard. She uses one extra worker’s energy while in close
escort. A single trip still counts once, even if two Guards join it.
Under Shelter this applies to the escort ending without granting sugar.

## Reproduce

Run `node tests/wood-path-run.js` for the two choices on the same earned
seed 42 colony. From mature Oak Hollow a queen and two sisters walked to
Rose Garden, then three sisters migrated there. On the traveling route,
migrant #03 helped #04 bring protein home at +192 seconds. On the stem
route, a peach patrol with delegated relief let #03 help tender #02 at
+245 seconds. Their rose lost no aphids. A roving patrol in the same
window missed the encounter and three aphids were eaten.

Run `node --test tests/wood-path.test.js` to isolate the costs. By second
90 in the Mojave trial, a single ordinary Guard had repelled no hunters.
A single stem keeper repelled two and the pantry held one less sugar. On
the peach trial, two loads reached storage in both runs. One traveling
Guard covered both instead of one, consuming an additional 6.7 worker-seconds.

## Scope

The game places a Eurasian wood ant outside its native range. A queen
founding alone simplifies the help a wood ant queen can receive from her
own workers or a host colony. The underlying aphid defense and durable
foraging routes are discussed in [the tree patrol study](wood.md).
Sharing a player-directed tactic across nests, the precise protection
radius and the energy surcharge are design choices. Moving a worker
between nests transfers no genes to the recipient’s offspring.

## A matched decision before either proof

Both branches can start from the same older campaign with no practice
selected. At +165 seconds after first launch, Rose Garden had a tender,
six aphids, five workers and no Guard. I assigned migrant #03 to Guard.
Fifty-five seconds later I focused Peach 1, posted #03 there and delegated
relief. The traveling branch qualified after 27 seconds, when #04 delivered
protein. The stem branch qualified after 80 seconds, when the tender and
her relief turned back a pair. Both had six aphids and eleven escorted
deliveries when I changed assignments.

I then compared two goals over the next 215 seconds. Each received one
six-sugar shipment from the parent and focused peach when available.

| Assignment | Practice | Aphids eaten | Loads delivered | Loads escorted | Ending sugar |
| --- | --- | ---: | ---: | ---: | ---: |
| Return the tender to nursing, guard the rose alone | Stem keepers | 0 | 6 | 0 | 29 |
| Same | Traveling guard | 3 | 6 | 0 | 32 |
| Keep the tender, roam on Shelter | Stem keepers | 3 | 7 | 4 | 34 |
| Same | Traveling guard | 3 | 7 | 7 | 33 |

A lone stem keeper let me protect the aphids and release a worker to nurse.
Traveling guard helped a different goal, escorting a cluster of carriers for
the Shelter ending. The Guard still needs a living sister within reach.
More escorts in this trial did not increase the number of deliveries.

Reproduce the checkpoints and comparison after building the desktop client.

```sh
node tests/wood-path-run.js --fixtures /tmp
node tests/wood-path-compare.js /tmp/traveling.json
python3 tests/wood-path.py --fixtures /tmp --screenshots /tmp/wood-practices
```

### Desktop check

At 1280 × 720 in Chromium I opened Missions from the pause menu, chose the
other practice, stopped training, selected it again, and switched to the
intended practice before unpausing. Stopping cleared the selection and
training state in all managed nests. Both trials began at earned checkpoints.

- Stem keepers took 25 simulation seconds from the checkpoint. I focused
  Peach 1 in Orders, opened Workers → Your lineage → Tree patrol, posted
  #03 on Honeydew 4, and watched her. The report named #02 and #03.
- Traveling guard took 26 seconds. Missions suggested migrant #01. Her
  inspector showed Oak Hollow as her previous home. I assigned Guard and
  she escorted #03 with protein.

Afterward Missions showed each report with no controls to leave or switch.
These times measure the last encounter, excluding expansion and setup.
