# Opening playtest

The first build is a single-player desktop browser game. Run `npm ci` and `npm start` with Node 24 and Python 3. Open the local server on port 5173. Alternatively use `npm run build` and open `dist/Ants-of-Earth.html` in a modern desktop browser that permits local HTML. All artwork, simulation and sound are bundled in that one file. No account or service is needed while playing.

Click a scent or walk with WASD. Press Escape for the guide and restart options. Space pauses, X cycles speed and the mouse wheel zooms. Saves are local to this browser and origin.

## Development

- `npm test` runs the Node simulation suite.
- `npm run bench` compares 30 simulated minutes of two opening policies.
- `python tests/client.py` exercises the built client. Install Python Playwright and Chromium for this optional test.
- The client drives a fixed-step standalone JavaScript simulation at 30 Hz. The first build prioritizes quick, offline distribution and playtesting. The proposed Rust and Bevy stack remains an option for a larger population or native 3D client.
- The yard is original procedural artwork inspired by Fair Oaks. No real property has been mapped. See [species notes](research/pavement.md) for biological assumptions.

Chromium and headless tests cover the opening delivery, excavation, pause and restore. The next priorities are making the savory trail easier to discover, showing what changed while away and strengthening choices after delegation. Human playtests are pending.
