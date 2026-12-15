# A second trip to the contested peach

In the Crossing run on seed 69, Worker 03 reached Peach #7 as Red collected sugar. Both workers fled a one-on-one encounter. The old toast said “Outnumbered.” It also hid that Red had dropped the load. A single worker who never returned with food had still cost Red a meal.

The selected worker now gets a Field party review with the actual scores at contact, any entrance advantage and both sides’ dropped loads. A tie sends both sides back. Ready workers within 110 world units count, and the home entrance adds two inside 180 units. The east shaft lacks this advantage. Held movement keys clear on contact so they cannot silently cancel the retreat or send a surviving sister back into danger.

For 90 game seconds, if the worker is retreating or still at the entrance and that same ordinary food remains, **Regroup** can send her back. Group size sets the maximum number of helpers. The panel names those available and their jobs. The party meets at home and waits for full strength. An empty patch, a replacement fall, a missed meeting, a manual change or the loss of an escort can interrupt the trip. Guards resume their jobs when the load arrives. They have normal movement and no change in fighting strength. The option is unavailable on heavy prey and by the rival entrance.

## What actually changed

These observations use real worker movement and commands starting from the opening. The checkpoint is about two seconds before the first contact at the fruit. Seconds below are measured from that checkpoint. The browser test verifies the immediate response. The headless simulation also tests a later crossing when Red workers overlap at the patch.

| Second order | Alone | One escort | Two escorts |
| --- | --- | --- | --- |
| +3 seconds | Delivered by +23 | Delivered by +42 | Delivered by +42 |
| +57 seconds | Lost 1 vs 2 | Tied 2 vs 2 | Delivered by +85 |

The quick solo return bypassed full recovery. The later escorted return cost two workers’ ordinary labor. In the late comparison the colony as a whole still made four deliveries in each branch by the time sampling stopped, which varied by branch. This measures a particular worker's ability to recover one contested load. It gives no guarantee of greater colony income.

## Reproduce

```sh
node --test tests/clash.test.js
node tests/clash-run.js /tmp/crossing-69.json
npm run build
python3 tests/clash.py /tmp/crossing-69.json --screenshots /tmp/clash
```
