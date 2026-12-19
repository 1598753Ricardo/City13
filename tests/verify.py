"""Run with Python, Playwright and Edge installed. Uses an isolated offline context."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / "CITY13.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="msedge")
    context = browser.new_context(offline=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.goto(url)
    js = page.evaluate
    js("if (!paused) document.querySelector('#pause').click()")
    assert js("w.p.length===20 && mark.t===990 && paused")
    original = js("w")
    for hour, count in [(20, 0), (16, 18), (20, 0)]:
        page.select_option("#alt", str(hour))
        page.click("#compare")
        assert page.locator("#result details").count() == count
        assert js("w") == original
        if count:
            first = page.locator("#result details").first.inner_text()
            assert all(s in first for s in ("沈青", "18 元", "8 元", "16:45"))
    print("PASS 24h comparison, unchanged live city")
    page.select_option("#who", "19")
    page.click("#hour")
    before = js("w")
    page.reload()
    assert js("paused && id===19") and js("w") == before
    page.on("dialog", lambda d: d.accept())
    page.click("#back")
    assert js("paused && JSON.stringify(w)===JSON.stringify(mark)")
    page.select_option("#closeAt", "16")
    js("advance(w,1500);update()")
    assert js("w.p[0].log.some(e=>e.t>=1440 && e.msg.includes('记得咖啡馆'))")
    print("PASS paused reload, rewind, next-day memory")
    for away, hours, expected in [(0, 24, 0), (1, 1, 15), (4, 1, 60), (4, 240, 10080)]:
        start = js("w.t")
        key = js("key")
        page.close()
        page = context.new_page()
        page.add_init_script(f"""{{
          const a=JSON.parse(localStorage.getItem('{key}'))
          Object.assign(a,{{paused:false,away:{away},time:Date.now()-{hours}*3600000}})
          localStorage.setItem('{key}',JSON.stringify(a))
        }}""")
        js = page.evaluate
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        assert js("w.t") == start + expected, (away, hours, js("w.t")-start)
    assert not errors, errors
    print("PASS offline rates and seven-day cap")
    browser.close()
