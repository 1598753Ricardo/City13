"""Exercise the actual offline desktop and phone UIs, with a fresh Edge profile."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'index.html').as_uri()
OUT = ROOT / 'output' / 'playwright'
OUT.mkdir(parents=True, exist_ok=True)
errors = []
requests = []
from browser_runtime import launch_test_browser

with sync_playwright() as pw:
    browser = launch_test_browser(pw)
    context = browser.new_context(offline=True, viewport={'width': 1440, 'height': 900})
    page = context.new_page()
    # Never spend real time waiting for city ticks. Drive the actual 20× control
    # with a paused browser clock, then jump directly to each story milestone.
    start = datetime(2026, 1, 1, tzinfo=timezone.utc)
    page.clock.install(time=start)
    page.clock.pause_at(start+timedelta(seconds=1))
    page.set_default_timeout(6500)
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('request', lambda req: requests.append(req.url) if req.url.startswith('http') else None)
    page.goto(URL)

    def snap(name):
        page.screenshot(path=OUT / f'{name}.png', full_page=True)

    def click(action, value=None, parent=''):
        path = f'{parent} [data-do="{action}"]'
        if value is not None:
            path += f'[data-v="{value}"]'
        page.locator(path).first.click()

    def visible(selector):
        page.locator(selector).wait_for(state='visible')

    def check():
        assert page.evaluate('Bay.validBook(Bay.ui.book)')
        assert not errors, errors
        assert not requests, requests

    def w():
        return page.evaluate('Bay.ui.w')

    def phase():
        return page.evaluate('Bay.ui.w.t')

    def pause():
        if not page.evaluate('Bay.ui.book.paused'):
            click('pause')

    def step():
        click('nextBeat', parent='#storyText')
        check()

    def answer(yes):
        page.once('dialog', lambda d: d.accept() if yes else d.dismiss())

    def close():
        page.click('#dismiss')

    visible('#panel .profile')
    snap('river')
    assert phase()==500
    click('speed',20)
    page.clock.fast_forward(110)
    assert phase()==505,phase()
    pause()
    page.clock.fast_forward(60000)
    assert phase()==505
    check()
    click('zoom', 1)
    click('zoom', -1)
    click('home')
    click('labels')
    click('labels')
    click('roster')
    page.fill('#search', '护士')
    assert page.locator('#residents .listing').count() == 1
    click('resident', 19, '#residents')
    assert '阿敏' in page.inner_text('#panel')
    click('focus')
    click('home')
    click('tab', 'location')
    click('site', 5, '#panel')
    click('enter', parent='#panel')
    visible('#storyText h2')
    assert '第一张欠条' in page.inner_text('#storyText')
    assert '12' in page.inner_text('.receipt')
    snap('morning')
    click('slips')
    assert '林夏' in page.inner_text('#content')
    close()
    click('remind')
    assert w()['story']['reminder']
    step()
    assert phase() == 1240
    page.click('.canopy.left')
    step()
    assert '符合预期' in page.inner_text('#panel')
    snap('rainy')
    click('rainTest', parent='#storyText')
    assert '无法判断' in page.inner_text('#content')
    close()
    step()
    assert '半小时' in page.inner_text('#storyText')
    step()
    step()
    assert w()['story']['decision']['choice'] == 'lend'
    click('evidence', parent='#storyText')
    assert '先还旧账' in page.inner_text('#content')
    close()
    step()
    assert w()['story']['neighbor']['choice'] == 'lend'
    step()
    click('chooseRain')
    click('drip', 3, '#content')
    step()
    assert w()['story']['nights'][1]['verdict'] == '无法判断'
    step()
    step()
    page.click('.canopy.right')
    step()
    assert w()['story']['done']
    click('finale')
    assert '2 次符合' in page.inner_text('#content')
    close()
    finished = w()
    click('history')
    click('scene', 0, '#content')
    assert '回看' in page.inner_text('#storyText')
    assert w() == finished
    click('live')
    click('leave')
    page.reload()
    visible('#panel .profile')
    assert w() == finished
    check()
    snap('night')
    print('PASS virtual clock at 20x, pause, map, roster, receipt, reminder, three nights and replay')

    click('branch')
    page.select_option('#value', '20')
    click('simulate')
    assert '0 人的生活' in page.inner_text('#report')
    page.select_option('#rule', 'memory')
    click('simulate')
    assert '第一张欠条' in page.inner_text('#report')
    assert w() == finished
    page.select_option('#moment', 'end')
    click('adopt')
    assert w()['story']['decision']['choice'] == 'lend'
    assert w()['story']['slips'][1]['who'] == 8
    branch_a = w()
    assert page.evaluate('Bay.ui.book.active') == 1
    click('saves')
    click('activate', 0)
    assert w() == finished
    click('branch')
    page.select_option('#length', '7')
    click('simulate')
    assert '温言' in page.inner_text('#report')
    snap('timeline')
    click('adopt')
    assert page.evaluate('Bay.ui.book.active') == 2
    assert w()['policy']['close'] == 16
    click('hour')
    before = w()
    click('branch')
    answer(False)
    click('rewind')
    assert w() == before
    answer(True)
    click('rewind')
    assert phase() == 500
    click('finance')
    page.select_option('#p-voucher', '4')
    page.select_option('#p-rent', '34')
    click('apply')
    assert w()['policy'] == {'close': 16, 'rent': 34, 'voucher': 4}
    page.reload()
    assert page.evaluate('Bay.ui.book.slots[0].world') == finished
    assert page.evaluate('Bay.ui.book.slots[1].world') == branch_a
    check()
    print('PASS separate timelines, memory experiment, cancellation, rewind, policy and persistence')

    click('saves')
    page.select_option('#away', '0')
    with page.expect_download() as info:
        click('export')
    backup = OUT / 'test-book.json'
    info.value.save_as(backup)
    with backup.open(encoding='utf8') as f:
        assert json.load(f)['active'] == 2
    page.set_input_files('#importFile', {'name': 'bad.json', 'mimeType': 'application/json', 'buffer': b'{}'})
    expect(page.locator('#saveHint')).to_contain_text('不完整')
    answer(True)
    click('reset')
    assert page.evaluate('Bay.ui.book.active') == 0
    click('saves')
    answer(True)
    page.set_input_files('#importFile', backup)
    expect(page.locator('#lineName')).to_have_text('分支 B')
    assert page.evaluate('Bay.ui.book.slots[0].world') == finished
    assert page.evaluate('Bay.ui.book.away') == 0
    check()
    page.evaluate("""() => {
        Bay.ui.warning='test'
        localStorage.setItem(Bay.storageKey,'{broken')
    }""")
    page.reload()
    visible('#warning')
    click('hour')
    assert page.evaluate('localStorage.getItem(Bay.storageKey)') == '{broken'
    click('saves')
    answer(True)
    click('reset')
    check()
    print('PASS download, import, corrupt-data guard, reset')

    for width, height in [(320, 640), (390, 844), (768, 1024), (1024, 768), (1280, 720), (1440, 900)]:
        page.set_viewport_size({'width': width, 'height': height})
        for action in ['', 'enter', 'leave', 'finance', 'branch', 'saves', 'roster', 'guide']:
            if action:
                click(action)
            overflow = page.evaluate("""() => [...document.querySelectorAll('html,body,main,aside,#panel,#content,.mast,#storyText,.controls')]
                .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>[e.id||e.tagName,e.clientWidth,e.scrollWidth])""")
            assert not overflow, (width, action, overflow)
            if width == 390 and action in ('', 'enter'):
                snap('phone' + action)
            if page.locator('#modal').is_visible():
                page.keyboard.press('Escape')
        check()
    page.keyboard.press('c')
    visible('#inside')
    page.keyboard.press('Escape')
    visible('#street')
    check()
    print('PASS six viewport widths, keyboard, no remote requests or page errors')
    browser.close()
