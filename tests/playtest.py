"""Browser dry run for the facilitator kit. No external requests or test feedback."""
from pathlib import Path
from earned_tools import single_trip
import json
from tempfile import TemporaryDirectory
from shutil import which
from playwright.sync_api import sync_playwright, expect
from subprocess import check_output


def profiles(open_page):
    # Independent contexts emulate separate clean browser profiles.
    active='ants-of-earth.1'
    storage='ants-of-earth.study.1'
    first=open_page()
    first.wait_for_function('debugGame().tick>0')
    first.keyboard.press('v')
    first.keyboard.press('Escape')
    get="key=>localStorage.getItem(key)"
    assert first.evaluate(get,storage) is None
    old=json.loads(first.evaluate(get,active))
    old.pop('version')
    old['realm'].pop('ledger',None)
    old['private']='UNRELATED_SAVE_TEXT'
    first.close()

    archive='ants-of-earth.archive.1'
    backup='ants-of-earth.backup'
    items={active:json.dumps(old),archive:'[]',backup:'OLD_SAVE_BACKUP'}
    state={'cookies':[],'origins':[{'origin':'http://localhost','localStorage':[
        {'name':k,'value':v} for k,v in items.items()]}]}
    legacy=open_page(storage_state=state)
    expect(legacy.locator('#pauseLabel')).to_be_visible()
    assert legacy.evaluate(get,storage) is None
    legacy.keyboard.press('Escape')
    legacy.locator('summary',has_text='Playtest recorder').click()
    legacy.locator('[data-act="study:toggle"]').click()
    legacy.keyboard.press('Escape')
    legacy.evaluate('''() => {
      const input=document.createElement('input')
      document.body.appendChild(input)
      input.focus()
    }''')
    legacy.keyboard.type('ffff')
    legacy.reload()
    expect(legacy.locator('#pauseLabel')).to_be_visible()
    saved=legacy.evaluate(get,storage)
    assert 'UNRELATED_SAVE_TEXT' not in saved and 'OLD_SAVE_BACKUP' not in saved
    assert 'key.f' not in saved
    legacy.keyboard.press('Escape')
    legacy.locator('summary',has_text='Playtest recorder').click()
    expect(legacy.locator('summary',has_text='Playtest recorder')).to_contain_text('off')
    assert not legacy.locator('[data-act="study:toggle"]').count()
    prior=legacy.evaluate(get,active)
    legacy.locator('[data-act="study:clear"]').click()
    assert legacy.evaluate(get,storage) is None
    assert legacy.evaluate(get,active)==prior and json.loads(prior)['s']['seed']==old['s']['seed']
    for k in (archive,backup):
        assert legacy.evaluate(get,k)==items[k]
    legacy.close()
    print('PASS off by default, legacy save retained, text excluded, new consent required on reload')


def exercise(page, export):
    record = 'ants-of-earth.study.1'
    key = page.keyboard.press
    def menu():
        key("Escape")
        page.locator("summary",has_text="Playtest recorder").click()

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()

    page.wait_for_function('debugGame().tick>0')
    assert not page.evaluate("key=>localStorage.getItem(key)", record)
    menu()
    click('study:toggle')
    key('Escape')
    key('x')
    key('x')
    single_trip(page, 1195,236)
    page.wait_for_function("debugGame().stats.delivered===1",timeout=45000)
    key('k')
    page.wait_for_function("debugGame().rooms>0",timeout=45000)
    key('e')
    page.wait_for_function("!debugGame().ants[0].inside")
    page.keyboard.down('a')
    page.wait_for_function("debugGame().ants[0].x<920")
    page.keyboard.up('a')
    page.wait_for_function("debugGame().time>=181",timeout=150000)
    page.locator('#handoff .h-watch').click()
    key('i')
    expect(page.locator('#panel')).to_be_visible()
    key('Escape')
    key('Escape')
    click('restart')
    click('retry')
    page.wait_for_function('debugGame().time<60')
    key('Escape')
    click('study:toggle')
    page.locator("summary",has_text="Playtest recorder").click()
    with page.expect_download() as download:
        click('study:export')
    download.value.save_as(export)
    data=json.loads(export.read_text())
    events=data['events']
    print('events',len(events),[e for e in events if e['kind'] not in ['input','panel','command']])
    assert {'start','input','command','panel','dig','delivery','attention','offLine','restart','stop'} <= {e['kind'] for e in events}
    assert any(e['kind']=='solo' for e in events)
    assert any(e.get('steps',0)>1 for e in events)
    assert not any(token in export.read_text() for token in ['http:', 'http'+'s:', 'localhost','localStorage'])
    page.reload()
    menu()
    expect(page.locator('summary',has_text='Playtest recorder')).to_contain_text('off')
    click('study:clear')
    assert not page.evaluate("key=>localStorage.getItem(key)",record)


if __name__=='__main__':
    build=Path(__file__).resolve().parents[1]/'dist'/'Ants-of-Earth.html'
    with sync_playwright() as pw, TemporaryDirectory() as work:
        b=pw.chromium.launch(executable_path=which('chromium'))
        errors=[]
        def open_page(**kwargs):
            p=b.new_page(viewport={'width':1440,'height':900},**kwargs)
            p.set_default_navigation_timeout(90_000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            def handle(route):
                if route.request.url=='http://localhost/':
                    route.fulfill(path=build,content_type='text/html')
                else:
                    errors.append('unexpected request '+route.request.url)
                    route.abort()
            p.route('**/*',handle)
            p.goto('http://localhost/')
            return p

        profiles(open_page)
        p=open_page()
        export=Path(work)/'session.json'
        exercise(p,export)
        print(check_output(['node',Path(__file__).with_name('replay.js'),export],text=True))
        assert not errors,errors
        b.close()
