# Ants of Earth — from one worker to a persistent Earth

Act as the game director and engineering lead. Build the rest of Ants of Earth, including the complete solo campaign, evolution and a working persistent multiplayer world. Start implementing in this session. Continue across milestones. The existing half hour is the foundation and the old opening-only stopping point in GOAL.md has been superseded.

Read ants-of-earth.md in full, the latest user direction, README.md, AGENTS.md, GOAL.md, STATUS.md, PLAYTESTS.md and Fable's GitHub issue #1 if accessible. Preserve the vision. Treat examples as experiments. Keep a short coverage checklist for the spec so no major system quietly disappears. Make reversible decisions yourself.

## The lesson of Lawn of the Ants

The previous attempt got stuck polishing details before the game was fun. Your primary job is to give the player a compelling reason to make the next decision.

**Discover an opportunity → do the work personally → teach the colony → use the freedom to take a risk → live with the consequences → discover the next opportunity.** Repeat this at every scale. Let me trace a regional shortage down to a blocked trail, inhabit a worker and change the outcome. Preserve the place, the ancestry and the consequences when I zoom back out.

For every major addition, answer these questions in play.

- What am I trying to do now, and why do I care?
- What can I see that would make me reverse a good decision? What do I give up either way?
- What can I delegate afterward? What more interesting problem does that leave me?
- What will I want to try on a second run?

Spend most development time extending or repairing this loop. Cap incidental polish at one short pass per milestone unless a specific problem hurts playability, accessibility, performance, reliability or comprehension. If two iterations on a feature produce the same player decisions, simplify, replace or cut it and move on. Avoid solving boredom with timers, errands, mandatory tutorials or upgrade currencies.

## The experience we owe the player

Keep [the entire original brief](ants-of-earth.md) in force. The pitch is *Start in your backyard. Conquer the world.* Intimacy, discovery, leverage, investment, awe and curiosity about the next run belong in the same game. The examples below are ways to challenge that promise. A replacement must preserve the experience it tests.

Start privately at a familiar place or a surprise location. Descend through the Fair Oaks canopy to a single worker under an oak. A scent can lead to scraps. A windfall tempts the worker farther from safety. Let her change course, bring the meal past the queen, observe who consumes it and return underground of her own accord. Show what an emerging sister can do even when the first trip fails. Teach a bend around a landmark, watch the sister repeat it and spend the time gained on excavation, nursing, scouting or following a stranger. Distinguish stores, promised loads and deliveries. Signal when the trail fades and who knows about it.

Give the first enemy carrier somewhere to go and a reason to go there. Shadow her to learn where her sisters live. Show whose help will arrive, who is exposed and when an interception becomes a fight. A retreat can save an experienced worker. A lost scout can pass control to a sister. Group commands, escort, dispersal and supply raids must make sense on the same ground. Give the enemy a chance to learn a counter. Expose mistakes through motion and inspection before reaching for another panel.

Keep direct control and command play equally real. Let a player steer an ant or pan with WASD, select and command by mouse, follow, inspect, cancel, find home and retreat. Show acceptance, interruptions and known hazards. Preserve deliberate paths and resume useful local work when a job ends. An explicit risk can override colony advice. An immediate attack can force a visible escape. Support solo pause and fast-forward. Keep the next objective, reason, obstruction and action together. Let overlays disappear. Make intent readable without relying on color alone.

Follow those same workers through shortage, growth, relocation, succession and war. Distinguish a dependent outpost, a bud and an independent mated queen. Track where food, worker time and reproductive opportunities went. Make two complete starter campaigns competitive, with the other researched species present as distinct opponents and playable strategies. Pricing, license changes and additional insects remain owner decisions. Preserve attribution and the rights to distribute every asset.

At continental scale, find the oak again, descend to that bend and explain how a route the player taught affected which descendants live across the creek. Leave the main campaign running after victory. After extinction, keep the history and make the next opening worth choosing. The optional shared world must earn the same intimacy while protecting the private game.

### Lessons from the first owner session

