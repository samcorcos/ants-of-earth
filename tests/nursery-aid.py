"""An earned shortage, explicit authorization, reload and cancellation."""
import gzip
from pathlib import Path
from browser_server import serve_fixture, fixture_origin as url
from shutil import which
import sys
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
default=root/'tests/fixtures/saves/rose-v3.json.gz'
source=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else gzip.open(default,'rt').read()
state={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':source}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(storage_state=state,viewport={'width':1280,'height':720})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    serve_fixture(page, root/'dist/Ants-of-Earth.html')
    page.goto(url)
    page.set_default_timeout(60000)
    page.locator('#stockWatch').click()
    panel=page.locator('#panel')
    offer=panel.locator('[data-act^="backNursery:"]').first
    expect(offer).to_be_visible()
    _,dest,donor=offer.get_attribute('data-act').split(':')
    def balance():
        return page.evaluate('id=>debugWorld().nodes.find(n=>n.id===id).sim.protein',donor)
    def plan():
        return page.evaluate('id=>debugWorld().nodes.find(n=>n.id===id).sim.nurseryAid?.from',dest)
    def convoys():
        return page.evaluate('id=>debugWorld().trips.filter(t=>t.to===id&&t.cargo==="protein").length',dest)
    before=balance()
    assert before>=6 and not plan() and not convoys()
    offer.scroll_into_view_if_needed()
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2])
    offer.click()
    assert balance()==before-3 and plan()==donor and convoys()==1
    page.reload()
    page.locator('#pauseLabel').wait_for()
    assert balance()==before-3 and plan()==donor and convoys()==1
    page.keyboard.press('b')
    panel.locator(f'[data-act="site:{dest}"]').first.click()
    cancel=panel.locator(f'[data-act="backNursery:{dest}:stop"]')
    expect(cancel).to_be_visible()
    cancel.click()
    assert not plan() and balance()==before-3 and convoys()==1
    page.reload()
    page.locator('#pauseLabel').wait_for()
    assert not plan() and balance()==before-3 and convoys()==1
    assert not errors,errors
    print('PASS',donor,dest,before,'→',balance(), 'one convoy retained after cancel and reload')
    browser.close()
