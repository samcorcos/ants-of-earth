# Site mechanics

The registry is being adopted one mechanic at a time. The sandhopper and litter share command dispatch and client input. The forest still measures pull distance during the spore phase in tickHabitat, immediately before checking vent clearance. Its leaf layer stays below the spores on the main map, globe and macro view.

- Import pure rules in `index.js` and append to `rules`. Give the rule a stable id, a cheap `applies(s)` predicate, and optional `commands` and `step`. Keep state in the save, never in the registry. The command handler receives `(s,worker,order,notify,command)`. A step receives `(s,dt,notify,command)`. Use the provided functions to avoid importing the dispatcher.
- For a visible mechanic, import its presentation in `view.js` and add it to `visuals` under that same id. These two static registrations keep drawing code out of headless imports and make input available before the first frame in a single offline HTML file. The original `src/hopper.js` now contains only simulation code and read-only queries shared by both sides. `hopper.view.js` handles canvas drawing, hints, positioning and the shortcut.
- Command dispatch follows the ordinary worker and cargo checks. The optional `afterAging(s)` runs once per second after aging and before trail decay on every applicable board, including home. The step runs after trail decay and before opening updates. List order controls the step order and which key and hint wins. Preserve that order and phase when migrating another site. A mechanic that must run elsewhere needs a separate review.
- A site with its own habitat clock declares a unique `habitat`, `order(s,id,report)`, `orders(s,actions)` and `second(s,e,ants,delivered,t,effects)`. An optional `receipts(s,delivered,report)` runs after carrier receipts and before phase selection. The one-second callback runs after phase selection. A ground illustration can register by rule id in `habitat-view.js` to stay below the ants. Its optional `foodPriority(s,food,routes,carriers)` runs for visible candidate food during automatic worker decisions. Return `'avoid'` to skip the candidate, `'focus'` to prioritize a harvest or leave it undefined for normal scoring. Explicit worker orders and rivals keep their original handling.

## Terrain and travel

A starting terrain sets `mode` and `prepare(s)`. Its `pace(s, worker)` returns a local multiplier or leaves the result undefined to use the normal pavement heat. Pacific ground keeps first priority. The optional client `goal` and `warning` describe surface conditions. A `route` can offer one extra way through the existing planner. Its points are copied before editing.

A ground-to-Atlas shortcut uses `ready`, `key`, `action`, `card` and `enter`. The HUD, click and keyboard check the same availability. These links stay distinct from in-world worker commands. Return-trip hints use the route phase after the habitat objective. Existing drawing sites keep terrain below food, clouds above ground and crossings above the water.

## Worker and trail order

A habitat can also supply worker events without running an ecology clock. Both colonies call `beforePickup` before setting a load, `pickup` after subtracting it from the patch, and `deposit` after crediting storage. Every sixth tick, the habitat's `beforeSample` and `afterSample` bracket trail sampling between migration sensing and encounters. Returning witnesses at home and spider observations in the garden depend on those positions.

The same habitat registration exposes optional site presentation through `habitatView(s)`. A `hit` can supply a worker command after food, workers and entrances have been checked. A field badge can instead supply an `action` for a site order. Its `fieldOrder` result can point the camera, change food focus or open another action.
