"""After building, pass an earned solo save and optionally a screenshot directory."""
import re
from pathlib import Path
from shutil import which
from sys import argv
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import server, control, order

yard = Path(argv[1]).read_text()
shots = Path(argv[2]) if len(argv)>2 else None
if shots: shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=90_000)
errors=[]

def picture(page,name):
    assert page.locator('#frontier').evaluate('e=>e.scrollWidth<=e.clientWidth')
    if shots: page.screenshot(path=shots/(name+'.png'))
    print('observed',name,flush=True)

def tick(t):
    (tmp/'next').write_text(str(1000000+t))
    (tmp/'next').replace(tmp/'clock')

def observe(page,t):
    tick(t)
    for _ in range(8):
        with page.expect_response('**/api/state') as receipt:
            pass
        assert receipt.value.ok
        s=receipt.value.json()
        if s['tick']==t:return s
    raise AssertionError('stale poll')

def send(page,selector):
    with page.expect_response('**/api/order') as receipt:
        page.locator(selector).click()
    assert receipt.value.ok,receipt.value.json().get('error')
    expect(page.locator('#f-connection')).to_have_text('Connected')
    return receipt.value.json()

def old_peach(page,name):
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    menu=page.get_by_label('Locate a saved journey')
    expect(menu).to_be_visible()
    for _ in range(2):
        if 'Earth atlas' in atlas.get_attribute('aria-label'):break
        atlas.press('-')
    expect(atlas).to_have_attribute('aria-label',re.compile('Earth atlas'))
    labels=menu.locator('option').all_text_contents()
    item=next(i for i,label in enumerate(labels) if 'Worker 1' in label and 'Peach' in label)
    menu.select_option(index=item)
    expect(atlas).to_have_attribute('aria-label',re.compile('California.*Peach'))
    for level in ['Fair Oaks','Saved route']:
        atlas.press('Enter')
        expect(atlas).to_have_attribute('aria-label',re.compile(level+'.*Peach'))
    if shots:atlas.screenshot(path=shots/(name+'.png'))
    atlas.press('g')
    print('private',name,labels[item],flush=True)
    return labels[item]

def fly(port,existing=None,inspect=False):
    origin=f'http://127.0.0.1:{port}'
    storage=existing or {'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':yard}]}]}
    ctx=browser.new_context(storage_state=storage,viewport={'width':1366,'height':768},reduced_motion='reduce')
    ctx.set_default_timeout(90_000)
    page=ctx.new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    seen=[]
    page.on('request',lambda r: seen.append(sorted(r.post_data_json)) if r.method=='POST' and '/api/' in r.url else None)
    page.goto(origin,timeout=120_000)
    page.locator('#territory').click()
    before=page.evaluate('JSON.stringify(debugWorld())')
    if inspect:old_peach(page,'00-private')
    page.locator('[data-act="sharedFlight"]').click()
    expect(control(page,'join')).to_be_visible()
    assert not seen
    with page.expect_response('**/api/join') as receipt:
        control(page,'join').click()
    assert receipt.value.ok
    if not existing:
        expect(page.locator('.f-flight')).to_be_visible()
        assert seen==[[],['actions','key','species','type']]
    return ctx,page,before,receipt.value.json()

def forester(s):
    return next(f for f in s['grounds'] if f['id']==27)['workers'][1]

def globe(page):
    control(page,'fieldBack').click()
    control(page,'atlas').click()
    panel=page.locator('[data-public-trail]')
    expect(panel).to_contain_text('Sunrise crossing · Ford')
    return panel

