# Active development • 16 December 2026

**The full goal is open.** This run started at 23:15 UTC on 15 December. Its eight-hour progress report is due no earlier than 07:16:27 UTC on 16 December, allowing for the 56-second reconnect at 00:13:52, 14 seconds at 01:05:17 and 11 seconds at 01:26:11. Count further interruptions separately. Previous runs and their simulation clocks are separate. See the [completion standard](MMO_GOAL.md#completion-and-handoff).

## What works

Run `npm ci` and `npm start` with Node 24 or later and open the printed address in a desktop browser. For the offline solo site, [build from source](README.md#play-the-campaign). Use a mouse and keyboard. Follow a sweet scent, watch a sister take over a trip and try a different route. K digs from either view. D steers east. V surveys the whole yard and F follows your worker.

The solo [campaign](README.md#play-the-campaign) supports four species, daughter nests, inherited traits and competing colonies. The optional [shared frontier](server/README.md) runs locally on Node.js 24 or newer. To try two players, survive the summer challenge in each of two browser profiles at the server address.

Choose a mate at a new site. **Follow queen** is highlighted beside **Delegate founding**. You can switch to delegation in flight without paying twice.

## Latest checkpoint

- **05:04 UTC.** About 347 active minutes. GitHub failed on 1c91dbf. A wider local run exposed [the lost orchard counterexample](PLAYTESTS.md#paying-for-an-orchard-during-a-siege). Defending a working crossing now uses delivered food right away. In 35 pairs, Exchange lost earlier in 26, a substantial remaining imbalance. Field orders under pressure took less CPU at 128 synthetic profiles but still missed every scheduled wave. A solo preview includes the new opening, a fix for teaching the wrong trail after backtracking and a late partner who can still help lift a beetle. Further desktop checks are in progress. No new tickets through 05:00.

- **04:43 UTC.** About 327 active minutes. [A day at the gate](PLAYTESTS.md#who-keeps-the-gate-while-i-am-away) now includes a lost watch and a taught recovery. Players can choose the worker who keeps a route, steer a load around Lake Natoma or find a landing a partner can reinforce. Shared v7 passed 210 local checks. This leaves first contact with distant AI and the cost of many simultaneous fields open. The solo opening is still in testing. A fresh client fed the larva, dug a room and switched to a newly scouted plum by 87 seconds. Issue checks through 04:38 found no new reports.

- **04:22 UTC.** About 305 active minutes. [Two earned endings](PLAYTESTS.md#same-clock-different-campaigns) recommend different jobs after a real browser reconnect. Each choice lost one of two scripted contests. I missed a required helper in 27ebc02 and reproduced the clean import failure. The fix in fa80da3 passed on GitHub and in three local Chromium cases. In the next private build, neighboring AI can now take a watch member’s nest before the end of the day. Replay that loss and try a second taught food source. The opening experiment has reached a first meal at 59.33 s after handing off Peach. Check the first dig without canceling that meal. Issue checks through 04:18 found no new reports.

- **04:00 UTC.** About 284 active minutes. The [1× route test](PLAYTESTS.md#following-a-hand-walked-trail) reached five minutes. Both workers took the north side of the same rock, with the first copied delivery at 199.7 s. The two home workers kept working. The person at the controls still had quiet stretches. The opening candidate is under test. GitHub accepted the corrected simulation but a desktop check failed. The runner now identifies the case and line on the failed check itself. A separate Roads replay finishes both trails at 1,951 campaign seconds. Next, reproduce the browser failure and check the new cue for switching from a sweet scent to a meal.

- **03:47 UTC.** About 270 active minutes. I reproduced a missing Atlas instruction check from the [failed build](https://github.com/samcorcos/ants-of-earth/actions/runs/49711173087). The Atlas now says to press K in the yard or nest after leaving the map. Nineteen focused checks pass. A held press on Roads survived a live poll in two local clients, and timed crops still favored different daughters in wet and dry weather. Separately, the automatic Roads ending attempt finished one of two required trails. Investigate the second trail and replay Pact renewal. The new solo opening remains a candidate. See [the log](PLAYTESTS.md#press-and-release-in-the-field).

- **03:34 UTC.** About 257 active minutes. Fable’s [yard and camera changes](PLAYTESTS.md#keeping-the-load-in-view) are integrated. K now starts a dig from either view. A new Chromium run held a site and a second Claim through live updates, then reconnected across a lost site. The first route replay passed at 1366 and 1024. The separate four-job solo run hit several navigation and interaction failures. I stopped scheduling stale tests after 24 passed and eight failed, and will rerun the affected cases against the integrated build with less contention. Next priorities are the Practice controls and [the first five minutes](https://github.com/samcorcos/ants-of-earth/issues/17). Uncoached enjoyment, retention and MMO capacity remain unmeasured.

- **03:02 UTC.** About 225 active minutes. In a local shared field, reach the fig, deliver it and use [Teach trail](research/first-route.md). Choose to stay home, wait at the crop, or follow Guard and return before pickup if a raid comes. In two local Chromium profiles, one feint was enough to split the fruit. Compare an actual double claim. Server and old-save checks passed 188/188 on Node 24. A separate solo candidate passed 1,198 Node checks. Its full four-job desktop run is in progress. Fable's #16 is being replayed separately. No new human session or scale evidence.

- **02:35 UTC.** About 199 active minutes. On the [shared recovery route](research/frontier-spill.md), a scout's interception now leaves a contestable ration for 36 seconds. Two Chromium profiles reconnected mid-carry. Racing for the second ration changed the final split from 6–0 to 3–3. The server v6 fixture, restart and replay checks passed. Build `12406e02842cf27f39b2` passed 166 Node checks covering all server test files plus the two soil tests. These are local experiments with synthetic colonies.

- **02:34 UTC.** About 198 active minutes. [The yard comparison](PLAYTESTS.md#keeping-the-yard-while-opening-it-faster) found identical full terrain pixels in Chromium and 58.4% less CPU across four soil fills. Worker 01 still emptied the moth from one click. Two reference tests passed in a clean build. A separate integration run passed 92 of 116 browser cases. Replay those failures before putting that build in the preview. GitHub Actions passed on `db9477e`. No issue changes at 01:27, 01:38, 01:49, 02:02, 02:12, 02:22 or 02:31.

- **01:19 UTC.** About 123 active minutes. [Resumable replay](PLAYTESTS.md#reopening-a-sleeping-world) kept one pending Chromium join alive for 49.4 seconds, recovered an interrupted operator and rejected a stale click without applying it twice. All 61 local server checks passed in the clean index build. Long waits and a small CPU regression remain. GitHub Actions passed on `0ec4278`. Issue check 01:17 found no changes. A 116-case integrated solo and frontier browser run is in progress. The first failures are a hidden shift result and timeouts under heavy load.

- **01:07 UTC.** About 111 active minutes. The [Lake Natoma comparison](research/shoreline.md) now holds the donor’s availability constant and reproduces the late arrival. A 24-hour [first read](research/frontier-first-read.md) matched all world and profile hashes, but still took 33–39 wall seconds. The local server needs to remain responsive during a long replay. The private solo URL and active experiments survived the brief 01:05 connection interruption. Issue checks at 00:58 and 01:06 found no changes.

- **00:56 UTC.** Roughly 100 active minutes. In [the carrier experiment](PLAYTESTS.md#when-to-abandon-a-load) three Chromium profiles changed the fate of Rose gate and preserved a taught route over restart. All 151 server checks passed, including the old world upgrade. GitHub Actions failed in the Node step on `e38f732`. A local replay exposed an outdated excavation check. The revised handoff passed in Node and Chromium. The full rerun is still in progress. Issue check at 00:49 found no new reports.

- **00:44 UTC.** About 88 active minutes. The [owner’s opening feedback](PLAYTESTS.md#first-account-from-the-owner) is addressed in private web build `03b9b4618c94004ccdd7`. One field click repeats safe solo trips. Shift-click makes one. A labeled bar tracks unloading and digging. The first home excavation takes five seconds plus travel. A real Chromium click delivered all three moth loads. Both timing-sensitive cases that failed during the parallel run passed on replay. GitHub Actions passed on the previous push `e63661f`. No new tickets at 00:27 or 00:37.

- **00:21 UTC.** About 65 active minutes. The private site is live on port 3000, with opt-in voice feedback. [Two rivals at Rose gate](PLAYTESTS.md#a-path-through-the-blockade) replayed the same loss and an intervention across a restart. The 72-hour reconnect failure reproduced, then both recovery branches passed with a longer opening deadline. [Full-day load results](research/frontier-capacity.md) still show real stalls. Last issue sweep 00:12 UTC. The combined desktop suite still needs a fresh run after the environment reconnect.

- **00:03 UTC.** 48 active minutes. The [recording build](PLAYTESTS.md#spoken-feedback) passed a synthetic microphone test, the controls-only study and an unlock/reload check. Issue sweep 00:02 found no new tickets. Baseline desktop run finished at 83/87. Rechecking the four failures as part of the next integrated build. Next play past summer into the first windfall and compare decisions on the same save.

- **23:56 UTC.** About 41 minutes of active development. Pushed `64146fc`. The [normal-speed browser run](PLAYTESTS.md#a-normal-speed-half-hour) reached summer with ten workers. No new loads arrived during the final two minutes. Opt-in narration is available from the microphone or Alt+V. [Synthetic feedback tests](PLAYTESTS.md#spoken-feedback) distinguish the microphone from the Esc menu's controls-only recorder.

- **23:52 UTC.** About 37 minutes of active development. [Eight desktop branches](PLAYTESTS.md#taking-a-trip-off-camera) and 935 Node checks passed in a clean index export. Worker orders now survive a nest visit and one earner can make a different choice from her sister as conditions change. The automated baseline suite still has failures. Last issue sweep 23:51 UTC. No new tickets.

- **23:27 UTC.** About 12 active minutes this run. The [shared harvest](research/frontier-watch.md) now trades early access for a missing guard. Two paired profile cases passed across restarts. On `96c5155`, the solo site and launcher passed. The historical build’s full desktop regression is still running. Last issue sweep 23:24 UTC. #2 and #11 verified and closed.

- **23:15 UTC onward.** Started from `3e2dff8`. Verified the revised vision at `e828152` on master. Browser distribution replaces the committed archive. First issue sweep at 23:15 found eight open tickets. Start from [the current playtest entry](PLAYTESTS.md#web-build-and-away-orders) for results and failures.

[Playtest evidence](PLAYTESTS.md) · [Work log and earlier milestones](docs/history.md) · [Build and test commands](README.md#development)

## Limits

Human play and retention remain unverified. The [time horizon comparisons](docs/history.md#evidence-by-time-horizon) use simulations, scripts and agent observations. The frontier has no public deployment. Geography and biology are simplified for play.

## Completion challenges

| Question | Reproduce and observe | Evidence and unresolved risk |
| --- | --- | --- |
| Can an empire run without us? | [Pledge runs](research/empire.md) hold multiple nests through succession. Try fixed reserves at Mojave. | Scripted. A single unfed cohort can still end a colony with sugar in store. Long runs have high idle shares. |
| Does a local decision change distant outcomes? | [Mojave and the wash](PLAYTESTS.md) compare adult transfers, repeat nursery aid and zero to two markers. | Client and simulation. Late protein alone misses the last worker. Longer donor costs need testing. |
| Does place or inheritance change what works? | Run the scouting inheritance and Monterey step tests. Compare daughter search and the first Pacific link. | Scripted. Limited maps, simplified inheritance, no independent human biology review. |
| Can rivals change shared history? | Run the frontier-restart browser case and frontier-field desktop scenario with qualified profiles. | Local two-player interaction and restart. Public scale and long absences remain unproven. |
| Is the game worth returning to? | [Facilitator sheet](docs/playtest.md) and [time horizons](docs/history.md#evidence-by-time-horizon). | One owner reported opening friction. Uncoached replay and retention are unmeasured. |

## Next experiment

Finish integrated checks for the nursery stop, field reports during an encounter, the watch at a remote entrance, new ecology and old saves. Repeat the opening and campaign failures in Chromium. Challenge a taught recovery by comparing a standing wait, a defending worker and a rival arriving on the same tick. Verify that a worker can inherit the opening route while her sister digs, then test when that leaves the brood hungry. Continue measuring real response time under contention.
