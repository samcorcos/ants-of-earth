# Can Red live through the dry spell?

Every severe local weather event in the first two ten-hour pledged runs was followed by a local Red collapse. All 36 affected societies vanished during their 18-minute weather event. In 34 cases neighbors had already sent settlers back before the run ended. A returning society began without the former scouts' knowledge. The two runs used the frozen version documented in [the empire study](empire.md).

## The field decision

When two Red sisters are visibly carrying sugar during local weather stress, try taking the last fruit or protecting the patch before the next Red trip. An uninterrupted run of short trips can keep Red gathering after its usual pantry target. At the next severe peak, the extra sugar can preserve the scouts who know your trails. Keeping them away costs your colony a worker's time.

The Red side learns only from sugar carried home by resident workers. Every two consecutive arrivals at most 20 seconds apart during stressful weather raise the local demand target by four, to at most 44. A longer gap reduces the target by two, down to 12. Those numbers govern when to send another worker. The pantry still gains exactly two sugar per delivered load. Rain, drought and raids can still consume everything, and searching for a vanished patch uses time that might have gone to protein. A new founding party brings its own supplies and starts with no local reports.

The field hint uses only two visible surface carriers and the currently felt weather. No enemy reserve level or hidden route appears in the hint. The Red decision uses neither the weather forecast nor the destination of any player shipment.

**Biological inspiration.** Successful returning foragers can stimulate departures in red harvester ants. See Prabhakar, Dektar and Gordon, [The Regulation of Ant Colony Foraging Activity without Spatial Information](https://doi.org/10.1371/journal.pcbi.1002670) (2012). The Red faction is fictional. The sugar target, timing, persistent response and weather cue are game rules. They are not measured biology.

## Controlled trials

Run `node --test tests/red-reserve.test.js`. These fixtures isolate specific mechanics.

- The player starts beside two peaches. Going home lets Red return both loads. Taking one first leaves Red with a single return. The player gains one delivery and Red's target stays at 12 instead of growing to 16. Possession of a fruit still in transit has no effect.
- Two identical garden colonies start with seven Red workers, eight sugar and two patches of 14 loads. During three minutes of mild weather, Red returns 26 loads to the nest. During three calm minutes, it returns 10. Despite extra upkeep in mild weather, Red enters the next phase with 42 sugar versus 12. The fixture advances the weather dial to the same nine-minute severe closure in both cases and then allows two minutes with no fresh fruit. Four Red workers survive in the prepared case and none in the calm case. All stock changes come from deliveries and actual metabolism.

## Campaign checks

For the larger comparison, prepare saves as described in [the empire study](empire.md). Retain the same starting file for both branches and store their samples in separate directories. Run the report against checkpoints from either branch.

```sh
node tests/red-reserve-report.js --hours 2 --events /tmp/empire-results/*-pledge.json.endurance.json
```

The report counts only completed severe events while the site remains occupied by the player. It checks for a recorded Red loss in the same basin during that event and looks ahead for the next return there. An event with no loss could also indicate that Red was absent. Check the resident count before inferring survival. Resident counts and stocks are five-minute sample values immediately preceding the peak. Hours are elapsed game time after standing orders.

### Earned two-hour runs

The paired runs used the existing pledged saves for 17 and 73. For each seed both branches loaded the same save in a later development build. The only simulation difference between branches was the reserve behavior. The SHA-256 of the ordered `sha256sum src/*.js` manifest was `fe5e68f6eaa5f84bd5c39cf7f20cb6057a84a7e43c845d7c6d2c168ecc86c079` in the control and `e258c8ac0c266815c11aa7eb24a1c487f74dcc99f8e125f0a14fb6830ea408c3` with the new behavior, before shortening the field hint. Both used the same runner as the empire study.

| Seed | Red response | Player nests | Player workers | Starved | Empty nest-seconds | Player loads | Red loads | Local Red losses in three complete events |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | Fixed | 7 | 50 | 0 | 78 | 2,214 | 2,075 | 3 |
| 17 | Learned | 7 | 48 | 0 | 154 | 2,190 | 2,126 | 3 |
| 73 | Fixed | 7 | 47 | 4 | 597 | 2,245 | 2,036 | 3 |
| 73 | Learned | 7 | 47 | 2 | 549 | 2,267 | 2,159 | 2 |

Both Red garden colonies had nine sugar in the last sample before peak stress with the old rule. With the new rule they had 27 and 31. The first still fell 1,069 seconds after drought began, 147 seconds later than its control. On seed 73 the garden population fell from seven workers to four, then reached five with 17 sugar as fresh fruit returned. Neither seed preserved Red in Mojave or Monterey during its first event. The fourth event, at Sierra, ends one second after this cutoff. Both learned branches still had two Red workers there against zero in both controls.

### Matched ten-hour follow-up

The same four branches resumed from hour two and continued without further orders. All 36 weather events in each treatment had Red residents at the last sample before peak. The fixed branches lost their local Red colony in every severe event. The learned branches lost ten across the two seeds. This difference persisted well beyond the first exposure.

| Seed | Red response | Player nests | Player workers | Starved | Empty nest-seconds | Player loads | Red loads | Local Red losses in 18 events |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | Fixed | 7 | 52 | 0 | 78 | 11,054 | 10,564 | 18 |
| 17 | Learned | 7 | 49 | 0 | 333 | 11,037 | 10,948 | 5 |
| 73 | Fixed | 7 | 48 | 4 | 799 | 11,504 | 10,530 | 18 |
| 73 | Learned | 7 | 49 | 2 | 882 | 11,442 | 11,023 | 5 |

Red brought home 384 more loads on seed 17 and 493 more on seed 73. The player spent longer at zero sugar on both seeds but did not lose a site. At Rose Garden on seed 73, Red had six workers with 24 sugar in the last sample before the second and third peaks there. It collapsed during the second event and survived the third. The amount stored is one influence on survival, and a five-minute snapshot cannot capture every trip.
