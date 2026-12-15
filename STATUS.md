# Campaign and frontier · 15 December 2026

**[Download the desktop browser game](https://github.com/samcorcos/ants-of-earth/raw/refs/heads/master/play/Ants-of-Earth.zip)**. Extract the ZIP. Run `python3 play.py` inside the folder for solo play or `node server/index.js` with Node 24 for solo and the local shared frontier. Both use port 5173, so choose one. For a second player use another browser profile. The frontier is a local test, with persistent AI and multiplayer. No public service has been deployed.

## What to try

1. Keep your current colony or use **Esc → Restart → Begin with an established colony** to skip ahead. Restart replaces the current save. Choose a species before starting. The shortcut uses a real headless playthrough through the heat challenge.
2. **B** opens the Atlas and pauses time. Start a flight to Rose Garden or Pantry Lane before Red arrives. Compare what the two mates cost their descendants in different habitats. Close the atlas to resume time. Visit a daughter nest and let your previous worker return to colony duties.
3. Use the habitat orders, stockpile food, plan a chamber and send aid. Red can take sites and raid your reserves. Contest a neighboring site to reopen it. Survive the creek and launch into two distant habitats. Esc → Missions tracks objectives and Lineage models compressed generations.
4. Choose **Shared frontier** from Esc to earn a place through a short server-side nursery challenge. The private yard cannot be attacked. Solo saves remain separate so edited food and progress cannot enter the multiplayer economy. See [server guide](server/README.md).

Campaign regions use a fictional Fair Oaks yard, geographic outlines and invented ant habitats. Biology and compressed clocks are comparative models. [Campaign goal](MMO_GOAL.md) · [Map provenance](research/atlas.md) · [Playtests](PLAYTESTS.md)

## Earlier milestone

# Opening playtest · 15 December 2026 UTC

**Playable.** [Download Ants of Earth](https://github.com/samcorcos/ants-of-earth/raw/refs/heads/master/play/Ants-of-Earth.zip), extract it and open `Ants-of-Earth.html` in a desktop browser. The bundle includes the original art, sound, simulation and an optional Python launcher. No account or external game assets are required.

## What's in this build

Start as one worker above a queen, a larva and a developing pupa. Find food, supply the nursery, dig, call a partner to lift heavy prey and hand off the harvest. Worker duties are reversible. Trails record successful journeys. The route editor lets you preview exposure and mark a detour. A rival colony shares the food supply. A shadowed carrier can lead you back to her nest.

The summer challenge asks the player to keep eight workers and at least three sugar through a complete hot spell. Orders estimates remaining food at current staffing. The field journal charts deliveries, population and discoveries. The game continues after the challenge. Try scarce fruit in **A lean summer** or earlier competition in **At the crossing** from Esc → Restart. The same-yard option preserves the start and seed. Restart replaces the active autosave.

## Implementation and verification

- Desktop Linux x64, Chromium with keyboard and mouse through Playwright. The extracted Python launcher served the exact HTML and passed delivery, save and reload at 1280 × 720. The managed browser blocks file URLs, so local double-click behavior, native Windows and macOS testing remain open. Local saves require browser storage on the same origin.
- A seeded 30 Hz JavaScript simulation runs independently of the Canvas 2D client. This made an offline game practical and allowed fast unattended strategy comparisons. The native 3D engine decision is open. There is no network service, world map or multiplayer in this milestone.
- The layout is an original [provisional yard](research/place.md). [Biology notes](research/pavement.md) distinguish candidate species, analogies and game rules. Exact recruitment, timing, food values, thermal response and local species presence are unverified.
- See [playtests](PLAYTESTS.md) for evidence and [development commands](README.md#development) to reproduce. Do not infer fun or retention from a scripted run.

## Tested checkpoint

[Build 624ee1c](https://github.com/samcorcos/ants-of-earth/commit/624ee1c) includes the [download](play/Ants-of-Earth.zip) and a [28-second gameplay clip](play/first-trip.mp4). A fresh build reproduced the published ZIP (SHA-256 `73a0362b9c17b176c594bca59e29edfb1278aac171f2c25744c63c46455a0f9f`). All 60 Node tests and the extracted launcher and client checks passed.

Two normal-speed scripted sessions reached minute 30 on earlier builds. A single-chamber colony had seven workers. A two-chamber colony had ten workers, 114 loads delivered, eight larvae fed and no losses. It saw a rival but never located her nest. A later 4× run found that nest and made 120 deliveries. The [comparison](PLAYTESTS.md#completed-half-hour-comparison--scripted-client) records the exact builds. Six strategies across three openings and six seeds produced 107 surviving colonies and 82 successful heat challenges. Human replay interest remains unknown.

## Next experiment

Watch five first-time players try the download individually. Record whether they notice their second worker, which job they give her, and whether they voluntarily replay. The most important open risk is that autonomy leaves the player watching a successful route with no idea what to try next. If that happens, first improve the decision between feeding the nursery now and exploring for a second fruit source. Hold off on expanding the map until players can explain that decision.
