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
        sel=f'[data-do="wave-{k}"]'
        if v is not None:
            sel+=f'[data-v="{v}"]'
        p.locator('#modal '+sel).first.click()
        check()
    def accept():
        p.once('dialog',lambda d:d.accept())
    def fit():
        over=p.evaluate("""()=>[...document.querySelectorAll('html,.mast,.dock,#modal,#content,.radio,.switchboard,.waveBody,.airControls,.utility,.airSpeed')]
          .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth])""")
        assert not over,over
    def sizes():
        for width,height in [(320,640),(390,844),(768,1024),(1024,768),(1366,768),(1440,980)]:
            p.set_viewport_size({'width':width,'height':height})
            fit()
    p.click('#airButton')
    shot('radio-lobby')
    sizes()
    click('help')
    click('back')
    click('start',0)
    assert p.locator('#waveGraph .signal').count()==20
    click('ask',11)
    shot('radio-interview')
    sizes()
    before=p.evaluate('Bay.ui.w')
    p.reload()
    assert p.evaluate('Bay.ui.w')==before
    p.keyboard.press('f')
    click('ask',0)
    click('ask',15)
    sizes()
    click('copy')
    assert p.evaluate('Bay.ui.book.slots[1].world.t')==545
    saved=p.evaluate('Bay.ui.w')
    click('forecast')
    sizes()
    shot('radio-venues')
    click('venue',4)
    assert p.evaluate('Bay.ui.w')==saved
    assert p.input_value('#posterSite')=='4'
    click('post')
    click('select',6)
    click('call')
    shot('radio-studio')
    assert p.evaluate('Bay.ui.w.air.current.contacts')==0
    accept()
    click('jump',2880)
    expect(p.locator('.radioStars')).to_have_text('★★★')
    expect(p.locator('.impact')).to_contain_text('31')
    sizes()
    click('select',11)
    shot('radio-report')
    city=p.evaluate('Bay.ui.w')
    p.locator('#airScrub').fill('1')
    assert p.locator('.signal.heard').count()==1
    assert p.locator('.signal.known').count()==0
    assert p.evaluate('Bay.ui.w')==city
    click('latest')
    assert p.locator('.signal.known').count()==4
    click('past')
    click('issue',0)
    click('back')
    p.click('#dismiss')
    p.reload()
    p.keyboard.press('f')
    click('past')
    click('issue',0)
    expect(p.locator('.radioStars')).to_have_text('★★★')
    click('visit',1)
    assert p.evaluate('Bay.ui.w.t')==545
    p.select_option('#posterSite','5')
    click('post')
    click('call')
    accept()
    click('jump',2880)
    expect(p.locator('.radioStars')).to_have_text('★★☆')
    expect(p.locator('.impact')).to_contain_text('原城')
    expect(p.locator('.impact')).to_contain_text('22')
    click('select',0)
    sizes()
    shot('radio-compare')
    click('visit',0)
    assert p.evaluate('Bay.ui.book.active')==0
    expect(p.locator('.listenerCompare')).to_contain_text('分支 A')
    expect(p.locator('.radioStars')).to_have_text('★★★')
    check()
    print('PASS offline radio, timeline, tracing, poster and phone, report, reload, archive, branches and 6 layouts')
    p.click('#dismiss')
    p.click('#saves')
    accept()
    p.click('#modal [data-do=reset]')
    p.keyboard.press('j')
    def case(key,value=None):
        suffix='' if value is None else f'[data-v="{value}"]'
        p.locator(f'#modal [data-do=case-{key}]'+suffix).first.click()
    case('take',4)
    for i in range(3):case('inspect',i)
    case('page','people')
    for i in range(3,7):case('inspect',i)
    case('page','desk')
    case('cell',6)
    case('verdict',2)
    case('send')
    p.click('#modal [data-do=radio]')
    assert p.evaluate('Bay.ui.w.air.current.file')==1
    click('ask',6)
    click('call')
    accept()
    click('jump',2880)
    expect(p.locator('.radioStars')).to_have_text('★★★')
    expect(p.locator('.impact')).not_to_contain_text('销量')
    print('PASS parcel handoff from the investigation desk and direct correction')
    p.click('#dismiss')
    p.click('#saves')
    accept()
    p.click('#modal [data-do=reset]')
    p.keyboard.press('f')
    p.once('dialog',lambda d:d.dismiss())
    click('start',-1)
    assert p.evaluate('Bay.ui.w.t')==500
    accept()
    click('start',-1)
    for i in [11,0,15]:click('ask',i)
    p.select_option('#posterSite','4')
    click('post')
    accept()
    click('poll')
    expect(p.locator('.radioNote').first).to_contain_text('表决已结束')
    accept()
    click('jump',2880)
    expect(p.locator('.impact')).to_contain_text('14 / 5')
    p.locator('.voteDiff button').last.click()
    expect(p.locator('.listenerCompare')).to_contain_text('投票')
    sizes()
    shot('radio-vote')
    print('PASS council vote, cancel, fast-forward and personal ballot comparison')
    browser.close()
