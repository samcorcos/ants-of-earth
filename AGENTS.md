# Working on Ants of Earth

## Start from the game

Read [GOAL.md](GOAL.md), [README.md](README.md), the [original plan](ants-of-earth.md), and [Fable's review](https://github.com/samcorcos/ants-of-earth/issues/1) when accessible. Check the latest user direction, current milestone, STATUS.md if present, Git status and recent changes. Run the existing game when available. Preserve unrelated edits. Use the shared checkout on master in Cloud. Create a worktree only if explicitly requested.

Choose the smallest change that improves a player's experience. Start building immediately, make reversible decisions independently, and continue unblocked work while resolving dependencies. Prioritize the first playable session over speculative later systems.

## Maximize productive parallel work

- The lead owns integration and the critical path. Spawn as many subagents as independent tasks and available capacity allow. Start them early and refill available slots as new work opens up. If delegation is unavailable, continue locally.
- Agree on commands, state snapshots, tick units and coordinate conventions before concurrent edits need them. Assign one owner per file, including manifests, lockfiles, shared types and scene entry points. Give each agent a concrete outcome, owned paths, test expectations and dependencies.
- For example, split work across colony behavior, terrain and movement, rendering, controls and UI, simulation tests, and biology research. While interfaces settle, parallelize scenario design, asset creation, build checks and independent review. Adapt assignments to the actual bottleneck.
- Everyone shares files. Subagents coordinate interface changes through the lead, preserve peers' edits, and report changed paths, checks, results and open risks. Only the lead stages, commits or pushes. Avoid redundant builds competing for the same resources.
- Integrate frequently. Review each diff and run combined checks before relying on it. Use fresh agents to challenge assumptions and reproduce failures in the integrated game. The lead fixes gaps and verifies the result.

## Verify and hand off

Build and launch the client. Exercise real controls, inspect gameplay captures and test the affected simulation rules with reproducible scenarios. Include failures, recovery and alternate strategies. Record actual results and separate automated observations from human feedback. After each cycle, identify the weakest moment, change it and replay it.

Keep launch and test commands current. At meaningful playable checkpoints, update STATUS.md with what works, evidence, limitations and the next highest-value task. Keep commits focused and push verified checkpoints to master when authorized. Verify the remote commit. If blocked, preserve local progress, report the precise blocker and continue independent work. Finish with how to play, what changed, what was tested and what still needs a human playtest.

## Save compatibility

Every change to saved state needs a versioned migration in `src/save.js` and a new pre-change fixture in `tests/fixtures/saves/`. Keep earlier fixtures unchanged. Load each fixture, simulate a minute and round-trip it in `tests/save.test.js`. Check archive restore and failed-save recovery before shipping.
