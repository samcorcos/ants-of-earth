"""Invite one neighboring male, check both payments, reload and read ancestry."""
import json
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import expect,sync_playwright

url='http://localhost'
expect.set_options(timeout=30000)
save=Path(argv[1]).read_text()
screens=Path(argv[2]) if len(argv)>2 else None
if screens:screens.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(1536,864),(1280,720)]:
        p=b.new_page(viewport={'width':w,'height':h})
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
        p.add_init_script("if(!localStorage.getItem('ants-of-earth.1'))localStorage.setItem('ants-of-earth.1',"+json.dumps(save)+")")
        p.goto(url)
        def lineage():
            expect(p.locator('#pauseLabel')).to_be_visible()
            p.locator('#territory').click()
            p.locator('.mapTabs [data-act="lineages"]').click()
        def stocks():
            return p.evaluate("[debugGame().sugar,debugGame().protein,debugWorld().nodes.find(n=>n.id==='garden').sim.protein]")
        lineage()
        start=stocks()
        offer=p.locator('[data-act^="queen:kin-garden-"]')
        expect(offer).to_contain_text('25% large')
        offer.scroll_into_view_if_needed()
        if screens:p.screenshot(path=screens/('compare-'+str(w)+'.png'))
        offer.click()
        expect(offer).to_have_count(0)
        assert stocks()==[start[0]-6,start[1]-2,start[2]-1]
        p.reload()
        lineage()
        assert stocks()==[start[0]-6,start[1]-2,start[2]-1]
        assert p.evaluate('debugGame().lineage.family.sires')==[12]
        p.locator('#panel summary',has_text='replacements here').first.click()
        line=p.locator('#panel li',has_text='son 1100').first
        expect(line).to_be_visible()
        line.scroll_into_view_if_needed()
        if screens:p.screenshot(path=screens/('son-'+str(w)+'.png'))
        print('PASS',w,line.inner_text(),flush=True)
        assert not errors,errors
        p.close()
    b.close()
