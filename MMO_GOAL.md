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

## First playable target — one colony becomes two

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

## Optional persistent multiplayer

Keep solo complete. Let a player earn frontier access through meaningful PvE success in a safe private yard. Never expose a home address, private layout or geographic link to the frontier. Public starting regions are chosen independently. Protect the home colony and provide a path back after a total frontier loss.

Build the first shared region around an actual resource conflict. AI occupies empty territory and plays by the same economic rules. Enable cooperation, negotiated access, competition, raids, territorial change, defensive policies and recovery. Make absence survivable without making territory permanently untouchable. Keep frontier time independent of solo acceleration.

Use a persistent authoritative server. Validate commands, ownership, resource transfers and progression on the server. A locally edited solo save must not confer unlimited frontier power. Design a fair server-verifiable qualification path. Handle simultaneous actions, duplicate requests, disconnects, reconnects, backups, migrations, privacy and abuse.

Run two independent clients against the same server. Have one player lose a route, go offline, face a rival, reconnect after a server restart, recover and still find their sanctuary intact. Exercise cooperation as well as conflict. Then expand population and geography. Benchmark increasing concurrent players and AI colonies, simulation lag, memory, persistence and recovery. Verify that distant simplified simulation preserves important outcomes. Report tested capacity honestly. Two clients prove multiplayer functionality. MMO scale requires separate evidence.

## How to work until the goal is met

- Maximize productive parallelism. Keep independent subagents working on gameplay, simulation, AI, ecology, client, networking, art, research, testing and adversarial design review as capacity allows. Assign clear file ownership. The lead integrates and plays the result. Keep the critical path moving.
- Choose technology by measured constraints. Keep the simulation fast, deterministic where practical and runnable headlessly. Benchmark before porting to Rust or replacing the renderer. Protect save compatibility and the working game.
- In every cycle, identify the weakest stretch of play, implement the smallest meaningful change, launch the client, use real controls, inspect motion and screenshots, compare strategies and test failure and recovery. Include fresh starts and mature saves. Fix obvious dominant strategies and tedious repeated actions. Ask an independent reviewer what they would cut.
- Track time spent waiting, consequential decisions, abandoned plans, unattended stability, recovery and voluntary replay. Separate scripted evidence from human feedback. Bots can find broken incentives. Only people can tell us whether they wanted another turn. Request short uncoached playtests at important transitions and continue independent work while awaiting feedback.
- Keep master playable. Commit and push verified checkpoints regularly. Refresh downloadable builds, local launch instructions, a personal preview when available, STATUS.md and PLAYTESTS.md. Record what changed, what failed, what to try, what is still provisional and the exact next playable task. Resume from this record after interruptions.
- Keep going through the complete scope. Do not stop at a roadmap, a playable prototype, one species, the first shared region or a load-test demo. If blocked on external infrastructure, continue locally with real clients, persistence and reproducible deployment tools. Seek explicit authorization before spending money, publishing a public service, handling real player data or making irreversible infrastructure changes.

## Completion

Deliver a playable end-to-end solo campaign with distinct species victories, observable evolution and lineage history, a safe-home-to-frontier transition, working persistent multiplayer, and evidence of the scale actually supported. Include a downloadable build, local server setup, test scenarios, performance results, remaining production risks and a short demonstration of what changed. Distinguish local readiness from a live public MMO.

The final test is whether I can zoom out over a continent, point to a tiny patch of ground, tell you what happened there, and have a reason to go back.
