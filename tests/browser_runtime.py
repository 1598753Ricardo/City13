"""Keep the offline UI checks runnable if Edge itself cannot start."""
from playwright.sync_api import Error as PlaywrightError


def launch_test_browser(pw):
    try:
        return pw.chromium.launch(channel="msedge", timeout=15000)
    except PlaywrightError as error:
        print(f"Edge launch failed: {str(error).splitlines()[0]}", flush=True)
        print("Retrying with Playwright Chromium", flush=True)
        return pw.chromium.launch(timeout=15000)
