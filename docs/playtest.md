# First visit to Oak Hollow

**Set up privately.** Invite five people who have never seen the game, one at a time. Exclude the designer. Use the same frozen desktop build, keyboard, mouse and window size throughout. Record the commit and build hash in PLAYTESTS.md. Give each person a fresh browser profile. If a saved game appears, close it and switch profiles. Keep this page out of sight.

**Ask permission first.** Anyone can stop at any time. Optional recording saves game controls, elapsed times and colony events locally. Explain who will see the file and when you will delete it. There are no automatic uploads. A refusal is fine. Use anonymous seat numbers.

**Hand over.** Open the build and immediately press Esc. Only with permission, choose Playtest recorder → Start recording. Click Resume and start a timer. Leave speed at 1× unless they change it. No demonstration, tasks or hints. If needed ask only “What are you thinking?”

| Watch for | Write down |
| --- | --- |
| First meal | First hesitation, pickup, delivery and what prompted movement. |
| Worker 02 | When they notice her. Her first independent forage. Do they deliberately leave the peach line within about two minutes of that departure? |
| Back underground | Just before re-entry on a repeat trip, ask “What do you expect to find?” Compare their prediction with the outcome. |
| Change of plan | First dig, contact with Red, long waits. Note pauses, speed changes, interruptions, coaching and technical trouble. |
| Stopping point | Allow silence. Did they independently start another attempt? Forced restarts do not count. |

**After play.** Ask “What surprised you?”, “When did you change your mind?” and “What would you try differently?” Then offer a second attempt. Record acceptance separately. The pass mark is three of five starting again before the offer.

**Finish.** If recording, open Esc or use the ending screen. Stop recording, expand Playtest recorder again, then export JSON. Check the file with `node tests/replay.js ants-session.json` before erasing the local recording. The timeline gives clues. Confirm attention and intent from observation. After five sessions identify the weakest moment, change it and retest with fresh players.
