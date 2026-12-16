# Who pays to keep both nests?

The [first batch at Rose Garden](clutch-workers.md) changed my options long before the next queen was affordable there. With Worker 04 present at 446 seconds, I granted Oak Hollow independence and stayed with Rose. All times below use the campaign clock in simulation seconds.

Oak announced a flight to Pantry Lane at 1112. Its queen was due to leave at 1157 if supplies lasted. A reunion party takes 25 seconds, so I could afford to wait only 20 seconds before sending one. I compared four histories without a delivery from Oak. Each started from the same seed 42 transport campaign.

| Founder and early work at Rose | Rose sugar at notice | Most held before the dispatch deadline | Could pay 12 from Rose? |
| --- | ---: | ---: | --- |
| Sun runners, dig twice | 12 | 12 | Yes |
| Canopy walkers, dig twice | 11 | 11 | No |
| Sun runners, fetch fruit after one dig | 10 | 10 | No |
| Canopy walkers, fetch fruit after one dig | 8 | 9 | No |

I could also choose **Back Oak Hollow** for free. Oak had 24 sugar and could pay the same 12 to reunite Rose. In the Canopy fruit run both nests were mine again at 1137. Rose had lost its standing care order. One click on **Delegate care** restored it without spending sugar or advancing time. The next care review was at 1138. Open Rose's Workers panel to inspect Worker 05, fed by Worker 01, from the three eggs raised after both food runs.

Letting the flight proceed gave a different result. Oak launched at 1157 and Pantry Lane became independent at 1192. Oak continued to forage and raise its own family.

With Sun and two digs I could pay either way. Both paths rejoined at 1137. At 1157, paying from Rose left 34 sugar at Oak and six at Rose. Paying from Oak left 20 at Oak and 17 at Rose. The difference was a choice about where to leave the food as well as which nest would go without direct control.

## One worker can change the best response

I returned to each saved colony before independence. While I still controlled both nests I sent Oak Worker 05 to Rose. Then I visited Rose, released Oak and waited for the same announcement. Oak had paid one sugar. A worker on the trail prevented me from switching away from Rose.

- With Sun and two digs, I could still pay 12 from Rose at 1112. I kept its care order. Both nests were mine at 1137. Rose had spent its last sugar and recovered at 1138.5. No worker died. The alternative was to wait until the arrival at 1151.1 and pay from Oak. That delayed full control to 1176.1.
- With Canopy and the peach, Oak Worker 05 became Rose Worker 07 at 1151.1. Rose now had 12 sugar but just under six seconds remained before departure. A direct party would arrive too late. I could finally back Oak. Paying from Oak joined both nests at 1176.1. Restored care took effect at 1177.

This difference matters if I need direct control of both branches during that interval. It doesn't establish that spending Rose's last sugar will usually be wise. A free switch leaves one independent nest. Paying for both, changing where I lead and letting an independent queen fly are separate choices.

## Changing my mind

In the original run, just after the last safe dispatch at 1132, I backed Oak and switched straight back to Rose. The game charged no food or time, but moved the promised departure from 1157 to 1178. I could keep doing that.

The game now remembers an announced queen's destination and deadline during a free transfer. Returning control before that deadline resumes the same plan if the colony can still support it. Keeping control through departure prevents the independent flight. Losing the site, spending the food or launching a competing queen can also end the plan. No sugar or protein is reserved or paid merely for an announcement. My repeated transfer restored the 1157 departure. The queen was charged once.

## Replay

Follow the [worker replay](clutch-workers.md#replay), then run the following.

```sh
node tests/clutch-reunion.js /tmp/rose
node --test tests/kin-hold.test.js
```

The full interval uses ordinary campaign orders. The small unit tests isolate the very last tick, save and restore, an occupied site and a lost source.

For the desktop controls alone, build the game and start from the included `kin-notice-v8.json.gz`. This is the Canopy fruit run before any transfer. The browser test restores it at 1024×768.

```sh
node build.js
python3 tests/clutch-reunion.py --screenshots /tmp/rose/shots
```

After the headless replay, `python3 tests/clutch-reunion.py /tmp/rose` also checks the newly generated pre-transfer save against the old one, ignoring only the save version. The browser always plays from the older save.

In Chromium the first Atlas panel allowed a short vertical scroll. Both handover confirmations and the later release warning with an actual sister on the trail fit at 1024×768. I cancelled once in each direction, paid from Oak, reloaded with exactly one party in transit, waited for reunion, then restored care. Visiting Rose afterward showed Worker 05's three-egg batch, the two sugar it cost and her nurse on the same screen. She was large. The size adjustment of +22% and local climate adjustment of −7% put her sugar use 15% above the baseline.

Campaign time and the kin flight rules are design choices. These trials do not measure human preference for either strategy.
