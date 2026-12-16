# First visit to Oak Hollow

**Freeze the site first.** See [the current human protocol](../PLAYTESTS.md#human-sessions). Use one copy of the verified `dist/web` directory for the whole group. In the project root run `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/web`. Use [the local site](http://127.0.0.1:4173/) on that computer. Keep it separate from active development and do not rebuild into that directory during the study.

**Set up privately.** Invite five people who have never seen the game, one at a time. Exclude the designer. Use the same frozen desktop build, keyboard, mouse and window size throughout. Record the commit and build hash privately. Keep individual notes, saved games, recordings and identifying information out of the repository. Give each person a fresh browser profile. If a saved game appears, close it and switch profiles. Keep this page out of sight.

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

## Voice feedback

For your own debugging, open the **microphone** button or use **Alt+V**. Starting a clip requests microphone access. Opening the dialog, changing a setting, playing back a clip or loading a saved game never grants permission to record. For a session with anyone else, agree on recording, audience, retention and deletion first. They can decline or stop at any time. Keep private recordings out of Git, CI artifacts and public tickets.

Point at the problem and keep talking. Voice and game go into one media file. The game samples its canvases, menus and pointer, with a gold ring for the cursor. It never requests access to the desktop, system audio or a camera. Browser permission prompts, other windows and other tabs stay outside the picture. A microphone can pick up background conversations. Uncheck **Include the game view** before starting if you want only audio. The separate Esc → Playtest recorder collects game events as JSON without microphone access.

A red **Recording mic** control shows elapsed real time even if the game is paused. Click it or use **Alt+V** to stop. Changing tabs or losing the input device also stops the microphone. Clips are local to this browser profile and address. Use **Review** to check what was captured and **Download** to keep a copy. To ask for help, attach the file privately in chat. **Delete** asks for a second click and leaves your colony untouched. Copies you already downloaded remain on your computer.

Use a current desktop browser over localhost or HTTPS. If permission was denied, allow microphone access in site and operating system settings and try again. The video samples a few frames per second. Input, rendering and recording can slow on busy machines. The view is reconstructed, so a very brief message, animation or scroll position may be missed. Some engines can only draw the game canvas and a caption. File type depends on the browser. Chrome usually saves WebM. Game downloads are not required to use the recorder.

This is local debugging material. IndexedDB stores chunks while recording. Private browsing, low disk space or site data eviction can lose clips. On a storage warning, download immediately. A browser crash or reload can leave an interrupted file without its last seconds. Stop and check the result before closing.
