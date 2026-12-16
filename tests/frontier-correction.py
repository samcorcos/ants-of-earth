"""After a build, verify rejected shared orders refresh the scene once.
Real Chromium controls, HTTP listener and SQLite. Freeze the display clock
to distinguish a prompt read from the normal 750/2,000 ms timer.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, order, qualify, server


def play(browser, tmp, before):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    errors = []
    tick(0)
    with server(tmp) as port:
        rival = browser.new_context(viewport={'width':1280,'height':800})
        a = frontier(rival, port, errors)
        qualify(a, 3)
        home = browser.new_context(viewport={'width':1280,'height':800})
        home.clock.install()
        p = frontier(home, port, errors)
        qualify(p, 4)
        control(a, 'site:4').click()
        watch = order(a, 'watch')
        landing = next(r['arrival'] for r in watch['routes'] if r['type']=='watch')
        rival.close()

        control(p,'ground:4').click()
        with p.expect_response('**/api/order') as launched:
            p.locator('[data-food="2"]').click()
        assert launched.value.ok, launched.value.text()
        field = launched.value.json()['grounds'][0]
        pickup = field['workers'][field['sites'].index(4)]['leg']['end']
        expect(p.locator('#f-connection')).to_have_text('Connected')
        with p.expect_response('**/api/state') as state:
            home.clock.pause_at(datetime.now(timezone.utc)+timedelta(minutes=1))
        assert state.value.ok
        expect(p.locator('[data-food="0"]')).to_be_enabled()
        print('Seed scheduled', pickup, 'scout arrives', landing, flush=True)

        seen = []
        p.on('request',lambda req: seen.append(req.url.split('/')[-1]) if '/api/' in req.url else None)

        def refused(button, why, interval):
            seen.clear()
            with p.expect_response('**/api/order') as post:
                button.click()
            assert post.value.status==409, post.value.text()
            expect(p.locator('.f-notice')).to_contain_text(why)
            if before:
                home.clock.fast_forward(100)
                assert seen==['order'],seen
            with p.expect_response('**/api/state',timeout=10000) as get:
                home.clock.fast_forward(interval if before else 100)
            assert get.value.ok,get.value.text()
            expect(p.locator('.f-notice')).to_contain_text(why)
            home.clock.fast_forward(200)
            assert seen==['order','state'],seen
            print(why,seen,'tick',get.value.json()['tick'],flush=True)
            return get.value.json()

        tick(pickup)
        moved = refused(p.locator('[data-food="0"]'),'Let the worker finish returning.',750)
        field = moved['grounds'][0]
        assert field['workers'][field['sites'].index(4)]['returning']
        expect(p.locator('[data-food="0"]')).to_be_disabled()
        if not before:
            # The canvas still accepts a direction. A second rule
            # refusal in the same poll interval cannot start a read loop.
            with p.expect_response('**/api/order') as repeated:
                p.locator('.ff-field canvas').click(position={'x':80,'y':90})
            assert repeated.value.status==409, repeated.value.text()
            expect(p.locator('#f-connection')).to_have_text('Connected')
            home.clock.fast_forward(200)
            assert seen==['order','state','order'], seen
            print('Repeat bounded', seen, flush=True)
        control(p,'fieldBack').click()
        tick(landing)
        with p.expect_response('**/api/state') as loaded:
            home.clock.fast_forward(2200)
        assert loaded.value.ok
        clear = control(p,'sweep:4')
        expect(clear).to_be_enabled()
        tick(landing+75)
        swept = refused(clear,'No rival scouts at this nest.',2000)
        assert not next(n for n in swept['nodes'] if n['id']==4).get('watched')
        expect(clear).to_have_count(0)
        assert not errors,errors
        home.close()
        print('PASS', 'original timers' if before else 'one prompt read after either denial')


if __name__=='__main__':
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        play(browser,Path(directory),'--before' in argv)
        browser.close()
