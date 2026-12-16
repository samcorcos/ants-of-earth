"""Replay a race earned in real play. The only inputs after restore are controls."""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser()
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
raw=decompress((root/'tests/fixtures/saves/pantry-race-v6.json.gz').read_bytes()).decode()


def race(browser,origin,send):
    storage={'cookies':[], 'origins':[{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':raw}]}]}
    p=browser.new_page(storage_state=storage,viewport={'width':1280,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(120000)
    p.goto(origin+'/Ants-of-Earth.html')
    press=p.keyboard.press
    panel=p.locator('#panel')
    banner=p.locator('#birth')
    def picture(name):
        if args.screenshots:
            args.screenshots.mkdir(exist_ok=True,parents=True)
            p.screenshot(path=args.screenshots/(name+'.png'))
    expect(p.locator('#pauseLabel')).to_be_visible()
    expect(banner).to_contain_text('Red lands in 42s')
    expect(banner).to_contain_text('Launch in under 7s')
    expect(banner).to_contain_text('leave 29 sugar')
    assert p.evaluate('debugWorld().tick')==43230
    picture('race')
    press('x')
    press('x')
    expect(p.locator('#speed')).to_have_text('4×')
    press('Space')
    expect(banner).to_contain_text('X resumes 4×')
    expect(p.locator('#speed')).to_have_text('1×')
    if send:
        press('b')
        expect(panel.locator('.dispatch h2').first).to_have_text('Pantry Lane')
        expect(panel.locator('.dispatch')).to_contain_text('Launch in under')
        frozen=p.evaluate('debugWorld().tick')
        picture('compare')
        assert p.evaluate('debugWorld().tick')==frozen
        panel.locator('[data-act="found:0"]').first.click()
        assert p.evaluate("debugWorld().trips.some(t=>t.kind==='found'&&t.to==='house')")
        press('Escape')
        expect(p.locator('#speed')).to_have_text('4×')
    else:
        press('x')
        expect(p.locator('#speed')).to_have_text('4×')
        p.wait_for_function('debugWorld().time>=1455')
        expect(banner).not_to_contain_text('Launch in under')
    p.wait_for_function('debugWorld().time>=1484')
    press('Space')
    result=p.evaluate("""() => {
      const w=debugWorld(),n=w.nodes.find(n=>n.id==='house'),s=debugGame()
      return [w.time,s.sugar,s.protein,n.owner,n.sim?.ants.filter(a=>!a.rival).length]
    }""")
    assert result[3]==('us' if send else 'red'),result
    if send:
        assert result[4]>0,result
    assert not errors,errors
    print('launch' if send else 'save supplies',result,flush=True)
    picture('won' if send else 'lost')
    p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    try:
        for send in (True,False):
            race(browser,origin,send)
    finally:
        browser.close()
