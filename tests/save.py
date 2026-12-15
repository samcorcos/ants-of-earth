"""Run after building. Check failed save recovery with real local storage."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://127.0.0.1:8088'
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
    browser.close()
    assert not errors, errors
    print('PASS corrupt and future saves, reload, download, restart and restore')
