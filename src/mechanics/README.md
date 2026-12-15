# Site mechanics

The registry is being adopted one mechanic at a time. The sandhopper is the first. Litter and the other existing sites still run in their original positions.

- Import pure rules in `index.js` and append to `rules`. Give the rule a stable id, a cheap `applies(s)` predicate, and optional `commands` and `step`. Keep state in the save, never in the registry. The command handler receives `(s,worker,order,notify,command)`. A step receives `(s,dt,notify,command)`. Use the provided functions to avoid importing the dispatcher.
- For a visible mechanic, import its presentation in `view.js` and add it to `visuals` under that same id. These two static registrations keep drawing code out of headless imports and make input available before the first frame in a single offline HTML file. The original `src/hopper.js` now contains only simulation code and read-only queries shared by both sides. `hopper.view.js` handles canvas drawing, hints, positioning and the shortcut.
- Command dispatch follows the ordinary worker and cargo checks. The step runs after trail decay and before opening updates. List order controls the step order and which key and hint wins. Preserve that order and phase when migrating another site. A mechanic that must run elsewhere needs a separate review.
