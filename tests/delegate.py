"""After npm run build, use an earned supply checkpoint or a kin-flight race landing.
node tests/delegation-diff.js --fixture /tmp/landing.json
python3 tests/delegate.py /tmp/landing.json [screenshot.png]
"""
import json
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright, expect

url='http://localhost'
save=Path(argv[1]).read_text()
realm=json.loads(save)['realm']
target='creek' if realm['active']=='house' else 'house'
initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(storage_state=initial,viewport={'width':1366,'height':768})
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.goto(url)
    def button(action):
        return p.locator(f'#panel [data-act="{action}"]:visible')
    def atlas():
        p.keyboard.press('b')
        p.locator(f'.places [data-act="site:{target}"]').click()
    expect(p.locator('#pauseLabel')).to_be_visible()
    atlas()
    button('delegate:'+target).click()
    expect(p.locator('#panel')).to_contain_text('Stop delegated care')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    p.keyboard.press('Space')
    care=f"debugWorld().nodes.find(n=>n.id==='{target}').sim.care"
    p.wait_for_function(care+'?.active')
    p.keyboard.press('Space')
    started=p.evaluate(care+'.start')
    atlas()
    button('visit:'+target).click()
    assert p.evaluate('debugWorld().active')==target
    p.keyboard.press('Space')
    now=p.evaluate('debugWorld().time')
    p.wait_for_function('t=>debugWorld().time>t+2',arg=now)
    p.keyboard.press('Space')
    assert p.evaluate(care+'.active') and p.evaluate(care+'.start')==started
    atlas()
    expect(p.locator('#panel')).to_contain_text('Care continues during visits')
    if len(argv)>2:
        button('delegate:'+target).scroll_into_view_if_needed()
        p.screenshot(path=argv[2])
    button('delegate:'+target).click()
    assert not p.evaluate(care+'.active')
    assert not errors, errors
    print('PASS delegated remotely, reloaded, visited without resetting care, stopped in person')
    browser.close()
