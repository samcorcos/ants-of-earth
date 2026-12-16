# Who could help after an offline loss?

Three local profiles qualify in seed 42. Grove 1 settles Mill pond, Grove 2 takes Honeydew stand and Grove 3 starts at Rose gate. The first two agree to five minutes of access. Grove 1 now makes no moves. Two waves at second 45 and another at 90 let Grove 3 take Mill pond at 101. At 150 the founder returns. The original advice suggests high yield. No landing is recommended in this open region. The first neighbor is still willing to share a trail.

**A pact offers a route, never a guarantee.** The returning player can inspect up to two wild local sites next to an ally who could spare five guards. Only visible sites, guards and pact terms count. The donor’s pantry stays private. The donor sees an option to inspect the cost, remaining garrison and trip, then must choose Supply. The prompt stays out of the way during an attack at home, when aid is coming, or when the trip would outlast the pact. It adds no shortcut to combat or stock and changes no server rules.

## The unpromising landing

Compare the same loss after a restart. Grove 3 always sends two more claims from Mill pond toward East bank at 174. Grove 2 can send five guards and five stock from Honeydew when its neighbor settles, leaving seven. The trip takes 11 seconds. Residents continue to compete for all sites, so this is a test of these choices under a particular opponent script.

| Return plan at 150 | Returner's position at 190 | At 300 |
| --- | --- | --- |
| East bank, 8 stock, no aid | Lost | Lost |
| East bank, 20 stock advance relief | 12 guards, 0 stock | Lost |
| East bank, 20 stock plus help | 12 guards, 0 stock | Lost |
| East bank, 8 stock plus help | 2 guards, 30 stock | 8 guards, 46 stock |
| Fallen peach, 8 stock plus help | 5 guards, 36 stock | Lost |

Fallen peach offered four yield against East bank's one. At 600 the aided cheap landing at East bank still had 29 stock. Its benefactor had lost Honeydew. Three other paths above fail despite the appearance of safety at 190. Neither yield nor the next guard count predicts who holds the region.

An additional headless sweep repeated the four East bank forks without reciprocity on seeds 42 through 53. All twelve exposed the route at 150. At 600, Grove 1 held East bank in 12 of 12 ordinary landings with aid, 0 of 12 ordinary landings without aid and 3 of 12 advance relief landings either way. Honeydew itself survived only seed 49 in both ordinary branches. To repeat, pass each seed to createRegion in the loss setup, keep the same strikes at 45, 90 and 174, then inspect the owners of sites 7 and 8 at 600. These are closely related starting maps with the same adversary script.

## Paying back the neighbor

Replay the cheap landing with help. At 180 the Honeydew player can scout and teach either Root or Moss. At 315 both players explicitly renew access after the first pact expires. Beginning at 285 the East bank player checks the local map at each 15-second harvest and chooses whether to follow every available aid prompt. No new standing order runs in the client. The first loss check after each harvest reports the following.

| Honeydew worker | No return help | Follow every prompt |
| --- | --- | --- |
| No taught detour | Lost by 345 | Lost by 405 |
| Root | Lost by 375 | Both held at 600 |
| Moss | Lost by 345 | Both held at 600 |
| Moss with nurse shift | Lost by 585 | Lost by 435 |

Both wins used return trips at 285, 405, 420, 435 and 480 in this replay. In the nurse branch only the 405 prompt fired. At 420 Honeydew had nine guards after aid versus four without. Cinder sent two claims that arrived at 432 only against the larger garrison. Rival scoring favors a defended site its available waves can still break. A visible opportunity can backfire.

Run `node --test tests/frontier-aid.test.js` for the forks and privacy checks. After building, run `python3 tests/frontier-aid.py --screenshots /tmp/frontier-aid` for the one-way case through local browser controls with a stepped clock. The reciprocal comparison uses server orders and the client prompt logic. The return favor experiment used only seed 42. They do not measure how often people notice a chance to help, coordinate in time or renew a pact.