def play(tmp):
    tick(0)
    with server(tmp) as port:
        a,p,before,_=fly(port,inspect=True)
        expect(control(p,'settle:6')).to_be_visible()
        expect(control(p,'region:1')).to_be_visible()
        control(p,'region:2').click()
        for site in [28,30,32]:expect(control(p,'settle:'+str(site))).to_be_visible()
        picture(p,'01-approaches')
        s=order(p,'settle:28')
        assert s['me']['stock']==12
        expect(p.locator('.ff-goal')).to_contain_text('gold ledge')
        picture(p,'02-landing')
        first=send(p,'[data-river] button')
        assert forester(first)['leg']['to']=={'x':712,'y':107}
        observe(p,3)
        expect(p.locator('[data-river] button')).to_contain_text('east cache')
        send(p,'[data-river] button')
        home=observe(p,13)
        route=[{'x':712,'y':107},{'x':712,'y':205}]
        assert forester(home)['route']==route
        taught=send(p,'[data-teach]')
        assert forester(taught)['auto']
        earned=observe(p,120)
        assert forester(earned)['runs']==2
        p.locator('.sf-family summary').click()
        brood=send(p,'[data-mate="mixed"]')
        assert earned['me']['stock']-brood['me']['stock']==8
        panel=globe(p)
        expect(panel).to_contain_text('Field worker 1')
        expect(panel).to_contain_text('Taught · East seed via the ledge')
        expect(panel).to_contain_text('Daughter in 60s')
        expect(panel).to_contain_text('Low water · Seed in 6s')
        panel.scroll_into_view_if_needed()
        picture(p,'03-globe')
        p.locator('.f-index [data-front="region:1"]').click()
        expect(p.locator('.f-grid h2').first).to_have_text('Folsom Lake')
        control(p,'atlas').click()
        remote=p.locator('[data-public-trail]')
        expect(remote).to_contain_text('Daughter in 60s')
        expect(remote.locator('svg')).to_have_count(0)
        remote.locator('button').click()
        expect(p.locator('.ff-field h2')).to_have_text('Ford')
        expect(p.locator('[data-river]')).to_be_visible()
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        retained=a.storage_state()
        a.close()
        b,q,_,_=fly(port)
        control(q,'region:2').click()
        expect(control(q,'browse:28')).to_be_visible()
        expect(control(q,'settle:28')).to_have_count(0)
        expect(control(q,'settle:32')).to_be_visible()
        picture(q,'04-occupied')
        control(q,'browse:28').click()
        expect(q.locator('.f-grid')).to_contain_text('Guards unseen')
        control(q,'atlas').click()
        expect(q.locator('[data-public-trail]')).to_have_count(0)
        b.close()

    tick(205)
    with server(tmp,port=port):
        a,p,before,restored=fly(port,retained)
        worker=forester(restored)
        assert worker['route']==route and worker['cohort']['generation']==1 and worker['runs']==1
        expect(p.locator('.sf-band')).to_contain_text('Field worker 2')
        panel=globe(p)
        expect(panel).to_contain_text('Generation 1')
        expect(panel).to_contain_text('High water · Seed in 11s')
        expect(panel).to_contain_text('Field worker 2 · 1 taught delivery')
        expect(panel).to_contain_text('East seed via the ledge')
        panel.scroll_into_view_if_needed()
        picture(p,'05-next-family')
        observe(p,210)
        expect(panel).to_contain_text('High water · Seed in 6s')
        panel.locator('button').click()
        expect(p.locator('.sf-band')).to_contain_text('Field worker 2')
        expect(p.locator('[data-river]')).to_be_visible()
        picture(p,'06-same-trail')
        # A manual ledge trip can arrive exactly when the seed grows back.
        first=send(p,'[data-river] button')
        assert forester(first)['leg']['end']==213
        observe(p,213)
        expect(p.locator('[data-river] button')).to_contain_text('east cache')
        second=send(p,'[data-river] button')
        assert forester(second)['leg']['end']==216
        home=forester(observe(p,223))
        assert home['route']==route and not home['auto'] and home['earned']==worker['earned']+1
        assert forester(send(p,'[data-teach]'))['auto']
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        old_peach(p,'07-returned')
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        assert not errors,errors
        a.close()
        print('PASS private yard unchanged, two independent choices, lead, teach, rear, globe, remote return and cold successor')

with TemporaryDirectory() as folder, sync_playwright() as pw:
    tmp=Path(folder)
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    try:play(tmp)
    except Exception:
        if shots:
            for i,ctx in enumerate(browser.contexts):
                for j,page in enumerate(ctx.pages):
                    page.screenshot(path=shots/f'error-{i}-{j}.png')
        raise
    finally:browser.close()
