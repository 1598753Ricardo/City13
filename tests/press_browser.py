"""Offline acceptance: newspaper, ballot reversal, mandate, archive and small screens."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'/'playwright'
OUT.mkdir(exist_ok=True,parents=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    page=browser.new_page(viewport={'width':1400,'height':920},offline=True)
    page.set_default_timeout(6000)
    page.on('pageerror',lambda error:errors.append(error.stack))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto((ROOT/'index.html').as_uri())
    def click(action):
        scope=page.locator('#modal') if page.locator('#modal').is_visible() else page
        scope.locator(f'[data-do="{action}"]').first.click()
    def shot(name):
        page.screenshot(path=OUT/(name+'.png'))
    def yes():
        page.once('dialog',lambda dialog:dialog.accept())
    def city():
        return page.evaluate('Bay.ui.w')
    def check():
        assert not errors,errors
        assert page.evaluate('Bay.validBook(Bay.ui.book)')
        assert not page.evaluate("""() => ['html','.mast','#content','#modal'].some(s=>{
            const e=document.querySelector(s)
            return e.scrollWidth>e.clientWidth+1
        })""")
    click('pause')
    check()
    original=city()
    click('press')
    expect(page.locator('.edition')).to_contain_text('创刊预告')
    page.once('dialog',lambda d:d.dismiss())
    click('pollDay')
    assert city()==original
    click('compareWeek')
    expect(page.locator('.week-compare h3')).to_contain_text('17 人改票')
    page.select_option('#compareVoter','0')
    expect(page.locator('#ballotPair')).to_contain_text('沈青 → 温言')
    expect(page.locator('#ballotPair')).to_contain_text('沈青 → 林夏')
    assert city()==original
    shot('votes-comparison')
    page.select_option('#value','20')
    click('simulate')
    expect(page.locator('.week-compare h3')).to_contain_text('0 人改票')
    page.select_option('#value','16')
    click('simulate')
    page.select_option('#moment','end')
    click('adopt')
    assert page.evaluate('Bay.ui.book.active===1')
    assert page.evaluate('Bay.ui.book.slots[0].world')==original
    click('press')
    expect(page.locator('.headline')).to_contain_text('温言')
    page.select_option('#elector','0')
    expect(page.locator('#statement')).to_contain_text('打烊')
    shot('weekly')
    check()
    click('council')
    click('hearing')
    expect(page.locator('.application')).to_contain_text('温言')
    click('hearing')
    click('dismiss')
    click('press')
    expect(page.locator('.mandate')).to_contain_text('赞成')
    shot('pledge')
    check()
    yes()
    click('pollDay')
    page.select_option('#edition','1')
    expect(page.locator('.headline')).to_contain_text('温言')
    page.reload()
    click('press')
    page.select_option('#edition','1')
    expect(page.locator('.mandate')).to_contain_text('赞成')
    for width,height in [(320,660),(390,844),(840,750),(1024,720),(1366,768)]:
        page.set_viewport_size({'width':width,'height':height})
        check()
        if width==390:
            shot('weekly-phone')
    click('dismiss')
    click('saves')
    page.locator('[data-do=activate][data-v="0"]').click()
    assert city()==original
    click('press')
    yes()
    click('pollDay')
    expect(page.locator('.headline')).to_contain_text('林夏')
    check()
    browser.close()
    print('PASS newspaper, fork comparison, day-seven election, sponsor, council funding and archive')
