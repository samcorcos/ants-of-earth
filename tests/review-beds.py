"""An earned transfer from Pantry Lane. Generate with node tests/review-creek.js --incident /tmp/beds.json."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
import json
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--build',type=Path,default=Path(__file__).resolve().parents[1]/'dist/Ants-of-Earth.html')
parser.add_argument('--before',action='store_true')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()

def trial(browser,phone):
    size=(390,844) if phone else (1280,768)
    tag=('before' if args.before else 'after')+('-phone' if phone else '-desktop')
    p=browser.new_page(viewport=dict(zip(('width','height'),size)),is_mobile=phone,has_touch=phone)
    p.route('http://localhost/',lambda r:r.fulfill(body=args.build.read_bytes(),content_type="text/html"))
    p.add_init_script("localStorage.setItem('ants-of-earth.1',"+json.dumps(args.save.read_text())+")")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def snap(label):
        if args.screenshots:
            args.screenshots.mkdir(parents=True,exist_ok=True)
            p.screenshot(path=args.screenshots/(tag+'-'+label+'.png'))
    def el(action):
        area='#clock' if action=='campaign' else '.places' if action.startswith('site:') else '#panel'
        return p.locator(area+' [data-act="'+action+'"]').first
    def click(action):
        el(action).tap() if phone else el(action).click()
    def exposure():
        return el('move3:creek').evaluate('''b=>{
          const box=b.getBoundingClientRect()
          const clip=b.closest('.dispatch').getBoundingClientRect()
          const panel=b.closest('#panel').getBoundingClientRect()
          return Math.round(box.bottom-Math.min(clip.bottom,panel.bottom,innerHeight))
        }''')
    try:
        p.goto('http://localhost/')
        expect(p.locator('#pauseLabel')).to_be_visible()
        click('campaign')
        click('site:house')
        click('visit:house')
        click('campaign')
        assert p.evaluate("debugWorld().active==='house'")
        snap('overview')
        print(tag,el('site:creek').inner_text())
        if not args.before:
            expect(el('site:creek')).to_contain_text('3 free')
        click('site:creek')
        expect(el('move3:creek')).to_be_enabled()
        distance=exposure()
        snap('recipient')
        print(tag,'Move 3 bottom relative to visible edge',distance,'px',flush=True)
        if not args.before:
            assert distance<=0
        before=p.evaluate('debugGame().sugar')
        click('move3:creek')
        assert p.evaluate('debugGame().sugar')==before-3
        assert p.evaluate("debugWorld().nodes.find(n=>n.id==='creek').sim.incoming") == 4
        if not args.before:
            expect(el('site:creek')).to_contain_text('Full')
        snap('sent')
        assert not errors,errors
    finally:
        p.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for phone in (False,True):
        trial(browser,phone)
    browser.close()
