# Delegating a nursery under load

A new player who already chose to delegate had to receive seven separate
acknowledgements before seeing a landing. Two simultaneous newcomers could
generate fourteen writes just for the nursery and charter. A single checked
plan uses one order per newcomer. Players choosing their own actions or
resuming a partial nursery keep their individual turns.

The command carries six actions, the species and an order key. On a copy
of the player's nursery it checks sugar, spends actions and resolves Red
on turns three and six. It refuses a bad turn, failed defense, invalid
charter or a nursery that has already started before changing anything.
One receipt covers the six turns and charter. There is no landing in that
transaction. Every species produced byte-identical world JSON to playing
the corresponding seven orders at one tick. Previously, long gaps between
acknowledgements could cross a harvest and change subsequent timing.

A local HTTP test drops a real response after commit. Retrying the original
payload after restart recovers the charter without spending again. A second
player's pending key from the old process fails, and a competing manual
choice prevents the lesson from taking over a partially played nursery.
The batch test interleaves two successful plans, a duplicate, a conflicting
turn and a failed sixth step. It requires two receipts and one world write.

## Overload trial

Run on Node 24 with private synthetic SQLite files. Reuse the
[local worker budgets](frontier-local.md). To match the measured order
in one Node process run

```sh
node --input-type=module - <<'JS'
let n=0
for(const plan of ['serial','lesson','lesson','serial']){
  process.argv.splice(2,Infinity,'2','2','0','12','burst',plan)
  await import('./tests/load-local.js?trial='+(++n))
}
JS
```

Two residents and two entrants share the seed 42 server for twelve scheduled
seconds per run. Both entrants wait 160 ms after every response. At join
they submit the same trail charter and actions as fast as acknowledgements
allow. Each plans to found at 2.1 s. The field turns and reads have
identical deadlines. The optional mode changes only the nursery sequence.
The default manual test keeps its original 300 ms spacing.

| Plan | Requests | Missed | Charter ms | Founded ms | Worker ms | Read p99 ms | Replies/s | Usable inputs/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Serial | 58 | 38 | 7511 | 8123 | 7106 | 7107 | 2.8 | 0.3 |
| Lesson | 46 | 20 | 1775 | 3140 | 1756 | 2746 | 3.4 | 0.2 |
| Lesson | 46 | 19 | 2176 | 3153 | 2364 | 2461 | 3.2 | 0.2 |
| Serial | 58 | 56 | 15884 | 16574 | 14175 | 14436 | 0.7 | 0.0 |

Charter and founding times run from scheduled entry through the artificial
wait. For these small samples, p95 and p99 equal the maximum over two
entrants or twelve worker inputs. Misses cover all scheduled operations.
Rates cover the fixed 9.6 seconds after planned entry and landing. A worker
input counts as usable within 750 ms.

All 208 requests completed. All 228 checked views including setup and
recovery matched replay. No ownership changed relative to punctual play.
Both serial runs had five guards and nine stock of aggregate absolute
drift from the ideal schedule and one changed worker. The first lesson
run matched ideal outcomes and the second had one guard of drift and one
changed worker.

All four runs failed the local worker budgets. The host load average at
start ranged from 17.4 to 20.57. Timings include machine contention and
a shared driver event loop. The lesson consistently removed twelve
requests and finished qualification sooner. It did not reliably improve
the number of useful worker inputs. This is an overload example, with
no estimate of public capacity.
