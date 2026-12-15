"""Run with a mixed save produced by tests/queen-witness.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser()
parser.add_argument('checkpoint',type=Path)
parser.add_argument('--folder',type=Path)
parser.add_argument('--build',type=Path,default=Path('dist/Ants-of-Earth.html'))
args=parser.parse_args()
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.checkpoint.read_text()}]}]}
if args.folder:args.folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(storage_state=storage,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(path=args.build.resolve()))
    p.goto(origin)
    p.set_default_timeout(20000)
    expect(p.locator('#pauseLabel')).to_be_visible()
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.tap()
    def snap(label):
        if args.folder:p.screenshot(path=args.folder/(label+'.png'))
    act('campaign')
    act('site:forest')
    act('visit:forest')
    sim=p.evaluate('debugGame()')
    old=next(a for a in sim['ants'] if not a['rival'] and 'inherited' in a['career'])
    new=next(a for a in sim['ants'] if not a['rival'] and 'inherited' not in a['career'])
    for label,a,gen in [('older',old,old['career']['inherited']['generation']),('new',new,sim['lineage']['generation'])]:
        act('workers')
        act('inspect:'+str(a['id']))
        note=p.locator('#panel .worker-history',has_text='Climate model · generation' if gen>=250 else 'Raised in generation')
        expect(note).to_contain_text('generation '+str(gen))
        note.scroll_into_view_if_needed()
        snap(label)
        print(label,a['number'],note.inner_text(),flush=True)
        p.keyboard.press('Escape')
    assert not errors,errors
    b.close()
