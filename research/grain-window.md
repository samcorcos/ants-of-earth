# A morning flight or an evening reserve

Try a Red harvester campaign. Compare Sun runners with Canopy walkers before a flight to Rose Garden. The Sun family can keep storing grain as the pavement heats up. It costs more to feed in this garden, and the same workers wait longer to resume gathering in the evening. Open Workers before committing a Carrier to a distant patch. She must **finish unloading** during her own gathering hours. A late load still feeds the colony. Wet patches at Lake Natoma never yield the extra seed.

A younger queen changes the schedule of later eggs. Earlier workers, developing brood and migrants retain the schedule of the family that produced them. In a mixed nest, try **Lineage → Pace departures**. An idle sister at the entrance can yield the first trip to a worker more likely to return in time. She estimates a simple round trip to a known patch. Delays and detours can spoil the forecast. A low pantry releases everyone. Assigning a direct trip still works.

## What the experiment found

Use an established Red harvester colony on seed 42. Follow the same queen to the same site with each of the three available climate choices, leaving the default sire arrangement alone. Visit Rose Garden at landing. Run undisturbed until its clock reaches 270 seconds or 610 seconds. Replay each checkpoint twice. Ship six sugar to Oak Hollow and either mill now or leave the reserve alone. Set Weather reserve and send the colony to Plum 9. After 80 seconds try a three-seed damp shelf.

| Nest age | Family | Loads after milling | Fresh seeds after milling | Sugar before shelf, mill / keep | Shelf available, mill / keep |
|---|---|---:|---:|---:|---|
| 270 s | Sun | 6 | 6 | 15 / 11 | Yes / Yes |
| 270 s | Canopy | 6 | 0 | 17 / 11 | No / Yes |
| 270 s | Valley | 6 | 3 | 16 / 11 | Yes / Yes |
| 610 s | Sun | 8 | 0 | 22 / 18 | No / Yes |
| 610 s | Canopy | 6 | 6 | 20 / 15 | Yes / Yes |
| 610 s | Valley | 6 | 2 | 19 / 14 | No / Yes |

Both times came from independent forks. The morning shipment never debited the evening trial. The table counts all deliveries during each interval, including workers already carrying other food. Sun began its evening trial with one seed still in reserve after milling. The other five trials began at zero. All six keep trials began with six or seven seeds. **Saving grain protected every shelf, at the cost of four to six sugar.** Even the evening Sun family that brought in more loads could not replace those spent seeds in time.

This comparison plays out a decision from a flight through to a descendant's stores. The families also differed in upkeep and their preceding histories. A separate paired test starts a single worker with the same peach command in the morning and evening. She deposits the same food in both cases. Which family gains a seed reverses. Another test moves a worker into a colony on the opposite schedule and measures who leads from the same gate. None of these trials proves long-term balance or that people will enjoy timing trips.

```sh
mkdir -p /tmp/harvester-family
node --test tests/grain-window.test.js
node tests/grain-window-run.js /tmp/harvester-family
npm run build
python3 tests/grain-window.py /tmp/harvester-family --screenshots /tmp/harvester-family/screens
```

The desktop Chromium replay inspected the two forecasts before founding and launched the Sun flight. From the earned morning Sun and evening Canopy checkpoints it checked the worker countdown, issued the supply and milling orders, focused the plum, gathered three fresh seeds, opened a shelf and reloaded. It stopped once the shelf opened. The fixed 80-second measurements above come from the headless trials.

## What is known about these ants

