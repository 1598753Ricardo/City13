"""Walk through a municipal session with a regular, offline Edge browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'output' / 'playwright'
out.mkdir(exist_ok=True, parents=True)
errors = []
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser = launch_test_browser(pw)
    page = browser.new_page(offline=True, viewport={'width': 1366, 'height': 800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto((root / 'index.html').as_uri())

    def press(action, value=None):
        selector = f'[data-do="{action}"]'
        if value is not None:
            selector += f'[data-v="{value}"]'
        scope = page.locator('#modal') if page.locator('#modal').is_visible() else page
        scope.locator(selector).first.click()

    press('pause')
    press('finance')
    page.select_option('#p-close', '16')
    press('apply')
    press('council')
    original = page.evaluate('Bay.ui.w')
    page.once('dialog', lambda d: d.dismiss())
    press('hearing')
    assert page.evaluate('Bay.ui.w') == original
    page.once('dialog', lambda d: d.accept())
    press('hearing')
    assert page.locator('.seat').count() == 20
    assert '温言' in page.inner_text('.application')
    page.screenshot(path=out/'petition.png')
    press('seat', 4)
    assert '陈远' in page.inner_text('#quote')
    press('proposal', 1)
    assert page.evaluate('Bay.ui.w.civic.session.option') == 1
    page.reload()
    press('council')
    assert '先试一晚' in page.inner_text('.plans button[aria-pressed=true]')
    press('proposal', 0)
    press('hearing')
    assert '赞成 16' in page.inner_text('.tally')
    press('seat', 6)
    assert '温言' in page.inner_text('#quote')
    page.screenshot(path=out/'votes.png')
    press('council')
    press('hearing')
    assert page.evaluate('Bay.ui.w.t') == 6*1440+480
    press('past', 0)
    assert '次日排班 6 小时' in page.inner_text('#content')
    page.set_viewport_size({'width': 320, 'height': 600})
    assert page.evaluate("document.querySelector('#content').scrollWidth <= document.querySelector('#content').clientWidth")
    press('seat', 19)
    assert '阿敏' in page.inner_text('#quote')
    page.screenshot(path=out/'votes-mobile.png')
    press('dismiss')
    assert page.evaluate('Bay.validBook(Bay.ui.book)')
    assert not errors, errors
    print('PASS civic process including vote, active shift, vote history and mobile layout')
    browser.close()
