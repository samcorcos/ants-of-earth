"""Play a locally generated tournament case against the packaged solo client.

Run npm run build, then python3 tests/tournament-play.py path/to/case.json.
Only use trusted fixtures. The trial runs on an ephemeral loopback port. Reload
to start over. It cannot write to the normal autosave or lineage archive.
"""
from hashlib import sha256
import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import play


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('fixture', type=Path)
    fixture = args.parse_args().fixture
    raw = fixture.read_text(encoding='utf-8')
    save = json.loads(raw)
    if save['s']['over'] or save['realm']['active'] != 'home':
        args.error('Choose a live opening or midgame case')
    html = (ROOT / 'dist' / play.GAME).read_text(encoding='utf-8')
    script = '<script type="module">'
    if script not in html or 'ants-of-earth.1' not in html:
        args.error('Build the solo client with npm run build first')
    tag = 'ants-of-earth.trial.' + sha256(raw.encode()).hexdigest()[:16]
    html = html.replace('ants-of-earth.1', tag).replace('ants-of-earth.archive.1', tag + '.archive')
    code = 'localStorage.setItem(' + json.dumps(tag) + ',' + json.dumps(raw).replace('<', r'\u003c') + ');'
    html = html.replace(script, '<script>' + code + '</script>' + script, 1)
    with play.GameServer((play.HOST, 0), play.GamePage) as server:
        play.PORT = server.server_port
        server.html = html.encode('utf-8')
        print(f'http://{play.HOST}:{play.PORT}/', flush=True)
        print('Space resumes. Reload resets this case. Ctrl+C stops serving.', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
