# The fifth guard at Ford

A daughter on an inherited trail can be the fifth guard needed at the gate. The World card and the field both track the nearest visible hostile expedition. If it is a claim, the owner has four guards and the absent worker could provide the fifth, the message names **Home** or **Recall** before pickup. A recall still needs time to walk. On a committed final leg the message compares gate and claim times. Claims settle before returning workers on the same tick. A future reinforcement or a change in ownership can still change the result.

At Ford there is also a forecast while the decision is open. It requires the actual direct approach to the ledge, a seed ready by pickup and no temporary ration. It uses the current worker and the two remaining loaded legs. Another colony could take the seed. A different turn can change the return time.

## One second at the gate

Start with [the shared ledge flight](frontier-landmarks.md) on seed 42. A second trail colony founds at Heron after Ford's first delivery. Both spend 8 stock. Ford teaches at 13 s and rears at 120 s. At 210 s the successor's card shows high water and six seconds to the seed. Ford pays 8 stock and two guards to rear another daughter, then sends five guards and five stock toward Laurel. Five remain at Ford.

The departing worker leaves four. Heron's player can see the missing guard and the outward leg. Ford can see the incoming claim and the home count. Only Ford knows its taught route and pending daughter. At 213 s the worker reaches the gold ledge. At that moment **Home** can still call her back empty. Choosing the seed commits her to the loaded return after pickup. Laurel becomes Ford's second nest at 221 s.

| Ford at 210 and 213 s | Claim sent | Claim due | Guard result by 224 s |
| --- | ---: | ---: | --- |
| Stay home | 211 | 223 | Five repel. Ford and daughter retained |
| Lead to ledge, call Home | 211 | 223 | Five repel. Ford and daughter retained |
| Lead to ledge, take east seed | 211 | 223 | Four lose. The returning worker ties and is removed with her family |
| Lead to ledge, take east seed | 212 | 224 | Five repel. She returns at 223 with one stock |

In the three successful defenses the gate has zero guards immediately afterward. A second wave could still change the outcome. The choices depend on a simulated one-second server clock. This is a reproducible interaction under controlled timing. A timed human decision with ordinary connection delays remains unverified.

## Reproduction

Run the following after building with a supported version of Node. The browser driver uses real local orders to prepare the two colonies, then opens the World card and operates the worker controls in Chromium. It uses two synthetic profiles, a temporary server and no external map service.

```sh
node --test tests/frontier-guard.test.js
folder=$(mktemp -d)
node tests/landmark-yard.js "$folder/solo.json"
ANTS_TEST_SUMMER="$folder/solo.json" python3 tests/frontier-guard.py "$folder/shots"
```

## What survives a loss

With the claim arriving at 223 s and four guards present, the former owner's private record names Field worker 2 and explains that the claim settled first. Sending the expedition across the district boundary instead of to Laurel leaves Ford the last nest at contact. The same explanation survives under the defeat record in that case. Move Heron's departure to 210 s and the takeover arrives at 222 s, a second before the worker. No tie is recorded. Reload checks cover both owners and the public log. This reuses the existing loss and defeat slots. A later event of the same kind can replace them.
