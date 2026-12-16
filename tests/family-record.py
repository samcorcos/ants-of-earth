"""Compare the same Rose carrier at Oak through two restores and a reload."""
from argparse import ArgumentParser
from json import loads
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

ROOT = Path(__file__).resolve().parents[1]
# Seed the second earned campaign via the game's own archive writer.
ARCHIVE = """
import {readFileSync} from 'node:fs'
import {archiveRun} from './src/archive.js'
import {archiveKey,load} from './src/save.js'
const values=new Map()
globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
if(!archiveRun(load(readFileSync(process.argv[1],'utf8'))))throw Error('Could not archive the earned save')
process.stdout.write(values.get(archiveKey))
"""


def run(browser, origin, args):
    raw = (args.folder / 'post-carrier.json').read_text()
    archive = check_output(['node', '--input-type=module', '-e', ARCHIVE,
                            (args.folder / 'close-local-1260.json').resolve()], cwd=ROOT, text=True)
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw},
        {'name': 'ants-of-earth.archive.1', 'value': archive}]}]}
    p = browser.new_page(viewport={'width': 1024, 'height': 768}, storage_state=storage)
    p.set_default_timeout(240000)
    p.set_default_navigation_timeout(240000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    panel = p.locator('#panel')
    paused = p.locator('#pauseLabel')

    def press(key):
        panel.locator(f'[data-act="{key}"]:visible').first.click()

    def menu(key):
        p.locator('#brand').click()
        if not panel.locator(f'[data-act="{key}"]:visible').count():
            press('showAll')
        press(key)

    def snap(name, item=None):
        if item is not None:
            item.scroll_into_view_if_needed()
            expect(item).to_be_in_viewport()
        assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
        if args.screenshots:
            p.screenshot(path=args.screenshots / (name + '.png'))

    def current():
        return p.evaluate("""() => {
          const s=debugGame(),a=s.ants.find(a=>!a.rival&&a.number===11),c=a.career
          return {id:a.id,number:a.number,origin:a.origin,from:c.originNumber,key:c.originKey,
            life:c.life,born:c.born,inheritance:c.inherited,frame:c.frame,field:c.fieldSeconds,
            loads:c.delivered,role:a.role,auto:a.auto,tick:s.tick}
        }""")

    def inspect(label, generation, large):
        expect(paused).to_be_visible()
        worker = current()
        assert worker['origin'] == 'Rose Garden' and worker['from'] == 3
        assert worker['role'] == 'carrier' and worker['auto']
        menu('lineages')
        family = panel.locator('p', has_text='Current family · Model Gen ' + str(generation)).first
        expect(family).to_contain_text(f'{large}% large by inheritance')
        expect(family).to_contain_text('Workers here from this generation’s brood · none')
        snap(label + '-family', family)
        record = panel.locator('details', has=p.locator('summary', has_text='Family record')).first
        record.locator('summary').first.click()
        expected = '#11 · Migrant from Rose Garden · Gen 1 · 0011 / 1110'
        expect(record).to_contain_text(expected)
        member = record.get_by_role('button', name='Inspect Worker 11', exact=True)
        expect(member).to_have_attribute('data-act', 'inspect:' + str(worker['id']))
        snap(label + '-record', member)
        member.click()
        expect(panel).to_contain_text('Arrived from Rose Garden · originally Worker 3')
        expect(panel).to_contain_text('Maternal 0011 · paternal 1110')
        expect(panel).to_contain_text('Raised in generation 1')
        expect(panel).to_contain_text(str(worker['field'] // 60) + ' min on field duty')
        snap(label + '-inspector', panel.locator('.worker-log'))
        if label == 'recovered':
            press('watch:' + str(worker['id']))
            expect(p.locator('#status')).to_contain_text('Worker 11')
            expect(p.locator('#status')).to_contain_text('AUTO · CARRIER')
            assert p.evaluate('debugGame().player') == worker['id']
            if args.screenshots:
                p.screenshot(path=args.screenshots / 'returning.png')
            p.locator('#status').click()
        press('workers')
        if generation == 1:
            expect(panel).to_contain_text('Worker 11 covers Carrier')
            expect(panel).to_contain_text('the next worker starts as General')
            expect(panel).not_to_contain_text('Open posts · Carrier')
            snap(label + '-job', panel.locator('[data-act="succession:replace"]'))
        p.keyboard.press('Escape')
        expect(paused).to_be_visible()
        assert current() == worker
        print(label, worker, flush=True)
        return worker

    try:
        p.goto(origin, wait_until='commit')
        print('Opened colony', flush=True)
        early = inspect('before', 1, 75)
        menu('archive')
        press('restore:' + loads(archive)[0]['id'])
        print('Resumed later archive', flush=True)
        expect(paused).to_be_visible()
        assert p.evaluate('debugWorld().active') == 'creek'
        p.locator('#territory').click()
        press('site:home')
        press('backBranch:home')
        press('steward:home')
        print('Backed Oak Hollow', flush=True)
        expect(paused).to_be_visible()
        p.set_viewport_size({'width': 1280, 'height': 800})
        late = inspect('later', 2, 0)
        assert late['field'] > early['field'] and late['loads'] > early['loads']
        for key in ['id', 'number', 'origin', 'from', 'key', 'life', 'born', 'inheritance', 'frame']:
            assert late[key] == early[key], key
        p.reload(wait_until='commit')
        expect(paused).to_be_visible()
        assert current() == late
        menu('archive')
        earlier = panel.locator('.archives article', has=p.locator('h2', has_text='Oak Hollow')).first
        earlier.locator('[data-act^="restore:"]').click()
        expect(paused).to_be_visible()
        assert current() == early
        p.set_viewport_size({'width': 1024, 'height': 768})
        assert inspect('recovered', 1, 75) == early
        p.keyboard.press('Space')
        p.wait_for_function('debugGame().ants.find(a => !a.rival && a.number === 11).career.delivered > 15',
                            timeout=600000)
        p.keyboard.press('Space')
        expect(paused).to_be_visible()
        after = current()
        assert after['loads'] > early['loads'] and after['auto']
        assert after['key'] == early['key']
        p.locator('#status').click()
        expect(panel).to_contain_text('Worker 11')
        expect(panel).to_contain_text('brought home ' + str(after['loads']))
        snap('delivered', panel.locator('.worker-log'))
        print('Delivery', after, flush=True)
        print('PASS Rose 03 remained Oak 11 through archive recovery and reload.', flush=True)
    except Exception:
        if args.screenshots:
            p.screenshot(path=args.screenshots / 'failure.png')
        print(panel.inner_text()[:900], errors, flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=240000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        run(browser, origin, args)
        browser.close()
