# Ants of Earth

*Start in your backyard. Conquer the world.*

Build an original desktop strategy game that feels like watching a nature documentary you can control. A player should be able to zoom out over a continent, point to a crack in a flowerpot, and tell a story about the first time they walked around it with food.

Read the [original vision](ants-of-earth.md), [design decisions](README.md), [Fable's review](https://github.com/samcorcos/ants-of-earth/issues/1), [development instructions](AGENTS.md), and [playtest plan](PLAYTESTS.md). The decisions below resolve the opening questions for a first experiment. If the issue is unavailable, this document is enough to begin. Keep the original brief intact.

## Creative direction

Take responsibility for design, engineering and the player experience. Use judgment, question assumptions and change course when evidence warrants it. Favor decisions that give the player a story to tell. Ask what a skilled player could see that would make them choose the opposite action, what each choice costs and how a rival could respond. Cut chores and mechanics that leave those answers unchanged.

The central reward is **earning the freedom to leave**. Do a job personally, understand it, enable the colony to do it, watch the result and discover a harder problem. At every scale retain the ability to go back and intervene. Workers travel through the world even when the camera moves elsewhere.

## Active goal — the first 30 minutes

Ship a playable solo opening that a fresh player can try without coaching. Start coding in the first work cycle. Build the smallest runnable trip from nest to food and back, then integrate one meaningful choice at a time. Keep testing the whole game. The times below are hypotheses for ordinary play. Never stretch a short loop with delays or force events at these times.

### Find something worth bringing home

Start with a queen, developing brood and the first worker to emerge. Let the player follow a fading scent, investigate a misleading clue, change course and bring food underground within roughly two minutes. Make the return trip legible from landmarks. Let them see where the load goes and what changed. Show a reason to come back out while they're still on that first trip.

Try WASD steering while inhabiting an ant. Offer a clear switch to WASD camera pan and mouse selection and orders. Make pause, cancel, follow, retreat and find home easy to discover. Test which controls feel best. Show accepted orders immediately. Respect a chosen route, preview known danger and explain any interruption by an immediate threat.

### Give away the first job

Around five minutes in, a second worker emerges from an existing pupa. Pupae don't eat. Let the first meals affect adult energy and the next brood. Model sugar-rich food and protein-rich food as a readable simplification. A ripe peach, scattered scraps and a beetle that needs help to move could all suggest different plans.

Let the player lead a recruit along a recognizable route, detours included. Let them see her return with a load while they dig. Test when repeated traffic can sustain a trail. Let stale trails fade visibly. The recruit's arrival should give the player competing uses for two workers. Avoid mandating a single solution.

### Trust the nest enough to explore

By roughly 15 minutes, a player should have a chance to secure the nest and understand the basic actions. Try a side cutaway with manual excavation and visible brood stages. Make chamber space, tending and foraging compete for labor. Show food in transit separately from stores.

Give workers useful defaults grounded in local cues. Inspect an ant to see her task, reason and stopping condition. On return, show loads delivered, brood fed and losses since departure. A player who predicts the nest's condition should be able to discover why they were right or wrong. A sustainable colony should keep operating when left alone.

### Find a neighbor

Within the opening half hour, an adventurous player could discover another carrier, follow her home, reroute a trail, call help or retreat. Give the rival a nest, limited knowledge, mouths to feed and the same basic economic constraints. Make geography visible and biological intelligence something the player earns. Let the encounter arise from intersecting interests. A cautious player can keep building.

Make loss playable. Transfer control to a surviving worker or provide a fast restart if the colony fails. Let a different opening route or allocation lead to a materially different outcome on replay.

## Biology, place and presentation

Teach through useful predictions. Let the player notice a pattern before offering its scientific name. Research the pavement ant (*Tetramorium immigrans*) as a candidate for both colonies. Verify local occurrence and species-specific claims. Distinguish observations, extrapolations from other species and deliberate simplifications in a cited research dossier. Avoid portraying different jobs as biological castes. Track compressed development separately from walking and daylight.

Begin with a small patch of Fair Oaks, California. Aim for one hand-traced yard with a slab, oak canopy edge and fence. Test whether someone can recognize a feature from above and exploit it at ground level. A crack might offer shade when exposed pavement gets hot. Use licensed sources, record provenance and distinguish inferred ant-scale detail from mapped facts. Use clearly labeled provisional terrain if data access stalls. Keep private addresses out of the repo.

Use simple graphics to test mechanics immediately. Move early toward naturalistic 3D with believable scale, ant anatomy, movement, shadows, sound and restrained overlays. Inspect actual gameplay in motion and at ordinary zoom. Keep the subject in focus and the next action understandable. Original artwork and audio only, or assets with documented reuse rights.

## Engineering bets

Prefer a standalone Rust simulation with commands in and snapshots out. Evaluate Bevy for the desktop client. Preserve browser options where practical. Choose tools by evidence. Keep the simulation runnable without graphics and test seeded replays, state restoration and camera independence. Benchmark simulated time per real second, memory and order responsiveness as populations grow. Include hardware, build profile and scenario. Profile before optimizing. Keep real-time controls responsive under load.

Design for a future authoritative server. Defer networking, global data ingestion and large-scale simulation shortcuts until the local game earns them. Eventually require aggregate models of distant colonies to agree with detailed simulation on outcomes that matter to the player.

## How to judge progress

Use maximum productive parallelism as described in AGENTS.md. Keep integrating and exercising the real client while specialists work. After each playable increment, identify the dullest or least understandable moment, change something concrete and replay it. Periodically ask an independent reviewer to challenge the design. Track what failed and what changed in PLAYTESTS.md.

Before calling the opening ready for human testing, deliver these results.

- A runnable build for the tested platform, clean setup and launch instructions, controls and a quick restart. State exactly which platforms were verified.
- Evidence from actual client play covering discovery, delivery, delegation, leaving the nest, returning and responding to a rival. Inspect screenshots or recordings. Verify a normal-speed session of about 30 minutes for pacing, stalls and recovery.
- Two distinct strategies from a comparable start, with observable costs and different outcomes. Demonstrate why the player might change plans after delegation. Fix dominant strategies, unexplained idling and repetitive orders.
- Repeatable automated checks of the core loop and a headless benchmark. Record failures honestly. Recheck integrated changes and leave a clean, reproducible checkpoint on master.
- A short uncoached playtest protocol, known weaknesses and a prioritized next experiment. Only fresh human playtests can establish whether people choose to replay. Continue independent improvements while awaiting feedback.

If interrupted, leave an accurate STATUS.md with the last proven build, current gaps and exact next action. Report partial progress plainly. A prototype launching is the beginning of iteration.

## Beyond the opening

1. Deepen the next hour of colony management with planned excavation, delegation, ecology, competing food economies and a polished 3D backyard.
2. Build a complete backyard campaign. Distinguish satellite nests, budding and founding after mating flights. Colony survival depends on the species and queens present. Let the lineage continue through viable descendants. Preserve its history after extinction.
3. Expand through the garden, house, neighborhood and ecosystem. Add species with genuinely different economies, mission trees and win conditions. Make evolution visible over generations. Build the geographic atlas around decisions that matter on the ground.
4. Deliver a complete solo game. Then let success in a private PvE yard earn optional entry to a small persistent frontier. AI competes even in empty regions. Players can lose frontier holdings and recover from their safe yard. Protect home locations and test offline autonomy before expanding globally.

Keep returning to the first trip. Every later scale should make that little patch of ground more meaningful.
