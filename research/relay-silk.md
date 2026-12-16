# The fruit relay keeps its old route

> This comparison uses the earlier Garden family. See [the 16 December replay](rose-traffic.md) for the new worker pairing, a later web and the rescue window.

Use the outside walk in [the Garden comparison](rose-spillover.md).
The save opens on Worker 01 heading for Plum #18 beside a visible web.
Worker 02 and Worker 04 can start a relay. Eight seconds remain before
the spider can catch the next carrier.

```sh
gzip -dc tests/fixtures/saves/rose-traffic-v10.json.gz > /tmp/crossing.json
node tests/relay-silk.js /tmp/crossing.json --save /tmp/relay.json
```

The optional save is paused immediately after starting the relay and
marking a safer line for ordinary carriers. Use `--only after` for this
branch alone. The other branches are `before`, `restart` and `straight`.
Use `--only stop --duration 35` to stop after the picker has taken the fruit.
Use `--duration 0` to inspect only the two cache positions.

## Try the same two orders in either order

Leave cache placement on the default split. Start a fruit relay at
Plum #18, then set a trail with one marker at (1240, 1020). Now try
the marker first. Both actions can happen while paused. The ordinary
carriers see the same route and the same two sisters work the relay.

* Starting the relay first places the cache at (1338.54, 1168.97).
  That is 43.70 from the web center, inside the capture radius of 56.
  The new mark diverts other foragers. Both relay legs still cross silk.
* Marking first places the cache at (1277.41, 1023.61), 167.81 away.
  Both relay legs miss the web. Stopping and immediately restarting
  while paused with an empty cache gives this same placement.

Earlier, after a late mark the web offered only a change to Peach #1.
The Plum route in the planner looked safe. Now the field identifies
the threatened cache. Open Orders to stop the relay or choose another
worker to clear the web. The alert also distinguishes a crossing on
just the outer pickup walk or just the inner walk to the pantry.

## Count real loads

With the late mark, Worker 02 picks up at +9.40. The outer picker
cannot bend her return by hand. The spider takes her loads at +14.40
and +34.40. The cache has received nothing yet. Workers 01 and 05
still store Plum at +21.20 and +25.50 by taking the new line.

Marking before hiring keeps those deliveries. The picker leaves her
first load at the cache at +18.50. Worker 04 takes it at +18.63 and
stores it at +27.60. The second handoff at +32.53 is still in transit
at +35. That leaves 31 sugar and ten Plum on the patch, against 28
sugar and nine Plum with the late mark.

Stopping at +9.40 interrupts future trips. The first load is already
on its way to the original cache. It falls at +14.40. At +35 the
colony still has 28 sugar, with the second Plum spared for later.
The field warning changes at pickup to explain this risk.

A stop on a nonempty cache lets the porter collect the remaining
loads on the existing route. A personal bend on that porter takes her
off Auto. It ends the relay and abandons any fruit still in the cache.
The controlled interruption in `tests/relay-silk.test.js` verifies
that one carried load reaches the pantry while one cached load is lost.
The runner reports handoffs and pantry deliveries separately.

## What changed at 85 seconds?

The same starting save gives these walks. Normal deliveries include
the load already being unloaded by Worker 03 when the save opens.
The relay total counts a passed load only when the porter delivers
it. Each branch ended with eight protein and two additional Red
deliveries.

| Standing plan and relay | Handoffs | Delivered by relay | All deliveries | Snags | Sugar | Plum left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Relay, then mark | 0 | 0 | 6 | 4 | 30 | 6 |
| Mark, then relay | 5 | 5 | 9 | 0 | 39 | 6 |
| Relay, mark, stop, restart | 5 | 5 | 9 | 0 | 39 | 6 |
| Relay with no mark | 3 | 3 | 7 | 4 | 30 | 4 |

In the first walk, the picker lost four consecutive loads at +14.40,
+34.40, +54.40 and +74.40. The last walk left every carrier on the
old crossing. Other workers lost two of the four loads there. The
picker made it across during some of the spider's resets.

**Clear the silk by hand.** Try `--only clear --duration 35`.
After the late mark, click the open strands just west of Worker 01 and
stay there until the web breaks. Send her back to Auto at +5. The relay
keeps its original cache and pays at +24.43. Worker 01 has already
delivered Peach at +17.97. Worker 03 brings back honeydew at +31.87.
At +35 there are five deliveries and no snags. At a rival entrance,
[leaving the web in place](silk-crossing.md) can protect an opportunity.

**Does the next warning mean I should bend?** With the early mark the
new line drew a web too. At +60.40 the spider still had 16 seconds to
spin when the porter passed. Her next load reached the pantry at +69.30.
Use `--only bend` to take her off that return at +60.40 and send her
through (1050, 1000). This ends the relay with the cache empty and
delays her delivery to +73.33. Worker 02 stores a separate Plum at +82.
The full colony still has nine deliveries and 39 sugar at +85. Its
fifth relay delivery has been replaced by ordinary work. A crossing
warning describes the path. It cannot promise when a spider will strike.

## Which trips earn trail credit?

The `clear` walk exposes a second cost of a late mark. Porter 04 took
two loads on the original path. At +16.37 she headed home through
(1290, 1184), while the planned trail turned at (1240, 1020). She
picked up again at +28.67. Neither trip used the new trail.

Earlier, the mark on the food alone let 04 claim a marked return.
Her first deposit at +24.43 linked to Worker 05's real marked delivery
at +25.50 and earned one extra Trunk sugar. The fix keeps the five
physical deliveries at +35 and changes the pantry from 32 to 31 sugar.
It compares the relay's two walks with the trail in order at pickup.
A cache halfway along a straight segment does not change that walk.
A new bend or a reversal does.

The runner lists `marked` handoff times separately from `passed`
times and reports the colony's trail bonus. A worker who has already
picked up keeps her original record through edits and saves. Ordinary
carriers can take the new line while a relay still uses its original one.

## What counts as a shared Living Road?

Run `node tests/relay-road.js /tmp/crossing.json` for a timing control.
It activates the Living Road ledger at this one garden. This campaign
has yet to qualify for the finale. The two walks use ordinary orders
and pantry deliveries from the same starting save.

Mark Plum through (1240, 1020) and send 01 on Repeat. Start the relay
at +3. Worker 05 picks at +25.63, before 01 delivers at +29.47. Worker
03 collects that same load from the cache at +33.73 and stores it at
+42.70. Previously this could credit 01 and 03 as sharing the trail.
The handoff now counts toward using a marked patch, with no fresh
pickup time for 03. Worker 02's +43.50 delivery is also too early to
count for sharing because she picked at +26.80.

Try Stop at +34 while the cache is empty and 03 is carrying. Both
deliveries still happen. Worker 05 picks at +39.27 in either walk.
With the relay she leaves the load at +47 and 03 delivers at +56.60.
With Stop she brings it all the way home at +55.97, earning 01 and
05 a shared trail. At +58 both have 40 sugar. The live relay has
made three handoffs and left seven Plum. Stop has made two and left
eight. Keeping the relay has already put the next load in transit.
