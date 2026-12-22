"""Check local dialogue fallback, optional CPU generation and same-origin transport."""
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output' / 'playwright'
OUT.mkdir(parents=True, exist_ok=True)
from browser_runtime import launch_test_browser

with sync_playwright() as playwright:
    browser = launch_test_browser(playwright)
    page = browser.new_page(offline=True, viewport={'width': 1280,'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(5500)
    page.goto((ROOT / 'index.html').as_uri())
    page.click('[data-do=talk]')
    page.fill('#question','林夏的早餐钱还了吗？')
    page.press('#question','Enter')
    expect(page.locator('#phrase')).to_contain_text('12 元')
    assert not page.locator('[data-do=polish]').count()
    page.click('#dismiss')
    page.click('[data-do=roster]')
    page.click('#residents [data-do=resident][data-v="13"]')
    page.click('[data-do=talk]')
    page.click('[data-do=ask][data-v=loan]')
    expect(page.locator('#phrase')).to_contain_text('没经手')
    page.fill('#question','<b>hello</b>')
    page.press('#question','Enter')
    assert not page.locator('#phrase b').count()
    page.close()
    print('PASS offline questions and witness boundaries')

    server = subprocess.Popen(['node', 'tools/play.cjs'], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        assert 'CITY 13' in server.stdout.readline()
        available = 'available' in server.stdout.readline()
        url='http://127.0.0.1:41313'
        page=browser.new_page(viewport={'width': 1280,'height': 760})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append('unexpected URL') if not r.url.startswith(url+'/') else None)
        page.goto(url)
        page.set_default_timeout(6000)
        page.click('[data-do=talk]')
        page.click('[data-do=ask][data-v=loan]')
        page.screenshot(path=OUT / 'talk.png')
        data=page.evaluate('Bay.ui.w')
        api=page.request
        assert api.get(url+'/.git/config').status==404
        assert api.get(url+'/tools/play.cjs').status==404
        assert api.post(url+'/dialogue',data={'id':4},headers={'Origin':'null'}).status==403
        assert api.post(url+'/dialogue',data={'id':4},headers={'Origin':url}).status==400
        if '--generate' in sys.argv:
            assert available
            with page.expect_response(url+'/dialogue',timeout=50000) as pending:
                page.click('[data-do=polish]')
            response=pending.value
            assert response.ok,response.json()
            expect(page.locator('#modelText')).not_to_be_empty()
            print('Local response:',page.inner_text('#modelText'))
            page.screenshot(path=OUT / 'local-dialogue.png')
        assert data==page.evaluate('Bay.ui.w')
        assert not errors,errors
        print('PASS local launcher and non-mutating replies')
    finally:
        server.terminate()
        server.wait(timeout=10)
        browser.close()
