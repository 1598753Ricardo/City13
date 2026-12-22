"""Check street conditions, the current shop view and public projects with no network."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'output'/'playwright'
out.mkdir(exist_ok=True,parents=True)
errors=[]
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser=launch_test_browser(pw)
    p=browser.new_page(viewport={'width':1440,'height':900},offline=True)
    p.set_default_timeout(5500)
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.goto((root/'index.html').as_uri())
    p.click('#pause')
    p.click('#invite')
    p.click('[data-do=tab][data-v=counter]')
    expect(p.locator('#storyText')).to_contain_text('营业中')
    expect(p.locator('#panel')).to_contain_text('林夏')
    p.click('#storyText [data-do=live]')
    expect(p.locator('#storyText')).to_contain_text('第一张欠条')
    p.click('[data-do=leave]')
    def scene(hour,minute,location,policy):
        p.evaluate("""([hour,minute,site,policy])=>{
          const g=Bay,ui=g.ui
          ui.slot.world=g.predict(g.create(),g.at(5,hour,minute)-500,policy)
          ui.dispatch('site',site)
        }""",[hour,minute,location,policy])
        assert p.evaluate('Bay.validBook(Bay.ui.book)')
    scene(21,15,12,{'rent':18})
    expect(p.locator('#panel')).to_contain_text('夜读会')
    expect(p.locator('#pins')).to_contain_text('公园夜读')
    assert p.evaluate('Bay.streetScene(Bay.ui.w).reading')
    p.screenshot(path=out/'reading.png')
    p.click('#panel [data-do=past]')
    expect(p.locator('#content')).to_contain_text('12 人到场')
    p.click('#dismiss')
    scene(20,30,5,{'close':16})
    expect(p.locator('#panel')).to_contain_text('21:00')
    expect(p.locator('#pins')).to_contain_text('延时营业')
    assert p.evaluate('Bay.streetScene(Bay.ui.w).extra')
    p.click('#invite')
    expect(p.locator('#storyText')).to_contain_text('营业中')
    p.click('#hour')
    expect(p.locator('#storyText')).to_contain_text('已打烊')
    p.once('dialog',lambda d:d.accept())
    p.click('[data-do=dinner]')
    assert p.evaluate('Bay.ui.w.t===Bay.at(6,17)')
    expect(p.locator('#storyText')).to_contain_text('温言')
    p.screenshot(path=out/'counter.png')
    p.click('[data-do=dinner]')
    assert p.evaluate('Bay.ui.w.t===Bay.at(6,17,10)')
    for width,height in [(320,640),(390,844),(768,1024),(960,650),(1440,900)]:
        p.set_viewport_size({'width':width,'height':height})
        assert p.evaluate("""() => ['html','#tabs','#storyText','#panel','.mast'].every(s=>{
          const e=document.querySelector(s)
          return e.scrollWidth<=e.clientWidth+1
        })"""),width
    p.click('#storyText [data-do=finale]')
    expect(p.locator('#content')).to_contain_text('三天过去')
    assert not errors,errors
    browser.close()
    print('PASS counter before/after story, live workers, closing, funded street lights and park assembly')
