"""Use the rendered controls twice, reload the earned v8 scene and finish a paired lift."""
from gzip import decompress
from pathlib import Path
from shutil import which
import re
import sys
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

ROOT=Path(__file__).resolve().parents[1]
raw=decompress((ROOT/'tests/fixtures/saves/beetle-call-v8.json.gz').read_bytes()).decode()
shots=Path(sys.argv[1]) if len(sys.argv)>1 else None
if shots:
    shots.mkdir(parents=True,exist_ok=True)

with game_origin(ROOT/'dist') as origin,sync_playwright() as pw:
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':raw}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1024,'height':640},storage_state=state)
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    goal=p.locator('#goal')
    dock=p.locator('#dock [data-act=help]')
    status=p.locator('#status')
    def capture(name):
        print(name,goal.inner_text().replace('\n',' | '),p.locator('#status').inner_text().replace('\n',' | '),flush=True)
        if shots:
            p.screenshot(path=shots/(name+'.jpg'),quality=91)
    def label(text):
        expect(goal).to_contain_text(text,timeout=15000)
    p.goto(origin+'/Ants-of-Earth.html')
    expect(p.locator('#pauseLabel')).to_be_visible()
    expect(status).to_have_attribute('title',re.compile('The beetle needs a second worker'))
    capture('ready')
    label('Call after delivery')
    expect(goal).to_have_attribute('data-act','help')
    goal.click()
    label('Worker 01 will help')
    expect(dock).to_contain_text('Cancel call')
    expect(status).to_have_attribute('title',re.compile('Worker 01 will unload sugar before helping'))
    capture('queued')
    dock.click()
    label('Call after delivery')
    assert not p.evaluate('!!debugGame().liftCall')
    p.keyboard.press('c')
    label('Worker 01 will help')
    p.keyboard.press('t')
    label('Both return to Auto')
    p.keyboard.press('Escape')
    p.locator('#panel [data-act="save"]').click()
    p.reload()
    label('Both return to Auto')
    expect(status).to_have_attribute('title',re.compile('Worker 01 will unload sugar before helping'))
    capture('reload')
    assert p.evaluate('debugGame().tick')==7965
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().ants[0].source===2')
    label('A sister is coming')
    expect(status).to_have_attribute('title',re.compile('Worker 01 is coming to help lift'))
    capture('approach')
    p.wait_for_function('debugGame().ants.filter(a=>!a.rival&&a.load==="protein").length===2')
    assert p.evaluate('debugGame().foods[2].amount')==8
    p.wait_for_function('debugGame().stats.delivered>=12')
    p.wait_for_function('debugGame().ants.filter(a=>!a.rival).every(a=>a.auto&&!a.load&&a.task!=="idle")')
    p.keyboard.press('Space')
    capture('done')
    assert not p.evaluate('!!debugGame().liftCall')
    assert not errors,errors
    print('Both workers resumed at',p.evaluate('debugGame().time'),flush=True)
    browser.close()
