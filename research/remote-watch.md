# Calling the watch from Rose Garden

This internal replay used the Oak 42 desktop run from [After summer](after-summer.md), before its Pantry Lane decision. Its 19:00 v6 save had ten workers, 47 sugar and seven protein (uncompressed SHA256 `f067d9eec52b25039b22ef48bbde6931725eb7a1cc631f876f537905ea673634`). From that checkpoint I ran the v7 simulation at 30 ticks per second. These are headless observations of the same alert data and orders used by the client. I did not test whether a player would notice the alerts in time.

Launch to Rose Garden, visit when it opens at 19:36 and stay there. Red settled Pantry Lane at 23:50. On the first Oak Hollow alert at 32:15, use Meet Red, choose two, Hold threatened entrance, select Call 4 for future raids, then return to Rose. I did those commands without advancing the clock. Two sisters held Oak. Red's next attack was against Rose at 35:20. Its next attack **against Oak** was at 44:35. I left the camera at Rose through its resolution at 45:20.

At the second Oak warning I expected the standing watch to take four free workers. The alert stayed at “0/1 posts” through the entire encounter. Workers 02 and 08 were bringing sugar, 03 and 04 were escorting them. The other six were scouting, foraging or idle. All ten remembered someone they had escorted. The watch treated each remembered worker number as a current job.

I replayed from the save made at the second warning, before the next worker tick. Checking the current escort task allowed 07, 09, 06 and 10 to answer. At 44:35.5 the alert said “4 on watch” while 07 was underground and two of the scouts were still over 750 map units away. By 45:00.5, all four were on the surface within 43 units of the entrance. The two laden workers and their actual escorts kept their jobs. In both runs Oak scattered Red without losses and finished with 180 deliveries and 30 sugar. This case shows whether an order worked. It cannot show the order improved the outcome.

Two limits remain in interpreting the alert. “4 on watch” counts assignments, including workers still on the way. The initial 45 seconds count down to **resolution**. The field party arrives with 20 seconds still on that clock, so waiting for the final seconds to visit gives up most of the fight.

I also used Meet Red on the second alert, selected the idle Worker 07 underground, started the east shaft and went straight back to Rose. Post guard correctly charged Oak four sugar, leaving 26. The remote alert initially said “Guarded”, then “4 on watch” when the standing order filled from other workers. At 45:11 the shaft opened with nine seconds left. The attackers were already committed to the main gate, but the post requirement doubled. The button to spend another four sugar reappeared. The alert still read “4 on watch” without the post count. I declined the second post. The team scattered Red, leaving one unused post and 18 sugar. This demonstrates a late change in the price of insurance, not an observed theft. A clearer alert could show the number of workers at the gate, the number still coming and the independent count of paid posts.

## After the alert revision

I replayed the **first** Oak Hollow raid with the camera at Rose and no entrance team. I saved at 32:52 with eight seconds left, then loaded the same state into two Chromium windows in succession. The alert showed “SE · 0/1 posts · 14 sugar” alongside Lead defense and Post guard. Both branches ran at 4× through the result. I inspected the pantry during the first second following resolution.

| Response from Rose | Chromium viewport | Oak Hollow sugar | Report |
| --- | --- | ---: | --- |
| Keep watching | 1024 × 720 | 5 | Red took 8 sugar |
| Post guard once | 1366 × 768 | 9 | Guards repelled Red. Red lost one worker at Pantry Lane. |

Posting immediately changed the count to 1/1 and the pantry to 10. Both branches also spent one sugar before resolution. Paying four saved a net four here. Sending the two-worker team at the first warning had saved all eight in the earlier headless branch, with the opportunity cost of two interrupted scouts and a visit back to Oak.

On the **second** home raid I chose Worker 07 to open the shaft and bought the first post through the simulation commands above. I inspected two resulting checkpoints from Rose in Chromium. At 1024 × 720 with 44 seconds left, the alert said “Red in 24s”, “1/1 posts”, “Watch · 1 at gate · 3 coming” and “East shaft underway · 2 posts if open”. At 1366 × 768 with eight seconds left, the same branch showed “1/2 posts” and “Watch · 4 at gate · 0 coming”. Lead defense and Post guard both fit. This reports the assigned party within the visible gate ring, excluding workers still below. It does not predict which passing workers will join a fight.
