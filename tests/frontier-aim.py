"""Earn and replay a small turn through the same real claim. Use after building."""
from contextlib import closing
from pathlib import Path
from shutil import which
from sqlite3 import connect
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright
from frontier import control,frontier,server

shots=Path(argv[1]) if len(argv)>1 else None
if shots:shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=180_000)

def play(browser,tmp):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def capture(name):
        if shots:page.screenshot(path=shots/(name+'.png'))
    def copy(source,dest):
        with closing(connect(tmp/source)) as a,closing(connect(tmp/dest)) as b:a.backup(b)
    def get(ctx,t):
        tick(t)
        r=ctx.request.get(root+'state',headers=headers)
        assert r.ok and r.json()['tick']==t
        return r.json()
    def post(ctx,t,**cmd):
        tick(t)
        if cmd:cmd['key']=get(ctx,t)['me']['orderKey']
        r=ctx.request.post(root+('order' if cmd else 'join'),headers=headers,data=cmd)
        assert r.ok,r.json().get('error')
        return r.json()
    def launch(ctx,t,site):
        post(ctx,t)
        post(ctx,t,type='lesson',species='trail',actions=['forage','defend','defend','nurse','nurse','nurse'])
        return post(ctx,t,type='found',to=site)['me']['id']
    def send(perform):
        with page.expect_response('**/api/order') as receipt:perform()
        s=receipt.value.json()
        assert receipt.value.ok,s.get('error')
        return s
    def worker(s):
        return next((f['workers'][1] for f in s.get('grounds',[]) if f['id']==27),None)
    def gate(s):
        return next(n for n in s['nodes'] if n['id']==28)
    def open_ford():
        page=frontier(a,port,errors)
        control(page,'ground:28').first.click()
        expect(page.locator('[data-aim]')).to_be_visible()
        return page,page.locator('.sf-closeup strong'),page.locator('[data-river] button')
    headers={'X-Ants-Region':'2'}
    inside={'x':705,'y':111}
    errors=[]
    a,b=[browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce') for _ in range(2)]
    for ctx in [a,b]:ctx.set_default_timeout(240_000)
    tick(0)
    with server(tmp) as port:
        root=f'http://127.0.0.1:{port}/api/'
        us=launch(a,0,28)
        page,hint,collect=open_ford()
        key=page.keyboard.press
        key('f')
        expect(hint).to_contain_text('Worker 1')
        expect(hint).to_contain_text('Back in 13s')
        key('Escape')
        expect(hint).to_be_hidden()
        expect(page.locator('[data-aim]')).to_be_visible()
        key('f')
        for _ in range(7):key('ArrowLeft')
        for _ in range(4):key('ArrowDown')
        expect(hint).to_contain_text('←7 ↓4')
        expect(hint).to_contain_text('Seed in 5s · Back in 12s')
        assert worker(get(a,0)) is None
        capture('00-aim')
        first=send(lambda:key('Enter'))
        assert worker(first)['leg']['to']==inside
        expect(page.locator('[data-aim]')).to_be_hidden()
        tick(3)
        expect(collect).to_have_text('Take east cache')
        assert worker(send(collect.click))['leg']['end']==5
        rival=launch(b,13,32)
        teach=page.locator('[data-teach]')
        expect(teach).to_be_enabled()
        recorded=worker(send(teach.click))
        assert recorded['route'][0]==inside and recorded['earned']==1
        page.close()
        copy('region.db','learned.db')
        for t in [120,210]:post(a,t,type='rear',to=28,source='mixed')
        budget=post(a,210,type='claim',to=27,**{'from':28})
        assert gate(budget)['guard']==5
    copy('region.db','base.db')
    for fine in [True,False]:
        copy('base.db','region.db')
        tick(210)
        with server(tmp,port):
            page,hint,collect=open_ford()
            canvas=page.locator('.ff-layout>div>canvas')
            name='fine' if fine else 'snap'
            if fine:
                page.locator('[data-aim]').click()
                for _ in range(4):page.keyboard.press('ArrowDown')
                page.keyboard.press('ArrowLeft')
                expect(hint).to_contain_text('flood strips the load')
                capture('01-risk')
                lens=page.locator('.sf-closeup canvas')
                box=lens.bounding_box()
                lens.click(position={'x':box['width']*(.5-7/62),'y':box['height']*(.5+4/62)})
                expect(hint).to_contain_text('←7 ↓4 · Worker 2')
                expect(hint).to_contain_text('Back in 12s')
                capture('02-choice')
                moved=send(page.locator('[data-walk]').click)
            else:
                # The same physical aim on the main board keeps the easy center.
                box=canvas.bounding_box()
                moved=send(lambda:canvas.click(position={'x':box['width']*705/900,'y':box['height']*111/410}))
            turn=inside if fine else {'x':712,'y':107}
            assert worker(moved)['leg']['to']==turn
            assert not worker(moved)['auto'] and gate(moved)['guard']==4
            attack=post(b,211,type='claim',to=28,**{'from':32})
            assert 'route' not in worker(attack)
            tick(213)
            report=page.locator('.sf-report')
            expect(report).to_contain_text('1s before the claim' if fine else 'loaded return would tie')
            expect(collect).to_have_text('Take east cache')
            expect(collect).to_be_in_viewport()
            capture('03-'+name)
            take=send(collect.click)
            assert worker(take)['leg']['end']==(215 if fine else 216)
            returning=worker(get(a,219))
            assert returning['leg']['end']==(222 if fine else 223)
            expect(report).to_contain_text('Due 1s before' if fine else 'Gate tie')
            capture('04-'+name)
            end=get(a,224)
            if fine:
                assert gate(end)['owner']==us and gate(end)['guard']==0
                assert worker(end)['earned']==6 and gate(end)['family']['brood']['generation']==2
            else:
                assert gate(end)['owner']==rival and worker(end) is None
                expect(page.locator('#frontier main')).to_contain_text('changed hands')
            page.close()
            print('PASS',name,'turn',turn,'home due',returning['leg']['end'],'held',fine,flush=True)
    # Replay the first learned crossing in a different contest. Make it a
    # spare for fruit and decide at the moment when one second matters.
    copy('learned.db','region.db')
    tick(120)
    with server(tmp,port):
        def move(ctx,site,t,x,y):
            return post(ctx,t,type='forage',action='move',to=site,ground=27,x=x,y=y)
        post(a,120,type='rear',to=28,source='mixed')
        move(a,28,128,594,32)
        move(a,28,133,435,190)
        post(a,152,type='forage',action='teach',ground=27,to=28)
        post(a,152,type='policy',policy='harvest')
        tick(183)
        page=frontier(a,port,errors)
        control(page,'atlas').click()
        card=page.locator('[data-public-trail]')
        cost='Worker 2 via your turn · 12s round trip now. Back by the fallen fruit check in 12s.'
        expect(card).to_contain_text(cost)
        card.scroll_into_view_if_needed()
        capture('05-spare-atlas')
        card.locator('button').click()
        hint=page.locator('.sf-orders')
        expect(hint).to_contain_text(cost)
        duty=page.locator('[data-duty]')
        hint.scroll_into_view_if_needed()
        expect(duty).to_be_in_viewport()
        capture('06-spare-choice')
        assert worker(send(duty.click))['leg']['to']==inside
        assert worker(get(a,195))['leg']['to']=={'x':594,'y':32}
        move(b,32,197,594,378)
        move(b,32,203,435,190)
        post(a,210,type='rear',to=28,source='mixed')
        result=get(a,227)
        assert worker(result)['earned']==11
        rival_ground=next(f for f in get(b,227)['grounds'] if f['id']==27)
        assert rival_ground['workers'][3]['earned']==0
        assert 'paths' not in rival_ground['workers'][1]
        page.close()
        print('PASS followed exact spare from Atlas, arrived at 195 and won both crops',flush=True)
    assert not errors,errors
    a.close()
    b.close()

with TemporaryDirectory() as folder,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:play(browser,Path(folder))
    except Exception:
        if shots:
            for ctx in browser.contexts:
                for page in ctx.pages:page.screenshot(path=shots/'error.png')
        raise
    finally:browser.close()
