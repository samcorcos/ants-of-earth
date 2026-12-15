"""Pass a campaign save earned by a completed species finale with a mastered port."""
import argparse
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('--phone',action='store_true')
parser.add_argument('--honolulu',action='store_true')
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--dist',type=Path,default=root/'dist')
args=parser.parse_args()
folder=args.screenshots
if folder:folder.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
expect.set_options(timeout=35000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    shape={'width':390,'height':844} if args.phone else {'width':1280,'height':800}
    page=browser.new_page(viewport=shape,is_mobile=args.phone,has_touch=args.phone,storage_state=state)
    def activate(locator):
        if args.phone:locator.tap()
        else:locator.click()
    page.set_default_timeout(65000)
    errors=[]
    page.on('pageerror',lambda e:(errors.append(str(e)),print(str(e),flush=True)))
    page.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    page.goto(origin+'/')
    def snap(name):
        if folder:
            page.screenshot(path=folder/(name+'.jpg'))
    def watch():
        if args.phone:activate(page.locator('[data-act="campaign"]:visible').first)
        else:page.keyboard.press('b')
        activate(page.locator('[data-act="missions"]:visible').first)
        activate(page.locator('[data-act="pacific"]:visible').first)
        expect(page.locator('#pacific')).to_be_visible()
    def hit(key):
        activate(page.locator('#pacific [data-sea="'+key+'"]'))
    watch()
    start=page.evaluate('debugWorld().tick')
    expect(page.locator('[data-sea=islands]')).to_be_visible()
    snap('01-world')
    hit('islands')
    snap('02-islands')
    hit('honolulu' if args.honolulu else 'hilo')
    page.wait_for_timeout(2150)
    assert page.evaluate('document.getElementById("pacific").scrollWidth<=document.getElementById("pacific").clientWidth')
    assert page.locator('[data-sea=launch]').evaluate('button=>button.getBoundingClientRect().bottom<=button.closest("dialog").getBoundingClientRect().bottom')
    expect(page.locator('#pacific .pc-panel')).to_contain_text('83% speed' if args.honolulu else '42% speed')
    snap('03-route')
    hit('beach' if args.honolulu else 'road')
    assert page.evaluate('debugWorld().tick')==start
    hit('launch')
    expect(page.locator('#pacific')).to_contain_text('already at sea')
    snap('04-voyage')
    for _ in range(3):hit('speed')
    page.wait_for_function("debugWorld().pacific.phase==='survey'")
    page.wait_for_timeout(2100)
    snap('05-arrival')
    hit('follow')
    snap('06-worker')
    hit('pause')
    mid=page.evaluate('debugWorld().pacific')
    assert mid['route']==('beach' if args.honolulu else 'road')
    hit('exit')
    page.reload()
    watch()
    assert page.evaluate('debugWorld().pacific')==mid
    snap('07-reload')
    for _ in range(3):hit('speed')
    hit('pause')
    hit('exit')
    page.wait_for_function('debugWorld().pacific.history.length>=1',timeout=120000)
    page.keyboard.press('Space')
    watch()
    result=page.evaluate('debugWorld().pacific.history[0]')
    assert result['early'],result
    assert page.evaluate('debugWorld().won&&debugWorld().nodes.length===7')
    snap('08-learned')
    page.keyboard.press('Escape')
    expect(page.locator('#pacific')).to_have_count(0)
    assert not errors,errors
    print('Voyage, island, save, autonomous return, mainland preserved',result,flush=True)
    browser.close()
