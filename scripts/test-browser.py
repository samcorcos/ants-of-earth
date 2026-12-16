"""Run desktop acceptance tests in independent Chromium processes."""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED
from importlib.util import find_spec
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import monotonic

ROOT = Path(__file__).resolve().parents[1]
TESTS = ROOT / 'tests'
sys.path.insert(0, str(TESTS))
from browser_server import static_server

# Slow scenarios first. Each worker starts the next case when a browser exits.
SMOKE = 'opening campaign encounter desktop-repeat client navigation steering desktop-motion desktop-species yard-keys'.split()
DESKTOP = """
played-founding red-flight save unlocked-keys playtest teach-return desktop-first-trip founder-loss beetle-client nursery-aid
archive bend desktop-orders biology-turns border caretaker earth-lock earth field-sound
field3d-click field3d-route field3d frontier-alert frontier-arrival frontier-corridor
frontier-correction frontier-next-turn frontier-rotation frontier-guard frontier-aim frontier-spare frontier-crowd frontier-district frontier-field frontier-generation frontier-habitat
frontier-memory frontier-harvest frontier-unlock frontier-rebuild frontier-scouts frontier-shore frontier-visitor
frontier fungus groups handoff intercept kitchen jam-rim living-road mission-tree nursery-lens
compare-flights daughter-review place pledge plum projection recruit red-region-alert red-strategy resettle rose-orders
rose rose-trace satellite-start hazel satellite server-honeydew server-landings-browser server-return-browser
server-rival-browser server-seeds-browser shared-field shoreline solo-lift sunrise-return
sunrise ui-ladder web welcome wood-path wood launcher frontier-restart frontier-wait
unloading return-dig dig-meal yard-food camera-repeat worker-pointer moth-loop meal-stop teach-meals pass-route redirect lookout away-scent canopy red-silk narration narration-access frontier-trial frontier-blockade frontier-grace frontier-replay frontier-carrier frontier-spill frontier-first-route frontier-map-polls frontier-natoma frontier-sunrise frontier-aid frontier-assignment
opening-split scent-order lift-call clutch-reunion last-shift-goal shift-choice fruit-sweep sugar flight-window gate-watch greenways away-loss flood-walk scout-agreement yard-worker
""".split()


# These cases need a campaign in a particular state. Their own controllers
# earn the save in an isolated directory on every run, including on CI.
GENERATED = {
    'river-bends': (['river-bends-run.js', '{tmp}'], '.'),
    'next-fruit': (['next-fruit-run.js', '{tmp}'], '.'),
    'frontier-crossing': (['sunrise-run.js', '{tmp}'], '.'),
    'park-grain': (['park-grain-run.js', '{tmp}'], '.'),
    'independent-return': (['release-opportunity.js', '{tmp}'], '.'),
    'founder-link': (['release-opportunity.js', '{tmp}', '--landing'], '.'),
    'first-invitation': (['clutch-cost.js', '{tmp}', '--prepare', '--rose'], '.'),
    'empty-pantry': (['empty-pantry.js', '--save', '{tmp}/oak.json'], 'oak.json'),
    'relay-defense': (['relay-defense.js', '--start', '{tmp}/oak.json'], 'oak.json'),
    'relay-cache': (['rose-spillover.js', '--save', '{tmp}/garden.json'], 'garden.json'),
    'clutch-cost': (['clutch-cost.js', '{tmp}', '--prepare', '--rose'], '.'),
    'hatch-report': (['hatch-summer.js', '--save', '{tmp}/moth.json'], 'moth.json'),
    'branch-harvest': (['branch-harvest-run.js', '{tmp}'], '.'),
    'grain-window': (['grain-window-run.js', '{tmp}'], '.'),
    'scouting-sire': (['scouting-sire-run.js', '{tmp}'], '.'),
    'delegate': (['delegation-diff.js', '--fixture', '{tmp}/landing.json'], 'landing.json'),
    'founding': (['founding-run.js', '42', '{tmp}'], '.'),
    'frontier-landmarks': (['landmark-yard.js', '{tmp}/solo.json'], 'solo.json'),
    'frontier-flight': (['campaign-run.js', 'trail', '--at', '0', '--save', '{tmp}/oak.json'], 'oak.json'),
    'rose-release': (['campaign-run.js', 'trail', '--at', '0', '--save', '{tmp}/oak.json'], 'oak.json'),
    'harvester': (['harvester-run.js', '{tmp}/warm', '73'], 'warm-73.json'),
}

