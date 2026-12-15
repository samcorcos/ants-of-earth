"""After building, play a deep bed from a real post-heat Leafcutter campaign."""
import argparse
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser()
args.add_argument('--screenshots',type=Path)
args.add_argument('--dist',type=Path,default=root/'dist')
args.add_argument('--fixture',type=Path)
opt=args.parse_args()
if opt.screenshots:opt.screenshots.mkdir(exist_ok=True,parents=True)
with TemporaryDirectory() as d, sync_playwright() as pw:
    fixture=opt.fixture or Path(d)/'earned.json'
    if not opt.fixture:
        run(['node','tests/campaign-run.js','fungus','--at','430','--save',fixture],cwd=root,check=True)
    from browser_server import fixture_origin as origin
    storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':fixture.read_text()}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':800},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(body=(opt.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    p.goto(origin)
    def snap(name):
        if opt.screenshots:p.screenshot(path=opt.screenshots/(name+'.png'))
    def bed():
        # Fixed nest projection at 1280x800. Select the chamber, not an ant.
        p.mouse.click(799,400)
        expect(p.locator('[data-act="lineage:energy"]')).to_be_visible(timeout=12000)
    def order(name):
        p.locator('[data-act="lineage:'+name+'"]').click()
    expect(p.locator('#pauseLabel')).to_be_visible()
    if p.evaluate('debugWorld().active')!='home':
        p.keyboard.press('b')
        p.locator('#panel [data-act="site:home"]').first.click()
        p.locator('#panel [data-act="visit:home"]').first.click()
    assert p.evaluate('debugWorld().active')=='home'
    p.keyboard.press('Tab')
    expect(p.locator('#scene')).to_contain_text('View yard')
    snap('ordinary')
    bed()
    order('energy')
    p.locator('[data-act="lineage:bed-start"]').scroll_into_view_if_needed()
    snap('forecast')
    order('bed-start')
    assert p.evaluate('debugGame().lineage.economy.deep.policy')=='energy'
    p.keyboard.press('Escape')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().lineage.economy.deep.mold>57',timeout=120000)
    p.keyboard.press('Space')
    expect(p.locator('#pauseLabel')).to_be_visible()
    snap('mold')
    bed()
    p.locator('[data-act="lineage:bed-trim"]').scroll_into_view_if_needed()
    snap('trim')
    order('bed-trim')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().lineage.economy.deep.trimmed')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('!debugGame().lineage.economy.deep',timeout=120000)
    assert p.evaluate('debugGame().lineage.economy.lastBed')=='2 crops · 1 leaf lost'
    assert not errors,errors
    browser.close()
