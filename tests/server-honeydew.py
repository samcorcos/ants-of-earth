"""After npm run build, run python tests/server-honeydew.py.

Use three independent browsers in a day-old AI world. The server restarts
during the second worker's journey and both original accounts reconnect.
"""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
import frontier as game
from frontier_landing import land


def play(pw, browser, tmp):
    def tick(seconds):
        stamp = tmp/'next'
        stamp.write_text(str(1_000_000 + 86400 + seconds))
        stamp.replace(tmp/'clock')

    def site(ctx, number):
        result = ctx.request.get(base+'/api/state', headers={'X-Ants-Region':'home'})
        assert result.ok, result.text()
        return next(n for n in result.json()['nodes'] if n['id']==number)

    def open_view(ctx):
        page = game.frontier(ctx, port, errors)
        page.set_default_timeout(14000)
        expect(page.locator('#f-connection')).to_have_text('Connected')
        return page

    def walk(page, home, path):
        game.control(page, f'field:{home}').click()
        for step in path:
            game.order(page, f'scout:{step}')
        game.order(page,'teach')

    errors = []
    (tmp/'clock').write_text('1000000')
    grove, cotton, rival = [browser.new_context(viewport={'width':1440,'height':900}) for _ in range(3)]
    game.LAUNCH = game.LAUNCH.replace('seed:42','seed:52')
    with game.server(tmp) as port:
        base = f'http://127.0.0.1:{port}'
        tick(0)
        players = []
        for seat in range(12):
            ctx = {2:grove,3:cotton,6:rival}.get(seat)
            client = ctx.request if ctx else pw.request.new_context()
            players.append(land(client,base))
            if not ctx:
                client.dispose()
        a, b = open_view(grove), open_view(cotton)
        expect(a.locator('.f-grid')).to_contain_text('Share aphids with Cottonwood')
        game.order(a,f'offer:{players[3]}')
        game.order(b,f'accept:{players[2]}')
        walk(a,29,[1,2,3,6])
        tick(10)
        one = game.order(a,f'tend:30:{players[3]}')
        assert one['me']['stock']==7 and site(grove,29)['guard']==4
        expect(b.locator('.f-grid')).to_contain_text('Buckeye sent Moss')
        walk(b,30,[4,5,6])
        tick(14)
        two = game.order(b,f'tend:29:{players[2]}')
        assert two['me']['stock']==7 and site(cotton,30)['guard']==4
        tick(22)
        assert 'bed' not in site(grove,29)
        a.close()
        b.close()

    with game.server(tmp,port):
        tick(25)
        a,b = open_view(grove), open_view(cotton)
        expect(a.locator('.f-grid')).to_contain_text('Shared aphids · Cottonwood')
        expect(b.locator('.f-grid')).to_contain_text('Shared aphids · Buckeye')
        assert site(grove,29)['bed']['peer']==30 and site(cotton,30)['bed']['peer']==29
        a.close()
        tick(600)
        c = open_view(rival)
        for t in (600,600,645,675):
            tick(t)
            game.control(c,'site:30').click()
            game.order(c,'claim')
        tick(687)
        held = site(cotton,30)
        assert held['owner']==players[3] and held['guard']==4
        tick(720)
        game.control(c,'site:30').click()
        game.order(c,'claim')
        tick(732)
        assert site(rival,30)['owner']==players[6]
        assert 'bed' not in site(grove,29)
        b.close()
        c.close()
        assert not errors, errors
        print('Aphid patch survived a restart and four claims. The fifth claim broke it.')


if __name__=='__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(pw,browser,Path(tmp))
        finally:
            browser.close()