# Deliberately separate from regressions. These are either not desktop
# scenarios or depend on particular historical exports, timing or hardware.
MANUAL = {
    'policy study': ['focus-pair'],
    'saved game': '''queen-parentage release-queen road-memory relay-watch search-flight pantry-signal reserve-region reserve-carrier relay-scent return-post road-return family-record frontier-resettle ancestry-mixed care-route silk-crossing corridor cultivar paired-relief shaft-window sunrise-scent gate-recovery field3d-river watch-marker backup-aid crossing endings family-track founding-plan frontier-practice
        hopper hunt kin-journey rose-silk-return kin-males pacific-atlas paired queens recovery refuge relief
        seasons-client seed-rescue shortfall'''.split(),
    'touch or mixed': '''ancestry atlas-opening brood-client clash contact culture daughter
        earth-memory exodus fall field3d-client field3d-input field3d-shore fieldbook fork
        frontier-compact harvest heat-client kin-client kin-race litter mesquite migrant-client
        mission-review mixed-family nutrition old-trail pacific place-park rescue-story
        review-beds storeroom touch turns ui-review'''.split(),
    'benchmark': 'field3d-rim field3d-turn field3d-profile load-browser perf-dialog render'.split(),
    'long playtest': 'moth-pass earned-opening playthrough review-alerts review'.split(),
    'utility': '''earned_tools browser_server earth_data frontier_landing pacific-data place-park-data
        sunrise-data hazel-data tournament-play'''.split(),
}


def commands(name, folder):
    args = []
    if name in {'clutch-cost', 'first-invitation'}:
        yield ['node', TESTS / 'release-opportunity.js', folder, '--ready']
    if name in GENERATED:
        recipe, fixture = GENERATED[name]
        yield ['node', TESTS / recipe[0], *(arg.format(tmp=folder) for arg in recipe[1:])]
        args.append(folder / fixture)
    yield [sys.executable, TESTS / (name + '.py'), *args]


def invoke(command, output, env, timeout):
    with subprocess.Popen(command, cwd=ROOT, stdout=output, stderr=subprocess.STDOUT,
                          env=env, start_new_session=True) as process:
        try:
            code = process.wait(timeout=timeout)
            return 'PASS' if not code else f'FAIL {code}'
        except subprocess.TimeoutExpired:
            # Also stop the browser driver and auxiliary test servers.
            if os.name == 'posix':
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            else:
                process.kill()
            return 'TIMEOUT'


def report_failure(name, result, log):
    output = log.read_text(errors='replace')
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        # A failed artifact download must not hide which case and call
        # failed. Only publish identifiers, never page text or signed URLs.
        frames = re.findall(r'File "[^"]*/tests/' + re.escape(name) + r'\.py", line (\d+)', output)
        line = ',line=' + frames[-1] if frames else ''
        kinds = re.findall(r'(?:^|\.)([a-zA-Z]+Error):', output, flags=re.MULTILINE)
        error = ' (' + kinds[-1] + ')' if kinds else ''
        print(f'::error file=tests/{name}.py{line}::Desktop case {name} {result}{error}', flush=True)
    print(output, flush=True)


def run_case(name, origin, logs, timeout, summer):
    started = monotonic()
    log = logs / (name + '.log')
    with log.open('wb') as output, TemporaryDirectory(prefix='ants-' + name + '-') as folder:
        env = dict(os.environ, ANTS_TEST_ORIGIN=origin, ANTS_TEST_SUMMER=str(summer),
                   PYTHONUNBUFFERED='1', TMPDIR=folder)
        for command in commands(name, Path(folder)):
            result = invoke(command, output, env, max(0, timeout - (monotonic() - started)))
            if result != 'PASS':
                break
    return result, monotonic() - started, log


