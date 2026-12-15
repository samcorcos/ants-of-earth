"""Run npm run build and python3 tests/frontier-habitat.py [--screenshots DIR].

Three ordinary profiles at Folsom Lake. Restore one landing to compare the
direct route in heat, the detour and the direct route in the wet season.
"""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import which
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, qualify, server


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={'width':1280,'height':720}) for _ in range(3)]
    ids = [21,13,18]

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def backup(old, new):
        with closing(connect(tmp/old)) as db, closing(connect(tmp/new)) as save:
            db.backup(save)

    def capture(page, name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    def act(page, selector):
        with page.expect_response('**/api/order') as event:
            if isinstance(selector,tuple):
                box=page.locator('#frontier canvas').bounding_box()
                page.mouse.click(box['x']+box['width']*selector[0]/900,box['y']+box['height']*selector[1]/410)
            else:
                page.locator(selector).click()
        response = event.value
        assert response.ok, response.json()
        s = response.json()
        assert len(s['grounds'])==1
        return s['grounds'][0]

    def enter(p,to):
        control(p,'ground:'+str(to)).click()
        expect(p.locator('.sf-tide')).to_contain_text('2 other nests')
        expect(p.locator('.ff-layout')).to_contain_text('Seed head')

    tick(0)
    with server(tmp,seed=42) as port:
        pages=[frontier(p,port,errors) for p in profiles]
        for page,to in zip(pages,ids):
            qualify(page,to,1)
        backup('region.db','opening.db')
        for p in pages:
            p.close()

    for start,turn in [(0,False),(0,True),(60,False)]:
        tick(start)
        backup('opening.db','region.db')
        with server(tmp,port,42):
            a,b,c=pages=[frontier(p,port,errors) for p in profiles]
            for page,to in zip(pages,ids):
                enter(page,to)
            if turn:
                a.locator('[data-pack]').click()
                expect(a.locator('.sf-pack')).to_contain_text('white dots')
                capture(a,'detour')
            state=act(a,(306,108) if turn else '[data-food="0"]')
            me=state['workers'][4]
            assert bool(me['leg'].get('blocked'))==(not start and not turn)
            if turn:
                assert me['leg']['end']==start+6
            act(c,'[data-food="2"]')
            tick(start+2)
            rival=act(b,'[data-food="0"]')
            assert 'report' not in rival['workers'][4]
            if turn:
                tick(start+6)
                act(a,'[data-food="0"]')
            tick(start+10)
            act(c,'[data-teach]')
            for page in pages:
                page.close()
        # No observation until after delivery. The three cookies are unchanged.
        tick(start+26)
        with server(tmp,port,42):
            a=frontier(profiles[0],port,errors)
            enter(a,21)
            earned=2 if start else 5 if turn else 0
            expect(a.locator('.sf-record')).to_contain_text(f'{earned} stock brought home')
            capture(a,'wet' if start else 'dry-turn' if turn else 'dry-cut')
            print('start',start,'detour',turn,'delivered',earned,flush=True)
            a.close()
    assert not errors,errors
    for p in profiles:
        p.close()


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--screenshots',type=Path)
    opts=parser.parse_args()
    if opts.screenshots:
        opts.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        play(browser,Path(directory),opts.screenshots)
        browser.close()
