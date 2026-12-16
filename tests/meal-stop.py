"""Queue one feed while the first moth is unloading, then resume the same job."""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args=parser.parse_args()
raw=decompress((root/'tests/fixtures/saves/moth-v6.json.gz').read_bytes()).decode()


def play(browser,origin):
    storage={'cookies':[], 'origins':[{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':raw}]}]}
    p=browser.new_page(storage_state=storage,viewport={'width':1280,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(90000)
    p.goto(origin+'/Ants-of-Earth.html')
    press=p.keyboard.press
    feed=p.locator('#dock [data-act=feed]')
    goal=p.locator('#goal')
    def picture(name):
        if args.screenshots:
            args.screenshots.mkdir(exist_ok=True,parents=True)
            p.screenshot(path=args.screenshots/(name+'.png'))
    expect(p.locator('#pauseLabel')).to_be_visible(timeout=30000)
    expect(goal).to_contain_text('Press N to feed once')
    expect(feed).to_contain_text('Feed once')
    picture('offer')
    press('n')
    expect(feed).to_contain_text('Skip feed')
    expect(goal).to_contain_text('Nursery stop queued')
    feed.click()
    expect(feed).to_contain_text('Feed once')
    feed.click()
    assert p.evaluate('debugGame().ants[0].haul.feedOnce')
    picture('queued')
    press('k')
    expect(goal).to_contain_text('Chamber queued')
    assert p.evaluate('debugGame().ants[0].haul.digOnce')
    picture('chamber')
    press('Escape')
    p.locator('[data-act=save]').click()
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible(timeout=30000)
    expect(feed).to_contain_text('Skip feed')
    assert p.evaluate('debugGame().tick===584&&debugGame().protein===0')
    expect(goal).to_contain_text('SKIP DIG')
    goal.click()
    assert p.evaluate('() => {const h=debugGame().ants[0].haul;return h.feedOnce && !h.digOnce}')
    press('Space')
    p.wait_for_function("debugGame().ants[0].task==='feed'")
    press('Space')
    expect(goal).to_contain_text('Feeding one larva')
    assert p.evaluate('debugGame().ants[0].haul.loads===1 && debugGame().protein===1')
    picture('nurse')
    # Reload after delivery but before she reaches the larva. The completed
    # return, the queued stop and the eventual sister must still agree.
    press('Escape')
    p.locator('[data-act=save]').click()
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().ants[0].haul.nurseTrip.site')=='home'
    press('x')
    press('x')
    press('Space')
    p.wait_for_function("debugGame().stats.fed===1 && debugGame().ants[0].haul?.loads===2")
    press('Space')
    assert p.evaluate('debugGame().protein===1')
    picture('resumed')
    press('Space')
    p.wait_for_function('debugGame().lastHaul?.loads===3')
    press('Space')
    result=p.evaluate('''() => {
        const s=debugGame(), a=s.ants[0]
        return {reason:s.lastHaul.reason,worker:s.lastHaul.worker,stored:s.protein,
                fed:a.career.fed,delivered:a.career.delivered}
    }''')
    print(result)
    assert result=={'reason':'Patch empty','worker':1,'stored':2,'fed':1,'delivered':3},result
    press('Space')
    p.wait_for_function('debugGame().issued>=3',timeout=220000)
    press('Space')
    birth=p.locator('#birth')
    expect(birth).to_contain_text('Worker 03 emerged · From your nursery stop')
    picture('emergence')
    birth.get_by_role('button',name='Follow her').click()
    press('i')
    panel=p.locator('#panel')
    expect(panel).to_contain_text('Fed by Worker 01 in her birth nest')
    link=panel.get_by_role('button',name='Replay Worker 01’s moth trip before feeding her')
    expect(link).to_be_visible()
    picture('sister')
    link.click()
    book=panel.locator('.trace-book')
    expect(book.locator('option:checked')).to_contain_text('Worker 1 · Moth · Delivered')
    expect(book.locator('.trace-care')).to_contain_text('returned, then fed this sister as a larva')
    assert p.evaluate('debugWorld().unlocked')==False
    assert not book.locator('[data-act^="site:"]').count()
    picture('return')
    book.get_by_role('button',name='Back to worker').click()
    link.click()
    book.get_by_role('button',name='Follow Worker 03').click()
    expect(panel).to_be_hidden()
    assert p.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).number')==3
    print('Worker 03 led back to Worker 01’s exact delivery and forward to her live duties')
    assert not errors, errors
    p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    try:
        play(b,origin)
    finally:
        b.close()
