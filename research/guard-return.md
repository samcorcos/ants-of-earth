# Give the guard time to recover?

Follow the [Crossing opening](red-recheck.md) and keep Worker 02 on Peach 7. After Red returns, 02 takes two more hits. At 6:22.8 the second hit leaves her at **9% strength**. Her retreat alarm points to **Workers → Delegate relief**. Opening Workers pauses the local game. At 6:24 the panel estimates seven seconds of rest and warns that a carrier may go alone.

The guard reaches home at 6:27.87 and has 11% strength. Holding the trail sends her right back. A delegated guard stays at the entrance until she could survive one more lost fight, then resumes patrol at 6:34.3. Both recover at the normal rate. Before this change both went straight back and died at 6:36.2 unless the player intervened.

## Branches from 6:24

In each pickup branch, choose **Once** or Shift-click Peach 7 as Worker 01. Run to 7:00. All rows begin with ten deliveries. The last row switches the order as the sisters arrive home.

| Worker 01 goes to Peach 7 | Worker 02 order | Result for 01 | Sugar at home | Worker 02 |
| --- | --- | --- | --- | --- |
| No new order | Hold | Kept scouting | 12 | Lost at 6:36.2 |
| No new order | Delegate at 6:24 | Kept scouting | 12 | Alive |
| 6:31 | Delegate at 6:24 | Delivered | 15 | Alive |
| 6:32 | Delegate at 6:24 | Dropped sugar at 6:36.4 | 12 | Alive |
| 6:32 | Hold | Delivered | 15 | Lost at 6:58.4 |
| 6:32 | Hold, delegate at 6:50 | Delivered | 15 | Alive |

A nearby guard tips the encounter and can earn the usual escorted delivery bonus. Delaying the pickup by one second changes which worker Red reaches first. A permanently cautious order cannot protect every trip. Live entrance alarms still take priority. Taking direct control or changing duty ends the assigned guard’s automatic response.

Run `node --test tests/guard-return.test.js`. The test starts a new campaign and saves after the injury. It checks Workers, Inspect and Wood ant patrol text, resumes during recovery and uses ordinary orders for the six outcomes. It does not establish whether a new player will notice the warning. The injury threshold is a game rule. [Wood ant site fidelity](wood.md) supplies no evidence for timed medical leave in natural colonies.
