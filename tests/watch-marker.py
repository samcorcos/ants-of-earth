"""Run python tests/watch-marker.py SAVE.json [SCREENSHOT_DIR] during a marked washout.

Use a save with two workers on the forks and the sugar basket already full.
Exercise review, observation and departure without issuing a worker command.
"""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright,expect
import json

root=Path(__file__).resolve().parents[1]
source=Path(argv[1]).read_text()
data=json.loads(source)
world=data['realm']
donor=next(n for n in world['nodes'] if ((data['s'] if n['id']==world['active'] else n.get('sim') or {}).get('pledge') or {}).get('washout'))
sim=donor.get('sim') or data['s']
line=sim['pledge']
assert line['packed']==line['needed']
marker=next(m for m in line['washout']['workers'] if m.get('until') and not m.get('back') and not m.get('done'))
origin='http://localhost'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':source}]}]}
    p=b.new_page(storage_state=state,viewport={'width':1440,'height':900})
    p.set_default_timeout(90000)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html'))
    p.goto(origin)
    key=p.keyboard.press
    panel=p.locator('#panel')
    def snap(name):
        if len(argv)>2:p.screenshot(path=Path(argv[2])/('watch-'+name+'.jpg'))
    def click(button):
        panel.locator(f'[data-act="{button}"]:visible').first.click()
    watch=f"watchMarker:{donor['id']}:{marker['id']}"
    key('b')
    p.locator('#earth').wait_for()
    click('site:'+line['to'])
    expect(panel.locator('.wash').first).to_contain_text('6/6 sugar packed')
    print(panel.locator('.wash').first.inner_text(),flush=True)
    snap('atlas')
    click('markerSettings:'+donor['id'])
    expect(panel.locator('#flood-'+donor['id'])).to_be_in_viewport()
    snap('settings')
    click('markers:'+donor['id']+':0')
    assert p.evaluate('debugWorld().nodes.find(n=>n.id==="'+donor['id']+'").sim.pledge.markers===0')
    expect(panel.locator(f'[data-act="{watch}"]')).to_be_visible()
    key('Escape')
    p.locator('#stockWatch').click()
    details=panel.locator('details').filter(has=panel.page.locator(f'[data-act="{watch}"]')).first
    if not details.evaluate('el=>el.open'):details.locator('summary').click()
    details.locator(f'[data-act="{watch}"]').scroll_into_view_if_needed()
    snap('pantry')
    click(watch)
    p.wait_for_function('debugWorld().active==="'+donor['id']+'"&&debugGame().player==='+str(marker['id']))
    expect(p.locator('#goal')).to_contain_text('Taking control')
    snap('marker')
    p.reload()
    p.locator('#pauseLabel').wait_for()
    expect(p.locator('#goal')).to_contain_text('Marking')
    key('x')
    key('Space')
    p.wait_for_function('debugWorld().trips.some(t=>t.kind==="supply"&&t.to==="'+line['to']+'")')
    key('Space')
    assert p.evaluate('debugGame().pledge.lastRain.saved>0')
    key('b')
    expect(panel.locator(f'[data-act="{watch}"]')).to_have_count(0)
    snap('departure')
    assert not errors,errors
    print('PASS follow, zero new markers, reload, convoy departure')
    b.close()
