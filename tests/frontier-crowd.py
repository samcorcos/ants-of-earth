"""After npm run build, run python tests/frontier-crowd.py.

Twelve ordinary HTTP profiles land after one AI day. Chromium plays the two
countermoves for real. Only the server's wall clock is controlled.
"""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
import frontier as game


def land(client, base):
    def send(command=None):
        path = '/api/join' if command is None else '/api/order'
        result = client.post(base+path, headers={'X-Ants-Region':'home'},
                             data={} if command is None else dict(command, key=state['me']['orderKey']))
        assert result.ok, result.text()
        return result.json()

    state = send()
    for action in ['forage','defend','defend','nurse','nurse','nurse']:
        state = send(dict(type='yard', action=action))
    state = send(dict(type='found', to=state['me']['landing']['id']))
    return send(dict(type='outpost', enabled=True))['me']['id']


def play(pw, browser, tmp):
    def tick(seconds):
        temp = tmp/'next'
        temp.write_text(str(1_000_000+86400+seconds))
        temp.replace(tmp/'clock')

    def state(ctx):
        return ctx.request.get(base+'/api/state', headers={'X-Ants-Region':'home'}).json()

    def site(ctx, number):
        return next(n for n in state(ctx)['nodes'] if n['id']==number)

    errors = []
    (tmp/'clock').write_text('1000000')
    defender = browser.new_context(viewport={'width':1440,'height':900})
    founder = browser.new_context(viewport={'width':1280,'height':800})
    game.LAUNCH = game.LAUNCH.replace('seed:42','seed:72')
    with game.server(tmp) as port:
        base = f'http://127.0.0.1:{port}'
        tick(0)
        people = []
        for seat in range(12):
            ctx = {0:defender, 2:founder}.get(seat)
            client = ctx.request if ctx else pw.request.new_context()
            people.append(land(client, base))
            if not ctx:
                client.dispose()
        assert len(set(people)) == 12
        tick(30)
        phone = defender.new_page()
        phone.on("pageerror", lambda error: errors.append(str(error)))
        phone.goto(base)
        phone.locator('#clock [data-act="menu"]').click()
        phone.locator('[data-act="frontier"]').click()
        expect(phone.locator('.f-warning')).to_contain_text('2 claims together')
        expect(phone.locator('.f-warning')).to_contain_text('Pebbles → Root → Stores')
        game.control(phone,'field:135').click()
        for t, step in [(32,4),(34,5),(36,6)]:
            tick(t)
            game.order(phone,f'scout:{step}')
        tick(37)
        game.order(phone,'teach')
        tick(41)
        home = site(defender,135)
        assert home['owner']==people[0] and home['guard']==4 and home['detour']['uses']==1
        phone.close()
        tick(45)
        page = game.frontier(founder, port, errors)
        inspect = game.control(page,'alert:161')
        expect(inspect).to_contain_text('Inspect Okinawa Verge')
        before = state(founder)['me']
        inspect.click()
        expect(page.locator('.f-grid')).to_contain_text('Sending 2 now costs 10 stock and leaves 1 at home')
        assert state(founder)['me']['orderKey']==before['orderKey']
        game.order(page,'claim')
        inspect.click()
        game.order(page,'claim')
        assert site(founder,162)['guard']==1
        tick(90)
        assert site(founder,161)['guard']==2
        inspect.click()
        game.order(page,'claim')
        tick(115)
        expect(game.control(page,'site:161')).to_contain_text('Yours',timeout=15000)
        assert site(founder,161)['owner']==people[2]
        page.close()
        assert not errors, errors
        print('Rift Pool held with 4 guards. Okinawa Verge fell after three claims.')


if __name__=='__main__':
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(pw,browser,Path(tmp))
        finally:
            browser.close()
