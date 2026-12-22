"""Play the lease through the ordinary offline UI. All game time is virtual."""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(exist_ok=True,parents=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    page=browser.new_page(viewport={'width':1440,'height':980},offline=True)
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(4000)
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    page.clock.install(time=start)
    page.clock.pause_at(start+timedelta(seconds=1))
    page.goto((root/'index.html').as_uri())
    def current():
        return page.evaluate('Bay.ui.w')
    def check():
        assert not errors,errors
        assert page.evaluate('Bay.validBook(Bay.ui.book)')
    def snap(name):
        check()
        page.screenshot(path=out/(name+'.png'),animations='disabled')
    def click(k,value=None):
        path=f'[data-do="{k}"]'
        if value is not None:
            path+=f'[data-v="{value}"]'
        scope=page.locator('#modal') if page.locator('#modal').is_visible() else page
        scope.locator(path).first.click()
        check()
    def press(k,value=None):click('flat-'+k,value)
    def overnight():
        page.once('dialog',lambda d:d.accept())
        press('sleep')
    def fit():
        problems=page.evaluate("""()=>[...document.querySelectorAll('html,.mast,#modal,#content,.flat,.flatNav,.houseGoals,.nightOptions')]
        .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth])""")
        assert not problems,problems
    page.keyboard.press('l')
    click('life-join',1)
    # Two shifts supply one box of food and a machine part, and pay for the room.
    click('life-work',4)
    click('life-places')
    click('life-go',9)
    click('life-work',0)
    click('life-places')
    click('life-go',5)
    page.keyboard.press('r')
    press('greet',4)
    press('offer',4)
    original=current()
    press('estimate')
    expect(page.locator('#flatEstimate')).to_contain_text('三晚')
    assert original==current()
    snap('lease')
    press('sign')
    press('return')
    press('nav','decor')
    press('build','box')
    press('zone',1)
    press('buy','plant')
    press('zone',2)
    press('buy','desk')
    snap('decor')
    press('nav','home')
    press('tidy')
    press('cook')
    assert current()['life']['house']['lease']['ready']['cost']==4
    before=current()
    page.reload()
    assert current()==before
    page.keyboard.press('r')
    press('wait')
    assert current()['life']['house']['lease']['meals'][0]['shared']
    snap('dinner')
    for width,height in [(320,650),(390,844),(768,1024),(1280,800),(1440,980)]:
        page.set_viewport_size({'width':width,'height':height})
        fit()
        if width==390:snap('flat-phone')
    press('evening',0)
    overnight()
    assert current()['life']['house']['lease']['ready']['guest']
    press('tidy')
    press('wait')
    press('evening',1)
    overnight()
    press('wait')
    press('evening',0)
    overnight()
    h=current()['life']['house']
    assert h['lease'] is None and h['total']==1
    assert len(h['albums'])==1 and h['albums'][0]['id']==4
    assert h['albums'][0]['decor']==['box','plant','desk']
    snap('flat-ledger')
    press('nav','album')
    snap('flat-photo')
    page.reload()
    page.keyboard.press('r')
    press('nav','album')
    assert page.locator('[data-photo]').count()==1
    check()
    print('PASS signed lease, furniture, home supper, invitation, three bills, album persistence and mobile layouts')
    browser.close()
