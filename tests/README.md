# Testing Ants of Earth

Run from the repository root after `npm ci`. Use Node 24, Python 3.12 and Chromium. Install Python Playwright in a virtual environment with `python3 -m pip install 'playwright>=1.50,<2'`. If Chromium is missing, use `python3 -m playwright install --with-deps chromium`.

| Command | Coverage |
| --- | --- |
| `npm test` | Every Node regression in `tests/*.test.js`. |
| `npm run test:browser -- --smoke` | Ten desktop tests spanning steering, navigation, the first delivery, opening jobs, rival encounters, campaign controls, worker rendering and movement. |
| `npm run test:all` | Node tests followed by the full desktop regression suite. A failed build, timeout or failed case returns a nonzero exit status. |

## Running a specific scenario

`npm run test:browser -- steering client --jobs 2 --logs /tmp/ants-logs` runs two cases. The runner builds once, serves the bundled game over loopback on an OS-assigned port and gives each test independent browser storage and a fresh temporary directory. Tests that need a particular server clock or multiple identities start their own isolated Frontier server. Some scenarios intercept page requests to load a known save.

Use `--list` for automated cases and `--inventory` for all Python programs. Search by filename without the extension. Four workers run by default. Choose `--jobs 1` to diagnose timing on a busy machine. The timeout includes generating any required save and defaults to 600 seconds per case. Add `--timeout 1200` to change it. The runner prints captured output for failures. With `--logs DIR` it retains every case's output.

### Adding a test

Register a self-contained desktop case in `scripts/test-browser.py`. Use `GENERATED` for a controller that writes a save into the case's temporary directory. Keep external checkpoints, touch scenarios, long observations and hardware measurements under `MANUAL`. Use `game_origin` from `tests/browser_server.py` to share the built game. A direct invocation starts its own server on port zero. For a test using `page.route` with local storage, `fixture_origin` supplies the same origin for the intercepted document and its save.

## Other checks

These programs are separate because they measure speed, compare policies, require particular historical saves or intentionally consume real play time. Their inputs and example commands are in the script headers and [playtest log](../PLAYTESTS.md).

| Program | Purpose |
| --- | --- |
| `node tests/tradeoff.js` | Staffing choices at the first emergence |
| `npm run season` | Five ways to play one summer |
| `node tests/policies.js` or `node tests/policies.js --recovery` | Opening policies and heat recovery |
| `npm run bench` and `node --expose-gc tests/scale.js` | Throughput, memory and command latency |
| `node tests/campaign-run.js trail --save /tmp/victory.json` | Earn a full campaign save by playing through the simulation |
| `python3 tests/earned-opening.py walk /tmp/ant-walk` | A fresh 1× player at the rock. Compare `sweet`, `teach`, `moth` and `chamber` in separate directories. Use `--log-only` to avoid capture delays. |
| `node tests/opening-brood-run.js /tmp/brood && node tests/opening-beetle.js /tmp/brood` | Same-time brood and beetle lifts after early, late and missing meals |
| `python3 tests/playthrough.py --speed 1 --screenshots /tmp/ants` | Observe a real-time half hour after building |
| `npm run test:browser -- web launcher frontier-restart` | Check solo offline play, the Python launcher and two local players across a cold server restart on free ports |

## GitHub Actions

[Desktop checks](../.github/workflows/desktop-checks.yml) runs in GitHub Actions. Pushes and pull requests run the ten-case smoke suite. Manual dispatch runs the full desktop suite. It grants read access to repository contents and keeps failure logs for five days. A local failure-injection check does not establish that a hosted workflow ran.
