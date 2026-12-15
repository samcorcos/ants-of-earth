"""Run after tests/recovery.js and npm run build, passing the collapsed save."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright, expect

url='http://localhost'
save=Path(argv[1]).read_text()
initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
with sync_playwright() as pw:
    expect.set_options(timeout=35000)
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(storage_state=initial,viewport={'width':1366,'height':768})
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.goto(url)
    panel=p.locator('#panel')
    def click(key):
        panel.locator(f'.dispatch [data-act="{key}"]:visible').click()
    def atlas():
        p.keyboard.press('b')
        panel.locator('.places [data-act="site:desert"]').click()
    def run_until(condition):
        p.keyboard.press('Space')
        p.wait_for_function(condition,timeout=150000)
        p.keyboard.press('Space')
        atlas()
    expect(p.locator('#pauseLabel')).to_be_visible()
    atlas()
    expect(panel).to_contain_text('Last worker · sugar exhausted')
    expect(panel).to_contain_text('4/6 workers')
    expect(panel).to_contain_text('Pupae due in')
    if len(argv)>2:p.screenshot(path=argv[2])
    click('prepareRoom:creek')
    click('supply:creek')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate("debugWorld().trips.some(t=>t.kind==='supply'&&t.to==='creek')")
    creek="debugWorld().nodes.find(n=>n.id==='creek').sim"
    for _ in range(3):p.keyboard.press('x')
    run_until(creek+'.rooms>=2')
    click('move1:creek')
    click('prepareFlight:creek')
    assert p.evaluate("debugWorld().active==='creek'")
    p.keyboard.press('Escape')
    run_until(creek+'.ants.filter(a=>!a.rival).length>=6')
    click('found:0')
    expect(panel).to_contain_text('Queen in flight')
    p.keyboard.press('Escape')
    run_until("debugWorld().nodes.find(n=>n.id==='desert').owner==='us'")
    expect(panel).to_contain_text('Visit Mojave Wash')
    click('visit:desert')
    assert p.evaluate("debugWorld().active==='desert'")
    assert not errors,errors
    print('Mojave resettled',p.evaluate('debugWorld().time'))
    browser.close()
