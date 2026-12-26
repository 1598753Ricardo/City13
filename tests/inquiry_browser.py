"""Real controls and virtual time. No game-clock waiting and no external traffic."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright, expect
from browser_runtime import launch_test_browser

root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(parents=True,exist_ok=True)
errors=[]
with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    p=browser.new_page(offline=True,viewport={'width':1440,'height':980})
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    p.set_default_timeout(4500)
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    p.clock.install(time=start)
    p.clock.pause_at(start+timedelta(seconds=1))
    p.goto((root/'index.html').as_uri())
    def check():
        assert not errors,errors
        assert p.evaluate('Bay.validBook(Bay.ui.book)')
    def shot(name):
        check()
        p.screenshot(path=out/(name+'.png'),animations='disabled')
    def click(k,v=None):
        sel=f'[data-do="case-{k}"]'
        if v is not None:
            sel+=f'[data-v="{v}"]'
        p.locator('#modal '+sel).first.click()
        check()
    def accept():
        p.once('dialog',lambda d:d.accept())
    def fit():
        over=p.evaluate("""()=>[...document.querySelectorAll('html,.mast,.dock,#modal,#content,.bureau,.caseMain,.caseSide,.logic,.caseTabs')]
          .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,over
    p.click('#caseButton')
    shot('detective-lobby')
    click('rules')
    click('back')
    click('take',4)
    shot('detective-scene')
    click('inspect',0)
    t=p.evaluate('Bay.ui.w.t')
    click('inspect',0)
    assert t==p.evaluate('Bay.ui.w.t')==510
    click('page','desk')
    click('cell',0)
    click('send')
    expect(p.locator('.caseToast')).to_contain_text('还不能唯一确定')
    click('ink',1)
    click('cell',0)
    assert p.evaluate('Bay.ui.w.cases.current.marks===1')
    before=p.evaluate('Bay.ui.w')
    p.reload()
    assert before==p.evaluate('Bay.ui.w')
    p.keyboard.press('j')
    click('inspect',1)
    click('inspect',2)
    click('page','people')
    for k in range(3,7):
        click('inspect',k)
    shot('detective-witness')
    click('page','desk')
    for j in [0,1,3]:
        click('cell',j)
    click('verdict',2)
    click('cell',6)
    # First case is a three-person parcel mix-up at the post office.
    assert p.evaluate('Bay.inquiry.pair(Bay.ui.w.cases.current)')==6
    shot('detective-board')
    click('send')
    expect(p.locator('.caseStars')).to_have_text('★★★')
    assert p.evaluate('Bay.ui.w.cases.solved===1')
    shot('detective-solved')
    click('archive')
    click('report',0)
    click('back')
    click('size',4)
    accept()
    click('take')
    assert p.evaluate('Bay.ui.w.cases.current.n===4')
    for i in range(4):click('inspect',i)
    click('page','people')
    for i in range(4,8):click('inspect',i)
    click('page','desk')
    accept()
    click('hint')
    assert p.locator('.logic button:not(.strike)').count()==1
    p.locator('.logic button:not(.strike)').click()
    for width,height in [(320,640),(390,844),(768,1024),(1024,768),(1366,768)]:
        p.set_viewport_size({'width':width,'height':height})
        fit()
        if width==390:shot('detective-mobile')
    click('send')
    expect(p.locator('.caseStars')).to_have_text('★☆☆')
    p.click('#dismiss')
    assert p.evaluate('Bay.ui.w.cases.solved')==2
    p.keyboard.press('j')
    click('size',3)
    accept()
    click('take')
    p.click('#dismiss')
    p.click('#hour')
    p.click('#hour')
    p.keyboard.press('j')
    click('archive')
    click('report',0)
    expect(p.locator('.caseMain h2')).to_contain_text('已过时限')
    check()
    print('PASS scene search, interviews, rumor, deduction, load, 3/4-person cases, hints, expiry and layouts')
    p.click('#dismiss')
    p.set_viewport_size({'width':1440,'height':980})
    p.click('#saves')
    accept()
    p.click('#modal [data-do=reset]')
    p.keyboard.press('j')
    click('size','fault')
    click('take',4)
    for i in range(3):click('inspect',i)
    click('page','people')
    for i in range(3,7):click('inspect',i)
    click('page','desk')
    click('cell',6)
    click('send')
    expect(p.locator('.caseToast')).to_contain_text('记忆有误')
    click('flag',2)
    click('verdict',2)
    p.check('#byHand')
    shot('detective-fault')
    click('send')
    expect(p.locator('.caseStars')).to_have_text('★★★')
    click('walk')
    p.click('[data-do=life-join][data-v="1"]')
    p.click('#panel [data-do=life-go]')
    p.click('[data-do=life-pickup]')
    p.reload()
    check()
    shot('detective-return')
    for _ in range(6):
        if p.locator('#panel [data-do=life-gift]').count():break
        p.locator('#panel [data-do=life-go],#panel [data-do=life-wait]').first.click()
    p.click('[data-do=life-gift]')
    assert p.evaluate('Bay.ui.w.life.friends[14]===3')
    assert p.evaluate('Bay.ui.w.cases.archive[0].delivery.method')=='gift'
    check()
    print('PASS disputed file, direct delivery, changing address, reload and voluntary return')
    browser.close()
