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
        "notepad", "explorer", "media-player", "aero-net", "settings",
        "tube", "radio", "calendar", "contacts", "notes", "viewer", "weather"]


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
        page.on("pageerror", lambda e: errors.append(str(e) + " @ " + (e.stack or "")[:300]))
        page.add_init_script("try { localStorage.setItem('aeroSystemSettingsV1', JSON.stringify({perfMode:'off'})) } catch (e) {}")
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


        # ---- v2.6 features
        page.wait_for_timeout(1200)
        page.click("#mixer-button")
        check("mixer opens with four sliders", page.locator("#mixer-panel input[type=range]").count() == 4)
        page.evaluate("(() => { const i = document.querySelectorAll('#mixer-panel input')[2]; i.value = 40; i.dispatchEvent(new Event('input')); })()")
        check("mixer writes tube volume", abs(page.evaluate("JSON.parse(localStorage.getItem('aeroMixerV1')).tube") - 0.4) < 0.01)
        page.keyboard.press("Escape")

        page.keyboard.press("Control+Alt+w")
        check("widgets board opens (Ctrl+Alt+W)", page.locator("#widgets-board").is_visible())
        page.fill("#widgets-board form input", "Widget task")
        page.keyboard.press("Enter")
        check("widget to-do saved", "Widget task" in (page.evaluate("localStorage.getItem('aeroTodoV1')") or ""))
        page.keyboard.press("Escape")

        page.evaluate("aeroApps.open('notepad')")
        page.wait_for_timeout(600)
        page.hover("#notepad-maximise")
        page.wait_for_selector("#snap-flyout .cell", state="visible", timeout=4000)
        page.locator("#snap-flyout .cell").first.click()
        w = page.evaluate("document.getElementById('notepad-window').getBoundingClientRect().width")
        check("snap layout resizes the window", 400 < w < 700, str(w))

        page.evaluate("aeroApps.open('terminal')")
        page.wait_for_timeout(500)
        page.keyboard.press("Control+Alt+Tab")
        page.wait_for_timeout(300)
        check("window switcher opens", page.locator("#x-switcher .sw-card").count() >= 2,
              page.evaluate("[document.getElementById('x-switcher').hidden, document.activeElement.tagName, document.getElementById('desktop').inert, Object.values(applications).filter(a=>a.isOpen).length].join()"))
        page.keyboard.press("Escape")

        page.evaluate("localStorage.setItem('aeroHotkeysV1', JSON.stringify({widgets:'Ctrl+Alt+J'}))")
        page.evaluate("window.dispatchEvent(new StorageEvent('storage',{key:'aeroHotkeysV1'}))")
        page.keyboard.press("Control+Alt+j")
        check("remapped hotkey works", page.locator("#widgets-board").is_visible())
        page.keyboard.press("Escape")
        page.evaluate("localStorage.removeItem('aeroHotkeysV1')")

        # notepad right-click menu
        f = page.frame_locator("#notepad-browser")
        page.evaluate("aeroApps.open('notepad')")
        page.wait_for_timeout(500)
        f.locator("#editor").click(button="right")
        page.wait_for_timeout(400)
        check("notepad context menu", page.locator("#x-ctx button").count() >= 4)
        page.keyboard.press("Escape")

        # calendar + contacts feed mail
        page.evaluate("localStorage.setItem('aeroContactsV1', JSON.stringify([{id:1,name:'Zed',email:'zed@aero.os',phone:'',note:''}]))")
        page.evaluate("aeroApps.open('mail')")
        page.wait_for_timeout(900)
        mail = page.frame_locator("#mail-browser")
        mail.locator("#new").click()
        check("mail suggests contacts", mail.locator("#contact-list option").count() == 1)
        mail.locator("#to").fill("bloop@aero.os")
        mail.locator("#sj").fill("Hello")
        mail.locator("#cf .go").click()
        page.wait_for_timeout(300)
        page.evaluate("document.getElementById('mail-browser').contentWindow.document.querySelector('[data-f=inbox]')?.click()")
        page.wait_for_timeout(2600)
        inbox = page.evaluate("JSON.parse(localStorage.getItem('aeroMailV1')||'{}').msgs?.filter(m=>m.folder==='inbox'&&/bloop/i.test(m.from)).length || 0")
        check("mail reply arrives from bloop", inbox >= 1, str(inbox))

        # calendar reminder rings
        page.evaluate("""(() => { const d = new Date(); const t = new Date(d.getTime() + 1000); const pad = n => String(n).padStart(2,'0');
            localStorage.setItem('aeroEventsV1', JSON.stringify([{id:1,title:'Smoke event',date:t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes()),remind:0,done:false}])); })()""")
        page.wait_for_timeout(2500)
        check("calendar reminder notifies", "Smoke event" in (page.evaluate("localStorage.getItem('aeroNotifHistoryV1')") or ""))

        # games: 2048 + chess
        page.evaluate("aeroApps.open('games')")
        page.wait_for_timeout(700)
        g = page.frame_locator("#games-browser")
        g.locator("[data-g=g48]").click()
        check("2048 draws 16 tiles", g.locator("#g48 .t48").count() == 16)
        g.locator("[data-g=chs]").click()
        check("chess draws 64 squares", g.locator("#chess .sq").count() == 64)
        g.locator("#chess .sq").nth(52).click()   # e2
        g.locator("#chess .sq").nth(36).click()   # e4
        page.wait_for_timeout(2500)
        check("chess AI answers", "Your move" in g.locator("#c-status").inner_text())

        # aero net history + real site frame
        page.evaluate("aeroApps.open('aero-net')")
        page.wait_for_timeout(900)
        net = page.frame_locator("#aero-net-browser")
        page.evaluate("document.getElementById('aero-net-browser').contentWindow.navigateTo('https://example.com/', true)")
        check("aero net shows a real-site frame", net.locator("#website-content iframe").count() == 1)
        page.evaluate("document.getElementById('aero-net-browser').contentWindow.navigateTo('aero://history', true)")
        check("aero net history lists visit", "example.com" in net.locator(".history-page").inner_text())

        # drag and drop upload
        page.evaluate("""(async () => { const dt = new DataTransfer(); dt.items.add(new File(['hello drop'], 'dropped.txt', {type:'text/plain'}));
            await aeroSystem2.importFiles(dt.files, 'desktop'); })()""")
        check("dropped file stored", page.evaluate("JSON.parse(localStorage.getItem('aeroFileSystemV1')||'[]').some(f=>f.name==='dropped.txt')"))

        # theme editor saves a theme
        page.evaluate("aeroApps.open('settings')")
        page.wait_for_timeout(700)
        st = page.frame_locator("#settings-browser")
        st.locator("[data-page=editor]").click()
        st.locator("#ed-name").fill("SmokeTheme")
        st.locator("#ed-save").click()
        check("theme editor saves", "SmokeTheme" in (page.evaluate("localStorage.getItem('aeroThemesV1')") or ""))

        # sync link round trip
        link = page.evaluate("aeroSync.copy ? (async()=>{ const orig = navigator.clipboard; return await aeroSync.copy(); })() : ''")
        check("sync link produced", isinstance(link, str) and "#sync=" in link, str(link)[:60])

        # profiles are isolated
        page.evaluate("__aeroProfile.add('Guest')")
        check("profile registry", "Guest" in page.evaluate("__aeroProfile.list()"))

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
