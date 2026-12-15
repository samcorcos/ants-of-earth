# Shared frontier on one computer

Use Node.js 24. In the extracted game folder, run `node server/index.js` and open the loopback address it prints. In a source checkout, first run `npm ci` and `npm run build`. The server looks for the game in dist and falls back to Ants-of-Earth.html beside the server folder. No separate database service is needed.

Open the game menu and enter the frontier. To play two colonies, use two separate browser profiles. Tabs of one profile share a session. Keep the same browser profile and hostname for later sessions. Different ports on that hostname share cookies, so use separate profiles for separate databases too. Losing the cookie loses access to this local identity.

This is a local multiplayer experiment. Keep it on loopback. It trusts the operator and the computer's other local software. Public hosting would require transport security, account recovery, service monitoring, independent operational backups, stronger abuse controls, retention policies and a hosting review.

## Your first crossing

1. Secure a private nursery in six turns. Red takes up to two sugar on turns three and six unless two guards are ready. Try raising the guards before the first raid, gathering enough sugar and feeding three brood. Failure resets this challenge. The server keeps the sanctuary independent of solo saves.
2. Choose any wild landing. The sanctuary grants 20 starting stock and one more every 15 seconds. Founding costs eight. Inspect a neighbor's defenses and production before sending workers. A high-yield patch one link from a rival can be expensive to hold.
3. Keep at least one guard at departure. Claims and supplies cost five guards and five stock. Raids cost three of each. A repelled raid strips two guards, a repelled claim strips five. Either pauses local recruitment for 75 seconds. Supply an ally during the gap or send another wave before the defenders recover.
4. Try settling at Mill pond in Fair Oaks and Bluff in Folsom Lake with a second player. Negotiate access and trade across the border. Each trip costs three guards and three stock. A crossing adds 60 seconds to local travel. The exchange credits four stock at each end if the owners and permission hold at delivery. Own both endpoints to collect both credits. Offers last 90 seconds, accepted pacts five minutes. A pact suspends attacks and grants both participants an extra stock each harvest.
5. Leave guard policy active while away for faster reinforcement, or harvest for extra stock. Frontier time follows the server clock. The world advances when a player makes a request, including after a restart. Each gap advances by up to one day. Losing every frontier site leaves the sanctuary and its passive income intact. Choose another landing when stock reaches eight.

## World and persistence

Fair Oaks, Folsom Lake, the American River and the Sacramento Delta are approximate public landmarks in northern California. Their broad coordinates are hand-entered. The terrain, species behavior, trails, production and sites are fictional game abstractions. Both AI and players use the same claim, raid and income rules. Each region starts with two AI founders. Four interconnected trail maps share one world clock.

The last wild landing is reserved for founders. As more lineages join, settlement can reveal an extra seed bank linked to two nearby sites. Land creation stops at a population-dependent cap. At capacity, the largest holder gives up a low-yield outpost to keep a landing open. The public map and orders are visible to everyone in this world. Private yard state, credentials and solo locations are excluded from other players' snapshots.

Environment variables are optional.

| Variable | Default | Purpose |
| --- | --- | --- |
| PORT | 5173 | Local HTTP port on 127.0.0.1 |
| ANTS_DB | ~/.ants-of-earth/region.db | SQLite file outside the served files. Choose a separate path for an independent world. |
| ANTS_SEED | Random | Integer seed for a new world or the expansion of a version-one save. Existing expanded worlds retain their seed. |

Use one server process per database. SQLite serializes commands, stores successful order keys per player and persists the clock, simulation and hashed session identifiers together. Retrying the same successful key returns the current snapshot without applying the action again. Reusing the key with a different command fails. New identities are limited to 64 human sessions per world. Sessions and order receipts remain in the database. Heavy repeated requests are rate-limited.

After five minutes of activity, the next successful request writes a consistent sibling backup with suffix .bak. The server also takes a copy before expanding a version-one world. A later backup replaces this copy. Preserve an independent copy before upgrading. To restore, stop the server, keep the current database and any SQLite sidecars together in a safe location, copy the backup to a fresh path, set ANTS_DB to that path and restart. Restoration rolls progress and order receipts back to the backup. Keep the database and backups private.

## Reproduce validation

From a source checkout run `node --test tests/server.test.js` for command, recovery, replay, migration and time checks. Run `python tests/frontier.py` after building, with Python Playwright and Chromium installed, for two browser profiles. Run `node server/bench.js` for the synthetic load test. Temporary benchmark databases and credentials are isolated from regular play.

A Linux x64 cloud run used Node 24.22.3 on an AMD EPYC 9V74. Each row represents twelve synchronized bursts, alternating snapshot polls and persistent policy changes. Each client joined and qualified separately. The clock advances 15 simulated seconds per burst. Clients and server shared one process, so RSS includes both and earlier runs. Restart time includes one hour of elapsed-world recovery and the first request.

| HTTP clients | AI | Sites | Requests/s | p95 ms | Peak RSS MiB | Backup ms | Restart ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 8 | 48 | 446 | 6.6 | 61 | 2.2 | 48.4 |
| 8 | 8 | 48 | 609 | 20.7 | 78 | 2.3 | 25.5 |
| 32 | 8 | 48 | 655 | 73.2 | 108 | 2.4 | 16.0 |
| 64 | 8 | 73 | 628 | 173.1 | 152 | 3.3 | 15.2 |

A separate simulation-only test with 64 AI-controlled colonies reached 134 sites in one simulated hour, computed in 95.19 ms. It excludes client rendering, HTTP and persistence. These short local measurements do not establish sustained capacity, Internet performance or MMO scale. The server currently serializes whole-world snapshots and has a single writer.
