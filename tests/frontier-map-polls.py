"""Hold a real mouse press across a poll and lose a site while disconnected."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import control, frontier, qualify, order, server


def play(browser, tmp):
    issues = []
    profiles = [browser.new_context(viewport={'width': 1366, 'height': 768}) for _ in range(2)]
    expect.set_options(timeout=45000)
    for context in profiles:
        context.set_default_timeout(90000)

    def tick(t):
        next_file = tmp/'next'
        next_file.write_text(str(1_000_000+t))
        next_file.replace(tmp/'clock')

    def change(page, t):
        with page.expect_response(lambda r: r.url.endswith('/api/state') and
                                  r.ok and r.json().get('tick') == t):
            tick(t)

    def strike():
        control(b, 'site:4').click()
        order(b, 'claim')

    def press(page, button):
        button.hover()
        page.mouse.down()
        expect(button).to_be_focused()
        return button.element_handle()

    tick(0)
    with server(tmp) as port:
        a, b = [frontier(ctx, port, issues) for ctx in profiles]
        qualify(a, 4)
        qualify(b, 3)
        rival = control(a, 'site:3')
        own = control(a, 'site:4')
        expect(rival).to_contain_text('Grove 2')
        # Time advanced on the same board. An unrelated harvest countdown
        # changed, but the target, hover and focus must remain continuous.
        target = press(a, rival)
        change(a, 1)
        expect(a.locator('.f-grid')).to_contain_text('Next harvest in 14s')
        assert target.evaluate('el => el.isConnected && el.matches(":hover") && document.activeElement === el')
        a.mouse.up()
        expect(rival).to_have_attribute('aria-pressed', 'true')
        expect(control(a, 'claim')).to_be_visible()

        # A guard change replaces the pressed site. Do not route a stale
        # release to the new control, even though its site ID still exists.
        original = press(a, own)
        change(a, 15)
        expect(own).to_contain_text('7')
        assert not original.evaluate('el => el.isConnected')
        expect(own).to_be_focused()
        a.mouse.up()
        expect(rival).to_have_attribute('aria-pressed', 'true')
        own.click()
        expect(own).to_have_attribute('aria-pressed', 'true')
        status = a.locator('#f-connection')
        before = own.element_handle()
        profiles[0].set_offline(True)
        expect(status).to_have_text('Disconnected')
        profiles[0].set_offline(False)
        expect(status).to_have_text('Connected')
        assert before.evaluate('el => el.isConnected && document.activeElement === el')

        change(b, 45)
        strike()
        # The second Claim follows a wave on the move. Both the march
        # and a separate harvest countdown advance during this press.
        control(b, 'site:4').click()
        claim = press(b, control(b, 'claim'))
        change(b, 46)
        expect(b.locator('.f-grid')).to_contain_text('Next harvest in 14s')
        assert claim.evaluate('el => el.isConnected && el.matches(":hover") && document.activeElement === el')
        with b.expect_response(lambda r: r.url.endswith('/api/order')) as response:
            b.mouse.up()
        assert response.value.ok, response.value.json()
        expect(b.locator('#f-connection')).to_have_text('Connected')
        change(b, 90)
        strike()
        expect(own).to_contain_text('1')
        own.focus()
        held = own.element_handle()
        profiles[0].set_offline(True)
        expect(status).to_have_text('Disconnected')
        change(b, 101)
        profiles[0].set_offline(False)
        expect(status).to_have_text('Connected')
        expect(own).to_contain_text('Grove 2')
        expect(own).to_be_focused()
        assert not held.evaluate('el => el.isConnected')
        expect(a.locator('.f-grid')).to_contain_text('Your brood survived.')
        own.press('Enter')
        expect(control(a, 'found')).to_be_disabled()
        expect(control(a, 'claim')).to_have_count(0)
        for context in profiles:
            context.close()
    assert not issues, issues


if __name__ == '__main__':
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
        play(browser, Path(tmp))
        browser.close()