An ordinary click on a scent or patch should give one worker a standing job. Keep gathering from that source until it runs out or a real interruption matters. Do not silently set colony-wide priorities. Keep one-trip, redirect and takeover controls. Make safety stops and the difference between a load in transit and food actually stored clear.

Show what the worker is doing at the workplace, especially while unloading. Keep the first excavation short enough to try immediately. Any longer wait needs an interesting decision the player can make during it. Test these interactions in the opening before exposing advanced management.

Play through the browser. Keep an unmistakable, opt-in voice and game recorder available for the owner. Start only after a deliberate request, respect browser permission, show recording continuously, and let the player stop and download locally. No automatic sharing or capture of real sessions. Treat reports of confusion as reasons to replay and repair, without inferring retention.

Preserve the reason to work by hand. In the [opening experiment](https://github.com/samcorcos/ants-of-earth/issues/17), walk a route, carry the first load and give a sister the path you used. Show which direction a bend changes and who will make the next pickup. A player who prefers one-click harvest can teach the job after the first delivery and spend the next trip choosing when to change food, tend a larva, dig or scout. Keep the first nest visit useful, then keep the yard visible during routine deliveries. Make refusals and a return to manual control unmistakable.

Follow both starting brood through the same period. The older pupa has a developmental clock. Receipt of protein puts food on the shelf. A nurse serving the meal starts the younger sister’s development. Compare the same game minute across early, delayed and missing meals. Test competition for the final portion and the cost of diverting a worker. Separate player decisions, automatic work, intentional holds and idle time by colony. A faster clock or more clicks alone would say nothing about the quality of that opening.

## Desktop first

Build for desktop browsers first. Produce the solo site in `dist/web` from source, check both online and offline play, and use the Node server for the shared frontier. Do not distribute a ZIP. Original work uses PolyForm Noncommercial 1.0.0. Test with a mouse and keyboard. Defer phone and tablet layouts, touch controls and mobile testing until the user returns to them. Preserve existing mobile support where practical.

## The standard for this run

The previous run stopped too early. At `b7e0fa4` a worker can deliver food, seven sites can coexist, four species can reach eight endings and two browser profiles can share an authoritative frontier. Treat those as regression fixtures. The AI and warfare are basic, colony management needs harder decisions, ecological and evolutionary models are simplified, geography and 3D are early experiments, and the frontier operates at a different scale from the worker game. The local 256-session benchmark supports a limited capacity claim. Fun, long-term retention and public MMO readiness remain open questions.

**Work for at least eight hours of active development.** Record the start and earliest checkpoint in UTC in STATUS.md. Track interruptions separately and extend the minimum for time lost. Keep doing useful work throughout. At eight hours publish a progress report and continue if any material objective remains open. Elapsed time, simulator time, feature counts and passing tests cannot authorize completion. Never fill time with idle waits, cosmetic chores or duplicate benchmarks.

### What a player should experience

Use these horizons to decide what to build and where to test. They are hypotheses about actual play. Never pad the campaign to hit a duration. Record real elapsed play, pauses, acceleration and simulated generations separately.

| Time playing | Experience to earn | Evidence to seek |
| --- | --- | --- |
| 5 minutes | I know what to do and want another worker. | A new player pursues a second worker without prompting and can explain why. |
| 30 minutes | I care about this colony. | They recognize a sister or trail, leave a job to others and change plans to protect something they built. |
| 2 hours | This feels like my strategy. | Players facing the same opening make different viable commitments and can explain what would reverse them. |
| 10 hours | I can manage an empire of autonomous colonies. | Routine work continues while the player solves a distant problem. They can still trace the cause back to a particular worker. |
| 50 hours | My decisions transformed an ecosystem and a lineage. | Earlier choices change which habitats are viable, who competes there and which descendants the player backs. |
| 200 hours | I have a campaign story worth telling. | A player recounts a surprising chain of events with lasting consequences and a plan for a different run. |
| 1,000+ hours | This persistent Earth keeps creating unfamiliar strategic situations. | Returning players encounter fresh dependencies, rivalries and recoveries shaped by earlier inhabitants. Document actual longitudinal evidence and outstanding risks. |

For each horizon track the strongest evidence, the strongest counterexample, and the next falsifiable experiment. Distinguish implemented mechanics, reproducible scripted outcomes, independent agent observations and uncoached human play. Accelerated simulations can expose collapse or stagnation. Only actual human sessions can establish motivation, attachment or voluntary return. Keep unobserved horizons open.

## The next playable experiment

Start at the weakest link between hand work and delegation. Reproduce the opening, then use the established colony to test what the player can do with the freedom delegation creates. Run these in parallel. Preserve the first expansion test below as a regression.

Follow one discovery all the way through the economy. A player finds a rich patch and teaches a trail. Recruitment creates traffic, and extra gatherers leave fewer nurses. A second entrance shortens the queue and exposes another flank. A satellite can bypass the bottleneck at the cost of experienced workers. Predators and rivals respond to traffic. The player can inhabit a worker to diagnose the shortage, teach a detour and watch the colony maintain it while managing another front.

Replay the same checkpoint with a concentrated trail, a split route and deliberate restraint. Change one condition such as rival pressure or brood demand. Find a case where the best plan reverses. Show what warning was visible before the decision, when the cost landed, what labor was freed, what the player did next and what survived saving and reloading. If no strategy needs revision, change the underlying incentives. Keep the causes visible through worker behavior and the landscape.

## Where to spend development effort

Use the following proportions across cycles. Redirect effort to the most consequential observed weakness. Do not manufacture tasks to fill a quota.

| Share | Focus | Design test |
| --- | --- | --- |
| 35% | Core gameplay, management and automation | Each delegation removes repeated work and opens a decision with competing uses for scarce labor. |
| 25% | Simulation, colony AI and emergent ecology | Local rules produce situations the designer did not explicitly schedule. |
| 15% | Evolution and species differentiation | A successful specialization creates a future liability and a reason to try another lineage. |
| 10% | Persistent multiplayer and economics | Cooperation, distance and competition change what a colony can sustain. |
| 10% | Geography and world generation | Recognizing a feature from above changes a decision on the ground. |
| 5% | Presentation | Motion, sound and scale make a consequential event easier to notice and understand. |

### A living ecosystem and intelligent colonies

Build decisions out of interacting causes. Test a spider selecting a busy route, aphid husbandry attracting ladybugs, a rival collapse opening territory, a flooded nest displacing competitors, households reacting to conspicuous trails, and drought favoring a once-costly trait. Give organisms needs, movement, vulnerabilities and finite resources. Remove one cause and replay to see whether the event and its consequences change. Avoid a fixed sequence of encounters that fires regardless of player behavior.

Develop pheromone deposition and evaporation, recruitment, quorum decisions, local information sharing, division of labor, cooperative transport, nestmate recognition and collective relocation. Give rival colonies distinguishable strategies that can be inferred, countered and copied. Inspect what an individual knows, what motivated its action and how information spreads. Watch for omniscient rivals, oscillating jobs, deadlocks and dominant policies.

Use seeded headless tournaments across thousands of varied scenarios where practical. Compare survival, throughput, brood, labor, losses, territory and recovery. Save the strongest counterexamples as playable fixtures. Profile large interacting colonies, many autonomous nests and distant approximations separately. Consider Rust or a native simulation core when measured bottlenecks justify it. Require outcome parity, including saves and replays, before replacing the current engine.

### Evolution as a strategy

Model heritable physical and behavioral variation within populations. Make queen mating, sexual selection, investment in reproductive offspring, founder effects, bottlenecks, drift, migration, isolation and environmental selection consequential. Keep worker job changes distinct from caste development. Show which traits came from parents, which varied by chance and which persisted under selection. Let ecological niches emerge.

Compare a connected population with an isolated offshoot under matched conditions, then move descendants into a different climate. Aim for an offshoot that can outcompete its ancestor. Let the player support either branch while the other acts independently. Preserve an explorable family tree, extinct branches, encounters and the places where traits changed. Make scientific simplifications explicit and teach through useful predictions.

## Expansion regression — one colony becomes two

Play the current game. Use a reproducible mature save to reach the point where the food line works and the heat challenge is over. Start there. Preserve the opening and keep a fast path for testing later stages.

Build a contested expansion that changes the next hour. Give Red a reason to want the same patch. Make a player choose between investing in the original nest and risking a founder while a promising site is still available. Let Red get there first, lose it or respond to our move. Make the source of danger discoverable before commitment.

Use species-appropriate founding. A satellite might rely on home, while a newly mated queen could found independently. Show what resources and reproductive opportunities the parent actually sacrificed. Let failure leave a viable recovery plan. Give each established nest useful defaults and let the player switch freely between them. Make distance cost time and make a new foothold unlock something worth doing.

**First acceptance test.** Starting with the existing colony, play through expansion, leave one nest unattended, face a disruption, intervene personally, save, reload and see the consequences. Replay the same start with a different plan. Show one situation where expanding early pays and another where waiting is wiser. If the only difference is a bigger number, revise the design. Once this works, continue immediately.

## Build the full campaign

Keep one continuous world. Earlier places remain useful. Build these stages as working game experiences connected to one another. At each stage provide a new pressure, an achievable objective, a visible payoff, a failure and recovery path, and a decision the previous stage could never offer.

1. **Grass.** Keep the first worker, physical hauling, brood, delegation and exploration satisfying. Repair regressions. Preserve direct control, survey, pause in solo, fast-forward, inspection and retreat.
2. **Backyard.** Add meaningful excavation plans, multiple entrances, congestion, recruitment, escorts, territory, group commands, scouting, supply raids and autonomous rivals. Let players discover how a rival expanded and do it themselves.
3. **Garden.** Make seasonal ecology change decisions. Test defending renewable aphid honeydew against harvesting temporary windfalls. Let predators, competitors, mutualists and weather alter routes and staffing.
4. **House.** Make rich food worth risking discovery by humans. Give conspicuous trails consequences and reward learning the household's rhythms.
5. **Neighborhood.** Manage migration, evacuation, regional infrastructure, allied and rival nests, logistics, imperfect information and simultaneous fronts. Standing orders should handle routine events. Camera location must never decide an outcome.
6. **Ecosystem.** Build playable inheritance, variation, mating, selection, drift, migration and adaptation across generations. Give specializations environmental costs. Keep social recognition, genetic divergence and speciation distinct. Make biological time jumps explicit. Let the player back one branch while another persists under AI control. Preserve both histories.
7. **Regions and Earth.** Cross habitats with different constraints. Complete a species-specific ecological achievement. Allow continued sandbox play. Zoom from a globe to the exact route a worker took generations earlier.

Give each species a branching mission tree whose completion wins its solo campaign. Develop genuinely different economies and endings for the transport-network, defended-territory, seed-harvesting and fungus-farming concepts. Research real species before assigning traits. Treat color as a visual aid. Teach biology through useful predictions and optional, sourced field notes. Mark scientific uncertainty and simplification.

Let the player survive a worker loss through another worker, a nest loss through a viable descendant, and total extinction through an enduring history and an inviting restart. Preserve meaningful setbacks.

## Presentation and place

Aim for a controllable nature documentary. Advance the desktop game toward naturalistic 3D, convincing ant movement, scale, lighting, sound and restrained tactical overlays. Retain browser play where practical. Keep the current playable client until a replacement proves itself in ordinary gameplay.

Start with a recognizable, licensed Fair Oaks landscape. Make canopy, fences, water and paths matter at ant scale. Expand toward familiar map navigation and an augmented-reality colony layer. Separate mapped facts from inferred microterrain. Record licenses and provenance. Playtest whether someone recognizes a feature from above and exploits it on the ground. Keep building with provisional assets when data access stalls.

Build toward continuous navigation between the globe, recognizable neighborhoods, territories, canopy, trails and individual ants. Use licensed imagery, building footprints and land cover when available, with procedural detail at worker scale. Let a player choose a meaningful location or a random start privately. Make the same fence or footpath legible from both views. Advance insect anatomy, foot placement, procedural movement, vegetation, underground spaces, weather and spatial audio toward an interactive nature documentary.

## Optional persistent multiplayer

Keep solo complete. Let a player earn frontier access through meaningful PvE success in a safe private yard. Never expose a home address, private layout or geographic link to the frontier. Public starting regions are chosen independently. Protect the home colony and provide a path back after a total frontier loss.

Build the first shared region around an actual resource conflict. AI occupies empty territory and plays by the same economic rules. Enable cooperation, negotiated access, competition, raids, territorial change, defensive policies and recovery. Make absence survivable without making territory permanently untouchable. Keep frontier time independent of solo acceleration.

Use a persistent authoritative server. Validate commands, ownership, resource transfers and progression on the server. A locally edited solo save must not confer unlimited frontier power. Design a fair server-verifiable qualification path. Handle simultaneous actions, duplicate requests, disconnects, reconnects, backups, migrations, privacy and abuse.

Run two independent clients against the same server. Have one player lose a route, go offline, face a rival, reconnect after a server restart, recover and still find their sanctuary intact. Exercise cooperation as well as conflict. Then expand population and geography. Benchmark increasing concurrent players and AI colonies, simulation lag, memory, persistence and recovery. Verify that distant simplified simulation preserves important outcomes. Report tested capacity honestly. Two clients prove multiplayer functionality. MMO scale requires separate evidence.

Grow toward persistent player civilizations, alliances and federations, regional scarcity, specialization, trade dependence, negotiated access, scouting and espionage under imperfect information, offline management, consequential wars and recovery. Record a public history of changing borders and relationships. Give players reasons to trust or betray one another and reasons to return even after losing territory. Multiplayer participation is optional for players and part of the full development goal.

**Continuity test.** In two clients, let a rival disrupt a real supply line. Replay from the same server checkpoint under autonomous management and with a player inhabiting a worker, scouting a detour and teaching it to carriers. Show how this changes relief, survival or an alliance. Leave the patch, restart the server, reconnect both clients and revisit the route. Preserve commands, before-and-after state and a short recording without private data. Keep authority on the server through changes of scale.

## How to work until the goal is met

- Maximize productive parallelism. Keep independent subagents working on gameplay, simulation, AI, ecology, client, networking, art, research, testing and adversarial design review as capacity allows. Assign clear file ownership. The lead integrates and plays the result. Keep the critical path moving.
- Choose technology by measured constraints. Keep the simulation fast, deterministic where practical and runnable headlessly. Benchmark before porting to Rust or replacing the renderer. Protect save compatibility and the working game.
- In every cycle, identify the weakest stretch of play, implement the smallest meaningful change, launch the client, use real controls, inspect motion and screenshots, compare strategies and test failure and recovery. Include fresh starts and mature saves. Fix obvious dominant strategies and tedious repeated actions. Ask an independent reviewer what they would cut.
- Track time spent waiting, consequential decisions, abandoned plans, unattended stability, recovery and voluntary replay. Separate scripted evidence from human feedback. Bots can find broken incentives. Only people can tell us whether they wanted another turn. Request short uncoached playtests at important transitions and continue independent work while awaiting feedback.
- Keep master playable. Commit and push verified checkpoints regularly. Refresh the web build, local launch instructions, a personal preview when available, STATUS.md and PLAYTESTS.md. Record what changed, what failed, what to try, what is still provisional and the exact next playable task. Resume from this record after interruptions.
- Keep going through the complete scope. Do not stop at a roadmap, a playable prototype, one species, the first shared region or a load-test demo. If blocked on external infrastructure, continue locally with real clients, persistence and reproducible deployment tools. Seek explicit authorization before spending money, publishing a public service, handling real player data or making irreversible infrastructure changes.

## Biology review

Aim for a game an ant biologist would enjoy showing a child. Protect the lesson a player takes away from an action. Compress timing and simplify costs when that improves play. Let real behavior determine which strategies work. When the rule would teach a false generalization, correct the mechanic or narrow the claim in context. Avoid breaking the flow of play with a lecture.

Keep an independent biology review running alongside development. For each species and materially new mechanic, record the scientific source, its taxonomic scope, what the player actually observes and any invented rule. Revisit claims after behavior changes. Keep automated source review separate from validation by a practicing myrmecologist. Record unanswered questions for human review and never imply endorsement.

## Parallel development and independent review

The lead owns the playable build, shared interfaces, integration and final judgment. Start as many independent agents as available slots and useful work permit. Refill slots immediately when tasks finish. A practical first split is worker automation, ecology, colony AI, authoritative multiplayer, playable client and an independent critic. Rotate in genetics, geography, history, performance and research as priorities change. Give each assignment a player outcome, exclusive files, shared interfaces, a failure case and a way to verify the result. Coordinate dependencies directly. Keep the lead implementing and playing while agents work. Only the lead stages, commits and pushes.

Aim to integrate and challenge the game every 30–60 minutes, sooner when useful. Keep longer normal-speed playthroughs and simulation comparisons running alongside shorter cycles. Do not spend the night on a single speculative rewrite.

1. Choose the weakest stretch using observed behavior. Predict what will make the player change plans.
2. Build the smallest connected change that tests the prediction. Preserve an earlier save and a comparable baseline.
3. Have a reviewer who did not implement it play through real controls. Ask where they got bored, what they could ignore, which strategy dominates, what they would cut, and when they would quit. Try doing nothing, exploiting the economy, losing a nest and returning after an absence.
4. The lead reproduces the problem, fixes or cuts the weak idea, then replays both approaches. Document dissent and regressions. Rotate reviewers to avoid familiarity hiding confusing mechanics.
5. Verify the integrated web build, commit and push playable checkpoints to master, and verify the remote hash. Update STATUS.md with UTC active time, current hypothesis, open risks, evidence and the exact next task. Update PLAYTESTS.md with reproducible inputs, measured outcomes, abandoned plans and the most important failure. Resume from these records after interruption.

## Completion and handoff

At each checkpoint give the owner a playable browser build, launch instructions, a short demonstration, what changed, what failed, what is worth trying and what remains uncertain. Include evidence for performance and remaining production risks. Label a checkpoint as progress. Keep working through it.

Before declaring the overall goal complete, have a fresh independent reviewer audit the original plan, latest user direction, every section above and the browser game. Maintain a concise evidence table in STATUS.md. For each material promise include a reproducible scenario, observed outcome, counterexample or limitation, evidence type and unresolved gap. Use the following challenges to try to disprove readiness.

- Can a player progress from a single worker to an autonomous empire, make a different viable plan on a second run, recover after loss, and still have a reason to revisit the first nest?
- Can an unexpected chain of ecological events force a decision across scales? Can the player trace it, intervene personally, teach the response and leave it running?
- Do distinct species, inheritance, ecological competition and geography change actual strategies across generations? Can a player point to a place and explain its history?
- Can two rival players change a shared outcome by intervening at worker scale? Does the result survive absence, reconnection and restart, with private homes protected? What population and persistence have actually been demonstrated?
- Does the evidence support the experiential horizons, including the human judgments and long-term claims? Where did the strongest independent attempt to break the game succeed?

A material gap, a credible unresolved objection or missing evidence keeps the corresponding objective open. Do not quietly reduce scope, weaken acceptance criteria, equate a local test with a deployed MMO, or relabel a scripted session as human feedback. Resolve disagreements with experiments. If authorization or external evidence is needed, state exactly what remains, continue all independent work and follow the runtime's blocked-goal rules when genuinely unable to advance. Never mark an incomplete goal successful.

The final test is whether I can zoom out over a continent, point to a tiny patch of ground, tell you what happened there, and have a reason to go back.

## Evidence required for a decision to close the goal

Judge the current integrated build against both briefs and the latest player direction. Follow an actual campaign across the transitions. Keep a reproducible save, seed, build identifier, command trace, clock settings, before and after observations and any dissent for each important claim. Replay through the browser client as well as the simulation. A shortcut to a later stage helps isolate a failure. Also demonstrate that a player can reach it through the preceding stages with the costs and history intact.

**Try to disprove every winning policy.** Compare ordinary defaults, inaction, a simple exploit and plausible alternatives from the same earned position. Change one observable condition at a time. Find a reproducible case that reverses the preferred strategy and explain what the player could have noticed before committing. Report survival, time to recover, lost options, unattended labor and the cost to other nests alongside inventories. Look for all-purpose orders, pointless clicks and empty waiting. Save failures even when a later change repairs them. Test across seeds and species, then challenge the fix on unseen starts. A tradeoff hidden from the player is still a design problem.

**Ask people what they chose to do.** Use the [uncoached protocol](docs/playtest.md) on a frozen build. Keep offers to replay separate from spontaneous restarts. Three of five starting again unprompted is an opening experiment only. Seek independent human accounts of the choices, surprises and reasons for leaving or returning at each horizon. Track actual return intervals and opportunities to return, including dropouts. Neither acceleration nor simulated generations replace elapsed human play. Without explicit permission keep real player data out of development and public issues. Continue experiments on synthetic saves while evidence is missing.

**Separate authority, scale and appeal.** Demonstrate continuity in rival clients with real worker interventions, durable economic consequences and safe recovery. Measure increasing active populations, AI, concurrent orders, peak contention, simulated time debt, response percentiles, memory, storage growth, restart and backup restoration under a documented workload. Identify the first failing load and the fidelity lost by distant approximations. Explain capacity per host and limits on extrapolation. A local session, a synthetic benchmark or a deployment by itself cannot establish a viable persistent Earth. Leave public operation, real population behavior and retention open until supported independently.

**Commission a hostile reading of the result.** A reviewer outside the implementation must play the integrated web build, compare it with every section of both briefs and challenge missing connections, science, presentation, controls, accessibility, fairness and performance. Capture the strongest objection in the reviewer's terms, reproduce it, fix or remove the cause and invite another attempt. Identify which conclusions need humans, specialist review or authorized infrastructure. Evidence must survive this review across the whole game. No checklist, test count, elapsed deadline, scripted victory or isolated demonstration can substitute for it.

## Operating agreement

Use the shared checkout on master. During active development check GitHub issues at least every 15 minutes. Inspect new reports and updates, reproduce against the relevant revision, resolve valuable problems and verify before closing. A superseded or counterproductive proposal may be closed with a concrete reason. Keep dependencies and missing evidence visible. Record the last successful check and any access gap for resumption.

Push only verified checkpoints. Keep the desktop web game playable, preserve old saves with migration tests, and distinguish a local commit from a confirmed remote update. Report active UTC intervals, interruptions, actual commands, build, failures, recovery and next experiment in STATUS.md and PLAYTESTS.md. Keep useful work going across progress reports. No spending, public deployment, real player data or irreversible infrastructure changes without explicit permission. If all independent paths are exhausted, follow the runtime's blocked-goal procedure, name the precise outside dependency and leave a runnable resumption point. A runtime stop never closes an unmet objective.

## Reusable prompt

```text
Work autonomously on Ants of Earth. Start from master, read MMO_GOAL.md and ants-of-earth.md in full, then resume from STATUS.md and PLAYTESTS.md. Keep the entire agreed vision and completion standard. Start immediately and continue until every material objective is genuinely achieved. Lead integration personally. Fill all available agent slots with independent work, continually reassign them and rotate in skeptical reviewers. Prioritize fun, delegation that opens new decisions, emergent ecology, sophisticated local AI, playable evolution, actual Earth geography, species-specific depth, strategic persistent multiplayer connected to individual workers and naturalistic presentation. Build, play through real clients, challenge with headless experiments, fix and replay repeatedly. Check GitHub issues every 15 minutes, resolve worthwhile tickets and use judgment on closing others. Push verified playable checkpoints to master. Record UTC time, evidence, failures and next tasks in STATUS.md and PLAYTESTS.md. Report at eight active hours and continue. Require integrated experiences, reproducible counters to dominant play, human evidence for fun and retention, capacity evidence for scale and independent skeptical review of the entire original scope. Never infer completion from a checklist, passing tests, elapsed time, scripted victories, local multiplayer or a demo. Do all independent work while awaiting outside evidence. No spending, public deployment, real player data or irreversible infrastructure changes without explicit permission. Follow runtime rules when blocked. Never claim success with a material gap.
```
