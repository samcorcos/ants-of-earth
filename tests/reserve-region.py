"""A field check after node tests/policies.js --reserve-region --out=/tmp/reserve.

Run python tests/reserve-region.py /tmp/reserve. No state writes or simulated
clock after restore. The response time to the alarm can change the outcome.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect
from browser_server import fixture_origin, serve_fixture

parser = ArgumentParser()
parser.add_argument('folder', type=Path)
parser.add_argument('--width',type=int,default=1024)
parser.add_argument('--shots', type=Path)
parser.add_argument('--cycle', action='store_true')
args=parser.parse_args()
if args.shots:
    args.shots.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
raw=(args.folder/'pilot-settled.json').read_text()
state={'cookies': [], 'origins':[{'origin':fixture_origin, 'localStorage':[
        {'name':'ants-of-earth.1','value':raw}]}]}
expect.set_options(timeout=40000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu'])
    p=browser.new_page(storage_state=state,viewport={'width':args.width,'height':768})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(120000)
    serve_fixture(p,root/'dist/Ants-of-Earth.html')
    p.goto(fixture_origin+'/',timeout=150000)
    press=p.keyboard.press
    panel=p.locator('#panel')
    def snap(name):
        print(name,p.evaluate("""() => {
            const s=debugGame(),w=debugWorld()
            return [s.tick/30,s.sugar,s.reserve,s.stats,w.log.at(-1)?.text,
              s.ants.filter(a=>!a.rival&&a.load).map(a=>a.number)]
        }"""),flush=True)
        if args.shots:
            p.screenshot(path=args.shots/(name+'.png'))
    def reserve(act,text,shot):
        button=panel.locator('[data-act="'+act+':home"]')
        if not button.is_visible():
            panel.get_by_text('Sugar reserve',exact=True).click()
        expect(button).to_contain_text(text)
        button.scroll_into_view_if_needed()
        expect(button).to_be_in_viewport(ratio=.95)
        snap(shot)
        button.click()

    expect(p.locator('#pauseLabel')).to_be_visible()
    p.locator('#territory').click()
    snap('01-settled')
    expect(panel).to_contain_text('Pantry Lane · Review contest')
    if args.cycle:
        reserve('reserve','Fix at 32','02-target')
        reserve('reserve','Fix at 12','03-cycle')
    else:
        reserve('reserve12','Fix at 12 sugar · ~90s of upkeep','02-direct')
        expect(panel).to_contain_text('Target 12 sugar. Current trips continue.')
        snap('03-fixed')
    expect(panel.locator('[data-act="autoReserve:home"]')).to_be_visible()
    assert p.evaluate('debugGame().reserve===12&&debugGame().tick===1453*30')
    press('Escape')
    for _ in range(3):
        press('x')
    expect(p.locator('#speed')).to_have_text('8×')
    press('Space')
    p.wait_for_function('debugGame().tick>=1560*30',timeout=240000)
    press('x')
    expect(p.locator('#distress')).to_contain_text('Raid · Oak Hollow',timeout=180000)
    press('Space')
    snap('04-alarm')
    p.locator('#territory').click()
    expect(panel).to_contain_text('Red raid → Oak Hollow · entry')
    reserve('autoReserve','Resume Auto','05-resume')
    expect(panel.locator('[data-act="reserve12:home"]')).to_be_visible()
    assert p.evaluate('debugGame().reserve==null')
    press('Escape')
    press('x')
    press('x')
    press('Space')
    p.wait_for_function('debugGame().tick>=1634*30',timeout=180000)
    press('Space')
    snap('06-entrance')
    assert p.evaluate("debugWorld().log.some(e=>e.time>1587&&/scattered Red|Red took/.test(e.text))")
    print('Red',p.evaluate("debugWorld().log.slice(-3).map(e=>e.text)"),flush=True)
    assert not errors,errors
    browser.close()
