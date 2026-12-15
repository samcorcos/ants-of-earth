# Return to Mojave Wash

Seed 42's living road victory left seven colonies. Thirty simulation minutes without new orders cost one of them. At 87:26, the last worker at Mojave Wash died with no sugar and eleven protein. Willow Creek, the only place a replacement queen could depart from, suffered four hunger deaths. Rose Garden finished with 78 sugar.

Restore the fallen checkpoint and select Mojave Wash in the Atlas from Monterey Dunes. Willow Creek has four of the six workers required and 14 of the 16 sugar. The two pupae need 52 and 169 seconds. They fill the nursery along with a larva and the adults, so a coastal worker cannot simply walk in.

| Decision after restoring | Flight departs | New colony lands | Sugar left at Willow Creek on landing |
| --- | ---: | ---: | ---: |
| Wait for both pupae and local deliveries | +169 s | +244 s | 2 |
| Order a chamber and supply six sugar, then move one coastal worker | +88 s | +163 s | 12 |

The second plan spared 81 seconds and kept a reserve. It committed a worker permanently, spent sugar on digging and transit, and left fewer workers on the coast. Both plans sent the same first queen choice and retained seven colonies through another four minutes. The original loss remains in the ledger. No extra rewards, free workers or changes to the victory conditions.

A prevention run from the same victory enabled emergency sharing at Rose Garden. It dispatched 174 sugar over the following half hour. Both Creek and Mojave ended with seven workers, though Mojave still had no sugar. This is one scripted comparison. More seeds and uncoached players are needed to judge whether the options stay interesting.

## Replay

Choose unused filenames. The first two commands generate the checkpoints with regular simulation commands. The desktop test uses the saved loss, spends real stores, reloads with a convoy in transit and visits the replacement colony.

```sh
node tests/campaign-run.js trail --alternate --save /tmp/roads.json
node tests/recovery.js /tmp/roads.json /tmp/fall.json
node tests/recovery.js --resume /tmp/fall.json
npm run build
python3 tests/recovery.py /tmp/fall.json
```
