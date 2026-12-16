"""Take the returning-player shortcut with normal desktop inputs."""
def show_all(page):
    page.keyboard.press('Escape')
    button=page.locator('#panel [data-act=showAll]')
    if button.inner_text()=='Show everything':
        # Some desktop suites advance animation frames manually.
        box=button.bounding_box()
        page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    assert button.inner_text()=='Show earned tools only'
    page.keyboard.press('Escape')


def single_trip(page, x, y):
    """Order one carry from the yard or ground-level view."""
    page.keyboard.down('Shift')
    try:
        page.mouse.click(x, y)
    finally:
        page.keyboard.up('Shift')
