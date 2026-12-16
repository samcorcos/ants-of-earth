# Site and worker mechanics

The simulation and the browser share the ordered rules in [index.js](index.js). The server can load them without a DOM. Only the client entry point loads presentation modules. Both halves are bundled into the single offline page.

## Register a rule

Implement the rule in its own file with a stable `id` and a cheap `applies(s)`. Give its optional view a default export. Add one line alongside the other registrations. Pick the position deliberately. It determines priority on simultaneous events and therefore affects replay.

```js
import hopper from '../hopper.js'; add(hopper,()=>import('./hopper.view.js'))
```

For a rule with no visual behavior, omit the second argument. Preserve registration order when changing files. The client waits for all views before the first frame and resolves conflicts in the order of the rules. No view is imported during a headless replay. A view may supply an action, key, prompt, drawing or contextual hint. A route hint can consult the active campaign to decide whether an announced raid is more urgent than a local harvest.

- Keep state in the save. The command handler receives `(s,worker,order,notify,command)` and a step receives `(s,dt,notify,command)`. Use those functions to avoid importing the dispatcher.
- A worker rule may claim a unique `species`. See `wood.js` for escorts, `harvester.js` for keeping grain carriers together and `tips.js` for the meal limit in the fungus garden. Storage upkeep checks the actual tray at the time of eating. Opening a view must never change an ant’s decision.
- Compare the direct-wiring reference outcomes with `node --test tests/mechanics.test.js tests/worker-mechanics.test.js`. Exercise the build with `python3 tests/web.py` after `npm run build`.
- Command dispatch follows the ordinary worker and cargo checks. The optional `afterAging(s)` runs once per second after aging and before trail decay on every applicable board, including home. The step runs after trail decay and before opening updates. List order controls the step order and which key and hint wins. Preserve that order and phase when migrating another site. A mechanic that must run elsewhere needs a separate review.
- A site with its own habitat clock declares a unique `habitat`, `order(s,id,report)`, `orders(s,actions,t)` and `second(s,e,ants,delivered,t,effects)`. An optional `receipts(s,delivered,report)` runs after carrier receipts and before phase selection. The one-second callback runs after phase selection. A ground illustration can register by rule id in `habitat-view.js` to draw below ants with `(ctx,s,line,t)`. The optional `foodPriority(s,food,routes,carriers,clue,worker)` runs for visible candidate food during automatic worker decisions. Return `'avoid'` to skip the candidate, `'focus'` to prioritize a harvest or leave it undefined for normal scoring. The optional recruitment clue represents this worker’s own knowledge. Use it for stock thresholds instead of reading a distant count. Explicit worker orders and rivals keep their original handling.
- To move a clock's setup out of `ecology.js`, supply its `title`, pair of `policies`, `phase(s,t)` and optional `prepare(s,e)`. The opening phase is evaluated before setup. A matching save keeps its current phase and skips setup. See `tide.js` for the shoreline rule and `tide.view.js` for the sea and shell wall shared by the map and ground camera. Run `node --test tests/tide-replay.test.js` to compare protected and exposed trips against the pre-migration saves and drawing commands.

## Terrain and travel

A starting terrain sets `mode` and `prepare(s)`. Its `pace(s, worker)` returns a local multiplier or leaves the result undefined to use the normal pavement heat. Pacific ground keeps first priority. The optional client `goal` and `warning` describe surface conditions. A `route` can offer one extra way through the existing planner. Its points are copied before editing.

A ground-to-Atlas shortcut uses `ready`, `key`, `action`, `card` and `enter`. The HUD, click and keyboard check the same availability. These links stay distinct from in-world worker commands. Return-trip hints use the route phase after the habitat objective. Existing drawing sites keep terrain below food, clouds above ground and crossings above the water.

A terrain can use `carrier(s,a,f)` on the outward trip from home to a taught source. At pickup, `returnCarrier` asks applicable rules in registry order for the first return path and reason, only for an automatic sister at a taught source with no active marked route and no nearer side entrance.

## Worker and trail order

A habitat can also supply worker events without running an ecology clock. Both colonies call `beforePickup` before setting a load, `pickup` after subtracting it from the patch, and `deposit` after crediting storage. Every sixth tick, the habitat's `beforeSample` and `afterSample` bracket trail sampling between migration sensing and encounters. Returning witnesses at home and spider observations in the garden depend on those positions.

The same habitat registration exposes optional site presentation through `habitatView(s)`. A `hit` can supply a worker command after food, workers and entrances have been checked. A field badge can instead supply an `action` for a site order. Its `fieldOrder` result can point the camera, change food focus or open another action.

An optional `guardPost(s,worker,ward)` can hold a roving Guard in place for one escort decision. Return a label and explanation only for work already within reach. The worker panel can ask for the same description without a ward. Neither lookup changes the field. Named patrols run first. Garden Guards use this to finish clearing silk at their own gates.

## Cargo and route previews

`pickup(s,worker,food)` runs after removal of the unit from its patch and can return a name for the collected load. `deposit(s,worker)` runs at the pantry before the worker loses her cargo. `discard(s,worker)` runs on a retreat before clearing the load. Rose uses these hooks to track the same fresh drop from plant to pantry, including one transferred through a relay.

The route editor selects the first active view whose `plan(s,food)` accepts a source. The view can set a `name`, return a camera point from `center(s,food,points)`, and return a detail and tip from `forecast(s,food,plan,gather,repeat)`. An optional `duration(plan)` function on that forecast provides seconds for each comparison button using the same worker and conditions. Nothing is spent or revealed by editing the trail. Sunrise uses both the proposed trail and the water phase to estimate whether this carrier can make it home.

Orders can ask the terrain view for `orderTrip(s,worker,food,plan)` before showing a route. Return a plan with updated seconds, hazards and an optional `via` entrance label only for a trip the selected worker can start now. An unavailable estimate leaves the standard route unchanged.