The game uses *Pogonomyrmex barbatus*. Work on red harvester foragers connects encounters near the nest to departures and the cost of foraging in dry air. See [the contact study and its limitations](harvester.md) and [Das and Gordon’s task allocation archive](https://github.com/dasbillu/02_bead_data/tree/830c94c3781f1c723a5ebe35353866da692bdc3f), which identifies its analysis as work in preparation. The publisher returned HTTP 403 on a separate attempt to check the [colony humidity paper](https://doi.org/10.1371/journal.pone.0063363).

[O’Fallon and Pinter-Wollman's analysis](https://github.com/seanofallon/VeromessorOfSedgwick-ContextDependentForaging/blob/cbd6e68f6fc9adabda14b0bacdde9ca6bd0e56d4/stats-figs_github.R#L131-L138) concerns a different harvester genus, *Veromessor*. It tests how morning versus evening interacts with air temperature, relative humidity and irradiance when estimating foraging flow, accounting for colony identity. The two observation files contain 160 morning and 136 evening rows in 2023, and 111 morning and 124 evening rows in 2024. Multiple observations can come from the same colony. These files support examining the time and weather together. They do not establish inherited gathering hours in *P. barbatus*.

The game's 960-second day, single inherited climate score, threshold, symmetrical trade and seed bonus at unloading are design choices. Moving the gathering period by 90 seconds times the worker's climate score, rounded to whole seconds, preserves total daily time. In this example actual shifts were +49, −41 and +4 seconds. Heat still affects movement and reserves on the original clock. An exact countdown, a sister's ability to anticipate the return and the paid second seed for trained Carriers are also invented rules. Temperature alone cannot measure dehydration, and an animal's responses can change during her life. This is a source review by an AI agent. A practicing myrmecologist has yet to review the model.

## A queen’s forecast can be wrong about today’s workers

Two controlled challenges in `tests/adaptation.test.js` exposed a false success outside the seed campaign as well. First, a branch could qualify while its only locally selected daughter was traveling to another nest. Second, Pantry Lane could qualify as a dry branch after projecting a dry family even though six workers from the old wet family made its climate bill higher than the baseline. Both cases passed the mission before the fix.

The mission now asks for lower upkeep among the residents **and** for future eggs. It adds each worker’s climate cost, including migrants and earlier families. Averaging the climate scores first would hide the penalty paid by specialists. One branch must still have a daughter of its locally selected generation. A later sister qualifies if the first one leaves. A history of success stays recorded once earned. Run `node --test tests/adaptation.test.js tests/mission-tree.test.js` to check the distinction. Body size costs remain separate.

The earned Red harvester campaign on seed 42 raised wet and dry branches at 1,129 simulated seconds after the established start. The ordinary and alternate endings completed at 1,923 and 1,976 seconds. These figures came from the initial timing integration, before the stricter resident check. The alternate ending was also played through desktop Chromium from an earned seven-nest save. At first the old replay assumed Rose Garden was active after a reload. Oak Hollow was active, so both mission controls offered Visit and the replay waited for a missing Orders button. The revised replay travels to the selected store first. Navigation and click also exceeded the previous eight-second timeout under load. The replay checked that the two stores each lost four seeds only once, and that Rose Garden and Pantry Lane both earned four fresh seeds after the reload.

## A road with plenty left can still fail

The pavement campaign exposed a separate counterexample during the same regression pass. On seed 42, the previous strategy took the two richest non-heavy patches with at least three loads. It chose Peach 13 and Cricket 12 in Pantry Lane, about 1,273 and 1,242 map units from the entrance. Both were delivered. A sister who picked up after the first delivery failed to get that second load home by the 120-second cutoff. Only Rose Garden met the goal. On the earlier state the second-richest patch was Plum 9 at about 850 units, and a follower there just made it.

I saved the full worlds before the first order at 1,831 seconds on `4bdaa37` and on the working integration. I replayed both worlds on both versions. The same three named workers at each site were ordered to repeat on the first, second and first routes, respectively. Each trial kept the two charges for trail crews, both marked patches and the requirement that a different worker pick up and return after a leader.

| Starting world | Engine | Largest stocks first | Stock up to 8, then shortest distance | Shortest first |
|---|---|---|---|---|
| 4bdaa37 | Both | 2 nests | 2 nests | 2 nests |
| Integrated | Both | 1 nest | 2 nests | 2 nests |

The trial controller now favors shorter trails once the stock reaches eight. It marked Cricket 5 and Plum 9 at both nests. In the integrated state, Rose Garden workers 3 and 5 and Pantry Lane workers 2 and 4 shared Cricket 5. The changed ranking only affects the test player. A human can make the same choice in Orders.

Run `node tests/campaign-run.js trail --alternate --seed 42`. For a direct comparison, change the sort in the roads branch of the controller to `b.amount-a.amount` or to `distance(a)-distance(b)` and replay. These one-seed results separate the effect of the earlier campaign state from the final two minutes. They cannot establish an optimal policy or the cause of every difference in earlier consumption.
