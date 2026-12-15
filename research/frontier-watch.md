# A fig or a tenth guard?

Two automated Chromium profiles settled Dry creek and Fallen peach on seed 42. The test started each profile with a simulated summer victory, played the nursery through desktop controls and stepped the server clock. Dry creek switched from Harvest to Guard at second 15 and taught the fig route at 19. Before the change, the worker waited in the nest while the rival left at 40 and picked the fig at 48.

Choosing **Wait beside the crop** sent the worker back out at 19. The server saved her waiting at the fig at 27. Four replays used the same SQLite checkpoint and browser identities.

| Fallen peach's move | Dry creek's order | Observed result |
| --- | --- | --- |
| Go for the fig at 40 | Wait beside the crop | Dry creek delivered eight stock across two trips. Fallen peach brought back none. |
| Send two claims at 45 | Wait beside the crop | Fallen peach took Dry creek at 56 with one guard. |
| Send two claims at 45 | Wait and follow Guard | Dry creek held at 56 with zero guards. |
| Raid at 31, then go for the fig at 40 | Wait and follow Guard | The raid drew the worker home. Each nest delivered four stock. |

Run `python3 tests/frontier-wait.py` after building. The four branches passed in an isolated build. An inspection of the rival view caught a stale landing prompt on rejoin, which the replay now checks. All 146 tests passed with `node --test --test-concurrency=1 tests/server*.test.js tests/shared-field.test.js`, including the frontier v3 migration, two waiting workers and an ordinary district after a restart. These are scripted results. Human recognition of the opening and long-term balance remain untested.
