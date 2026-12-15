"""Folsom Lake, two desktop sessions. Compare rearing again to keeping one daughter.
Run after building. Both players issue clicks, and only the test clock advances time.
"""
from contextlib import closing
from pathlib import Path
from shutil import which
from sqlite3 import connect
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from frontier import control, frontier, qualify, server

def play(browser,tmp):
    errors=[]
    profiles=[browser.new_context(viewport={'width':1280,'height':720}) for _ in range(2)]
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def backup(old,new):
        with closing(connect(tmp/old)) as db,closing(connect(tmp/new)) as save:
            db.backup(save)
    def click(p,selector):
        with p.expect_response('**/api/order') as event:
            p.locator(selector).click()
        assert event.value.ok,event.value.json()
        return event.value.json()
    def enter(p,id):
        control(p,'ground:'+str(id)).click()
        expect(p.locator('.sf-tide')).to_be_visible()

    tick(0)
    with server(tmp,seed=42) as port:
        a,b=[frontier(p,port,errors) for p in profiles]
        qualify(a,18,1)
        qualify(b,13,1)
        enter(a,18)
        click(a,'[data-food="2"]')
        tick(15)
        click(a,'[data-teach]')
        tick(120)
        expect(a.locator('.sf-family')).to_contain_text('Raise a daughter',timeout=25000)
        a.locator('.sf-family summary').click()
        click(a,'[data-mate="sun"]')
        backup('region.db','brood.db')
        a.close()
        b.close()
    for gen in (1,2):
        tick(180)
        backup('brood.db','region.db')
        with server(tmp,port,42):
            a,b=[frontier(p,port,errors) for p in profiles]
            enter(a,18)
            enter(b,13)
            expect(a.locator('.sf-family summary')).to_contain_text('Generation 1')
            a.locator('.sf-family summary').click()
            expect(a.locator('[data-mate="sun"]')).to_contain_text('7s dry')
            if gen==2:click(a,'[data-mate="sun"]')
            before=click(a,'[data-home]')['grounds'][0]['workers'][3]['earned']
            for t in range(240,841,120):
                tick(t-1)
                click(b,'[data-food="0"]')
                tick(t)
                own=click(a,'[data-food="0"]')
                me=own['grounds'][0]['workers'][3]
                assert me['cohort']['generation']==gen
                assert me['leg']['end']-t==9-gen
            tick(866)
            gained=15*gen
            expect(a.locator('.sf-record')).to_contain_text(str(before+gained)+' stock',timeout=25000)
            print('Generation',gen,'paid back',gained,'in six races')
            a.close()
            b.close()
    assert not errors,errors
    for p in profiles:p.close()

with sync_playwright() as pw, TemporaryDirectory() as directory:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    play(browser,Path(directory))
    browser.close()
