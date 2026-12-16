# When to take the Sunrise ledge

On the private Fair Oaks campaign, look south from [Fair Oaks Park](sunrise.md) to the American River. In Shared Frontier, choose **American River** and compare **Ford** and **Heron**. Their region cards show the same river with north up. Heron can approach the east seed from the south. Ford approaches from the north and can save time going straight at low water.

At Ford choose **Forage as a worker**. Stand at the gate to compare the two return paths. Choose **Seed** for the fast crossing, or **Walk to gold ledge** and then **Take east cache**. The second order waits for you. Clicking the gold marker on the map makes the same turn. A successful delivery enables **Teach trail**. The next worker follows what you taught, even when the water changes. An empty worker can wade across. After pickup only the gold strip protects a load in the flooded channel. The water can rise or fall after departure.

## What is shared

A live client showed an earlier mismatch. The public region view still painted one decorative north–south stream across every district, including American River and Folsom Lake. The field correctly warned a first trip would lose its load while the generic banner still recommended that trip. The two district backgrounds now use the game's offline NHD water shapes. The first-trip banner checks the selected gate and crossing, including a seed already taken.

The 800 × 460 strategic illustration puts the American River bend at (608, 193), using the full Willow polyline at 0.24 drawing units per Willow unit. In the neighboring Folsom district, a crop of the [Lake Natoma](frontier-natoma.md) polygon puts its point at (575, 158) with scale 35 from the solo atlas. The shared grid stretches with the screen. The maps highlight the same gold turns at worker scale. Their decorative crossing lines provide no travel bonus.

The two boards use vertices 27 through 58 of the [Lower American River](site.md) polyline, from the US Bureau of Reclamation [American River study](earth.md), CC0. The [2019 bridge inventory](sunrise.md) identifies Sacramento County structure 24C0074. The source point sits at (2339, 1258) in the solo yard. The simulated ledge runs north through the mapped channel at (2340, 1112). For the shared field use X = 712 + (x − 2339)/5 and Y = 150 + (y − 1112)/5, with the same west limit x = 1700 for exposure and the same protected width. The upper end of the ledge becomes (712, 106.6), rounded to (712, 107) for a click. The game shows a crop of the bend in the district. The strategic graph and both worker gates are invented. The regional anchor is approximate.

