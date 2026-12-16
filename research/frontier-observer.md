# Does a quiet return hold up a worker?

Run `node tests/load-observer.js 720 2` on Node 24.22.3. The first argument
sets elapsed seconds, the second repeats all four cases in alternating order.
Use an interval where the active colony still has its gate. All data, server
sockets and files are temporary and private. This is a control for the local
capacity experiment. It measures one authenticated home read like a solo
background visit, without starting a browser.

Two synthetic players earn gates 9 and 4 on seed 42. Both read at the start.
The server clock jumps 720 seconds and freezes. In the current-world arm only
the active player reads before measurement, so the server is up to date
while the observer has still been away the full interval. In the overdue arm
neither reads early. A driver on a separate event loop optionally issues the
observer read and in all cases schedules the same active worker move toward
the real first crop 25 ms after the start. Driver and server share one core.
The four worlds start from identical persisted JSON, with fresh SQLite files
and synthetic sessions. The first order key from the initial read is used.

## Matched local trials

The grid gives pair 1 / pair 2 in ms, on the admission + distance + rebuild
stack before AI target reuse. Worker time starts at actual send, ends at
client parse. CPU covers measured traffic on the server thread, excluding
setup and any prepayment of the world advance.

| World | Observer | Worker | Observer read | CPU | Worker entered during read |
| --- | --- | --- | --- | --- | --- |
| current | absent | 29.8 / 253.2 | — | 13.5 / 10.4 | — |
| current | present | 1055.5 / 326.6 | 17.6 / 208.2 | 75.4 / 43.3 | no / no |
| overdue | absent | 5051.7 / 658.7 | — | 190.1 / 98.2 | — |
| overdue | present | 5325.0 / 5155.2 | 4942.4 / 4612.8 | 157.4 / 274.4 | yes / yes |

All eight final worlds matched direct settlement and one move (SHA-256
prefix `5738638c5a0dd460`). Every worker response and each returning
observer's earlier private view matched replay after removing the session
order key. Exactly one receipt remained per file.

A late observer shared the wait for an overdue world with the active worker.
The worker also paid for settlement when alone. The observer's own absence
did not trigger another 720-second advance on an already current world.
Neither current-world trial actually overlapped in the handler, so these
results leave short simultaneous contention open. They do not establish a
fixed cost per returning client. Driver slip ranged from 0.6 to 261.4 ms on
this busy host. The server's finish event can run after the client has
parsed the reply. The logged handler and overlap metrics use that event,
and beforeHandler includes local socket transit and scheduling. This
diagnostic cannot predict throughput, browser deadlines or WAN latency.
