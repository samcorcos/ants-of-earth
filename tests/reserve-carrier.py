"""Restore the first alarm in two earned campaigns, choose a response and follow a loaded worker.
Run after tests/policies.js --reserve-region --out=... for pilot and --place=hook.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin, serve_fixture

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser()
parser.add_argument('saves',type=Path)
parser.add_argument('--shots',type=Path)
parser.add_argument('--cases',nargs='+',default=['alone','pair','pilot'])
args=parser.parse_args()
if args.shots:
    args.shots.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=45000)

def play(browser,case):
    pilot=case=='pilot'
    place='pilot' if pilot else 'hook'
    number=10 if pilot else 9
    raw=(args.saves/(place+'-pause-alarm.json')).read_text()
    state={'cookies':[],'origins':[{'origin':fixture_origin,'localStorage':[{'name':'ants-of-earth.1','value':raw}]}]}
    p=browser.new_page(storage_state=state,viewport={'width':1024,'height':768})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(120000)
    serve_fixture(p,root/'dist/Ants-of-Earth.html')
    p.goto(fixture_origin+'/',timeout=150000)
    panel=p.locator('#panel')
    press=p.keyboard.press
    start=p.evaluate('debugGame().tick')
    def snap(key):
        summary=p.evaluate("""()=>{
          const s=debugGame(),a=s.ants.find(b=>b.id===s.player)
          return [s.tick/30,s.sugar,a.number,a.task,a.load,a.career.delivered,debugWorld().log.at(-1).text]
        }""")
        print(case,key,summary,flush=True)
        if args.shots:
            p.screenshot(path=args.shots/(case+'-'+key+'.png'))
        return summary
    def button(name):
        return panel.locator('[data-act="'+name+'"]').first
    def stop(seconds):
        p.wait_for_function('target=>debugGame().tick>=target',arg=start+30*seconds)
        press('Space')

    expect(p.locator('#distress')).to_contain_text('Raid · Oak Hollow')
    press('o')
    peach=panel.locator('[data-site="12"]')
    expect(peach).to_contain_text('Peach · '+('3' if pilot else '1'))
    expect(peach).to_contain_text('Only known sugar')
    snap('01-fruit')
    press('Escape')
    p.locator('#territory').click()
    auto=button('autoReserve:home')
    if not auto.is_visible():
        panel.get_by_text('Sugar reserve',exact=True).click()
    auto.click()
    press('Escape')
    if case=='pair':
        press('p')
        button('group:gate').click()
        assert p.evaluate('debugGame().group.members.map(m=>debugGame().ants.find(a=>a.id===m.id).number)')==[2,7]
    p.locator('#stores [data-act="workers"]').click()
    row=panel.locator('.labor .list',has_text=f'Worker {number:02d}').first
    row.locator('[data-act^="watch:"]').click()
    assert p.evaluate('debugGame().tick')==start
    initial=snap('02-follow')
    assert initial[2]==number
    for _ in range(3):
        press('x')
    press('Space')
    p.wait_for_function('target=>debugGame().tick>=target',arg=start+30*33)
    press('x')
    stop(38)
    assert snap('03-return')[4]=='sugar'
    press('Space')
    stop(43)
    snap('04-contact')
    press('Space')
    stop(50)
    finish=snap('05-stores')
    assert finish[2]==number
    lost=case=='alone'
    assert finish[5]-initial[5]==int(not lost)
    assert ('Red took 8 sugar' if lost else 'scattered Red') in finish[-1]
    assert not errors,errors
    p.context.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu'])
    for item in args.cases:
        play(browser,item)
    browser.close()
