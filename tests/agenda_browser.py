"""Offline test for the playable calendar and per-slot return summaries."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
url=(ROOT/'index.html').as_uri()
out=ROOT/'output'/'playwright'
out.mkdir(parents=True,exist_ok=True)
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    ctx=browser.new_context(offline=True,viewport={'width':1366,'height':850})
    errors=[]
    def start_page(inject=None):
        tab=ctx.new_page()
        tab.on('pageerror',lambda e:errors.append(e.stack))
        tab.set_default_timeout(6000)
        if inject:
            tab.add_init_script(inject)
        tab.goto(url)
        tab.locator('#panel .profile').wait_for()
        return tab
    page=start_page()
    def click(key,value=None):
        scope=page.locator('#modal') if page.locator('#modal').is_visible() else page
        css=f'[data-do="{key}"]'
        if value is not None:
            css+=f'[data-v="{value}"]'
        scope.locator(css).first.click()
    def close():
        page.click('#dismiss')
    def yes():
        page.once('dialog',lambda d:d.accept())
    click('pause')
    page.keyboard.press('t')
    expect(page.locator('#modalTitle')).to_have_text('河湾日历')
    page.once('dialog',lambda d:d.dismiss())
    start=page.evaluate('Bay.ui.w.t')
    click('attend','council')
    assert page.evaluate('Bay.ui.w.t')==start
    yes()
    click('attend','rain')
    assert page.evaluate('Bay.ui.w.t')==1240
    page.locator('.canopy.left').click()
    click('nextBeat')
    click('leave')
    click('agenda')
    yes()
    click('attend','court')
    expect(page.locator('#modalTitle')).to_have_text('巡回法庭')
    assert page.evaluate('Bay.ui.w.bench.live.worker')==0
    close()
    click('agenda')
    click('attend','court')
    expect(page.locator('#modalTitle')).to_have_text('巡回法庭')
    close()
    key=page.evaluate('Bay.storageKey')
    assert not errors,errors
    page.close()
    page=start_page(f"""
        const book=JSON.parse(localStorage.getItem('{key}'))
        book.paused=false
        book.away=4
        book.savedAt=Date.now()-8*24*3600000
        localStorage.setItem('{key}', JSON.stringify(book))
    """)
    click('pause')
    click('agenda')
    visit=page.evaluate('Bay.ui.slot.visit')
    assert visit['end']-visit['start']==7*1440
    assert visit['opening']+visit['received']-visit['spent']==visit['closing']
    assert visit['cases'] and visit['elections']==1
    expect(page.locator('.visit')).to_contain_text('陈远')
    page.screenshot(path=out/'return.png')
    for width in (320,390,768,1024,1366):
        page.set_viewport_size({'width':width,'height':768})
        assert page.evaluate("""() => ['html','.mast','#content'].every(s=>{
            const el=document.querySelector(s)
            return el.scrollWidth<=el.clientWidth+1
        })""")
    close()
    click('branch')
    yes()
    click('rewind')
    assert not page.evaluate('Boolean(Bay.ui.slot.visit)')
    assert page.evaluate('Bay.validBook(Bay.ui.book)')
    click('agenda')
    yes()
    click('dayAhead')
    assert page.evaluate('Bay.ui.w.t')==start+1440
    close()
    assert not errors,errors
    browser.close()
    print('PASS calendar, event jumps, unattended hearings, return summary, rewind and mobile layouts')
