"""Use a campaign-run.js trail win and a save when Rose Garden sees its first ladybird."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect

parser=ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('--plate',choices=['silk','aphids','sisters','delay'],default='silk')
parser.add_argument('--folder',type=Path)
parser.add_argument('--build',type=Path,default=Path('dist/Ants-of-Earth.html'))
args=parser.parse_args()
if args.folder:args.folder.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(storage_state=storage,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(path=args.build.resolve()))
    p.goto(origin)
    p.set_default_timeout(30000)
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.tap()
    expect(p.locator('#pauseLabel')).to_be_visible()
    p.keyboard.press('Space')
    p.wait_for_function('key=>debugWorld().observations?.[key]',arg=args.plate)
    p.keyboard.press('Space')
    observed=p.evaluate('key=>debugWorld().observations[key]',args.plate)
    act('menu')
    act('save')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    act('menu')
    act('notes')
    title={'silk':'Where the carriers converge','aphids':'A trade in droplets','sisters':'Same nest','delay':'The missing generation'}[args.plate]
    panel=p.locator('#panel details',has_text=title).first
    if not panel.locator('svg').is_visible():panel.locator('summary').tap()
    panel.scroll_into_view_if_needed()
    expect(panel.locator('svg')).to_be_visible()
    if args.folder:p.screenshot(path=args.folder/(args.plate+'.png'))
    panel.locator(f'button[data-act="site:{observed["id"]}"]').tap()
    expect(p.locator('#earth')).to_be_visible()
    assert p.evaluate('key=>debugWorld().observations[key]',args.plate)==observed
    assert not errors,errors
    print('PASS',title,observed)
    browser.close()
