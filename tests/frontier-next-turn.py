"""Two private browser profiles. Use real HTTP for opening and rival orders.
The acting player walks and chooses by clicking on the packaged page.
The stepped server clock represents the receipt times in load-next-turn.js.
"""
import gzip
import json
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import ROOT, control, order, server


def play(browser,folder,case,shots):
    departure=2 if case in ('fast','seed') else 3
    tick_path=folder/'clock'
    keys={}
    errors=[]
    a,b=[browser.new_context(viewport={'width':1366,'height':768}) for _ in range(2)]
    b.add_init_script("localStorage.setItem('ants-of-earth.1',"+json.dumps(
        gzip.decompress((ROOT/'tests/fixtures/saves/summer-v6.json.gz').read_bytes()).decode())+")")
    scope={'X-Ants-Region':'2'}
    issued=[]

    def tick(t):
        now=1000000+t
        if tick_path.exists():
            assert int(tick_path.read_text())<=now
        (folder/'next').write_text(str(now))
        (folder/'next').replace(tick_path)

    def post(ctx,**body):
        if body:
            body['key']=keys[ctx]
        response=ctx.request.post(url+'/api/'+('order' if body else 'join'),headers=scope,data=body)
        assert response.ok,response.text()
        s=response.json()
        keys[ctx]=s['me']['orderKey']
        return s

    def read(ctx):
        r=ctx.request.get(url+'/api/state',headers=scope)
        assert r.ok,r.text()
        s=r.json()
        keys[ctx]=s['me']['orderKey']
        return s

    def worker(s,index=3):
        return next(f for f in s['grounds'] if f['id']==27)['workers'][index]

    def enter():
        page=b.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url+'/',timeout=90000)
        page.locator('#brand').click()
        page.locator('#panel [data-act="frontier"]').click()
        order(page,'manual')
        if not page.locator('.ff-field').count():
            control(page,'ground:32').first.click()
        expect(page.locator('.ff-field')).to_be_visible()
        return page

    def capture(page,tag):
        if shots:
            shots.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=shots/(case+'-'+tag+'.png'))

    tick(0)
    with server(folder) as port:
        url=f'http://127.0.0.1:{port}'
        for ctx,to in [(a,28),(b,32)]:
            post(ctx)
            post(ctx,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
            post(ctx,type='found',to=to)
        page=enter()
        canvas=page.locator('.ff-field canvas').first
        canvas.scroll_into_view_if_needed()
        r=canvas.bounding_box()
        with page.expect_response('**/api/order') as response:
            page.mouse.click(r['x']+r['width']*594/900,r['y']+r['height']*378/410)
        assert response.value.ok,response.value.text()
        leg=worker(response.value.json())['leg']
        assert leg['end']==6
        tick(departure)
        post(a,type='forage',ground=27,to=28,action='move',x=594,y=32)
        tick(4)
        offer=page.locator('[data-turn]')
        expect(offer).to_contain_text('Ford reaches a bend in '+str(departure+1)+'s')
        expect(offer).to_contain_text('Your turn in 2s')
        capture(page,'offer')

        def receipt(route):
            issued.append(route.request.post_data_json)
            tick(7 if case=='late' else 6 if case=='expired' else 5)
            route.continue_()

        page.route('**/api/order',receipt)
        source=2 if case=='seed' else 0
        if case=='late':
            tick(6)
            expect(offer).to_be_hidden()
        with page.expect_response('**/api/order') as event:
            if case=='late':
                page.locator('[data-food="0"]').click()
            else:
                page.locator(f'[data-after="{source}"]').click()
        reply=event.value
        sent=issued[0].copy()
        sent.pop('key')
        if case!='late':
            assert sent==dict(type='forage',to=32,ground=27,source=source,action='after',
                              turnEnd=6,**leg['to']),sent
        if case=='expired':
            assert reply.status==409 and 'turn has passed' in reply.text()
            expect(offer).to_be_hidden()
            assert worker(read(b))['leg'] is None
        else:
            assert reply.ok,reply.text()
            if case!='late':
                assert worker(reply.json())['leg']==leg
                assert 'queue' not in worker(read(a))
                expect(offer).to_contain_text('Blue marks her next leg')
                expect(offer.locator('button').first).to_be_hidden()
        assert len(issued)==1
        capture(page,'decision')
        page.close()
    with server(folder,port):
        read(a)
        tick(departure+5)
        post(a,type='forage',ground=27,to=28,action='move',x=435,y=190)
        tick(36)
        earned=(worker(read(b))['earned'],worker(read(a),1)['earned'])
        assert earned=={'queue':(3,0),'late':(0,3),'fast':(0,3),'seed':(1,3),'expired':(0,3)}[case],earned
        if case in ('queue','seed'):
            page=enter()
            expect(page.locator('.sf-record')).to_contain_text(str(earned[0])+' stock brought home')
            expect(page.locator('[data-teach]')).to_be_enabled()
            capture(page,'return')
            page.close()
        print('PASS',case,'Heron/Ford',earned)
    assert not errors,errors
    a.close()
    b.close()


if __name__=='__main__':
    expect.set_options(timeout=30000)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        for name in (argv[1] if len(argv)>1 else 'queue').split(','):
            with TemporaryDirectory() as tmp:
                play(browser,Path(tmp),name,Path(argv[2]) if len(argv)>2 else None)
        browser.close()
