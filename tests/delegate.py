"""Mobile Atlas management from a -race-landing save made by kin-flight.js."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright,expect

url='http://localhost'
initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(storage_state=initial,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.goto(url)
    def atlas():
        p.locator('#territory').tap()
        p.locator('.places [data-act="site:creek"]').tap()
    def toggle():
        p.locator('[data-act="delegate:creek"]').tap()
    expect(p.locator('#pauseLabel')).to_be_visible()
    atlas()
    toggle()
    expect(p.locator('#panel')).to_contain_text('Stop delegated care')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    p.locator('#pause').tap()
    test="debugWorld().nodes.find(n=>n.id==='creek').sim.care?.active"
    p.wait_for_function(test)
    atlas()
    expect(p.locator('.dispatch')).to_contain_text('While you are away')
    if len(argv)>2:
        p.locator('[data-act="delegate:creek"]').scroll_into_view_if_needed()
        p.screenshot(path=argv[2])
    toggle()
    assert not p.evaluate(test)
    assert p.evaluate("debugWorld().active==='house'")
    print('PASS delegated care starts on reload and stops remotely from Pantry Lane')
    b.close()
