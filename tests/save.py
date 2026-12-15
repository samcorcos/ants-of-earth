"""Run after building. Check failed save recovery with real local storage."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
from browser_server import fixture_origin as ORIGIN
ACTIVE = 'ants-of-earth.1'
BACKUP = 'ants-of-earth.backup'


with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    errors = []
    for raw in ['{"s":', '{"version":9999,"s":{"worker":"木"}}']:
        saved = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
            {'name': ACTIVE, 'value': raw}]}]}
        p = browser.new_page(storage_state=saved, viewport={'width':1280,'height':720})
        p.route(ORIGIN+'/', lambda route: route.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.goto(ORIGIN)
        popup = p.locator('#recover')
        expect(popup).to_be_visible()
        p.keyboard.press('Escape')
        p.reload()
        expect(popup).to_be_visible()
        assert p.evaluate('k=>localStorage.getItem(k)', ACTIVE) == raw
        assert p.evaluate('k=>localStorage.getItem(k)', BACKUP) == raw
        with p.expect_download() as download:
            popup.get_by_role('button', name='Download the old save').click()
        file = Path(tmp)/download.value.suggested_filename
        download.value.save_as(file)
        assert file.read_text() == raw
        popup.get_by_role('button', name='Start a new colony').click()
        expect(popup).to_have_count(0)
        p.wait_for_function('debugGame().time>0')
        assert p.evaluate('k=>JSON.parse(localStorage.getItem(k)).version', ACTIVE) >= 2
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('k=>localStorage.getItem(k)', BACKUP) == raw
        p.close()
    # A transient read failure must never turn into an immediate overwrite.
    raw = (ROOT/'tests/fixtures/saves/established.json').read_text()
    saved = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
        {'name': ACTIVE, 'value': raw}]}]}
    p = browser.new_page(storage_state=saved, viewport={'width':1280,'height':720})
    p.route(ORIGIN+'/', lambda route: route.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script("""
      const read = Storage.prototype.getItem
      Storage.prototype.getItem = function(key) {
        if (key === 'ants-of-earth.1') {
          Storage.prototype.getItem = read
          throw new Error('transient storage failure')
        }
        return read.call(this,key)
      }
    """)
    p.goto(ORIGIN)
    p.reload()
    assert p.evaluate('k=>localStorage.getItem(k)', ACTIVE) == raw
    p.close()

    p = browser.new_page(viewport={'width':1280,'height':720})
    p.route(ORIGIN+'/', lambda route: route.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script("""
      // Record the transient status even on a slow first paint.
      window.saveWarnings = []
      new MutationObserver(changes=>{
        for (const change of changes) if (change.target.id === 'toast')
          for (const n of change.addedNodes) if (n.textContent.includes('Could not save'))
            saveWarnings.push(n.textContent)
      }).observe(document, {subtree:true, childList:true})
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function(key,value) {
        if (key === 'ants-of-earth.1' && !window.spaceAvailable)
          throw new DOMException('Full','QuotaExceededError')
        return write.call(this,key,value)
      }
    """)
    p.goto(ORIGIN)
    p.wait_for_function('window.saveWarnings.length === 1',timeout=10000)
    p.evaluate('window.spaceAvailable=true')
    p.keyboard.press('Escape')
    p.locator('#panel [data-act="save"]').click()
    assert p.evaluate('k=>JSON.parse(localStorage.getItem(k)).version', ACTIVE) >= 2
    p.close()

    # The sleeping tab must not undo a save on idle, manual save or reload.
    ctx = browser.new_context(viewport={'width':1280,'height':720})
    ctx.route(ORIGIN+'/', lambda route: route.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    ctx.on('weberror', lambda error: errors.append(str(error.error)))
    writer, sleeping = ctx.new_page(), ctx.new_page()
    writer.goto(ORIGIN)
    def pause_and_save():
        writer.keyboard.press('Space')
        writer.keyboard.press('Escape')
        writer.locator('#panel [data-act="save"]').click()
        return writer.evaluate('debugGame().time')

    def advance(t):
        writer.keyboard.press('Space')
        writer.wait_for_function('t=>debugGame().time>t+0.2',arg=t)
        return pause_and_save()

    initial = pause_and_save()
    sleeping.goto(ORIGIN)
    expect(sleeping.locator('#pauseLabel')).to_be_visible()
    assert sleeping.evaluate('debugGame().time') == initial
    latest = advance(initial)
    sleeping.reload()
    expect(sleeping.locator('#pauseLabel')).to_be_visible()
    assert sleeping.evaluate('debugGame().time') == latest
    newer = advance(latest)
    dialog = sleeping.locator('#recover')
    if not dialog.is_visible():
        sleeping.keyboard.press('Escape')
        if not dialog.is_visible():
            sleeping.locator('#panel [data-act="save"]').click()
    expect(dialog).to_contain_text('another tab')
    assert sleeping.evaluate('k=>JSON.parse(localStorage.getItem(k)).s.time', ACTIVE) == newer
    with sleeping.expect_navigation():
        dialog.get_by_role('button',name='Reload saved colony').click()
    assert sleeping.evaluate('debugGame().time') == newer
    ctx.close()
    browser.close()
    assert not errors, errors
    print('PASS corrupt and future saves, reload, download, restart, restore and two-tab saves')
