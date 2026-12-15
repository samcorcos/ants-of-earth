# Who can live on the same fruit?

## Try it in a campaign

Invite one sister from a neighboring branch. Give her General or Carrier duties and focus workers on a fruit. Once a local worker and the migrant each bring fruit back from the same fall, open **Orders → Shared harvest** or inspect either worker. Follow them, compare costs or give the next nursery space to another worker of the immigrant family. Leaving the space alone allows the queen to lay as usual.

The comparison uses each worker’s last fruit patch, within four minutes. A return starts when she picks fruit and ends when she finishes unloading. It includes any delay returning to the nest. The sugar count sums consecutive deliveries from that fruit. Relay porters cannot claim a full return. The number includes fruit packed for a pledge. Every delivery still enters the original pantry and pledge logic once.

The invitation gives one worker priority over an egg for up to five minutes. An eligible General or Carrier must be free, healthy, on Auto, from the observed family and available through ordinary migration. The source pays one sugar and keeps at least two workers and two sugar. Other duties, a changed owner or queen succession can make the family unavailable. Reservations can be released until departure. Each worker keeps her own history, body size and climate preference after moving.

## Controlled comparison

The model charges all workers, even while resting. Climate preference changes upkeep. Body size can change both upkeep and carrying speed. Equal delivery times alone tell us little about sustaining a workforce. A colony in a variable climate also faces weather, route choice and different food supplies.

A controlled test takes the measured Willow Creek and Mojave Wash preferences from a seven-nest seed 73 campaign, then holds route, worker size, behavior and supply constant. Each nest starts with three sugar, one manually directed carrier and two nurses. Six loads from the same distant peach, no new brood, weather, predators or replacement fruit. The same yard geometry in seed 42 produced arrivals at seconds 54, 110, 166, 221, 278 and 337 in all four treatments.

| Ground | Family | Climate cost | Seconds empty in 510 s | Deaths |
| --- | --- | ---: | ---: | ---: |
| Willow Creek | Creek parent | −6% | 111 | 0 |
| Willow Creek | Mojave daughter | +14% | 259 | 1 |
| Mojave Wash | Creek parent | +13% | 255 | 1 |
| Mojave Wash | Mojave daughter | −12% | 84 | 0 |

The same route test on seed 73 also reversed. The two less efficient families lost a worker at 498 seconds. The game models the energetic consequences of a habitat mismatch with simplified numbers. These outcomes do not establish real ant energetics, reproductive fitness or speciation.

## Earned comparison

In the existing seed 73 pledge network, Willow Creek opened a chamber and received a Mojave worker. After focusing the carriers, local #5 and immigrant #8 each returned two sugar from Plum #4. Both took 20.03 seconds. Their estimated five-minute needs on Creek ground were 3.8 and 4.6 sugar respectively. Sending another relative meant a climate cost here and a faster increase in staffing, with one less worker back at Mojave.

On a second dig, the invitation sent Mojave #3 along the ordinary 40-second route and she became Creek #9. After 180 seconds the invitation branch held two immigrants and the control held one. Both had four sugar at Creek. This live run demonstrates a staffing decision. The survival reversal comes from the separate controlled trial.

## Reproduce

Run the first test independently. For the browser trial use a seven-nest pledge save from the [empire run](empire.md). A newly generated campaign can differ as its policies evolve.

```sh
node --test tests/harvest.test.js
node tests/harvest-run.js /tmp/empire-results/73-pledge.json /tmp/harvest.json
npm run build
python3 tests/harvest.py /tmp/harvest.json --screenshots /tmp/harvest-shots
```