def schedule(selected, jobs, start):
    """Mix multi-profile worlds with solo games instead of launching all worlds at once."""
    def shared(name):
        return name == 'frontier' or name.startswith(('frontier-', 'server-'))

    worlds = [n for n in selected if shared(n)]
    solo = [n for n in selected if not shared(n)]
    live = {}
    while worlds or solo or live:
        while len(live) < jobs:
            # Each active shared test can own several renderers plus a Node server.
            # Always leave room for a long one. Split the last few worlds by CPU.
            count = sum(shared(name) for name in live.values())
            if worlds and (count == 0 or not solo and count < max(1, jobs // 2)):
                name = worlds.pop(0)
            elif solo:
                name = solo.pop(0)
            else:
                break
            live[start(name)] = name
        done, _ = wait(live, return_when=FIRST_COMPLETED)
        for f in done:
            yield live.pop(f), f


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--smoke', action='store_true', help='Run only the fast acceptance set')
    parser.add_argument('--inventory', action='store_true', help='Include separate tools, benchmarks and manual scenarios')
    parser.add_argument('--list', action='store_true', help='List selected cases without building')
    parser.add_argument('--jobs', type=int, default=4, help='Parallel browsers (default 4)')
    parser.add_argument('--timeout', type=int, default=600, help='Wall seconds per case')
    parser.add_argument('--logs', type=Path, help='Keep a log for each case')
    parser.add_argument('cases', nargs='*', help='Individual names from --list')
    args = parser.parse_args()
    if args.jobs < 1 or args.timeout < 1:
        parser.error('Use positive --jobs and --timeout')
    if args.inventory and (args.smoke or args.cases):
        parser.error('--inventory lists every group')
    if args.smoke and args.cases:
        parser.error('Choose --smoke or individual names')
    suite = SMOKE + DESKTOP + list(GENERATED)
    selected = args.cases or (SMOKE if args.smoke else suite)
    if len(set(selected)) != len(selected):
        parser.error('Repeated case in selection')
    for name in selected:
        if name not in suite or not (TESTS / (name + '.py')).is_file():
            parser.error(f'Unknown or missing desktop test {name}')
    if args.list or args.inventory:
        for name in selected:
            group = 'smoke' if name in SMOKE else 'generated' if name in GENERATED else 'desktop'
            print(f'{name:<26} {group}')
        if args.inventory:
            for group, names in MANUAL.items():
                for name in names:
                    print(f'{name:<26} {group}')
            known = set(suite).union(*MANUAL.values())
            for name in sorted({p.stem for p in TESTS.glob('*.py')} - known):
                print(f'{name:<26} unclassified')
        return 0
    if sys.flags.optimize:
        parser.error('Disable Python optimization so browser assertions run')
    if not find_spec('playwright'):
        parser.error('Install Playwright with python3 -m pip install playwright && python3 -m playwright install chromium')
    build = subprocess.run(['npm', 'run', 'build'], cwd=ROOT)
    if build.returncode:
        return build.returncode
    failures = []
    with TemporaryDirectory(prefix='ants-logs-') as temp, static_server(ROOT / 'dist') as origin:
        logs = args.logs or Path(temp)
        logs.mkdir(parents=True, exist_ok=True)
        print(f'{len(selected)} cases · {min(len(selected), args.jobs)} workers · {origin}', flush=True)
        print(f'{"Case":<27} {"Status":<12}   Seconds', flush=True)
        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            def start(name):
                return pool.submit(run_case, name, origin, logs, args.timeout, Path(temp) / 'summer.json')

            for name, future in schedule(selected, args.jobs, start):
                result, duration, log = future.result()
                print(f'{name:<27} {result:<12} {duration:8.1f}', flush=True)
                if result != 'PASS':
                    failures.append(name)
                    report_failure(name, result, log)
    print(f'{len(selected) - len(failures)} passed, {len(failures)} failed', *failures)
    return int(bool(failures))


if __name__ == '__main__':
    sys.exit(main())
