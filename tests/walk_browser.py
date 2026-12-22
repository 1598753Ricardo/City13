"""Play the neighbourhood on the shared city clock. No real-time waits."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from datetime import datetime,timedelta,timezone

root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(exist_ok=True,parents=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    page=browser.new_page(offline=True,viewport={'width':1440,'height':900})
    page.on('pageerror',lambda e:errors.append(e.stack))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(3000)
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    page.clock.install(time=start)
    page.clock.pause_at(start+timedelta(seconds=1))
    page.goto((root/'index.html').as_uri())
    def check():
        assert not errors, errors
        assert page.evaluate('Bay.validBook(Bay.ui.book)')
    def capture(name):
        page.clock.fast_forward(740)
        check()
        page.screenshot(path=out/(name+'.png'), animations='disabled')
    def act(action,value=None,scope=None):
        if not scope:
            scope='#modal' if page.locator('#modal').is_visible() else 'body'
        element=f'{scope} [data-do="life-{action}"]'
        if value is not None:
            element+=f'[data-v="{value}"]'
        page.locator(element).first.click()
        check()
    def world():
        return page.evaluate('Bay.ui.w')
    def player():
        return world()['life']
    check()
    capture('new-street')
    act('start')
    capture('neighbour-join')
    act('join',1)
    assert player()['place']==5 and player()['cash']==38
    capture('resident')
    act('card',4)
    act('take',4)
    capture('coffee-quest')
    act('go',9,'#panel')
    act('work',0)
    assert player()['cash']==60
    act('greet',13,'#panel')
    act('invite',scope='#panel')
    assert player()['promise']['stage']=='meet'
    page.click('#date')
    expect(page.locator('#content')).to_contain_text('赴约 · 第一台咖啡机')
    page.once('dialog',lambda d:d.accept())
    page.click('[data-do=attend][data-v=walkMeet]')
    assert world()['t']==1275
    page.reload()
    check()
    expect(page.locator('body')).to_have_class('living')
    act('go',12,'#panel')
    act('wait',scope='#panel')
    assert world()['p'][4]['at']==world()['p'][13]['at']==12
    capture('rendezvous')
    act('finish')
    before=world()
    act('preview')
    assert world()==before
    expect(page.locator('#vision')).to_contain_text('150')
    page.check('#keepOther')
    capture('life-choices')
    act('choose',0)
    assert page.evaluate('Bay.ui.book.slots[1].world.life.completed[0].choice')==1
    expect(page.locator('#modalTitle')).to_have_text('心愿实现')
    capture('fulfilled')
    act('tab','area')
    assert player()['completed'][0]['joined']
    assert world()['p'][4]['ties']['13']>=3
    act('sleep')
    act('bed',0)
    act('places')
    act('go',4)
    act('mail')
    assert player()['completed'][0]['claimed']
    act('tab','goals')
    act('card',0)
    page.keyboard.press('Escape')
    act('tab','bag')
    for width,height in [(320,640),(390,844),(768,1024),(1024,768),(1366,768)]:
        page.set_viewport_size({'width':width,'height':height})
        check()
        over=page.evaluate("""()=>[...document.querySelectorAll('html,.mast,#panel,#tabs,#walkBar')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.id||e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,(width,over)
    page.keyboard.press('l')
    assert not page.evaluate('Bay.ui.book.playing')
    page.keyboard.press('l')
    assert player()['place']==4
    page.keyboard.press('d')
    assert player()['place']==5
    check()
    # Start a fresh, fully isolated stay to exercise the actual loan controls.
    page.keyboard.press('l')
    page.click('#saves')
    page.once('dialog',lambda d:d.accept())
    page.click('#modal [data-do=reset]')
    act('start')
    act('join',2)
    act('card',8)
    act('greet',8)
    act('card',8)
    page.locator('#modal details summary').click()
    act('lend',8)
    assert player()['cash']==22 and player()['loan']['i']==8
    act('tab','bag')
    page.once('dialog',lambda d:d.accept())
    act('forgive')
    assert player()['loan'] is None
    for _ in range(7):
        act('wait',60,scope='#walkTime')
    act('wait',15,scope='#walkTime')
    act('wait',15,scope='#walkTime')
    act('wait',15,scope='#walkTime')
    assert world()['t']==975
    act('card',4)
    act('greet',4)
    act('card',4)
    page.locator('#modal details summary').click()
    act('borrow',4)
    assert player()['cash']==38
    act('places')
    act('go',4)
    act('repay')
    assert player()['cash']==22 and player()['credit'][4]==1
    check()
    print('PASS resident identity, route, work, meeting, reload, reward letter, keyboard and touch layouts')
    browser.close()
