"""Elect a queen, delegate the flight, save, reload and inspect the actual daughter."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright,expect
from browser_server import game_origin

folder=Path(argv[1])
raw=(folder/'decision.json').read_text()

def exercise(b,origin,name,phone=False):
    storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':raw}]}]}
    p=b.new_page(storage_state=storage,viewport={'width':390,'height':844} if phone else {'width':1366,'height':768},
                 is_mobile=phone,has_touch=phone)
    p.set_default_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    panel=p.locator('#panel')
    def press(loc):
        if phone:loc.tap()
        else:loc.click()
    def act(key):press(panel.locator('[data-act="'+key+'"]:visible').first)
    def atlas():press(p.locator('#territory'))
    def lineages():press(panel.locator('.mapTabs [data-act="lineages"]'))
    def shot(stage,loc):
        loc.scroll_into_view_if_needed()
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        p.screenshot(path=folder/(name+('-phone' if phone else '')+'-'+stage+'.png'))
    def stocks():
        return p.evaluate("[debugGame().sugar,debugGame().protein,debugWorld().nodes.find(n=>n.id==='forest').sim.protein]")
    try:
        p.goto(origin+'/')
        expect(p.locator('#pauseLabel')).to_be_visible()
        atlas()
        kin=name=='sierra'
        if name!='keep':
            lineages()
            before=stocks()
            offer=panel.locator('[data-act^="queen:kin-forest-"]' if kin else '[data-act="queen:1"]').first
            if kin:expect(offer).to_contain_text('son 1011')
            shot('offer',offer)
            press(offer)
            assert stocks()==[before[0]-(6 if kin else 4),before[1]-2,before[2]-int(kin)]
            p.keyboard.press('Escape')
            atlas()
        act('site:garden')
        flight=panel.locator('[data-act="found:2"]')
        forecast,sampled=('-2%','-3%') if name=='keep' else ('-4%','-5%')
        expect(flight.locator('..')).to_contain_text(forecast[1:]+' lower upkeep')
        shot('flight',flight)
        press(flight)
        p.keyboard.press('Escape')
        for _ in range(3):press(p.locator('#speed'))
        expect(p.locator('#speed')).to_contain_text('8×')
        press(p.locator('#pause'))
        p.wait_for_function('debugWorld().nodes.find(n=>n.id==="garden").owner==="us"',timeout=120000)
        press(p.locator('#pause'))
        atlas()
        act('site:garden')
        act('visit:garden')
        press(p.locator('[data-act="menu"]:visible').first)
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        atlas()
        lineages()
        if kin:
            record=panel.locator('details',has=p.locator('summary',has_text='Family record')).first
            press(record.locator('summary').first)
            expect(record).to_contain_text('Model Gen 4 · Queen 1100 / 1011 · sire 1100')
            expect(record).to_contain_text('son 1011')
            shot('record',record.locator('li',has_text='Sierra Grove male').first)
        branch=panel.locator('.branch').filter(has=p.locator('summary .branch-title',has_text='Rose Garden')).first
        press(branch.locator('summary').first)
        trace=branch.locator('.founding-trace')
        if kin:expect(trace).to_contain_text('son 1011')
        if name=='canopy':expect(trace).to_contain_text('slower with food')
        expect(trace).to_contain_text('Expected '+forecast+' · sampled '+sampled)
        shot('ancestry',trace)
        press(trace.locator('[data-act="inspect:0"]'))
        expect(panel).to_contain_text('Raised in generation '+('3' if name=='keep' else '4'))
        expect(panel).to_contain_text('Local climate '+sampled)
        p.screenshot(path=folder/(name+('-phone' if phone else '')+'-worker.png'))
        print('PASS',name,'touch' if phone else 'desktop',forecast,sampled,flush=True)
        assert not errors,errors
    finally:p.close()

with game_origin(Path.cwd()/'dist/web') as origin,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=90000)
    try:
        for mode in ['sierra','keep','canopy']:exercise(browser,origin,mode)
        exercise(browser,origin,'sierra',phone=True)
    finally:browser.close()
