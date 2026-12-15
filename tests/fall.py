"""Inspect an independent nest after a loss and again after refounding."""
from pathlib import Path
from shutil import which
from sys import argv
import json
from playwright.sync_api import expect,sync_playwright

url='http://localhost'
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    for save in argv[1:]:
        data=Path(save).read_text()
        p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
        p.add_init_script("localStorage.setItem('ants-of-earth.1',"+json.dumps(data)+")")
        p.goto(url)
        expect(p.locator('#pauseLabel')).to_be_visible()
        p.locator('#territory').tap()
        p.locator('.mapTabs [data-act="lineages"]').tap()
        p.locator('.branch-archive > summary').tap()
        old=p.locator('.branch-archive .branch').filter(has_text='Sierra Grove').first
        old.locator('summary').first.tap()
        expect(old).to_contain_text('Last worker · sugar exhausted')
        expect(old).to_contain_text('4 deaths')
        old.locator('button[data-act^="recallFall:forest"]').tap()
        expect(p.locator('.trace-fate')).to_contain_text('Earlier settlement')
        print('PASS',save,p.locator('.trace-fate').inner_text(),flush=True)
        p.close()
    b.close()
