"""Wait out the crowd or take the last open line in two staged Rose Gardens."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin

ROOT = Path(__file__).resolve().parents[1]


def setup(seed):
    # Apply the pressure setup from red-silk.test.js to the active garden
    # of a campaign. The workers find their own routes and spin up traffic.
    return check_output(['node', '--input-type=module', '-e', """
      import {createGame,step,command,worker} from './src/sim.js'
      import {campaign,site,advance} from './src/campaign.js'
      import {prepareHabitat} from './src/ecology.js'
      const s=createGame(Number(process.argv[1])),w=campaign(createGame(42))
      campaign(s)
      prepareHabitat(s,'garden')
      Object.assign(site(w,'garden'),{owner:'us',sim:s})
      Object.assign(w,{active:'garden',unlocked:true,showEverything:true})
      for(let i=2;i<7;i++)worker(s,true)
      s.climate={level:1}
      Object.assign(s.rival,{sugar:8,protein:6})
      const f=s.foods[6]
      command(s,{type:'move',x:f.x-120,y:f.y+70})
      while(s.tick<34*30){step(s);advance(w,1/30)}
      if(s.web?.source!==6||f.amount!==8)throw Error('No silk at the eastern peach')
      delete site(w,'garden').sim
      console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
    """, str(seed)], text=True, cwd=ROOT)


def exercise(browser, seed, build, screenshots):
    storage = {'cookies': [], 'origins': [{'origin': fixture_origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': setup(seed)}]}]}
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=storage)
    page.route(fixture_origin + '/', lambda route: route.fulfill(path=build))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    press = page.keyboard.press
    goal = page.locator('#goal')

    def snap(tag):
        if screenshots:
            page.screenshot(path=screenshots / f'{seed}-{tag}.png')

    # The rival can stand directly over the fruit. Read the rendered
    # position of the food label, which remains clickable in that crowd.
    page.add_init_script("""
      const label=CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
        if(typeof text==='string'&&text.startsWith('Peach · '))window.peach=[x,y]
        return label.call(this,text,x,y,...args)
      }
    """)
    page.goto(fixture_origin, timeout=90000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    expect(goal).to_contain_text('Spider spinning')
    snap('approach')
    if seed == 63:
        expect(goal).to_contain_text('2 Red workers moving')
        press('x')
        press('Space')
        page.wait_for_function('debugGame().web?.losses===1', timeout=120000)
        press('Space')
        expect(goal).to_contain_text('Red lost a load')
        snap('strike')
        page.reload(timeout=90000)
        expect(page.locator('#pauseLabel')).to_be_visible()
        expect(goal).to_contain_text('Red lost a load')
        assert 0 < page.evaluate('debugGame().foods[6].amount') <= 2
    else:
        expect(goal).to_contain_text('way is open')
    page.wait_for_function('window.peach')
    page.mouse.click(*page.evaluate('window.peach'))
    assert page.evaluate('debugGame().ants[0].source') == 6
    press('x')
    press('x')
    press('Space')
    page.wait_for_function('debugGame().stats.delivered===1', timeout=180000)
    press('Space')
    if seed == 64:
        # The spider catches a rival after the only scout has left.
        assert page.evaluate('debugGame().web?.losses') == 1
        assert not page.evaluate('debugGame().events.some(e=>e.text.includes("Red lost a load"))')
        expect(goal).not_to_contain_text('Spider')
        press('o')
        expect(page.locator('#panel')).to_be_visible()
        expect(page.locator('#panel .web')).to_have_count(0)
    snap('delivered')
    print('Seed', seed, 'stored one load at', round(page.evaluate('debugGame().time'), 1))
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, default=ROOT / 'dist' / 'Ants-of-Earth.html')
    parser.add_argument('--screenshots', type=Path)
    options = parser.parse_args()
    if options.screenshots:
        options.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for seed in (63, 64):
            exercise(browser, seed, options.build, options.screenshots)
        browser.close()
