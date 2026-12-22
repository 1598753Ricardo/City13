"""Exercise a seven-night cart run with no game-clock waiting, networking or model calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from datetime import datetime, timezone, timedelta

root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(parents=True,exist_ok=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    p=browser.new_page(offline=True,viewport={'width':1366,'height':840})
    p.set_default_timeout(3500)
    p.on('console',lambda x:errors.append(x.text) if x.type=='error' else None)
    p.on('pageerror',lambda x:errors.append(x.stack))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    p.clock.install(time=start)
    p.clock.pause_at(start+timedelta(seconds=1))
    p.goto((root/'index.html').as_uri())
    def shot(name):
        p.screenshot(path=out/(name+'.png'),animations='disabled')
    def hit(k,v=None):
        path=f'[data-do="cart-{k}"]'
        if v is not None:
            path+=f'[data-v="{v}"]'
        p.locator(path).first.click()
    def confirm():
        p.once('dialog',lambda d:d.accept())
    def layout():
        assert not errors,errors
        assert p.evaluate('Bay.validBook(Bay.ui.book)')
        overflow=p.evaluate("""()=>[...document.querySelectorAll('html,#cartGame,#cartBody,.cartGrid,.ingredients,.serviceGrid,.rail')]
            .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth])""")
        assert not overflow,overflow
    shot('market-map')
    p.click('#market')
    hit('site',12)
    hit('price',8)
    hit('site',4)
    hit('price',12)
    hit('how')
    hit('back')
    shot('cart-plan')
    for width,height in [(320,640),(390,844),(768,1024),(1024,720),(1366,840)]:
        p.set_viewport_size({'width':width,'height':height})
        layout()
    hit('begin')
    expect(p.locator('.orderBalloon')).to_contain_text('沈青')
    hit('part',0)
    p.reload()
    expect(p.locator('#prepared')).to_contain_text('米饭')
    hit('part',4)
    shot('cart-dinner')
    for width,height in [(320,640),(390,844),(768,1024),(1024,720),(1366,840)]:
        p.set_viewport_size({'width':width,'height':height})
        if width==390:
            shot('cart-phone')
        layout()
    p.keyboard.press('Enter')
    assert p.evaluate('Bay.ui.w.market.live.tickets.length')==1
    def finish():
        # Use the game's own DOM buttons in one synchronous pass for the remaining tickets.
        p.evaluate("""()=>{
          const w=Bay.ui.w
          for(let k=0;k<20&&w.market.live;k++){
            const n=w.market.live
            const id=Number(document.querySelector('.ticket[aria-pressed=true]').dataset.v)
            const order=n.queue.find(x=>x.id===id)
            for(const part of Bay.cart.recipes[order.dish].parts)
              document.querySelector('[data-do="cart-part"][data-v="'+part+'"]').click()
            document.querySelector('[data-do="cart-serve"]').click()
          }
          if(w.market.live)throw Error('remaining orders')
        }""")
        layout()
    finish()
    expect(p.locator('.cartPane h2')).to_contain_text('52 元')
    shot('cart-receipt')
    for i in range(1,7):
        hit('next')
        if i==1:
            hit('stock',1)
            hit('stock',1)
        if i==6:
            hit('price',8)
            for j in range(4):
                hit('stock',1)
        hit('begin')
        if i==2 and p.locator('[data-do="cart-recall"]').count():
            shot('cart-regular')
            hit('recall')
        finish()
    expect(p.locator('.cartPane h2')).to_contain_text('常驻')
    assert p.locator('.target.earned').count()==4
    shot('cart-week')
    hit('lease')
    p.select_option('#lease-site','1')
    hit('contract')
    confirm()
    hit('skipShop')
    assert p.evaluate('Bay.ui.w.market.permit.days')==1
    hit('suspend')
    layout()
    hit('exit')
    p.reload()
    assert p.evaluate('Bay.ui.w.market.permit.days===1&&!Bay.ui.w.market.permit.enabled')
    p.keyboard.press('m')
    hit('album')
    hit('review',0)
    expect(p.locator('.cartPane')).to_contain_text('沈青')
    hit('exit')
    p.click('[data-do=branch]')
    confirm()
    p.click('[data-do=rewind]')
    p.keyboard.press('m')
    hit('upgrade')
    hit('buy','ice')
    hit('back')
    hit('begin')
    hit('refer')
    assert p.evaluate('Bay.ui.w.market.live.referred[0]')==0
    confirm()
    hit('auto')
    expect(p.locator('.cartPane')).to_contain_text('介绍去了晨光')
    layout()
    hit('next')
    hit('begin')
    hit('exit')
    assert p.evaluate('Bay.ui.w.market.live.auto && Bay.ui.book.paused')
    p.click('#market')
    assert p.evaluate('!Bay.ui.w.market.live.auto')
    layout()
    browser.close()
    print('PASS interactive cart, ingredient restore, all 7 nights, permanent income, redirect, automation and replay')
