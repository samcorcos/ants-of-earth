"""Desktop controls from an earned hidden-peach checkpoint through delivery."""
from earned_tools import show_all
import argparse
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--saves',type=Path)
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(parents=True,exist_ok=True)
origin='http://localhost'
with TemporaryDirectory() as d,sync_playwright() as pw:
    saves=args.saves or Path(d)
    if not args.saves:run(['node','tests/sunrise-run.js',saves],cwd=root,check=True)
    save=(saves/'scout-68.json').read_text()
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':800},storage_state=state,reduced_motion='reduce')
    p.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(90000)
    expect.set_options(timeout=90000)
    p.goto(origin+'/')
    show_all(p)
    goal=p.locator('#goal')
    atlas=p.locator('#earth')
    def shot(label):
        if args.screenshots:p.screenshot(path=args.screenshots/(label+'.jpg'))
    expect(goal).not_to_have_attribute('data-act','sunrise')
    assert not p.evaluate('debugGame().foods[12].seen')
    p.keyboard.press('b')
    atlas.press('u')
    atlas.press('+')
    atlas.press('+')
    assert 'Scout south' in atlas.get_attribute('aria-label')
    atlas.press('1')
    expect(atlas).to_be_hidden()
    for _ in range(2):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().foods[12].seen&&debugGame().ants.find(a=>a.id===debugGame().player).task==="idle"')
    p.keyboard.press('Space')
    expect(goal).to_contain_text('Return to Sunrise')
    shot('peach')
    p.evaluate('()=>{window.before=JSON.stringify(debugWorld())}')
    for key in ['click','u']:
        if key=='click':goal.click()
        else:p.keyboard.press('u')
        expect(atlas).to_be_focused()
        desc=atlas.get_attribute('aria-label')
        assert 'Worker 1' in desc and 'Set trail' in desc,desc
        assert p.evaluate('JSON.stringify(debugWorld())===window.before')
        if key=='click':
            shot('return')
            p.keyboard.press('Escape')
            expect(goal).to_contain_text('Return to Sunrise')
    p.keyboard.press('2')
    expect(atlas).to_be_hidden()
    expect(goal).not_to_have_attribute('data-act','sunrise')
    assert p.evaluate('debugGame().foods[12].planned.points.length===2')
    p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('debugWorld().nodes.find(n=>n.id==="creek").memories?.length')
    record=p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").memories[0]')
    assert record['worker']==1 and record['fate']=='Delivered' and record['name']=='Peach'
    assert not errors,errors
    print('Scout, click, cancel, U, 2 and peach delivery verified on Worker 1.')
    browser.close()
