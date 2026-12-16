"""Try the move and two feeding strategies without changing the private colony."""
from pathlib import Path
from shutil import which
from browser_server import fixture_origin, serve_fixture
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1280,'height':720})
    serve_fixture(p, root/"dist/Ants-of-Earth.html")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(fixture_origin)
    press=p.keyboard.press
    panel=p.locator('#panel')
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.click(timeout=20000)
    def story(key,title):
        # The gzip decode is asynchronous. Escape in the previous panel
        # cancels the pending story and Space then pauses the old world.
        act('tryTurn:'+key)
        expect(panel).to_contain_text('TURNING POINT · '+title,timeout=20000)
    def saved():
        return p.evaluate('JSON.stringify(localStorage)')
    def fast():
        expect(p.locator('#pauseLabel')).to_be_visible(timeout=20000)
        for _ in range(3 if p.evaluate('debugWorld().unlocked') else 2):press('x')
        press('Space')
    if not p.locator('#menu').is_visible() and panel.is_visible():press('Escape')
    act('menu')
    act('showAll')
    act('turns')
    story('move','Three scouts and a queen')
    before=saved()
    panel.get_by_text('Move nest ·',exact=False).first.click(timeout=20000)
    act('resettle:2')
    fast()
    p.wait_for_function('debugGame().time>=602.2',timeout=90000)
    act('menu')
    print(panel.inner_text(),flush=True)
    expect(panel).to_contain_text('Stone lip ·')
    assert before==saved()
    act('turns')
    for respond in (False,True):
        story('crop','A pantry full of jam')
        start=p.evaluate('debugWorld().time')
        if respond:
            panel.get_by_text('Full crops ·',exact=False).first.click(timeout=20000)
            act('lineage:wood-crop')
        press('Escape')
        fast()
        p.wait_for_function('start=>debugWorld().time-start>150.1',arg=start,timeout=150000)
        act('menu')
        print(panel.inner_text(),flush=True)
        expect(panel).to_contain_text('Fed at '+('62' if respond else '93')+'s')
        assert before==saved()
    act('returnHome')
    assert before==saved()
    assert not errors,errors
    browser.close()
