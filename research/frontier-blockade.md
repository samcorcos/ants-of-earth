# The second relief at Rose gate

On seed 42, Mill pond and Rose gate begin with two newly qualified players and the resident AI. The original simulation let a worker use Root while a rival scout was watching the entrance. The first relief brought five guards. At 116 seconds, two remained. There was no reason for the defender to change that route after seeing a scout.

With scouts able to block the exposed route, send a scout from Mill pond at second 60 followed by two claims. They arrive in that order at 71. Rose gate falls from twelve guards to two. Neither side can change what already arrived. Send a third claim at 105 and, if Rose gate still holds, a fourth at 150. Each crossing takes eleven seconds.

| Response at Rose gate | Guards at 71 after response | After the third claim | Automatic delivery at 150 | After the fourth claim |
| --- | ---: | --- | --- | --- |
| Keep Root under watch | 2 | Lost | — | — |
| Clear the scout | 6 | 1 guard | +5 via Root | Holds with 17 stock |
| Replace Root with Moss | 5 | 0 guards | +3 via Moss | Lost |
| Teach Moss, then prepare Root at 116 | 5 | 0 guards | +5 via Root | Holds with 21 stock |

**Why the timing works.** At second 71, the defender has 24 stock. Clearing costs a guard and one stock before spending six more for five guards. The covered detour costs three stock for three guards. Neither trip can repeat before 146, the same second the hostile scout leaves. At 116 the defender can see that Moss won't cover the next claim. Re-teaching Root changes the next shipment without erasing the cooldown. The next harvest is at 150. At 161, five defenders are enough to repel the claim and trigger a mature last-nest rally. Both successful branches spend twelve more stock on it. Guard, food and policy all matter to this result.

**Reproduction.** Run `node --test --test-concurrency=1 tests/server-blockade.test.js tests/server-scouts.test.js`. The tests compare the branches, a no-scout control and a pact that opens the crossing. The solo save never supplies stock. All enemy views exclude the mapped detour. The direct command tests use ordinary game rules, except for explicit low-guard and low-stock boundary checks.

The browser scenario uses two isolated Chromium profiles, synthetic solo summer victories, the private worker crossing for each player, a fixed seed and a stepped server clock. Run `python3 tests/frontier-blockade.py --screenshots /tmp/blockade` after building. The driver forks a local SQLite checkpoint at second 71. It compares staying offline with walking both routes, checking the defender's saved nursery and the final route on rejoin. It exercises existing control inputs and session cookies. The timing, scouting visibility and instant delivery of paid relief are game abstractions. These scripted timings do not establish how readily a human notices the switch.

Both browser forks passed on replay. The offline player lost Rose gate and rallied from the saved nursery after reconnecting. After teaching Moss and then Root, the same player retained Rose gate with 21 stock and two deliveries recorded across the restart.

### Rejoin and recording

For a short recording install FFmpeg with libx264, then run `python3 tests/frontier-blockade.py --evidence /tmp/blockade` after building. Only synthetic game data is used. Keep the generated files outside the repository.

- `blockade.mp4` joins five Chromium clips. Root closes, Rose gate falls in the unattended branch, the defender walks Moss in the restored branch, prepares Root and returns after a restart. These are actual commands with the server clock held at each decision. Setup, server restarts and pauses between decisions are omitted. Capture cadence varies with host load.
- `trace.json` records 35 requests in the observed run, including joins, with a whitelist of game inputs. Seven extracts from the running SQLite world preserve Rose gate’s owner, guard and trail, plus each human profile’s nursery, stock and qualification. No session hashes, cookies, order keys or receipts are exported.
- The five screenshots show the initial blockade, lost stronghold, first delivery, switch and surviving trail. Both clients reconnect to the final server. The defender sees both relief trips and Pebbles → Root. The attacker sees the surviving owner without learning the route.
