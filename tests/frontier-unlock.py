"""Run after building. The frontier unlock is local and never sends a solo save."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from frontier import server, prepare_yard


with TemporaryDirectory() as directory, sync_playwright() as pw:
    tmp = Path(directory)
    (tmp/'clock').write_text('1000000')
    browser = pw.chromium.launch(executable_path=which('chromium'))
    requests, errors = [], []
    with server(tmp) as port:
        def yard(won):
            p = browser.new_page(viewport={'width':1280,'height':800})
            p.on('pageerror', lambda error: errors.append(str(error)))
            p.on('request', lambda r: requests.append(r.url) if '/api/' in r.url else None)
            if won:
                prepare_yard(p)
            p.goto(f'http://127.0.0.1:{port}/', timeout=90000)
            return p

        entry = '#panel [data-act="frontier"]'
        flight = '#panel [data-act="sharedFlight"]'
        p = yard(False)
        p.keyboard.press('Escape')
        expect(p.locator('#panel [data-act="showAll"]')).to_be_visible()
        expect(p.locator(entry)).to_have_count(0)
        p.locator('#panel [data-act="showAll"]').click()
        expect(p.locator(entry)).to_have_count(0)
        p.locator('#panel [data-act="campaign"]').click()
        expect(p.locator('.mapTabs')).to_be_visible()
        expect(p.locator(entry + ',' + flight)).to_have_count(0)
        p.close()

        p = yard(True)
        expect(p.locator('#birth')).to_contain_text('SHARED FRONTIER')
        expect(p.locator('#birth')).to_be_visible()
        p.reload()
        p.keyboard.press('Escape')
        expect(p.locator(entry)).to_be_visible()
        expect(p.locator('#birth [data-act="frontier"]')).to_have_count(0)
        p.locator('#panel [data-act="campaign"]').click()
        expect(p.locator(flight)).to_be_visible()
        p.locator(flight).click()
        expect(p.locator('#frontier main')).to_contain_text('experiment plays at site level')
        expect(p.locator('[data-front="manual"]')).to_be_visible()
        assert not requests, requests
        assert not errors, errors
    browser.close()
    print('PASS no frontier before summer, one unlock notice, both entry points, explicit connection')
