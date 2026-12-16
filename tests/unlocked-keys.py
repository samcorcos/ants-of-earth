"""Keyboard and direct worker selection respect the same rungs as the dock."""
from earned_tools import show_all
from pathlib import Path
from browser_server import serve_fixture, fixture_origin as ORIGIN
from shutil import which
from playwright.sync_api import sync_playwright,expect

build=Path(__file__).resolve().parents[1]/'dist/Ants-of-Earth.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    serve_fixture(p, build)
    p.goto(ORIGIN)
    press=p.keyboard.press
    toast=p.locator('#toast')
    panel=p.locator('#panel')
    press('Space')
    expect(p.locator('#pauseLabel')).to_be_visible()
    for key,message in [('b','six workers'),('o','Dig a chamber'),('i','Inspect'),('m','Macro view'),
                        ('f','Follow'),('c','Call'),('t','Auto'),('p','Spot a rival'),('r','Retreat')]:
        press(key)
        expect(toast).to_contain_text(message)
        expect(panel).not_to_be_visible()
    assert not p.evaluate("debugGame().ants[0].auto||document.body.classList.contains('lens')")
    q=p.evaluate('worldToScreen(debugGame().ants[0])')
    p.mouse.click(q['x'],q['y'])
    expect(toast).to_contain_text('Inspect')
    expect(panel).not_to_be_visible()
    press('v')
    expect(p.locator('#status')).to_contain_text('OBSERVING')
    press('f')
    expect(p.locator('#status')).to_contain_text('IN CONTROL')
    # A real dig earns O before the first sister and leaves B locked.
    press('Tab')
    press('k')
    press('x')
    press('x')
    press('Space')
    p.wait_for_function('debugGame().rooms===1',timeout=65000)
    press('Space')
    press('o')
    expect(panel.locator('#atlas')).to_be_visible()
    press('Escape')
    press('b')
    expect(toast).to_contain_text('six workers')
    expect(panel).not_to_be_visible()
    show_all(p)
    for key,title in [('b','Colony atlas'),('i','Worker 01'),('o','Foraging orders')]:
        press(key)
        expect(panel.locator('h1').first).to_contain_text(title)
        press('Escape')
    press('t')
    assert p.evaluate('debugGame().ants[0].auto')
    assert not errors,errors
    print('PASS locked shortcuts and worker click, survey recovery, earned Orders and veteran shortcuts')
    browser.close()
