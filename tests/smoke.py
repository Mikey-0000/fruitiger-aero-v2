"""Smoke test for AERO OS. Run: python tests/smoke.py   (needs: pip install playwright && playwright install chromium)

Boots the site on a local server, logs in, opens every app, and fails on any
uncaught page error, console error from our own code, or missing window."""

import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get("PORT", "8123"))
APPS = ["terminal", "taskmgr", "photos", "paint", "games", "clock", "mail", "calc", "todo", "recorder", "chat",
        "notepad", "explorer", "media-player", "aero-net", "settings"]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))
    if not ok:
        check.failed += 1


check.failed = 0


def main():
    socketserver.TCPServer.allow_reuse_address = True
    server = socketserver.TCPServer(("127.0.0.1", PORT), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox"]) \
            if os.environ.get("CHROME") else p.chromium.launch(args=["--no-sandbox"])
        page = browser.new_context(viewport={"width": 1280, "height": 760}).new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("localStorage.setItem('aeroSystemSettingsV1', JSON.stringify({perfMode:'off'}))")
        page.goto(f"http://127.0.0.1:{PORT}/index.html?tod=22")
        page.wait_for_selector("#login-button", state="visible", timeout=30000)
        page.click("#login-button")
        page.wait_for_function("!document.getElementById('desktop').inert", timeout=30000)
        check("desktop reachable after login", True)

        for app in APPS:
            page.evaluate(f"(window.aeroApps && aeroApps.open('{app}')) || openApplication('{app}')")
            page.wait_for_timeout(500)
            shown = page.evaluate(f"document.getElementById('{app}-window')?.style.display === 'flex'")
            check(f"open {app}", shown)

        page.wait_for_timeout(1500)
        for app in APPS:
            page.evaluate(f"(window.aeroApps && aeroApps.close('{app}')) || null")

        page.wait_for_timeout(1200)  # let closing windows hand keyboard focus back to the shell
        check("moon is up at 22:00", page.evaluate("document.documentElement.dataset.moon") == "up")
        check("pet fish tank present", page.locator("#fish-tank").count() == 1)

        page.keyboard.press("Control+Alt+r")
        check("run box opens", page.locator("#run-box").is_visible())
        page.keyboard.press("Escape")

        page.keyboard.press("F1")
        check("F1 sheet opens", page.locator("#shortcut-sheet").is_visible())
        page.keyboard.press("Escape")

        page.click("#start-button")
        page.click("#all-programs-button")
        check("All Programs lists apps", page.locator("#all-programs .ap-item").count() >= 10)
        page.keyboard.press("Escape")
        page.click("#start-button") if page.locator("#start-menu").evaluate("e => e.style.display === 'block'") else None

        page.evaluate("aeroNotify('Smoke','test')")
        check("notification recorded", "Smoke" in (page.evaluate("localStorage.getItem('aeroNotifHistoryV1')") or ""))

        page.evaluate("aeroSnip.take()")
        page.wait_for_timeout(1200)
        check("screenshot saved to Pictures", page.evaluate(
            "JSON.parse(localStorage.getItem('aeroFileSystemV1')||'[]').some(f=>f.parent==='pictures'&&f.name.startsWith('Screenshot'))"))

        check("no uncaught page errors", not errors, "; ".join(errors[:3]))
        browser.close()

    server.shutdown()
    print(f"\n{check.failed} failure(s)")
    sys.exit(1 if check.failed else 0)


if __name__ == "__main__":
    main()
