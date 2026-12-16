"""Exercise real Atlas controls on both first chambers from release-opportunity.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, case, width):
    grain = case.startswith('before-')
    raw = ((args.grain / f'{case}.json') if grain else args.folder / f'first-{case}.json').read_text()
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(viewport={'width': width, 'height': 760}, storage_state=storage)
    p.set_default_timeout(90000)
    p.set_default_navigation_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    panel = p.locator('#panel')
    press = p.keyboard.press

    def button(key):
        area = '.places ' if key.startswith('site:') else ''
        return panel.locator(f'{area}[data-act="{key}"]:visible').first

    def click(key):
        button(key).click()

    def state():
        return p.evaluate("""()=>{
          const w=debugWorld(), out={active:w.active,tick:w.tick}
          for(const id of ['home','garden']){
            const n=w.nodes.find(n=>n.id===id),s=n.sim
            if(id===w.active && s!==debugGame())throw Error("stale foreground")
            out[id]={owner:n.owner,seed:s.seed,sugar:s.sugar,protein:s.protein,player:s.player,
              ants:s.ants.filter(a=>!a.rival).map(a=>[a.id,a.number,a.role,a.load,a.career])}
          }
          return out
        }""")

    def snap(key):
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'{case}-{key}.png')

    def reload():
        before = state()
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert state() == before

    try:
        p.goto(origin, wait_until='domcontentloaded')
        room = case.endswith('room')
        if not room:
            expect(p.locator('#pauseLabel')).to_be_visible()
        if grain:
            press('b')
            if case == 'before-backing-rose':
                expect(panel).to_contain_text('visit Willow Creek and select Mojave Wash')
                click('site:garden')
                click('backBranch:garden')
                expect(panel).to_contain_text('first check could be too late')
                expect(button('steward:garden')).to_contain_text('Leave Mojave Wash')
            else:
                click('site:desert')
                click('branch:desert')
                expect(panel).to_contain_text('may mill 12')
                expect(button('split:desert')).to_contain_text('Mojave Wash')
            expect(panel).to_contain_text('lost in 1s')
            snap('warning')
            print('PASS', case, flush=True)
            return
        if room:
            # The lesson expires in real time while the sim is paused.
            # Target it as soon as it appears. Exercise both pointer and
            # keyboard activation without changing the clock or lesson.
            lesson = p.locator('#birth:visible').filter(has_text='Send food, move workers or grant independence')
            routes = lesson.locator('[data-act="site:garden"]:visible').filter(has_text='View routes')
            if case == 'delegate-room':
                routes.press('Enter')
            else:
                routes.click()
            expect(button('branch:garden')).to_be_visible()
            if case == 'delegate-room':
                assert state()['active'] == 'home'
                expect(button('visit:garden')).to_be_visible()
                snap('auto-lesson')
                click('visit:garden')
                press('b')
        elif state()['active'] == 'home':
            press('b')
            click('site:garden')
            click('visit:garden')
        if case.endswith('landing'):
            press('i')
            expect(panel).to_contain_text('Raised in generation 1')
            expect(panel).to_contain_text('Local climate -7%')
            snap('worker')
            press('Escape')
        if not room:
            press('b')
        start = state()
        assert start['active'] == 'garden'
        if case.endswith('landing'):
            expect(button('branch:garden')).to_have_count(0)
            expect(panel).to_contain_text('First chamber on Auto')
            print('Landing has no premature release', flush=True)
            return
        # Selecting home offers to release the original nest. Cancel and
        # compare with giving the current daughter independence.
        click('site:home')
        click('branch:home')
        expect(panel).to_contain_text('This releases your original nest')
        expect(button('split:home')).to_contain_text('Oak Hollow')
        snap('keep-home')
        original = case.endswith('choice')
        released = 'home' if original else 'garden'
        if original:
            click('split:home')
            expect(button('backBranch:home')).to_be_visible()
            expect(panel).to_contain_text('COMMANDING · ROSE GARDEN')
        else:
            click('campaign')
            assert state() == start
            click('site:garden')
            expect(panel).to_contain_text('You return to Oak Hollow')
            button('branch:garden').scroll_into_view_if_needed()
            snap('local')
            click('branch:garden')
            expect(button('releaseHere:garden')).to_contain_text('Rose Garden')
            expect(panel).to_contain_text('You return to Oak Hollow')
            snap('confirm')
            click('campaign')
            assert state() == start
            click('branch:garden')
            click('releaseHere:garden')
            expect(button('backBranch:garden')).to_be_visible()
            expect(panel).to_contain_text('COMMANDING · OAK HOLLOW')
            snap('independent')
            start['active'] = 'home'
        start[released]['owner'] = 'kin'
        assert state() == start
        reload()
        press('b')
        click('site:'+released)
        click('reunite:'+released)
        start[start['active']]['sugar'] -= 12
        assert state() == start
        expect(button('reunite:'+released)).to_have_count(0)
        reload()
        assert p.evaluate('debugWorld().trips.filter(t=>t.kind==="reunite").length') == 1
        for _ in range(3):
            press('x')
        expect(p.locator('#speed')).to_have_text('8×')
        press('Space')
        p.wait_for_function('id=>debugWorld().nodes.find(n=>n.id===id).owner==="us"', arg=released, timeout=600000)
        press('Space')
        done = state()
        assert done['home']['owner'] == done['garden']['owner'] == 'us'
        assert done['active'] == start['active']
        reload()
        print('PASS', case, width, 'reunited', (done['tick']-start['tick'])/30, flush=True)
    except Exception:
        if args.screenshots:
            p.screenshot(path=args.screenshots / f'{case}-error.png')
        print(panel.inner_text()[-1200:], errors, flush=True)
        raise
    finally:
        p.close()
        assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--grain', type=Path, help='also check DIR generated by grain-handoff.js')
    parser.add_argument('--case', action='append')
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=90000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        cases = {'delegate-landing': 1280, 'dig-room': 1024, 'delegate-room': 1280, 'delegate-choice': 1024}
        if args.grain:
            cases.update({'before-backing-rose': 1024, 'before-grain-check': 1280})
        for name in args.case or cases:
            play(browser, origin, args, name, cases[name])
        browser.close()
