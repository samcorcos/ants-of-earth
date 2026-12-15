# Will the player leave the peach trail?

**Baseline at `c075315`** — Design documents only. No executable, simulation results or human sessions yet. The timing targets below are hypotheses from the [design brief](README.md) and [review](https://github.com/samcorcos/ants-of-earth/issues/1). Never trigger events on a timer just to hit these marks.

## Observe the opening

Start from a clean save. Use elapsed play time at normal speed, logging pauses separately. Record missed moments and early exits. Keep the player free to surprise us.

| When | What to observe |
| --- | --- |
| First 2 minutes | Does the player follow a clue, find food and know how to get home? Where do they first hesitate? |
| Around 5 minutes | Do they notice a new worker taking their route? Which part of the brood do they think their delivery helped? |
| Within 2 minutes of the new worker's first solo round trip | Do they choose their next job unprompted? Record the choice and what they expect to gain. Repeated hauling could be deliberate or a sign of confusion. |
| Around 15 minutes | Does the player leave a working supply line and return underground by choice? Can they explain what happened while away? |
| By 30 minutes | What discovery changed a plan? If a rival appeared, did the player understand the danger and have a chance to back out? What would they try next time? |

## Exercise the game between human sessions

1. **Play through the client.** Use ordinary inputs from a fresh start. Follow one worker through pickup, delivery, delegation and reassignment. Inspect camera transitions, movement, legibility, command feedback, pause and restart. Capture the moment with the worst friction, fix it and repeat. Record any shortcuts or time compression.
2. **Compare strategies.** Replay one seed twice. Keep a worker on sugar while scouting for protein in one run. Divert both workers to recover nearby prey in the other. Compare stores, brood fed, trips and losses at equal simulation times. Vary one condition, such as starting sugar reserves. Look for a reason to reverse the choice that the player could see beforehand. If one strategy always wins, investigate why.
3. **Test trust.** Leave a route unattended through depletion. Check that the worker's stated reason agrees with her behavior, the obsolete trail fades, and useful work resumes when available. Reconcile the nest's return summary with actual deliveries, feedings and losses. Replay the same inputs with the camera elsewhere and compare simulation outcomes.
4. **Check pacing.** Run a full 30 simulated minutes across several seeds. Record stalls, runaway growth and failed recoveries. Compare against a real-time client session. Fast simulation can expose deadlocks but cannot tell us whether walking feels tedious.

## Human sessions

Give five fresh players the same build individually. Say “Play as long as you like. You can stop whenever you want.” Observe silently. Record any coaching. Leave time for a second attempt without suggesting one. A promising early signal is **three of five choosing to restart voluntarily**. Distinguish curiosity from forced restarts, confusion and players who prefer to keep their first colony going.

Afterward ask “What were you trying to do when you left the nest?” and “What surprised you?” On a repeat trip, ask what they expect to find just before the nest comes into view. Compare predictions with actual changes. Keep human results pending until people play. Continue independent testing in the meantime.

## Journal

Append a short entry after each meaningful test cycle. Label evidence **headless**, **scripted client**, **agent playthrough** or **human**. Separate observations from interpretations.

- Date, build, platform, seed, duration and evidence type
- Question, procedure and command or replay path if available
- Observed outcomes, counts, surprises and missing checks
- Biggest weakness, change tried and result of the retest
- Next question
