"""After a build. Run with late, early, recall, stay, wait or home.
Two synthetic Chromium profiles. Real listener, worker orders and SQLite.
Only the shared clock is stepped. The solo repeat is earned independently.
"""
import gzip
import json
from pathlib import Path
from shutil import which
from subprocess import check_output
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import ROOT, control, order, server


def play(browser, tmp, case, shots):
    tie=case in ('wait','home')
    veteran=case not in ('stay','home')
    assert tie or case in ('late','early','recall','stay')
    errors=[]
    expect.set_options(timeout=30000)
    a,b=[browser.new_context(viewport={'width':1366,'height':768}) for _ in range(2)]

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def post(ctx,t,**cmd):
        tick(t)
        route='order' if cmd else 'join'
        if cmd:cmd['key']=keys[ctx]
        r=ctx.request.post(base+'/api/'+route,data=cmd,headers={'X-Ants-Region':'2'})
        assert r.ok,r.text()
        s=r.json()
        keys[ctx]=s['me']['orderKey']
        return s

    def read(ctx):
        r=ctx.request.get(base+'/api/state',headers={'X-Ants-Region':'2'})
        assert r.ok,r.text()
        return r.json()

    def land(ctx,t,to):
        post(ctx,t)
        post(ctx,t,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
        return post(ctx,t,type='found',to=to)['me']['id']

    def move(t,x,y):
        return post(a,t,type='forage',ground=27,to=28,action='move',x=x,y=y)

    def worker(s,index=1):
        return next(f for f in s['grounds'] if f['id']==27)['workers'][index]

    def field(page,site):
        if not page.locator('.ff-field').count():
            control(page,'ground:'+str(site)).first.click()
        expect(page.locator('.ff-field')).to_be_visible()

    def capture(page,tag):
        if shots:
            shots.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=shots/(case+'-'+tag+'.png'))

    keys={}
    tick(0)
    with server(tmp) as port:
        base=f'http://127.0.0.1:{port}'
        ford=land(a,0,28)
        move(0,594,32)
        move(5,435,190)
        post(a,26,type='forage',ground=27,to=28,action='teach')
        move(28,712,107)
        move(31,712,205)
        post(a,44,type='forage',ground=27,to=28,action='teach')
        heron=land(b,44,32)
        if tie:
            prior=post(a,81,type='claim',**{'from':28,'to':27})
        else:
            post(a,81,type='watch',**{'from':28,'to':32})
            prior=post(a,86,type='raid',**{'from':28,'to':32})
        assert worker(prior)['picked']==81 and worker(prior)['load']==3
        # Carry just the local repeat through the genuine invitation.
        initial=gzip.decompress((ROOT/'tests/fixtures/saves/summer-v6.json.gz').read_bytes()).decode()
        yard=initial if not veteran else check_output(['node','tests/first-route-save.js'],cwd=ROOT,text=True)

        def enter(ctx,yard):
            page=ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script("localStorage.setItem('ants-of-earth.1',"+json.dumps(yard)+")")
            page.goto(base+'/',timeout=90000)
            page.locator('#brand').click()
            page.locator('#panel [data-act="frontier"]').click()
            order(page,'manual')
            return page

        page=enter(a,yard)
        field(page,28)
        offer=page.locator('[data-after-load]')
        plan=offer.locator('select')
        suggested='crop' if veteran else 'home'
        expect(plan).to_have_value(suggested)
        if not veteran:
            expect(offer).not_to_contain_text('Solo worker')
            assert plan.locator('option[value="crop"]').is_enabled()
        else:
            expect(offer).to_contain_text('worker 2 repeated 2 loads')
        expect(offer).to_contain_text('No refund')
        expect(offer.locator('button')).to_contain_text('1 stock')
        if case=='recall':
            plan.focus()
            page.keyboard.press('ArrowDown')
            expect(plan).to_have_value('recall')
        offer.scroll_into_view_if_needed()
        capture(page,'choose')
        if case!='stay':
            with page.expect_response('**/api/order') as event:
                offer.locator('button').click()
            r=event.value
            assert r.ok,r.text()
            sent=r.request.post_data_json
            sent.pop('key')
            assert sent==dict(type='forage',to=28,ground=27,action='switch',picked=81,source=0,
                              plan='recall' if case=='recall' else suggested),sent
            assert r.json()['me']['stock']==prior['me']['stock']-1
            assert worker(r.json())['leg']==worker(prior)['leg']
            expect(offer).to_be_hidden()
        page.close()

    with server(tmp,port):
        # Cold restore in the middle of the paid return. The other player
        # can see the seed and worker, not the choice for the next harvest.
        foreign=worker(read(b))
        assert foreign['load']==3 and not {'paths','route','wait','duty','picked'}&foreign.keys()
        tick(88 if tie else 89)
        page=enter(b,initial)
        field(page,32)
        canvas=page.locator('.ff-field canvas')
        canvas.scroll_into_view_if_needed()
        box=canvas.bounding_box()
        with page.expect_response('**/api/order') as event:
            page.mouse.click(box['x']+box['width']*594/900,box['y']+box['height']*378/410)
        assert event.value.ok,event.value.text()
        turn=94 if tie else 95
        assert worker(event.value.json(),3)['leg']['end']==turn

        def race():
            tick(turn)
            with page.expect_response('**/api/order') as event:
                page.locator('[data-food="0"]').click()
            assert event.value.ok,event.value.text()
            assert worker(event.value.json(),3)['leg']['end']==turn+6

        if tie:
            race()
        else:
            tick(95 if case in ['stay','late'] else 92)
        sight=read(b)
        assert worker(sight)['away']==(case!='stay')
        # Wait for the shared field to paint this tick before attacking.
        tide=next(f for f in sight['grounds'] if f['id']==27)['changeIn']
        expect(page.locator('.sf-tide')).to_contain_text(f'Wet for {tide}s')
        capture(page,'departure')
        control(page,'fieldBack').click()
        capture(page,'rival')
        for _ in range(2):
            control(page,'site:28').click()
            order(page,'claim')
        if not tie:
            control(page,'site:32').click()
            field(page,32)
            race()
        tick(119)
        result=read(a)
        site=next(n for n in result['nodes'] if n['id']==28)
        assert site['owner']==(heron if case=='early' else ford),site
        if tie:
            assert site['guard']==(0 if veteran else 1)
            tick(163)
            result=read(a)
            assert worker(result)['earned']==(8 if veteran else 5)
        stock=result['me']['stock']
        assert stock=={'late':49,'early':42,'stay':46,'recall':45,'wait':58,'home':55}[case],stock
        rival=read(b)
        assert worker(rival,3)['earned']==(4 if tie or case in ['stay','recall'] else 0)
        print('PASS',case,'Ford owner',site['owner'],'original stock',stock,'Heron earned',worker(rival,3)['earned'])
        page.close()
    assert not errors,errors
    a.close()
    b.close()


if __name__=='__main__':
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        play(browser,Path(folder),argv[1] if len(argv)>1 else 'late',Path(argv[2]) if len(argv)>2 else None)
        browser.close()
