# Sap through a watched gate

Buckeye and Cottonwood sit on adjoining trampled margins in the American River district. A pair of players can share aphids by sending shelter from Moss and sap from Root. Sycamore has a reason to watch Cottonwood before striking. The district has a geographic anchor. Its gates, paths, insect economy and timing are invented.

Run `node --test --test-isolation=none tests/server-{honeydew,blockade,carrier}.test.js` on Node 24. Twelve synthetic player seats take their recommended landings after one day of normal AI activity at seed 52. Times below are seconds from these landings. Each branch starts from the same earned opening.

## Who should bring sap?

Previously a scout arriving at 12 could block Root relief through 87 but could not stop Cottonwood gathering sap at 14. A pair still established its aphid bed at 25. A paid carrier that returned safely could teach repeated supply runs, but the player had to stop repeats and trace the way to Stores again to send a tender.

The entrance check now applies when a worker gathers sap to leave for a partner. It respects the same truces as relief. Later scouts cannot revoke a paid journey. A partner can see incoming traffic and the resulting bed, while a resident's private route stays private. Each tender costs a guard and five stock. Each bed feeds one guard pair per nest below 24 stock for up to twelve hours. Losing either nest breaks the arrangement.

A late watch from Sycamore at 220 arrives at 232. At 225 Buckeye can see the approach and send sap itself, letting Cottonwood respond with Moss. If Buckeye sends Moss instead, Cottonwood can dispatch Root at 231. By 234 it must pay to clear the scout. The watch lasts another 73 seconds and a new tender has less than 55 seconds to leave. A refusal costs nothing but cannot refund Buckeye's earlier commitment.

## What happens after the first watch?

In the early watch at 12 there is time to wait. The scout also costs Sycamore a guard and stock. At 600 its ten guards can send only one claim, so the original two-claim script was invalid. At 615 its twelve guards can send two, followed by one each at 660 and 690.

| Cottonwood's answer to Buckeye's Moss at 10 | Stock at 615 | At 702 | After a fifth claim at 735 |
| --- | ---: | --- | --- |
| Miss the deadline at 289 | 12 | Lost | Already lost |
| Wait for Root to reopen at 87 | 21 | Held with four guards | Lost at 747 |
| Clear the scout at 14, then renew access and accept Buckeye's relief at 702 | 20 | Held with four guards | Held with nine guards at 747 |

The first intervention buys time. In a separate branch clearing without renewed help also lost to the fifth claim. These are outcomes against a fixed rival script. The tests establish neither a dominant policy nor how a human would respond.

## A route worth teaching

Run `python3 tests/server-honeydew.py --carrier` after building. This variant gives Buckeye the sap job. Cottonwood sends its worker out on Root, then selects Moss on the way back. Coming home on Root instead would hit the scout at 12 and lose the worker and eight stock. A safe return lets the colony teach repeats and send a separate worker via that homeward trail without erasing the orders. The tender leaves at 20. Restart at 22 and inspect the shared bed and the owner's repeat plan at 31. Sycamore can inspect the bed without seeing the learned route.
