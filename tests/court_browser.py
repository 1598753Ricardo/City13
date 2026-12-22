"""End-to-end claim, evidence, ruling, review and automatic settlement."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(exist_ok=True,parents=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    page=browser.new_page(offline=True, viewport={'width':1440,'height':900})
    page.set_default_timeout(6000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'index.html').as_uri())
    def click(action, value=None):
        selector=f'[data-do="{action}"]'
        if value is not None:
            selector+=f'[data-v="{value}"]'
        page.locator(selector).first.click()
    def yes():
        page.once('dialog',lambda d:d.accept())
    click('pause')
    click('court')
    yes()
    click('docket')
    assert '沈青与河湾邮局' in page.inner_text('#content')
    before=page.evaluate('Bay.ui.w.p[0].cash')
    click('judge')
    expect(page.locator('#feedback')).to_contain_text('请先调取')
    click('obtain','contract')
    click('obtain','peer')
    page.reload()
    click('court')
    assert page.locator('.exhibits button').count()==2
    click('obtain','bank')
    click('obtain','punch')
    page.select_option('#award','6')
    click('judge')
    expect(page.locator('#feedback')).to_contain_text('复核没有通过')
    assert page.evaluate('Bay.ui.w.p[0].cash')==before
    page.select_option('#award','2')
    page.screenshot(path=out/'hearing.png')
    click('judge')
    assert page.evaluate('Bay.ui.w.p[0].cash')==before+2
    assert page.evaluate('Bay.ui.w.bench.closed[0].award')==2
    page.screenshot(path=out/'judgment.png')
    click('dismiss')
    click('court')
    yes()
    click('docket')
    page.set_viewport_size({'width':320,'height':620})
    page.screenshot(path=out/'hearing-mobile.png')
    assert page.evaluate("document.querySelector('#content').scrollWidth <= document.querySelector('#content').clientWidth")
    yes()
    click('delegate')
    assert '已结清' in page.inner_text('#content')
    assert page.evaluate('Bay.ui.w.bench.closed[0].by')=='auto'
    assert page.evaluate('Bay.validBook(Bay.ui.book)')
    assert not errors,errors
    print('PASS filing, persisted evidence, bad award, correct award and delegated hearing')
    browser.close()
