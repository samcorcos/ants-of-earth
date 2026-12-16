# Reopening a busy local region

The [first-read trial](frontier-first-read.md) found cold returns over the old 30-second connection limit even after CPU improvements. Repeating a join while it is pending risks creating two colonies. The updated local server lets one request stay open, yields during replay and can save partial work if interrupted.

## Player and operator recovery

Leave the shared world open while **Catching up** advances. The percentage measures simulated time in the current replay. It cannot predict seconds remaining. Players who arrived later still have to wait for their own orders to be checked. An opening without progress still has a 30-second limit. Once progress arrives, each increase allows up to 30 seconds more, with a total limit of three minutes. Regular updates start with an eight-second limit. Closing a pending opening cancels it in the browser. A connection lost after SQLite commits and before a brand-new browser receives its cookie can still strand a profile.

If the local process stops, restart the same server with the same database and port. Keep the original browser profile and choose **Retry connection** on a failed opening. An already connected page will try to reconnect. A command signed by a previous process may expire. Review the refreshed world before sending another order. Existing accepted receipts still deduplicate retries.

Run a single operator on loopback. Another process may invalidate replay progress or hold the database lock. The server waits up to 250 ms on SQLite lock contention and can return an error. Stop the competing process before retrying. For backup or restore use the regular SQLite backup procedure with the server stopped for restoration. The server's backup operation during replay copies the last committed state. Never use a checkpoint as a backup.

The optional `region.db.recovering` next to the database contains private world state, including worker routes. Treat it and any leftover temporary files with the same care as the database. They contain no session table, order receipts, cookies or pending command queue. Use a trusted private directory. The checksum detects accidental corruption and does not authenticate local writers. After stopping all operators, it is safe to discard these files, including any left over after a crash, restore, clock correction or update. Losing them only costs replay time. Missing checkpoint writes are logged. The database and world formats are unchanged.

## Authority and scheduling

For at least ten minutes of outstanding simulation the operator takes a private pre-order snapshot, releases SQLite's write transaction and runs up to 120 simulation seconds per event-loop turn. The first batch keeps its original time. Later batches use their own server clock. A correction backwards or an external commit can force a new draft. The existing one-day limit per gap still applies. No time is skipped within that limit.

A random 128-bit request identifier in a header allows a separate progress read while its request is pending. Only a percentage or a null value is exposed. No snapshot, player details, order outcome or cookie is returned by the progress route. Normal replies wait for commit. The server skips an unknown join when it sees that the socket is gone before executing the batch. Previously authenticated orders retain their receipt behavior.

Every three simulated hours, if more work remains, the operator writes a private temporary file, flushes it and renames it over the previous checkpoint. It accepts a checkpoint only for the same serialized starting world, stamp, server sources and V8 version, and only within the time being replayed. File loss or damage falls back to simulation. There is no promise of directory durability after power loss. A completed replay rechecks the SQLite revision in a write transaction before executing the original requests. All-rejected batches leave the durable clock untouched.

## Reproduction

Run on Node 24 with local synthetic profiles. Use a trusted copy of the server directory immediately before cooperative replay for the paired comparison. Building and browser setup are described in the repository.

```sh
node --test --test-concurrency=1 tests/server-cooperative.test.js tests/load-replay.test.js tests/server-batch.test.js
node tests/load-resume.js /path/to/prior/server 256 24 1 42 carriers first
npm run build
python3 tests/frontier-replay.py
python3 tests/frontier-grace.py
```

The process tests hold a write lock through a commit attempt, run a separate operator against the same private database, kill a replay at hour three and compare resumed worlds with uninterrupted simulation. They also cover clock corrections, damaged files, canceled arrivals, backup during replay, stale keys and concurrent retries. The initial test asked for progress before its first request reached the server and got the expected 404 for an unknown ticket. It now waits on the operator's clock read before checking the pending request.

### Full day, one authenticated read

One baseline-first pair on Node 24.22.3, one affinity core on a contended host, shared test process. Seed 42 had 256 synthetic human profiles plus 32 AI, 312 sites, 96 trained workers on trips, 64 active carriers and 64 repeat settings. Both began from the same SQLite backup, reached tick 86,425 and returned the same home view with only the signed order key excluded.

| Server | Wall seconds | CPU seconds |
| --- | ---: | ---: |
| Prior first-read optimization | 50.742 | 18.745 |
| Cooperative replay and checkpoints | 53.330 | 19.645 |

Saved world SHA-256 was `bbb3a0271ce2b4670daecb3e0fc5549b0117cf5382ebc71a2e05017bca7ac9a3`. Home view SHA-256 was `dd88dbb845aca216ff453811314984316e45ef1d4513218ad78be4431be94d57`. Process peak RSS reached 159 MiB across both trials. This pair showed extra work and still exceeded 30 seconds. The goal here is to keep clients informed, let the operator take a trustworthy backup and avoid repeating an entire interrupted simulation. This single comparison establishes neither a speedup nor a public capacity guarantee.

### Operator and browser checks

All 20 focused Node checks passed. At the three-hour checkpoint of a four-hour gap the test process received SIGKILL with a new join pending. Its database still matched the exact pre-join world. After restart only the remaining hour ran. The resulting world matched uninterrupted simulation with one original session and no receipt. When another process instead committed a forage during replay, the pending guard order received a stale-key conflict. A new poll reflected the forage alone. Holding a SQLite write reservation through final commit produced an availability error with no saved changes. Retrying after release spent the guard order exactly once.

The Chromium exercise slows the synthetic clock reads on purpose. These times measure tolerance for delay. One opening lasted 50.9 seconds with 23 increasing progress responses. In a second run the browser held the initial POST until its first progress read returned 404. Retrying only the read kept a single join alive for 49.4 seconds with 24 successful progress readings from 3% to 98%. The same open page lost the server, reconnected and queued a guard order during the next slow poll. Its old key received 409. Reviewing the state and posting again gave the player a second guard exactly once.

Finally the test killed the new operator after its next three-hour checkpoint. The browser offered a manual retry. One retry after restart reached tick 39,600 with the same profile, exactly two accepted receipts, both guards and no remaining checkpoint.