Rechecking the pinned shapefile and inventory gave all 32 projected vertices and the same bridge point. The published study also has [modeled cross sections](https://github.com/DOI-BOR/American-WTMP-Study/blob/2208e13e65096fbf122fc99e9a32fa05cf5af25f/maps/XS_01.dbf). Near the bridge, river stations 105000 and 106000 put both bank fields at the 0 and 700 endpoints of their entire sections. Those values give no independent shoreline or flood-width measurement for this scene. Neither board uses them. The ant-scale terrain compresses a map into a short walk.

No private map, gate, trail, save or clock selects the public field. Knowing when to turn is the only thing the player carries between them. The flood lasts from second 60 to 120 of each shared two-minute cycle, independent of the solo weather. In the wider shared world, the California region label **Mild** describes seasonal harvest bonuses. The shorter local weather cycle controls this crossing. Other districts still mostly have a coarse real anchor, a climate label and generic generated terrain. A merged world with continuous ground between colonies remains unproved.

The water width, flood times, protected direction, attraction of the seed and crop response are game rules. The inventory supplies a name and a point, with no measurements of the modeled ledge. [Drees and Shea](https://doi.org/10.1002/ecy.4223) report insect removal of seeds, including ant transport in Pennsylvania. Their [field data and limits](biology-frontier.md) cannot establish the fate of a particular seed. [Gelblum and colleagues](https://doi.org/10.7554/eLife.55195) studied groups of ants carrying a scented object through obstacles. This supports distinguishing movement from successful delivery. Neither study measured this crossing or whether an ant can survive while its load washes away. The simulated margin recovers from a batch of seeds for a deterministic strategic choice.

## Replay the competing orders

Run `node --test tests/server-sunrise.test.js`. These runs use seed 42 with the ordinary local server reducer, synthetic profiles, six legal nursery choices and the existing AI. The times below are server seconds. The before comparison used the same orders on the previous field rules, where water did nothing at Ford.

| Departure or order | Direct | Ledge |
| --- | --- | --- |
| Ford at 51 | Takes the seed at 55 and loses it at 60. Previously stored at 61. | Stores at 64, plus any pause at the turn. |
| Ford at 113 | Touches high water just before it falls. The loss resolves at 120. | Stores at 126. |
| Ford at 114, Heron at 115 | Beats Heron to the seed, then crosses in low water and stores at 124. | Heron takes it first at 119. |
| Ford at 43, teach after delivery | Repeats at 90, loses the next load at 97 and recovers on a third trip. | The same turn works at 90. Two seeds stored at 103. |
| Ford at 15, raid due 16 and claim due 27 | Stores at 25 and holds with no guards to spare. Staying home also holds, with one less stock. | The guard is still away at 27. Ford falls. |

A faster worker can arrive too soon. Found at Ford, Laurel and Heron at 0. Send Ford straight, teach at 10 and let the worker repeat. At 120 spend eight stock and two guards on a Sun daughter. Decide whether to keep the experienced Worker 1, then recall to guard duty. The daughter matures at 180 with a bias of +52. The handoff panel compares the direct seed run when pickup speed differs. With a Shade daughter both workers would need four seconds, so that extra cue stays hidden. The player cannot see a future competitor's decision.

* Depart at 233. Worker 1 picks up at 237 and hits the flood just before it recedes. Her slower replacement, Worker 2, picks up at 238 and gets across.
* Depart at 234. Both succeed in isolation. Send Heron at the same time and Worker 1 wins a tie at 238 by rotating priority. Worker 2 would arrive at 239 and find the seed gone. The travel hint takes the selected worker into account and assumes no competing pickup.

The advantage is small. Branch from the same state at 180, once per departure second through 299. Across 120 trials each, Worker 1 and Worker 2 bring back 57 and 58 direct loads alone. Both bring back all 120 by ledge with no pause. Against Heron leaving at the same time on each direct run, the scores change to 57 and 51. Only departures 234 through 239 favor Worker 1 in that race.

The ledge clock assumes no pause. With Worker 2, leave at 236 and wait one second at the turn. She starts the second leg in dry weather and still delivers in 13 seconds. Leave at 296 and the same pause pushes her second leg into wet weather, turning a 12-second trip into 14.

The second visit to the same bend can change the economics of an entire site. Found at Ford, Laurel and Heron at 60. Have Laurel claim twice at 105 and again at 150. Have Heron claim twice at 161. The owner changes twice. At 173 Ford risks losing a layer of forage at 1980.

* At Ford, scatter and take the seed straight back. It washes away at 180 and the deadline remains.
* Choose the ledge with a one-second pause instead. At 187 the worker leaves a viable seed. The site recovers at 300. No food credit is awarded for that seed.
* Send a reseed party from Heron at 180. It reaches Ford at 192 and also recovers the site at 300. At 188 Heron has one guard and 16 stock across the two holdings. The ledge route leaves six guards and 21 stock. Left alone through 300, the party branch has 47 stock to the ledge branch’s 40. A smaller guard force costs less to feed. The early difference does not prove a permanent lead.

All 16 generated root placements were checked. A previous suggested fruit path cut through high water from Pool and in some layouts from Heron. Local AI and the player preview now share a dry turn south of the stump for exposed approaches. An earlier in-flight return keeps its old endpoint and deadline. A future pickup tests the river, including after a server restart. A nearby opponent sees the carrier and cargo without seeing the full learned route.

For a local client run, build and run `python3 tests/frontier-sunrise.py --screenshots /tmp/sunrise-crossing`. The script advances an injected clock, sends orders by clicking, and restarts the server during a taught trip. Automated runs do not establish human landmark recognition, retention, competitive balance or public capacity.

## When an automatic shortcut risks a foothold

In a separate world with seed 2654435761, two synthetic profiles each defend twice, forage and nurse three times, then found at West hedge (2) and Bluff (13). After a real loss the first profile can accept an offer of Ford at 2670. Mallow gets 12 of the 20 stock spent. The truce expires at 2970 unless a worker scatters a viable seed first. The offer depends on who took this site. Before the change to [local worker competition](frontier-field-distance.md), Flint held Ford instead.

Send a worker to the east seed and teach the direct path at 2680. Check the field at 2910. The seed returns in 19 seconds. The first harvest that could see it is in 30 seconds, just as water rises. The worker panel flags the shortcut risk while there is still time to leave the gate. Choosing the ledge now, scattering at 2913 and taking the cache at 2930 plants the seed at 2940. This uses the visible renewal, flood cycle, worker and harvest interval. It does not predict rival orders.

At 2933 the worker has made one manual and three automatic deliveries. She waits at home with a seed available since 2929. The worker panel used to say she was still waiting for fresh food until the next harvest. It now reports a ready seed and warns that **Scatter seeds** can immediately send her down the learned shortcut.

| Order | Crossing and sponsor outcome |
| --- | --- |
| Leave her alone | She leaves at 2940, picks up in high water and loses the seed. |
| Scatter at 2933 | She leaves immediately and picks up before the rise. The flood still reaches the load. |
| Walk to the gold ledge at 2933, scatter at 2936, take the east cache at 2939 | She brings the seed over the ledge and plants at 2949. Teach again to use the turn on later runs. |
| Scatter at 2930 | Going straight still works three seconds earlier. She plants at 2940. |
| Teach the ledge at 2684 after one second at the turn on the first trip | Scattering at 2933 keeps the learned bend and she plants at 2946. |

With no seed by the deadline, two claims from Mallow reach seven guards at 3101. Ford falls. Each successful planting extends the truce to 89070. At 3101 the first profile still holds Ford with yield restored from one to two. The episode tests an early consequence of that truce. It does not establish a day of survival.

The first three branches were also played with separate local HTTP sessions, a copy of the live SQLite save at 2933 and a cold restart at 2944. Each profile saw the same owner at 3101. The second profile could not see the learned route. The re-taught worker had made 14 automatic deliveries by 3450, including the three before intervention. The clock was advanced for the test. The second profile observed the result and made no competing orders.

### Replaying the transfer over HTTP

Run `node tests/ford-lease.js` from a checkout with the [shared field competition rules](frontier-field-distance.md). Add `--day` for the full truce and its aftermath. The [experiment source](../tests/ford-lease.js) uses the actual [HTTP server](../server/index.js), [field orders](../server/field.js), [recovery and rival rules](../server/region.js) and [cooperative replay](../server/replay.js). The two local profiles use independent session cookies and order keys. The script binds to loopback, injects a clock at 1,000,000 plus the server second, and removes its temporary SQLite files at the end.

This world was chosen for a particular opportunity. In the seed 42 search Ford was unavailable as a transfer while a player needed one. Seed 2654435761 was the first alternate seed in a search for worlds with an active contest near Ford. This example cannot tell us how often a player will face the decision.

1. Use the two nursery sequences and initial sites above. Accept the live Ford offer with its current sponsor and tenure. Start straight at 2670 and teach at 2680. At 2933 the owner has 68 stock. Stop the server and make an identical database copy for each branch.
2. Either do nothing, set Scatter immediately, explicitly send the worker straight before setting Scatter, or walk via (712, 107) at 2933, set Scatter at 2936 and take the east seed at (712, 205) at 2939. In both ledge branches the seed is heading toward the turn at 2944. Shut down at 2944. Reopen at 2949 and let the second client read the region first.
3. Leave one successful crossing alone and teach the other at 2951. Compare both clients at 3101 and 3450. Each receives the same owner. The observer never receives the learned trail. Both server nurseries retain three brood and two guards. These checks cover the public nursery. The experiment never opens either private yard.
4. For the two successful crossings make no more orders. Start a new server over the branch’s database before each observation. Both clients reconnect at 6270, 24270, 45870, 67470, 89069, 89070, 89100, 89129, 89130, 89670 and 92670. All times are in simulated seconds. The program prints the actual owner, forage yield, pantry, worker deliveries and any visible incoming expeditions at each check.

| Since the transfer | Re-taught ledge | One successful turn |
| --- | --- | --- |
| 13 minutes | 71 stock, 14 automatic deliveries | 60 stock, 3 automatic deliveries |
| 1 hour | 80 stock, 23 automatic deliveries | 60 stock, 3 automatic deliveries |
| 18 hours | 80 stock, 23 automatic deliveries | 60 stock, 3 automatic deliveries |
| 24 hours | 80 stock, 10 guards | 80 stock, 10 guards |
| 25 hours | 80 stock, 10 guards | 80 stock, 10 guards |

Three automatic deliveries in each column predate the intervention. Re-teaching bought an earlier reserve. Both colonies eventually filled the pantry. At 89069 a raid from Juniper was already visible, due at 89129. The truce covered Mallow alone. At 89100 each garrison had twelve guards and the next harvest showed three food in and three consumed. The raid at 89129 left ten guards. Demand fell to two while income stayed at three. Lower feeding costs can help the poorer branch catch up. That observation alone cannot explain the whole interval between checks. At 92670 both copies still held Ford, with another raid due at 92729. The test found no long-run survival advantage from the extra deliveries in this world. It also found a stale message. The idle worker still reported waiting for germination at hour 25 even though the margin had recovered at 3000. The Ford panel now checks the current plot before showing that report.

The replay uses one deliberately selected world with a second observer and active AI. It cannot measure human return behavior, general competitive balance or server capacity. The advantage of holding 20 extra stock for several hours needs a separate test where the player spends that reserve.

### Returning after a loss

In the worker field the last report belongs to the current occupant. A takeover clears the work post. In the two failed planting branches, go to **Review the loss** in the nursery. The private seed record gives the gate, worker number, Sunrise flood and remaining truce. Use **Visit American River** to inspect the same Ford held by Mallow.

Scattering at 2933 wakes the automatic worker. An explicit straight walk at 2933 followed by Scatter takes the same seed and has the same loss. The first record identifies the taught trail. The second identifies a straight crossing. Neither claims to know the player’s intent. Letting the trail repeat without scattering does not create a failed planting record. The marker stays private after takeover. The local HTTP observer saw the ownership change, while a separate reducer check compared the owner, observer and Mallow’s view. The next viable planting replaces the old seed record.

The worker number comes from the carrier at pickup. In a second run, pay for a mixed daughter at 2790. The gate advances to generation one with either assignment. Leave the founder in place and the private record names Worker 1. Hand over the same path and it names Worker 2.

A replay initially put this loss at 2941. The identical crossing after a departure at 53 lost its seed at 60, while the departure at 2933 lost it a second late. Adding a fractional entry time to the older world clock turned a three-second interval into 3.000000000000092 seconds before rounding. The calculation now uses an integer rise relative to the current leg. Tests compare every departure phase over multiple cycles and include a 25-second return with an exact seven-second boundary.

### A daughter after the truce

Run `node tests/ford-lease.js --return` to branch the two successful crossings again at 89070, exactly 24 simulated hours after founding at Ford. Each branch uses a closed copy of the database. The ordinary 25-hour comparisons above continue untouched.

Each branch starts with a full pantry, ten guards, a siege with 14 seconds left and another raid visible from Willow bend, due in 59 seconds. In **Forage as a worker**, the colony that re-taught the ledge at 2951 can already **Raise a daughter**. The other Worker 1 has three old automatic deliveries. Steering her onto the ledge erased proof of the shortcut. Planting the seed secured the truce, but added no stock on the new route. The old worker report still said she was waiting for water.

For the one-off rescue, open **Forage as a worker** at Ford. **Teach trail** at +3. The report explains the remaining 11 seconds of siege. At +15 there are 12 guards and harvest balances demand. The worker panel suggests a visible scout destination and states its cost. Choose **Back to region**, select **Willow bend** and **Send a scout** at +20. Return to Ford and its worker. There is one pantry space. The next harvest at +30 takes three food and adds three, leaving room for the delivery. Worker 1 is carrying the seed at +37. Stop the server and reconnect at +43. She has stored one stock and unlocked rearing. Choose Sun at +50, spending eight stock and two guards before the next raid.

| Starting trail and orders, in seconds since return | Observed result |
| --- | --- |
| Re-taught yesterday, rear at +3 | Daughter matures at +75 |
| One-off turn, teach +3, scout +7 | Guard count falls to nine. Harvest refills the pantry before departure. |
| One-off turn, scout +17, teach +21 | The fourth automatic delivery adds zero. It does not qualify. |
| One-off turn, teach +3, scout +20, rear +50 | Daughter matures at +120 |
| Same teach and scout, also **Follow colony policy** at +5 | Guard duty keeps the worker home. |
| One-off turn, **Call nurses** +3, teach +10, rear +38 | Daughter matures at +105. Nurses cost 12 stock up front and suspend expansion, raids and Harvest. |

The raid creates a one-second boundary. Teach at +3 and send the scout at +44. The worker leaves at +45 and stores the load at +58. Send the scout at +45 instead, just after harvest. The raid at +59 beats the next possible launch at +60 and the reduced guard count lets the pantry refill. The scout suggestion disappears when a visible attack could beat her return. This window comes from the harvest, the current attack and her path over the ledge.

After the +0 delivery it is still possible to switch plans. Call nurses at +46. There are 11 seconds left until the next seed, then the raid delays departure until +135. Worker 1 earns the qualification on her fifth automatic delivery at +148.

All three daughters had the same Sun bias of 48. The experiment checked both clients through maturity and the local advice generated from actual server responses. These were HTTP orders with a controlled clock and a passive second client. The exercise leaves open whether people notice the block or value rearing more than keeping guards. A different raid, harvest balance or competing forager can change the result.

### A new neighbor at the crossing

Run `node tests/ford-lease.js --neighbors`. This time the second local client acts. Both clients start from the one-off rescue at 89070. Times below are seconds after that return. The clock, world and two accounts are the same as above. The evidence comes from private loopback orders, cold restarts and what each client receives. We have no observation of human play.

- Ford teaches at +3, sends the scout at +20 and raises a Sun daughter at +50. The assignment panel used to compare only the main crop on this trail. Now it also compares the learned ledge. In steady Dry, Worker 2 takes five seconds to reach the east seed against Worker 1’s six. In Wet, they tie. The player can retain Worker 1 at +54. Nobody at Ford can yet know what the other player will choose.
- The second player accepts Mallow’s offer of Moss at +60. Take the east seed at +63 and turn on scattering at +65 to plant at +73. The second player can see twelve guards at neighboring Laurel. Send a scout there at +140. A claim from Ford is still hidden at +150. At +152 the scout shows five guards due at +161. Send two claims from Moss at +155 and +159. The three waves leave Laurel with three of the second player’s guards at +170. The first attack helps the second player win. Neither player has signed an agreement.
- At +230 Ford calls nurses. The 12 stock plus another five for a reserve call create room for another seed. Laurel has yield 1 of 3 and a viable west seed nearby. Either take that seed directly or head above the ledge to (712, 56) at +234, then set **Scatter seeds** at +237. The long approach reaches that turn at +248. At +256 on a contested crossing, Laurel sees Ford’s worker heading for the ledge. Ford sees a worker above it. Neither gets the other’s private route, assignment or planting order.

| Ford assignment | Laurel’s choice | Result |
| --- | --- | --- |
| Keep Worker 1 | Leave the turn at +257 | Both reach the seed at +261. Rotating priority favors Laurel. She plants at +285. |
| Give Worker 2 the same trail | Leave at +257 | Worker 2 gets the seed at +260. Ford stores one stock. Laurel misses the planting. |
| Keep Worker 1 | Leave at +258 | Even Worker 1 reaches it first. |
| Give Worker 2 the trail | Leave at +250 or +256 | Laurel takes the seed. The +256 departure ties at pickup. |
| Give Worker 2 the trail | Take the west seed at +234 | Both gates succeed. Laurel’s yield rises to 2 at +270. |
| Give Worker 2 the trail | Lose at +261, use **Seed** at +280 | The worker report points out a viable west seed at her gate. Yield rises to 2 at +390. |

The missed eastern planting alone leaves Laurel at yield 1 until +1590. Getting the west seed after the loss brings that first layer forward 1,200 seconds. A second layer still needs work. Both clients see the same yield after a cold restart at +391. The one-second tie is a diagnostic boundary. A player has much more room to choose the near seed or leave the turn early. This test found no competitive reason to travel farther while both seeds are available.

### When a richer margin draws a raid

Run `node tests/ford-lease.js --yield`. It includes the active-neighbor branches above. Start with Worker 2 winning the eastern race. At Laurel retry west at +280 and **Teach trail** at +295. Times are still relative to 89070. The first seed sprouts at +390. Moss falls to Flint at +401, leaving Laurel as the second player’s only site.

The worker panel flags the choice at +390 while she waits for the west seed to return. At +410 the worker is homebound on her third automatic trip. The local view shows 11 home guards, 80 stock, Brook with 12 guards and Root bridge with 10. No visible attack is heading to Laurel. Her load is due in five seconds. Under [rival food and target rules](../server/region.js), restoring yield from two to three can make a site attractive to a rival that cannot afford to take low-yield ground. The cue uses visible neighbors with enough guards to dispatch. It cannot know which targets the rivals will choose.

The server stops at +410 with the same worker carrying the same seed in every copy. Choose **Stop scattering** now or let her plant. For the matched pair use **Recall** at +420 in both copies. At +509 each has twelve guards, 80 stock, yield two, three automatic deliveries and two stock earned. The deferred carrier added zero because the pantry was full.

| Choice | At the rain at +510 | Result |
| --- | --- | --- |
| Stop scattering | Yield stays at two. No attack visible at Laurel. | Holds Laurel through +1320. The next natural layer is due at +43590. |
| Let the seed sprout | Yield rises to three. Juniper launches a raid from Root bridge, due at +592. | Sable takes Laurel with two claims from Brook at +852. |
| Plant, call nurses at +800 | Same first raid | Ten guards at +840. Sable raids instead of claiming. Holds Laurel through +1320. |
| Plant, call nurses at +833 | Same first raid | Eight guards at +840. Sable’s two claims take Laurel at +852. |

At +780 the player sees a raid from Brook due at +792 and another from Root bridge due at +832. Use **Back to region**, then **Call nurses** at Laurel. The shift costs 12 stock, suspends expansion, raids and Harvest, and spends another five stock per pair called under siege with fewer than nine guards. It lasts up to eight hours with one start per world day. Neither the current guards nor the warning guarantees safety.

Leaving the west trail on instead of recalling after planting earned an extra stock but gave the same loss at +852. Calling nurses at +800 saved the site in both the recalled and standing versions. By +1320 each defended copy retained yield three and 70 stock after 18 calls, 102 stock spent in all before counting other income. Deferring left yield two and 80 stock without a call. The outcomes make a stronger crop a choice with a cost. They do not establish an advantage over a longer war or against a human rival.

### How much time can a neighbor buy?

Run `node tests/ford-lease.js --pact` to continue from the planting branch at +780. The donor at Ford cannot see the two raids on Laurel. Under **Shared trails**, Laurel offers access. At +782 the proposal is still pending and the raids remain hidden. Ford accepts at +788. Open Laurel from Ford. The **Supply** control can now compare the 11-second trip with the two visible arrivals. A team sent now would miss the raid at +792 by seven seconds and beat the one at +832 by 33. The pact does not reveal the other pantry or tell either player which orders will be made next.

A supply sent at +802 leaves five guards at Ford and costs five stock. It arrives at +813. Laurel has eight guards, so only four of the five fit. This changes the later attack from Brook. Laurel still has eight guards after the raid at +852. Without the team Laurel would have fallen before its player could call nurses at +860.

| Orders | What the two clients see |
| --- | --- |
| Supply at +802 | Laurel holds at +852, lost by +912 |
| Supply at +802 and +855 | Holds at +912, lost by +1320 |
| Supply at +802 and Laurel calls nurses at +860 | Both sites hold at +1320, after the pact expires at +1088 |
| Supply at +840 | Two claims are visible. Aid lands at +851. Laurel holds with one guard, lost by +912. |
| Supply at +841 or +842 | At +841 the team ties both claims. The earlier orders resolve first. Either departure loses Laurel at +852. |

The narrow +840 boundary tests arrival order. It gives a human little time to react. The earlier supply is a decision the donor could make with a visible raid still 30 seconds away. A single trip alone could buy time. The two players still had to agree and decide who would pay for the next defense.

### Choosing where to live after the seed sprouts

Run `node tests/ford-lease.js --yield --opening` or include the pact experiment with `node tests/ford-lease.js --pact --opening`. The times below still start at the end of the truce, world second 89070. Each branch starts with a closed copy of the planted or deferred database at +510. Both owners read their own views again after a restart at +650.

At +600, the planter sees two claims from Brook reaching Laurel at +612. Brook has two guards. The owner of Ford cannot see those guards and sees neither route unless there's a pact. Laurel has eight guards. Sending a claim now leaves three, too few to repel the first wave. If the player waits with Guard, the first repelled claim triggers a last-nest rally for 12 stock. The second leaves seven guards and a new siege. Acting immediately, waiting and trying a different landing all have real costs.

| Order from Laurel | At arrival | At +852 | At +960 | At +1320 |
|---|---|---|---|---|
| Defer planting at +410. Claim Brook at +614 | Laurel only | Laurel | Laurel | Laurel, 78 stock |
| Plant. Claim Brook at +601 | Brook only | Brook | Brook | Brook, 36 stock |
| Plant. Claim Brook at +614 | Both | Both | Brook | Brook, 52 stock |
| Plant. Claim Moss at +614 | Both | Neither | Neither | Neither, 80 stock |
| Plant. Claim Brook at +622 | Laurel only | Neither | Neither | Neither, 80 stock |
| Plant. Offer a pact at +570, accept at +580, claim Brook at +616, supply Laurel from Ford at +620 | Both | Both | Both | Brook, 68 stock |

At +614 the field lists Brook with two guards 12 seconds away and Moss under siege with three guards 11 seconds away. The next harvest is one second away. Both claims cost five stock, leaving two defenders behind. Moss looks promising because a siege stops growth. It falls to a third party shortly after capture. At +622 Brook already has four guards and the next harvest precedes the claim. The field cannot see future orders or a rival's pantry. These outcomes do not establish how often each tactic pays.

A separate manual probe on the same planted history sent a raid to Brook at +601, leaving exactly five guards. Staying home repelled both claims and left seven guards, 65 stock and one relief team at +612. Walking to the west seed at +601 returned at +611, adding one stock. Starting at +602 lost Laurel. A claim resolves before a worker arriving on the same second. The visible clocks agree at +611, but at this revision they do not explain which event wins.

Chromium at 1366 × 768 on the stepped test clock showed the planting choice and **Stop scattering** together at +410. Toggling off and on left time for the +415 unload. At +780 the two-raid warning sat beside the worker. **Back to region** and scrolling down reached **Call nurses** at +800. Laurel retained eight guards at +852 and ten at +1320. This checks controls and visibility only. It leaves human recognition, reaction time and lasting interest open.
