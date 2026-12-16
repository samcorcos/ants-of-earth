# Who founded Rose Garden?

A paid change of queen at Willow Creek can alter the size and climate costs of the family at Rose Garden. The earlier display skipped the replacement and showed “parent estimate unavailable” even when Willow still had the record. The family tree now uses each branch’s recorded landing, the parent settlement’s own identity and its dated succession log. If those records are missing or ambiguous, the forecast stays unavailable.

## Try the decision

1. In a campaign with Turning points unlocked, open **The last two sisters**, immediately visit Willow Creek and let Rose Garden fall. This takes about 207 game seconds. Keep playing after the rescue result.
2. From the Atlas, grant Sierra Grove independence. At Willow Creek, open Lineage and choose the Sierra Grove male. Willow pays six sugar and two protein. Sierra pays one protein.
3. Choose Rose Garden, compare the Valley foragers forecast and delegate founding for another ten sugar and two protein. Visit Rose when the queen lands.
4. In Lineage, expand **Family record**. The Sierra son carries 1011. The replacement at Willow mated with him in model generation 3. The generation 4 queen at Rose inherited 1100 / 1011. Her first adult received 1110 / 1100.
5. Under **Compare branches**, open the active Rose Garden and inspect Worker 01 from the founding record. Compare her climate cost with the original estimate. Rewind and repeat with Canopy walkers instead of the Sierra male.

## Matched agent playthrough

The same flight and ground produced these individual draws. The first worker followed the same savory scent to Moth in each command replay. Every pickup was at 5.33 seconds after landing.

| Choice at Willow | Expected climate upkeep | Sampled | Worker 01 | First Moth stored |
| --- | --- | --- | --- | --- |
| Keep queen | −2% | −3% | Ordinary | 19.17 s |
| Valley foragers daughter | −2% | −2% | Ordinary | 19.17 s |
| Same daughter with Sierra male | −4% | −5% | Ordinary | 19.17 s |
| Canopy walkers daughter | −4% | −5% | Small | 21.83 s |

The two −5% outcomes led to different work. The small worker needed less sugar and carried at 78% speed. Comparing the Sierra invitation to the Valley daughter alone shows a change in climate and ancestry with no speed gain for this adult.

## Reproduce

Turning points discard their saves. The command replay starts from the bundled campaign behind the story, advances 208 seconds at Willow and writes the earned choice as a regular campaign save. The browser test starts at that saved decision, elects and flies through the UI, then saves and reloads after landing. It checks the Sierra, unaltered and Canopy branches at 1366 × 768 and Sierra again with touch at 390 × 844. Screenshots go in the chosen temporary directory.

```sh
proof=$(mktemp -d)
node tests/queen-parentage.js "$proof"
node --test tests/queen-parentage.test.js tests/ancestry.test.js tests/founder-link.test.js
node build.js
python3 tests/queen-parentage.py "$proof"
```
