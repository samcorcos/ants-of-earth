"""After building, python3 tests/frontier-trial.py [--screenshots DIR].
Two separate profiles. Solo victories are prepared by the ordinary helper.
Everything after the frontier menu uses the shipped game and loopback server.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, server


def play(browser, tmp, shots):
    errors = []
    players = [browser.new_context(viewport={'width': 1280, 'height': 720}) for _ in range(2)]
    (tmp/'clock').write_text('1000000')

    def capture(page, name):
        if shots:
            page.wait_for_timeout(400)
            page.screenshot(path=shots/(name+'.png'))

    def follow(page, path):
        for step in path:
            control(page, 'stride:'+step).click()

    with server(tmp) as port:
        a, b = (frontier(ctx, port, errors) for ctx in players)
        for page in [a,b]:
            control(page,'trial').click()
            follow(page,'afant')
            expect(page.locator('.ft-store')).to_contain_text('4 / 7')
        expect(a.locator('.ft-warning')).to_contain_text('Nest')
        expect(b.locator('.ft-warning')).to_contain_text('Fern')
        capture(a, 'gate')
        capture(b, 'fern')
        for page in [a,b]:
            follow(page,'nnnn')
        expect(control(a,'yardRun')).to_be_visible()
        expect(control(b,'yardRun')).to_be_hidden()
        expect(b.locator('.ft-next')).to_contain_text('Red intercepted')
        capture(b, 'fail')
        control(b,'trial').click()
        follow(b,'bpbntbb')
        capture(b, 'stem')
        follow(b,'nn')
        expect(b.locator('.ft-store')).to_contain_text('7 / 7')
        first = order(a,'yardRun')
        second = order(b,'yardRun')
        for state in [first,second]:
            assert state['me']['qualified'] and state['me']['stock']==20
            assert state['me']['home']['brood']==3
            assert all('home' not in p for p in state['players'])
        assert first['me']['id'] != second['me']['id']
        control(a,'site:5').click()
        order(a,'found')
        a.close()
        b.close()
    with server(tmp,port):
        a,b = (frontier(ctx,port,errors) for ctx in players)
        expect(control(a,'site:5')).to_contain_text('Yours')
        expect(control(b,'site:5')).to_contain_text(first['me']['name'])
        control(b,'site:6').click()
        after=order(b,'found')
        assert after['me']['stock']==12 and after['me']['home']==second['me']['home']
        print('Two private crossings, Red interception, retry, restart, two landings passed.')
    assert not errors,errors
    for ctx in players:
        ctx.close()


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--screenshots',type=Path)
    options=parser.parse_args()
    if options.screenshots:
        options.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        play(browser,Path(folder),options.screenshots)
        browser.close()
