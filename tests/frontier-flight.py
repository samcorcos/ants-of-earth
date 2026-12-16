"""Run after building. Supply tests/campaign-run.js trail --at 0 --save output as argv[1]."""
from pathlib import Path
from browser_server import game_origin
from sys import argv
from time import monotonic
from tempfile import TemporaryDirectory
from shutil import which
from playwright.sync_api import expect,sync_playwright
from frontier import server,control,order
from frontier_landing import land

with TemporaryDirectory() as folder, sync_playwright() as pw:
    tmp=Path(folder)
    def tick(t):
        (tmp/'next').write_text(str(1000000+t))
        (tmp/'next').replace(tmp/'clock')
    tick(0)
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    with server(tmp) as port:
        origin=f'http://127.0.0.1:{port}'
        storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
        context=b.new_context(storage_state=storage,viewport={'width':1280,'height':720})
        errors=[]
        p=context.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        commands=[]
        p.on('request',lambda req:commands.append(req.post_data_json) if '/api/' in req.url else None)
        p.goto(origin)
        p.locator('#territory').click()
        flight=p.locator('[data-act="sharedFlight"]')
        expect(p.locator('.mapTabs [data-act="sharedFlight"]')).to_be_in_viewport(ratio=1)
        expect(p.locator('#panel [data-act="frontier"]')).to_have_count(0)
        before=p.evaluate('JSON.stringify(debugWorld())')
        flight.click()
        expect(control(p,'join')).to_be_visible()
        assert not commands
        control(p,'leave').click()
        assert not commands
        flight.click()
        with p.expect_response(lambda r:r.url.endswith('/api/order') and r.request.post_data_json['type']=='lesson') as end:
            control(p,'join').click()
        assert end.value.ok
        me=end.value.json()['me']
        assert me['stock']==20 and me['qualified'] and me['charter']=='trail'
        assert commands[0]=={} and len(commands)==2
        assert sorted(commands[1])==['actions','key','species','type']
        assert commands[1]['actions']==['forage','defend','defend','nurse','nurse','nurse']
        assert commands[1]['species']=='trail'
        expect(control(p,'settle:6')).to_be_visible()
        if len(argv)>2:p.screenshot(path=argv[2])
        assert p.locator('#frontier').evaluate('e=>e.scrollWidth<=e.clientWidth')
        founded=order(p,'settle:6')
        assert founded['me']['stock']==12
        assert sorted(next(c for c in commands if c and c['type']=='found'))==['key','to','type']
        expect(p.locator('.ff-goal')).to_contain_text('First delivery')
        with p.expect_response(lambda r:r.url.endswith('/api/order')) as trip:
            p.locator('[data-food="2"]').click()
        assert trip.value.ok,trip.value.text()
        tick(14)
        expect(p.locator('.ff-goal')).to_contain_text('Delivered')
        with p.expect_response(lambda r:r.url.endswith('/api/order')) as teach:
            p.locator('[data-teach]').click()
        assert teach.value.ok
        expect(p.locator('.ff-goal')).to_contain_text('crew knows')
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        flight.click()
        resumed=order(p,'join')
        assert resumed['me']['id']==me['id']
        expect(p.locator('.ff-goal')).to_contain_text('crew knows')
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        assert not errors,errors
        print('PASS opt-in, normal server orders, direct landing, taught seed trail, safe return and resume')
        context.close()
    # In a day-old world neither default worker region has a vacancy. A
    # thirteenth real profile can still land and teach a supply trail.
    late=tmp/'late'
    late.mkdir()
    (late/'clock').write_text('1000000')
    with server(late, seed=72) as port:
        base=f'http://127.0.0.1:{port}'
        (late/'clock').write_text(str(1000000+86400))
        # The first request also settles 24 hours of absent AI. Record
        # that cost, and keep the short deadline for all subsequent turns.
        for i in range(12):
            client=pw.request.new_context()
            start=monotonic()
            land(client,base,join_timeout=240_000 if i==0 else 30_000)
            if i==0:
                print(f'24h cold landing took {monotonic()-start:.2f} wall seconds',flush=True)
            client.dispose()
        storage['origins'][0]['origin']=base
        context=b.new_context(storage_state=storage,viewport={'width':1280,'height':720})
        p=context.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        requests=[]
        p.on('request',lambda req:requests.append(req.url) if '/api/' in req.url else None)
        p.goto(base)
        p.locator('#brand').click()
        p.locator('#panel [data-act="frontier"]').click()
        expect(control(p,'manual')).to_be_visible()
        assert not requests
        before=p.evaluate('JSON.stringify(debugWorld())')
        control(p,'join').click()
        expect(p.locator('.f-flight')).to_contain_text('Cottonwood')
        control(p,'region:2').click()
        order(p,'settle:30')
        for step in [4,5,6]:
            order(p,'scout:'+str(step))
        taught=order(p,'teach')
        dest=next(n for n in taught['nodes'] if n['id']==30)
        assert dest['detour']['taught'] and dest['owner']==taught['me']['id']
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        assert not errors,errors
        context.close()
        print('PASS menu opt-in, crowded-world landing, worker detour and unchanged solo yard')
    # An ordinary solo launcher serves HTML, without a multiplayer API.
    with game_origin(Path(__file__).resolve().parents[1]/'dist') as address:
        storage['origins'][0]['origin']=address
        offline=b.new_page(storage_state=storage)
        offline.goto(address+'/Ants-of-Earth.html')
        offline.locator('#territory').click()
        offline.locator('[data-act="sharedFlight"]').click()
        control(offline,'join').click()
        expect(offline.locator('#frontier')).to_contain_text('node server/index.js')
        expect(offline.locator('#frontier')).to_contain_text('safe and paused')
        control(offline,'leave').click()
        expect(offline.locator('[data-act="sharedFlight"]')).to_be_visible()
        print('PASS solo launcher instructions and return to the same yard')
    b.close()
