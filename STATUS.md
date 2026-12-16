# Active development • 16 December 2026

**The full goal is open.** The current run began at 23:15:06 UTC on 15 December. The [eight-hour report](PLAYTESTS.md#eight-active-hours) went to the owner at 07:16:40 UTC on 16 December, after the earliest eligible instant of 07:16:27. Reconnects lasted 56 seconds at 00:13:52, 14 seconds at 01:05:17 and 11 seconds at 01:26:11. Later reconnects took 12 seconds at 08:02:02, 31 seconds at 09:11:32, 22 seconds at 09:27:09, 5 seconds at 10:59:56 and about 8 seconds at 11:53:56 (159 seconds total). Count further interruptions separately. Previous runs and game clocks are separate. See the [completion standard](MMO_GOAL.md#completion-and-handoff).

## What works

Run `npm ci` and `npm start` with Node 24 or later and open the printed address in a desktop browser. For the offline solo site, [build from source](README.md#play-the-campaign). Use a mouse and keyboard. Follow a sweet scent, watch a sister take over a trip and try a different route. K digs from either view. D steers east. V surveys the whole yard and F follows your worker.

The solo [campaign](README.md#play-the-campaign) supports four species, daughter nests, inherited traits and competing colonies. The optional [shared frontier](server/README.md) runs locally on Node.js 24 or newer. To try two players, survive the summer challenge in each of two browser profiles at the server address.

Choose a mate at a new site. **Follow queen** is highlighted beside **Delegate founding**. You can switch to delegation in flight without paying twice.

## Latest checkpoint

- **12:34 UTC.** About 797 active minutes. [Empty pantry](PLAYTESTS.md#can-she-smell-fruit-before-the-pantry-fails) makes 02 search near the gate and report what she found. Two digs alone can now survive summer but lose both neighboring sites. Verify later dig pacing, worker costs on the last crossing, and the Garden witness replay.

- **12:21 UTC.** About 783 active minutes. [Leave the last Moth for a sister](PLAYTESTS.md#leave-the-last-moth-for-a-sister). 01 can pass a protein run and turn to sugar. A single detour while hauling Plum advanced the flight almost 40 seconds. Next, challenge that lead through summer and stop hungry workers relying on a distant, stopped carrier.

- **12:11 UTC.** About 774 active minutes. [The first fig can secure an escort](PLAYTESTS.md#would-you-stake-the-first-fig). The picker can still lose a nest after collecting compensation. The sponsor may need those stores before the shipment arrives. Replayed four profiles, both ways. Next, test scent choices when sugar runs out and isolate a changed Garden outcome.

- **12:06 UTC.** About 768 active minutes. [Watch the second load from above](PLAYTESTS.md#follow-the-load-below-the-yard). The returning worker faces the right stores. The two opening choices now fit while moving on a compact desktop. Both clean-run failures passed targeted replay. Next, rerun from a fresh archive, challenge the protein-first handoff and measure what the player can change before the sister appears.

- **11:59 UTC.** About 761 active minutes. [Choose a pickup before reaching the turn](PLAYTESTS.md#choose-fruit-before-the-bend). This can save a regional haul under delay. A rival can still beat you. Extra server buffering performed worse and stays out. Fixed a teaching panel test. Next, recover the compact screen choice while the worker moves and replay the clean suite.

- **11:53 UTC.** About 756 active minutes. [Follow a paid succession to her descendant](PLAYTESTS.md#a-queen-between-two-generations), see when leaving changes the choice, or post one worker across three different river bends. A pause could buy a second review. Fixed and replayed. Next, keep work visible under the yard and compare planning an early turn with waiting for better information.

- **11:44 UTC.** About 746 active minutes. [A backup fruit trail](PLAYTESTS.md#full-pantry-no-known-sugar-trail) gave two free workers a reason to leave a full nest. Try Teach & dig and compare the shortcut, or press K to dig alone. One early order timing still led to a 56-second repeat without the shortcut. The full run at ad47f8d is in progress. [CI for ad47f8d](https://github.com/samcorcos/ants-of-earth/actions/runs/49785546942) passed after the previous job was superseded. Issues #17, #13, #12, #10 and #7 were unchanged at 11:43:22 with no open PR. Earlier checkpoints are in [the work log](docs/history.md). Next, finish a new 1× opening and evaluate succession, field orders and multiplayer delays.

- **11:25 UTC.** About 728 active minutes. [Saved returns](PLAYTESTS.md#which-route-did-her-sister-actually-learn) keep 02 on the paid trail while 01 tries a different route. The new Guard post protected both cache drops in one encounter. Mission memories survive more deliveries. The v12 checks found and corrected a two-nest fixture expectation. Next, launch an expanded four-browser suite, check the first spare-worker search with visible controls and keep testing movement and retention after changing queens. No new human evidence.

- **11:23 UTC.** About 725 active minutes. [Carrier, queen and kin trials](PLAYTESTS.md#watch-the-carrier-before-changing-the-reserve) connect a regional policy to Worker 09's actual load and a purchased family search to the next daughter's route. [Opening CI](https://github.com/samcorcos/ants-of-earth/actions/runs/49783032763) and [Ford CI](https://github.com/samcorcos/ants-of-earth/actions/runs/49784022707) passed. Open #17, #13, #12, #10 and #7 unchanged at 11:19:43. Next, verify the three v11 migrations and a v10 two-nest fixture, test automatic search against a full nest, and separate server contention from persistence cost.

- **11:17 UTC.** About 719 active minutes. [The next pickup](PLAYTESTS.md#the-next-pickup-can-cost-a-gate) connects a private Willow Creek walk to a public choice at Ford without transmitting the walk. Two profiles, two attack timings and two other seeds reverse the advice. The new harvester comparison also reverses with time of day. The nine older browser failures passed targeted replays. Contended synthetic multiplayer still missed the timing budget. Next, test inherited search against a live raid, compare defending a food carrier with building reserves and rerun the complete suite.

[Playtest evidence](PLAYTESTS.md) · [Work log and earlier milestones](docs/history.md) · [Build and test commands](README.md#development)

## Limits

The hosted preview is private and solo. All multiplayer trials use disposable worlds and synthetic clients. The public world, large population, human enjoyment, retention and independent final review are still open. Neither the owner’s early feedback nor a controller choosing the right route answers these questions. See the [separate time horizons](docs/history.md#evidence-by-time-horizon).

## Completion challenges

| Promise | How to challenge it | Observed result and remaining gap |
| --- | --- | --- |
| One worker to useful automation | In Oak Hollow try [leaving Peach and staying](PLAYTESTS.md#stay-for-the-next-peach-or-leave-now). Reload the [second hand walk](PLAYTESTS.md#which-route-did-her-sister-actually-learn). | In 1× Chromium the meal advanced 03 by 136 seconds. Pupa 02 emerged on schedule and copied the paid walk. Long waits after teaching remain possible. |
| Backyard and rival tactics | Use [the beetle](PLAYTESTS.md#a-call-from-the-beetle) to pull a helper away. Compare [guarding a single loaded worker](research/reserve-region.md) with relying on a second carrier. | Browser and simulation. In one raid help saved eight sugar. A similar raid needed no guards. Controls can still offer stale enemy targets. |
| Garden and house ecology | Try [reaching the web in time](research/rose-traffic.md) and [keeping jam through inspection](research/kitchen.md). | A single tick reversed one rescue. The Garden can reveal aphid and predator information without a witness. The household has a limited range of reactions. |
| Autonomous colonies and recovery | Compare [continued expansion and restraint](research/empire.md), leave a site, then [intervene in a missed return](PLAYTESTS.md#which-route-did-her-sister-actually-learn). | One accelerated 200-hour run kept seven sites with 66.8% idle labor. A different world lost Rose with food left. These are game hours. |
| Heritable differences and species | [Change a sire or only give a local order](research/search-flight.md). Compare [seed hours](research/park-grain.md), wood ant Guards and fungal care. | The sire changed the first patch and later emergence but not always the next win. Parentage can be lost in the display after succession. A full population and biology review is open. |
| Recognizable Earth and presentation | [Carry a peach at Willow and compare the same bend at Ford](research/frontier-crossing.md). Zoom to the worker, try the ledge and check the recorded loss. | The channel and bridge point are mapped. The crossing, timings and local ground are modeled. Continuous navigation and convincing three-dimensional presentation across the full campaign remain open. No recognition study. |
| Shared history and capacity | Run the [two-profile pickup conflict](research/frontier-rotation.md) and [crowded gate test](research/frontier-crowded.md). | One second reversed ownership after restart. Four clients over 75 seconds failed a timing budget under contention. Verified receipts alone do not prove responsiveness, incentive to return or scale. |
| Fun and repeat play | Use the [frozen private playtest](docs/playtest.md) with first-time players when available. Ask what they taught, what they gave up and whether they would return. | The owner reported confusion, repetitive orders and a long dig. We have no independent cohort or longitudinal retention observations. |

## Next experiment

Check the late supply trial against the seven-nest Living Road save. Compare the occupied solo carrier at Monterey, a Willow Creek forager near the gate and the free Pantry Lane workers. Quote the worker and job, charge only on departure, keep the journey visible after reload and measure a reversal in the preferred donor. Challenge a delayed trip against a deadline.

Test an alternative to waiting on a later dig. Keep an explicit way to leave the worker on that job and go do something useful. Compare the Moth and Peach openings uncoached at 1× when human play is available. Finish the clean desktop suite with four browser slots for issues #7 and #10. Check server queue and disk costs with an isolated host before making scale claims.
