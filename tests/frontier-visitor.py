"""After npm run build, run python3 tests/frontier-visitor.py [--screenshots PATH].
An ordinary client in a lone patch competes with a local ground beetle.
"""
from argparse import ArgumentParser
from contextlib import closing
from pathlib import Path
from shutil import which
from sqlite3 import connect
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, qualify, server


def play(browser,tmp,shots):
    errors=[]
    profile=browser.new_context(viewport={'width':1280,'height':720})

    def tick(time):
        (tmp/'next').write_text(str(1000000+time))
        (tmp/'next').replace(tmp/'clock')

    def enter(fresh=False):
        page=frontier(profile,port,errors)
        if fresh:
            qualify(page,21,1)
        control(page,'ground:21').click()
        expect(page.locator('.sf-visitor')).to_be_visible()
        return page

    def step(point=None):
        with page.expect_response('**/api/order') as reply:
            if point:
                box=page.locator('#frontier canvas').bounding_box()
                page.mouse.click(box['x']+point[0]*box['width']/900,box['y']+point[1]*box['height']/410)
            else:
                page.locator('[data-food="0"]').click()
        assert reply.value.ok,reply.value.json()
        return reply.value.json()['grounds'][0]

    def capture(name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    def copy(a,b):
        with closing(connect(tmp/a)) as db, closing(connect(tmp/b)) as save:
            db.backup(save)

    tick(0)
    with server(tmp,seed=42) as port:
        page=enter(True)
        expect(page.locator('.sf-visitor')).to_contain_text('Ground beetle')
        page.locator('[data-pack]').click()
        f=step((306,108))
        assert f['visitor']['end']==9
        tick(6)
        assert step()['workers'][4]['leg']['end']==10
        capture('pursuit')
        page.close()
    tick(20)
    with server(tmp,port,42):
        page=enter()
        expect(page.locator('.sf-report')).to_contain_text('beetle got')
        expect(page.locator('.sf-visitor')).to_contain_text('Next crop in 54s')
        capture('missed')
        copy('region.db','fed.db')
        page.close()

    for second in [65,66]:
        tick(second)
        copy('fed.db','region.db')
        with server(tmp,port,42):
            page=enter()
            expect(page.locator('.sf-pack')).to_contain_text('Straight across in 8s')
            result=step()
            assert result['visitor']['until']==114
            assert result['workers'][4]['leg']['end']==second+8
            page.close()
        tick(89)
        with server(tmp,port,42):
            page=enter()
            stock=2 if second==66 else 0
            expect(page.locator('.sf-record')).to_contain_text(f'{stock} stock brought home')
            capture('race-'+str(second))
            page.close()
            print('left at',second,'delivered',stock,flush=True)
    assert not errors,errors
    profile.close()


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
