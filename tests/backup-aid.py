"""Use a real stalled pledge, then ask a refuge to cover emergency requests.

node tests/first-drought.js pledged.json none 60 51 dry.json
python3 tests/backup-aid.py dry.json
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect
parser=ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('--capture',type=Path)
args=parser.parse_args()
origin='http://localhost'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(origin+'/seed',lambda r:r.fulfill(body='<title>Fixture</title>',content_type='text/html'))
    page.route(origin+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    page.goto(origin+'/seed')
    page.evaluate("data=>localStorage.setItem('ants-of-earth.1',data)",args.save.read_text())
    page.goto(origin)
    expect.set_options(timeout=30000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    watch=page.locator('#stockWatch')
    watch.click()
    warning=page.locator('.aid-warning')
    expect(warning).to_contain_text('Willow Creek → Mojave Wash')
    expect(warning).to_contain_text('2/6 packed')
    if args.capture:page.screenshot(path=args.capture)
    warning.locator('[data-act="pantries:backup:desert:garden"]').click()
    expect(warning).to_contain_text('Stop Rose Garden sharing')
    page.reload()
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate("debugWorld().nodes.find(n=>n.id==='garden').respond")
    assert page.evaluate("debugWorld().active==='creek'&&debugGame().pledge.packed===2")
    watch.click()
    warning.locator('[data-act="pantries:unback:desert:garden"]').click()
    assert not page.evaluate("debugWorld().nodes.find(n=>n.id==='garden').respond")
    assert not errors,errors
    print('PASS interrupted pledge and remote relief survive tab reload')
    browser.close()
