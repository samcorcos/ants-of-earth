"""Measure decision surfaces in the bundled client without editing game state.

Use --kin for a before-refusal save and --seven for a seven-colony one.
"""
from pathlib import Path
from hashlib import sha256
import argparse
import json
from shutil import which
from subprocess import check_output

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = "http://localhost"
METRICS = """() => {
  const panel = document.querySelector('#panel')
  const modal = panel.checkVisibility()
  const region = modal ? panel : document.body
  const actions = Array.from(region.querySelectorAll('summary,button,a,input,select')).filter(el => el.getBoundingClientRect().height && el.checkVisibility())
  return {
    time:debugGame().time,
    actions:actions.map(el=>{
      const r=el.getBoundingClientRect()
      let visible=r.top>=0 && r.bottom<=innerHeight
      for(let parent=el.parentElement; parent && visible; parent=parent.parentElement){
        if(getComputedStyle(parent).overflowY==='visible')continue
        const rect=parent.getBoundingClientRect()
        visible=r.top>=rect.top && r.bottom<=rect.bottom
      }
      return [el.dataset.act || el.id || el.innerText.slice(0,25), el.disabled===true,
        visible]
    }),
    words:region.innerText.split(/\\s+/).length,
    pages: +(region.scrollHeight / region.clientHeight).toFixed(1),
    text:region.innerText,
  }
}"""


def run(browser, args, build, name, save, phone):
    size = (390,844) if phone else (1366,768)
    page = browser.new_page(viewport=dict(zip(('width','height'), size)),
                            is_mobile=phone, has_touch=phone)
    if save:
        # Put the unmodified fixture on this page's origin before the game starts.
        page.add_init_script("localStorage.setItem('ants-of-earth.1',"+json.dumps(save)+")")
    page.set_default_timeout(30000)
    page.route(URL+'/', lambda r:r.fulfill(body=build,content_type='text/html'))
    tag = ('phone' if phone else 'desktop')+'-'+name
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))

    def snap(label):
        page.wait_for_timeout(300)
        path = args.folder / (tag+'-'+label)
        m = page.evaluate(METRICS)
        path.with_suffix('.json').write_text(json.dumps(m,indent=2))
        page.screenshot(path=path.with_suffix('.png'))
        print(path.name, round(m['time']), m['words'], len(m['actions']),
              sum(a[2] for a in m['actions']), m['pages'], flush=True)

    def click(selector):
        el = page.locator(selector+':visible').first
        el.tap() if phone else el.click()

    def act(key):
        click(f'[data-act="{key}"]')

    def close():
        click('#panel [data-act="close"]')

    try:
        page.goto(URL+'/')
        page.wait_for_function('!!window.debugGame?.()')
        if save:
            expect(page.locator('#pauseLabel')).to_be_visible()
            assert page.evaluate('debugGame().tick') == json.loads(save)['s']['tick']
        snap('start')
        if name=='fresh':
            act('menu')
            snap('guided-menu')
            act('showAll')
            close()
        if args.orders:
            act('orders')
            snap('orders')
            if page.locator('#standing:not([open])>summary').count():click('#standing>summary')
            for marker,label in [('Assign a two-minute shift','shift'),('Traffic cleared','traffic')]:
                detail=page.locator('#panel summary').filter(has_text=marker)
                if detail.count():
                    detail.tap() if phone else detail.click()
                    snap(label)
                    detail.tap() if phone else detail.click()
        elif name=='kin':
            click('#speed')
            click('#pause')
            page.wait_for_function('debugWorld().encounters?.length', timeout=55000)
            click('#pause')
            snap('refused')
            if not page.locator('#distress [data-act^="encounter:"]:visible').count():
                act('distress')
                snap('alerts')
            click('[data-act^="encounter:"]')
            snap('decision')
            click('#panel [data-act^="welcomeWorker:"]')
            assert page.evaluate('debugWorld().nodes.some(n=>n.sim?.welcome)'), 'No worker admitted to waiting list'
            snap('reserved')
            close()
            snap('back')
        else:
            act('campaign')
            snap('atlas')
            if name=='mature':
                click('.places [data-act="site:garden"]')
                snap('destination')
                act('found:0')
                assert page.evaluate('debugWorld().trips.some(t=>t.kind==="found"&&t.to==="garden")')
                snap('flying')
            close()
            for action in ['orders','workers','menu']:
                act(action)
                snap(action)
                close()
        assert not errors, errors
    except Exception:
        snap('failure')
        raise
    finally:
        page.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kin',type=Path)
    parser.add_argument('--seven',type=Path)
    parser.add_argument('--folder',type=Path,default=Path('/tmp/ui-review'))
    parser.add_argument('--build',type=Path,default=ROOT/'dist/Ants-of-Earth.html')
    parser.add_argument('--phone',action='store_true')
    parser.add_argument('--orders',action='store_true')
    parser.add_argument('--only',nargs='+')
    args = parser.parse_args()
    args.folder.mkdir(exist_ok=True,parents=True)
    build = args.build.read_bytes()
    print(sha256(build).hexdigest(), 'time words controls in-view screens', flush=True)
    scenarios = {'fresh':None, 'mature':check_output(['node', ROOT/'tests/mature.js'],text=True)}
    if args.seven:
        scenarios['seven'] = args.seven.read_text()
    if args.kin:
        scenarios['kin'] = args.kin.read_text()
    for name in args.only or []:
        if name not in scenarios:
            parser.error(f'No scenario or save provided for {name}')
    failures = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=which('chromium'))
        for phone in ([True] if args.phone else [False, True]):
            for name,save in scenarios.items():
                if args.only and name not in args.only:
                    continue
                try:
                    run(b,args,build,name,save,phone)
                except Exception as e:
                    print(str(e)[:500], flush=True)
                    failures.append((phone,name))
        b.close()
    assert not failures, failures
