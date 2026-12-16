"""Compare two proven walks and pass the demonstrated nursery stop to Worker 02."""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which

from browser_server import game_origin
from playwright.sync_api import expect, sync_playwright

path=Path(__file__).resolve().parent
saved=decompress((path/'fixtures/saves/meal-school-v7.json.gz').read_bytes()).decode()
parser=ArgumentParser(description=__doc__)
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=60000)

with game_origin(path.parent/'dist') as origin, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=90000)
    state={'cookies':[], 'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':saved}]}]}
    p=browser.new_page(storage_state=state,viewport={'width':1024,'height':768})
    p.set_default_timeout(100000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))

    def capture(name):
        print(name,p.evaluate('[debugGame().time,debugGame().stats.fed,document.querySelector("#goal").innerText]'),flush=True)
        if args.screenshots:
            p.screenshot(path=args.screenshots/(name+'.png'))

    def choose(action):
        layer=p.locator("#panel") if p.locator("#shade").is_visible() else p
        layer.locator('[data-act="'+action+'"]:visible').first.click()

    def brood():
        p.locator('#stores [data-act="stores"]').first.click()

    p.goto(origin+'/Ants-of-Earth.html')
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert not p.evaluate('!!debugGame().firstTrip.meals')
    capture('01-paid')
    choose('compareLesson:1')
    expect(p.locator('.lesson-map')).to_be_visible()
    capture('02-map')
    choose('changeLesson:1:mark')
    expect(p.locator('#goal')).to_have_attribute('data-act','teachMeals:1:on')
    capture('03-teach')
    choose('teachMeals:1:on')
    p.wait_for_function('debugGame().firstTrip.meals')
    brood()
    expect(p.locator('[data-act="teachMeals:1:off"]')).to_be_visible()
    capture('04-brood')
    choose('teachMeals:1:off')
    assert not p.evaluate('!!debugGame().firstTrip.meals')
    brood()
    choose('teachMeals:1:on')
    p.reload()
    p.wait_for_function('debugGame().firstTrip.meals && debugGame().foods[1].planned?.points.length===0')
    for _ in range(2):
        p.keyboard.press('x')
    expect(p.locator('#speed')).to_contain_text('4×')
    capture('04-reopened')
    p.keyboard.press('Space')
    p.wait_for_function('document.querySelector("#goal").dataset.act?.startsWith("opening:early-")',timeout=120000)
    p.keyboard.press('Space')
    expect(p.locator('#goal')).to_contain_text('give up the fruit run')
    capture('04-scout')
    p.locator('#goal').click()
    assert p.evaluate('debugGame().opening.active && debugGame().firstTrip.meals')
    p.keyboard.press('Space')
    p.wait_for_function('document.querySelector("#goal").dataset.act?.startsWith("opening:bring-")',timeout=120000)
    p.keyboard.press('Space')
    expect(p.locator('#goal')).to_contain_text('02 can feed')
    capture('04-find')
    p.locator('#goal').click()
    assert p.evaluate('!debugGame().opening.active && debugGame().ants[0].haul.source>1')
    p.keyboard.press('Space')
    p.wait_for_function("""() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      if(s.time>222)throw Error('Worker 02 missed her first nursery stop')
      return b?.career.fed===1
    }""",timeout=360000)
    p.keyboard.press('Space')
    capture('05-served')
    assert p.evaluate("""() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      return b.career.firstTrip?.patch==='moth'&&s.brood.some(c=>c.nurses?.some(n=>n.number===2&&n.trip?.site==='home'))
    }""")
    assert not errors,errors
    print('PASS demonstrated delivery and feeding, undo, save, handoff and first served meal')
    browser.close()
