# One sister to bring home

At the start of the Mojave drought peak, ten workers are scouting. No rivals are in view. Worker 04 has brought home five loads and survived three scares. She has only 14% strength left. Worker 01 has full strength. Both are Generals.

Use the [Willow Creek comparison](cohort-field.md) with gene flow open. The younger sister who left the creek is now Worker 07 at Mojave Wash. Inspect her to find her earlier number, Worker 08, and compare her family with the local workers. **The scout in danger was raised in Mojave.** She has her own history of encounters.

## Try it

Open `open-local-612.json` and visit Mojave Wash. Keep time paused. In Lineage choose **Mill now** and restore **Weather reserve**. This spends 12 dry seeds. In Workers, inspect Worker 04. Try each order from the same save.

- Assign her as Nurse. She walks back, then waits underground for a chance to feed brood. She stays on that shift until given another job.
- Take control and press **R**. Visit Willow Creek before resuming. The scout runs to the entrance and resumes automatic work on arrival. She could leave the nest again while still weak.
- Take control and press **R**, stay in Mojave and let time pass. Wait near home for at least 80% strength before pressing **T** to restore Auto and visiting the creek.

## Outcomes after 138 game seconds

| Orders | Workers alive | Sugar | Dry seeds | Loads brought home by 04 |
|---|---:|---:|---:|---:|
| Leave the nest alone | 8 | 12 | 10 | 0 |
| Make 04 a Nurse | 9 | 12 | 10 | 0 |
| Mill | 9 | 12 | 5 | 0 |
| Mill, make 01 a Nurse | 9 | 11 | 6 | 0 |
| Mill, make 04 a Nurse | 10 | 11 | 6 | 0 |
| Mill, retreat, visit the creek | 10 | 12 | 3 | 2 |
| Mill, retreat, wait for strength | 10 | 11 | 5 | 0 |

Without food, Worker 10 died at 17.07 seconds. Milling kept her alive. It did nothing for Worker 04, who fell to rivals at 82.83 seconds with either pantry. Giving healthy Worker 01 the nursery shift led to exactly the same loss of 04. Both Nurse choices ended at 69 lifetime deliveries, 11 sugar and six dry seeds. One had an extra sister still alive.

The hasty retreat and the wounded Nurse also ended at 69 deliveries. The retreat put two more loads in Worker 04’s own record, leaving enough dry grain for the three-seed damp shelf. The Nurse finished at full strength with enough grain for six. Starting a shelf spends sugar and ties up the seeds. A drought slows the batch down. Open `scout-nurse-shelf.json` or `scout-retreat-shelf.json` to try the two decisions.

**Can she still get away?** Open `scout-last-second.json` and visit Mojave. A rival is in view just north of 04. Leaving the scout on Auto for one second loses her. Making her a Nurse immediately or taking control and pressing R saves her for the next ten seconds. After ten seconds the Nurse is still walking home at 14% strength. The scout who retreated and went back on Auto is already out again at 20%. Both are vulnerable.

Run the following command after the [two-sister replay](cohort-field.md).

```sh
node tests/scout-shift-run.js /tmp/creek
```

This single history compares player orders at the same instant. The two losses in the connected branch had different causes. They cannot be read as an inherited survival penalty. [Red harvester foraging](harvester.md) inspired another part of the species model. The strength gauge, 35% loss in a rival clash, recovery near an entrance and changing a scout into a Nurse on command are game rules. Both workers recover at the same rate near home. The comparison cannot establish a fixed recovery time for *Pogonomyrmex barbatus*.
