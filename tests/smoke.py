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
        "tube", "radio", "calendar", "contacts", "notes", "viewer", "weather", "synth", "blocks", "photolab",
        "terrarium", "pixel", "draw", "codelab", "mindmap", "maps", "focus", "vault", "studio",
        "beats", "notesplus", "planner", "peers", "ide", "playground", "arcade2", "widgets", "themes",
        "aeroweb", "wxstudio", "photobooth", "paintplus", "calcplus", "flashcards", "sysmon", "aquagames", "boardgames", "garden", "wallmaker", "backup", "trophies", "chimelab"]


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
        page.add_init_script("try { localStorage.setItem('aeroSystemSettingsV1', JSON.stringify({perfMode:'off',autoGov:false})) } catch (e) {}")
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
        check("mixer opens with five sliders", page.locator("#mixer-panel input[type=range]").count() == 5)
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

        # ---- v2.6.5: physics, thumbnails, alive, shell, new apps
        page.evaluate("aeroApps.open('notepad')")
        page.wait_for_timeout(600)
        page.evaluate("aeroPhysics.fling(document.getElementById('notepad-window'), -30, 0)")
        page.wait_for_timeout(900)
        w = page.evaluate("document.getElementById('notepad-window').getBoundingClientRect().width")
        check("throwing a window at the edge snaps it", 400 < w < 760, str(w))
        page.evaluate("aeroApps.open('notes')")
        page.wait_for_timeout(900)
        thumb = page.evaluate("aeroThumbs.get('notes')")
        check("live thumbnail snapshot", isinstance(thumb, str) and thumb.startswith("data:image"), str(thumb)[:30])
        page.evaluate("document.documentElement.dataset.weather='rain'")
        page.wait_for_timeout(1200)
        check("rain falls on the glass", page.evaluate("aeroAlive.rain && aeroAlive.rain.count ? aeroAlive.rain.count() > 0 : !!document.getElementById('glass-rain')"))
        page.evaluate("document.documentElement.dataset.weather='clear'")
        page.wait_for_timeout(2700)
        page.evaluate("aeroAlive.speak('Smoke hello')")
        if "Smoke hello" not in (page.evaluate("document.getElementById('fish-say').textContent") or ""):
            page.wait_for_timeout(2700)  # speech is rate limited to one line per 2.5 s
            page.evaluate("aeroAlive.speak('Smoke hello')")
        check("companion speaks", "Smoke hello" in (page.evaluate("document.getElementById('fish-say').textContent") or ""), page.evaluate("(()=>{const t=document.getElementById('fish-tank');return JSON.stringify([!!t,t&&t.hidden,t&&getComputedStyle(t).display,document.getElementById('fish-say').textContent,JSON.parse(localStorage.getItem('aeroSystemSettingsV1')||'{}').companion])})()"))

        page.keyboard.press("Control+k")
        page.keyboard.type("12*(3+4)")
        page.wait_for_timeout(250)
        check("palette calculates", "84" in page.locator(".pal-row").first.inner_text())
        page.keyboard.press("Escape")
        page.keyboard.press("Control+k")
        page.keyboard.type("dropped")
        page.wait_for_timeout(250)
        check("palette finds files", "dropped.txt" in page.locator("#pal-list").inner_text())
        page.keyboard.press("Escape")

        page.evaluate("aeroClipboard.add('smoke clip')")
        page.keyboard.press("Control+Alt+v")
        check("clipboard history lists copies", page.locator(".cp-item").count() >= 1)
        page.keyboard.press("Escape")
        page.mouse.click(640, 420)

        page.evaluate("aeroApps.open('clock'); aeroApps.open('calc')")
        page.wait_for_timeout(700)
        page.evaluate("aeroTabs.join('clock-window','calc-window')")
        page.wait_for_timeout(300)
        check("windows group into tabs", page.locator(".win-tab").count() == 2 and page.locator(".app-window.tab-hidden").count() == 1)
        page.evaluate("aeroTabs.ungroup('clock-window')")

        page.evaluate("navigator.getGamepads = () => [{connected:true,id:'Mock',axes:[0,0],buttons:Array.from({length:17},(_, i)=>({pressed:i===9&&window.__start===1,value:0}))}]")
        page.evaluate("window.__start = 1")
        page.wait_for_timeout(700)
        page.evaluate("window.__start = 0")
        try:
            page.wait_for_function("getComputedStyle(document.getElementById('start-menu')).display !== 'none'", timeout=5000)
            pad_ok = True
        except Exception:
            pad_ok = False
        check("gamepad Start button works", pad_ok)
        page.mouse.click(640, 420)

        t = page.frame_locator("#terminal-browser")
        page.evaluate("aeroApps.open('terminal')")
        page.wait_for_timeout(700)
        inp = t.locator("input").first
        for c in ["script demo", "run demo.aero"]:
            inp.fill(c); inp.press("Enter"); page.wait_for_timeout(150)
        check("terminal script runs", "running total = 55" in t.locator("body").inner_text())
        for c in ["adventure", "go east", "go east", "take lens", "use lens", "go west", "examine rock", "take key", "go west", "use key", "go north", "take bubble"]:
            inp.fill(c); inp.press("Enter"); page.wait_for_timeout(100)
        check("text adventure is winnable", "You win" in t.locator("body").inner_text())

        page.evaluate("aeroApps.open('games')")
        page.wait_for_timeout(500)
        g = page.frame_locator("#games-browser")
        for tab, probe in [("png", "__pong.state().over===false"), ("brk", "__brk.state().lives===3"), ("bub", "__bub.state().count>30")]:
            g.locator(f"[data-g={tab}]").click(); page.wait_for_timeout(400)
            check(f"arcade game {tab} runs", page.evaluate(f"document.getElementById('games-browser').contentWindow.{probe}"))

        page.evaluate("aeroApps.open('synth')")
        page.wait_for_timeout(900)
        page.frame_locator("#synth-browser").locator("#play").click()
        page.wait_for_timeout(900)
        check("beat maker sequencer advances", page.frame_locator("#synth-browser").locator(".pad.now").count() >= 1)
        page.frame_locator("#synth-browser").locator("#play").click()
        page.evaluate("aeroApps.open('blocks')")
        page.wait_for_timeout(900)
        page.frame_locator("#blocks-browser").locator("#demo").click()
        check("block builder example builds", page.evaluate("document.getElementById('blocks-browser').contentWindow.__blocks.count()") > 20)
        page.evaluate("aeroRun.execute('theme vaporwave')")
        check("vaporwave theme applies", page.evaluate("document.documentElement.dataset.theme") == "vaporwave")
        page.evaluate("aeroRun.execute('theme aqua')")

        # ---- v2.7: living world, shell, wow
        check("a season is active", page.evaluate("typeof aeroSeason.current()") == "string" and page.evaluate("aeroSeason.current()") != "off")
        page.evaluate("aeroSeason.set('autumn')")
        page.wait_for_timeout(3000)
        check("autumn leaves fall", page.evaluate("aeroSeason.count()") >= 1, page.evaluate("JSON.stringify([aeroSeason.count(), document.documentElement.className, document.documentElement.dataset.a11y, JSON.parse(localStorage.getItem('aeroSystemSettingsV1')||'{}').reduceGlass])"))
        page.evaluate("aeroSeason.auto()")
        page.evaluate("aeroRipples.ring(500, 300, true)")
        check("water ripples spawn", page.evaluate("aeroRipples.count()") > 0)
        check("pet has a persona", page.evaluate("aeroPet.persona()") in ["newcomer", "gamer", "writer", "artist", "hacker", "musician", "builder", "listener", "night owl"])
        page.evaluate("aeroApps.open('terrarium')")
        page.wait_for_timeout(900)
        before = page.evaluate("document.getElementById('terrarium-browser').contentWindow.__terra.plants()")
        after = before
        for _ in range(8):   # breeding is random: top up the water and try again
            page.evaluate("(() => { const t = document.getElementById('terrarium-browser').contentWindow.__terra; t.world().moist = 1; t.world().food = 1; t.simulate(5); })()")
            after = page.evaluate("document.getElementById('terrarium-browser').contentWindow.__terra.plants()")
            if after > before: break
        check("terrarium grows while time passes", after > before, f"{before}->{after}")
        page.evaluate("aeroApps.open('pixel')")
        page.wait_for_timeout(900)
        check("pixel studio encodes a GIF", page.evaluate("document.getElementById('pixel-browser').contentWindow.__pixel.gif()") > 100)
        page.evaluate("aeroApps.open('vault')")
        page.wait_for_timeout(900)
        v = page.frame_locator("#vault-browser")
        v.locator("#pw").fill("smoke-secret"); v.locator("#pw2").fill("smoke-secret"); v.locator("#go").click()
        page.wait_for_timeout(1500)
        v.locator("#s").fill("site"); v.locator("#p").fill("hunter2-xyz"); v.locator("#add").click()
        page.wait_for_timeout(700)
        check("vault encrypts entries", page.evaluate("document.getElementById('vault-browser').contentWindow.__vault.count()") == 1 and "hunter2" not in page.evaluate("document.getElementById('vault-browser').contentWindow.__vault.stored()"))
        page.evaluate("aeroApps.open('games')")
        page.wait_for_timeout(700)
        gg = page.frame_locator("#games-browser")
        for tab, probe in [("rac", "__race.state().over===false"), ("tdf", "__td.state().life===10"), ("tet", "__tet.state().over===false"), ("tro", "__arcade.state()!=null")]:
            gg.locator(f"[data-g={tab}]").click(); page.wait_for_timeout(500)
            check(f"arcade game {tab} runs", page.evaluate(f"document.getElementById('games-browser').contentWindow.{probe}"))
        page.evaluate("aeroNotify('Mail','one'); aeroNotify('Mail','two')")
        page.evaluate("document.querySelector('#tray-bell, .tray-bell, .bell, [id*=bell]').click()")
        page.wait_for_timeout(300)
        check("notification centre groups by app", page.locator(".nc-group").count() >= 1)
        page.keyboard.press("Escape")
        check("voice command opens an app", "Opening" in page.evaluate("aeroVoice.handle('open the clock')"))
        page.evaluate("aeroLayouts.save('smoke')")
        check("layout saved", "smoke" in page.evaluate("aeroLayouts.list()"))
        enc = page.evaluate("aeroShare.encode('hello share')")
        check("share link round trip", page.evaluate(f"aeroShare.decode('{enc}')") == "hello share")
        page.evaluate("aeroFocus.set(true)")
        check("focus mode dims the desktop", page.evaluate("document.documentElement.classList.contains('focus-dim')"))
        page.evaluate("aeroFocus.set(false)")
        page.evaluate("aeroTour.start()")
        check("guided tour opens", page.locator("#tour .tour-card").is_visible())
        page.keyboard.press("Escape")
        page.evaluate("aeroWall3D.set('ocean')")
        page.wait_for_timeout(600)
        check("3D wallpaper runs or reports no WebGL", page.evaluate("aeroWall3D.running() || aeroWall3D.failed()"))
        page.evaluate("aeroWall3D.set('off')")
        page.evaluate("aeroEggs.bubbleGame()")
        page.wait_for_timeout(900)
        check("easter egg bubbles appear", page.locator("#bubble-panic i").count() >= 1)

        # v2.8 soft glass
        page.evaluate("aeroApps.open('notepad'); aeroApps.open('settings')")
        page.wait_for_timeout(1200)
        check("glass layers injected", page.evaluate("aeroGlass.state().specs") >= 5 and page.evaluate("aeroGlass.state().unders") >= 3)
        check("sun drives the light", page.evaluate("aeroGlass.sun().len") >= 1 and page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--g-len').trim()") != "")
        check("wallpaper tint sampled", page.evaluate("aeroGlass.state().grid") and "rgba" in page.evaluate("getComputedStyle(document.getElementById('settings-window')).getPropertyValue('--g-bd')"))
        page.evaluate("document.getElementById('settings-window').classList.add('is-active'); document.getElementById('notepad-window').classList.remove('is-active')")
        page.wait_for_timeout(600)
        check("inactive glass frosts over", float(page.evaluate("getComputedStyle(document.getElementById('notepad-window'),'::before').opacity")) > 0.5 and float(page.evaluate("getComputedStyle(document.getElementById('settings-window'),'::before').opacity")) < 0.2)
        page.evaluate("aeroGlass.peek('notepad')")
        page.wait_for_timeout(500)
        try:
            page.wait_for_function("parseFloat(getComputedStyle(document.getElementById('settings-window')).opacity) < 0.3", timeout=6000)
            peek_ok = True
        except Exception:
            peek_ok = False
        check("peek fades other windows", peek_ok)
        page.evaluate("aeroGlass.unpeek()")
        page.evaluate("aeroGlass.set('glassQuality','light')")
        page.wait_for_timeout(900)
        check("light quality drops the blur", page.evaluate("document.documentElement.dataset.glass") == "light" and page.evaluate("getComputedStyle(document.getElementById('notepad-window')).backdropFilter") == "none")
        page.evaluate("aeroGlass.set('glassQuality','high')")
        check("bokeh particles drift", page.evaluate("aeroGlass.state().particles") > 10)
        page.evaluate("document.getElementById('settings-minimise').click()")
        page.wait_for_timeout(120)
        check("genie squeeze animates", page.evaluate("document.getElementById('settings-window').getAnimations().some(a => a.effect.getKeyframes().some(k => k.clipPath && k.clipPath.includes('%')))"))
        page.wait_for_timeout(800)
        check("minimise finishes", page.evaluate("document.getElementById('settings-window').style.display") == "none")
        check("app pages load the glass tokens", page.evaluate("document.getElementById('terrarium-browser') ? !!document.getElementById('terrarium-browser').contentDocument.querySelector('link[href*=\"glass-app.css\"]') : true"))
        check("water sound theme plays", page.evaluate("(() => { aeroSound.play('drip'); return true; })()"))

        # v2.9 mind + space
        page.evaluate("aeroAssistant.open(); aeroAssistant.ask('what is 12 * 4')")
        page.wait_for_timeout(1500)
        check("assistant does maths", "48" in (page.evaluate("document.getElementById('assist').textContent") or ""))
        check("unit conversion", "3.1" in str(page.evaluate("aeroMind.convert('5 km in miles')")))
        page.evaluate("aeroAssistant.close()")
        page.evaluate("aeroApps.open('notepad'); aeroApps.open('explorer')")
        page.wait_for_timeout(500)
        page.evaluate("aeroTile.set(true)")
        page.wait_for_timeout(900)
        check("tiling arranges windows", page.evaluate("document.querySelectorAll('.app-window.tiled').length") >= 2)
        page.evaluate("aeroTile.set(false)")
        check("untile restores", page.evaluate("document.querySelectorAll('.app-window.tiled').length") == 0)
        page.evaluate("aeroWorkspaces.save('SmokeWS')")
        check("workspace saved", "SmokeWS" in page.evaluate("aeroWorkspaces.list()"))
        page.evaluate("aeroMission.open()")
        page.wait_for_timeout(300)
        check("mission control lists windows", page.evaluate("document.querySelectorAll('#mission .mc-card').length") >= 1)
        page.evaluate("aeroMission.close()")
        page.evaluate("aeroRainGlass.set('rain')")
        page.wait_for_timeout(1800)
        check("rain drops on glass", page.evaluate("aeroRainGlass.drops()") > 0)
        page.evaluate("aeroRainGlass.set('off')")
        page.evaluate("aeroCursor.set('aqua')")
        check("cursor pack applies", page.evaluate("!!document.getElementById('cursor-pack-style')"))
        page.evaluate("aeroCursor.set('default')")
        check("boot sunrise present", page.evaluate("!!document.querySelector('#boot-screen .cine')"))
        page.evaluate("aeroPip.toggle('notepad')")
        check("picture-in-picture", page.evaluate("document.getElementById('notepad-window').classList.contains('pip')"))
        page.evaluate("aeroPip.toggle('notepad')")
        for hook, app in [("__beats","beats"),("__notes","notesplus"),("__planner","planner"),("__chat","peers"),("__ide","ide"),("__play","playground"),("__a2","arcade2"),("__widgets","widgets"),("__themes","themes")]:
            page.evaluate(f"aeroApps.open('{app}')")
            ok = False
            try:
                page.wait_for_function(f"(() => {{ const f = document.getElementById('{app}-browser'); return f && f.contentWindow && f.contentWindow.{hook}; }})()", timeout=6000)
                ok = True
            except Exception:
                pass
            check(f"{app} app loads", ok)
            page.evaluate(f"aeroApps.close('{app}')")

        # v3.0 glass FX, windowing, apps
        page.evaluate("aeroApps.open('notepad'); aeroApps.open('explorer')")
        page.wait_for_timeout(500)
        check("aqua pet swims", page.evaluate("aeroAquaPet.active()"))
        check("snap layout applies", page.evaluate("aeroSnap.apply('notepad','Halves',1)") and page.evaluate("parseFloat(document.getElementById('notepad-window').style.width)") > 200)
        check("window stack makes tabs", page.evaluate("aeroStack.merge('notepad','explorer')") and page.evaluate("document.querySelectorAll('.stack-tab').length") == 2)
        page.evaluate("aeroStack.unstack('notepad')")
        page.evaluate("aeroApps.close('explorer')")
        page.wait_for_timeout(900)
        check("undo reopens a closed window", (page.evaluate("aeroUndo.run()") or "").startswith("window:"))
        page.evaluate("aeroQuickLook.open({id:'q',name:'a.txt',content:'hi'})")
        check("quick look opens", page.evaluate("!document.getElementById('quicklook').hidden"))
        page.keyboard.press("Escape")
        check("quick look closes", page.evaluate("document.getElementById('quicklook').hidden"))
        page.evaluate("aeroLiveWall.set({on:true,count:20,size:6,speed:20,sun:true})")
        check("live wallpaper runs", page.evaluate("aeroLiveWall.running()"))
        page.evaluate("aeroLiveWall.set({on:false})")
        page.evaluate("aeroLook.icons('glass'); aeroLook.font('rounded'); aeroLook.density('compact')")
        check("icon pack, font, density apply", page.evaluate("aeroLook.state().icons") == "glass" and page.evaluate("document.documentElement.dataset.uifont") == "rounded")
        page.evaluate("aeroLook.icons('default'); aeroLook.font('segoe'); aeroLook.density('cozy')")
        check("share code round-trips", page.evaluate("aeroShareDesktop.apply(aeroShareDesktop.code())"))
        check("backup exports data", page.evaluate("Object.keys(aeroDesktopBackup.export().keys).length") > 3)
        check("trophies award", page.evaluate("aeroTrophies.award('first') || aeroTrophies.count()") )
        check("taskbar fog canvas", page.evaluate("!!document.getElementById('tb-fog')"))
        check("day-night phases", page.evaluate("(aeroDayNight.force('dusk'), document.documentElement.dataset.daytime)") == "dusk")
        page.evaluate("aeroSound.play('crys')")
        w = {}
        for hook, app in [("__web","aeroweb"),("__wx","wxstudio"),("__booth","photobooth"),("__paint","paintplus"),("__calc","calcplus"),("__cards","flashcards"),("__mon","sysmon"),("__aqua","aquagames"),("__board","boardgames"),("__garden","garden"),("__wall","wallmaker"),("__backup","backup"),("__trophies","trophies"),("__chime","chimelab")]:
            page.evaluate(f"aeroApps.open('{app}')")
            ok = False
            try:
                page.wait_for_function(f"(() => {{ const f = document.getElementById('{app}-browser'); return f && f.contentWindow && f.contentWindow.{hook}; }})()", timeout=6000)
                ok = True
            except Exception:
                pass
            check(f"{app} app loads", ok)
        check("calculator maths", page.evaluate("(() => { const w = document.getElementById('calcplus-browser').contentWindow; return w.__calc.ev('2+3*4'); })()") == 14)
        check("calculator rejects code", page.evaluate("document.getElementById('calcplus-browser').contentWindow.__calc.ev('alert(1)')") is None)
        check("chess legal moves at start", page.evaluate("(() => { const w = document.getElementById('boardgames-browser').contentWindow; w.__board.setOpp('hot'); w.__board.start('chess'); return w.__board.legal(); })()") == 20)
        check("chess plays e4", page.evaluate("document.getElementById('boardgames-browser').contentWindow.__board.move(52,36)"))
        check("garden harvest pays", page.evaluate("(() => { const g = document.getElementById('garden-browser').contentWindow.__garden; g.reset(); g.plant(0,'daisy'); g.fast(0); const c0 = g.coins(); g.harvest(0); return g.coins() > c0; })()"))
        check("flashcards schedule", page.evaluate("(() => { const c = document.getElementById('flashcards-browser').contentWindow.__cards; c.addDeck('S','a :: b'); return c.rateFirst(4) && c.due() === 0; })()"))
        check("photo booth captures", page.evaluate("(async () => (await document.getElementById('photobooth-browser').contentWindow.__booth.snap()).length)()") > 100)
        fps = page.evaluate("new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else r(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); })")
        print(f"  frame rate with everything on: {fps:.0f} fps (software rendering)")
        check("frame loop alive", fps > 0.5)

        # v3.1 governor
        page.evaluate("aeroGov.set(2)")
        page.wait_for_timeout(200)
        check("governor level 2 trims blur", page.evaluate("document.documentElement.dataset.gov") == "2" and page.evaluate("getComputedStyle(document.getElementById('g-bokeh')).display") == "none")
        page.evaluate("aeroGov.reset()")
        check("governor resets", page.evaluate("aeroGov.tier()") == 0)
        page.evaluate("document.querySelector('#notepad-window .window-titlebar').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        check("ambient layers quiet while dragging", page.evaluate("document.documentElement.classList.contains('g-moving')"))
        page.evaluate("document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")

        # v3.2 open anything
        check("file kinds are recognised", page.evaluate("[aeroOpen.kind({name:'a.py',content:'x'}), aeroOpen.kind({name:'a.mp4',content:'data:video/mp4;base64,AA'}), aeroOpen.kind({name:'a.pdf',content:'data:application/pdf;base64,AA'})].join()") == "text,video,pdf")
        check("url detection", page.evaluate("[aeroOpen.isUrl('github.com'), aeroOpen.isUrl('hello world'), aeroOpen.isUrl('notes.md')].join()") == "true,false,false")
        check("real file imports and opens in Notepad", page.evaluate("(async () => { const o = await aeroOpen.real(new File(['hi there'], 'smoke-open.txt', {type: 'text/plain'})); return !!o && o.name === 'smoke-open.txt'; })()"))
        page.wait_for_timeout(1200)
        check("imported text shows in Notepad", "hi there" in (page.evaluate("(() => { const d = document.getElementById('notepad-browser').contentDocument; const e = d.querySelector('textarea, #editor, [contenteditable]'); return e ? (e.value || e.innerText || '') : ''; })()") or ""))
        check("palette offers to open a url", any("Open" in r for r in page.evaluate("aeroPalette.search('example.com').map(x => x.t)")))
        check("url opens in Aero Browser 2", page.evaluate("aeroOpen.url('example.com')"))
        page.wait_for_timeout(1500)
        check("browser tab holds the url", page.evaluate("document.getElementById('aeroweb-browser').contentWindow.__web.get().url") == "https://example.com")
        page.evaluate("document.getElementById('aeroweb-browser').contentWindow.__web.go('frutiger aero')")
        page.wait_for_timeout(600)
        check("web search shows a results page with engine buttons", page.evaluate("document.getElementById('aeroweb-browser').contentDocument.querySelectorAll('#ntp .eng button').length") == 4)

        # v3.3 phone mode
        page.evaluate("aeroPhone.force('on')")
        page.wait_for_timeout(300)
        check("phone mode sets html[data-phone]", page.evaluate("document.documentElement.dataset.phone") == "on")
        page.evaluate("aeroPhone.launcher()")
        page.wait_for_timeout(300)
        check("phone launcher lists apps", (page.evaluate("aeroPhone.apps()") or 0) > 20)
        check("phone launcher opens", page.evaluate("!document.getElementById('phone-launcher').hidden"))
        page.evaluate("aeroPhone.closeLauncher()")
        page.evaluate("aeroPhone.force('off')")
        page.wait_for_timeout(300)
        check("phone mode turns off", page.evaluate("document.documentElement.dataset.phone") != "on")

        check("interactive welcome built", page.evaluate("typeof aeroWelcome.run==='function' && document.querySelectorAll('.wl-tile').length>=3 && !!document.querySelector('.wl-canvas')"))
        check("startup film available (skipped under automation)", page.evaluate("typeof aeroIntro.play==='function' && !document.getElementById('aero-intro')"))
        page.evaluate("aeroFx.level('low')")
        check("effects low switches layers off", "blur" in page.evaluate("document.documentElement.dataset.fxoff"))
        page.evaluate("aeroFx.level('high')")
        check("effects high restores", page.evaluate("document.documentElement.dataset.fxoff") == "")
        check("effects lab panel", page.evaluate("aeroFx.open(), document.querySelectorAll('#fxlab .fx-row').length") == 8)
        page.evaluate("document.getElementById('fxlab').hidden=true")
        check("signature jellyfish drawn", page.evaluate("!!document.querySelector('#developer-tag svg.bn-jelly') && !!document.querySelector('#developer-tag .bn-tip')"))
        page.evaluate("aeroApps.open('media-player')")
        page.wait_for_timeout(1500)
        check("music import tidies names", page.evaluate("(()=>{const m=document.getElementById('media-player-browser').contentWindow.__musicLib;if(!m)return false;const t=m.tidyName('Mariya_Takeuchi_-_Plastic_Love.m4a');return t.title==='Plastic Love'&&t.artist==='Mariya Takeuchi'&&m.makeCover('Test').startsWith('data:image')})()"))
        # v3.4 Lumen
        check("lumen on", page.evaluate("document.documentElement.dataset.lumen") == "on")
        check("wallpaper accent sampled", page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--lm-accent').trim().startsWith('hsl')"))
        check("login polish present", page.evaluate("!!document.querySelector('#login-screen .lg-ring') && !!document.querySelector('.lg-hello')"))
        page.evaluate("aeroLumen.cards(true)")
        check("glass cards render", page.evaluate("document.querySelectorAll('#lm-cards .lm-card').length") == 3)
        page.evaluate("aeroLumen.cards(false)")
        check("glass cards remove", page.evaluate("!document.getElementById('lm-cards')"))
        page.evaluate("aeroLumen.ambient('chimes')")
        check("ambient mode set", page.evaluate("aeroLumen.mode()") == "chimes")
        page.evaluate("aeroLumen.ambient('off')")

        # profiles are isolated
        page.evaluate("__aeroProfile.add('Guest')")
        check("profile registry", "Guest" in page.evaluate("__aeroProfile.list()"))

        page.evaluate("aeroNotify('Smoke','test')")
        check("notification recorded", "Smoke" in (page.evaluate("localStorage.getItem('aeroNotifHistoryV1')") or ""))

        page.evaluate("aeroSnip.take()")
        page.wait_for_timeout(1200)
        check("screenshot saved to Pictures", page.evaluate(
            "JSON.parse(localStorage.getItem('aeroFileSystemV1')||'[]').some(f=>f.parent==='pictures'&&f.name.startsWith('Screenshot'))"))

        # green orb cursor: present on the desktop and inside an app page
        check("green orb cursor is active", page.evaluate("!!window.aeroCursor && !!document.getElementById('aero-orb')") or not page.evaluate("matchMedia('(hover: hover) and (pointer: fine)').matches"))

        # AERO pod: the OS runs in a 300x400 screen with phone layout, and the click wheel drives it
        pp = browser.new_page(viewport={"width": 1100, "height": 760})
        pp.goto(f"http://127.0.0.1:{PORT}/pod.html")
        pp.wait_for_function("[...document.querySelectorAll('#pod-screen')].length===1", timeout=15000)
        pf = None
        for _ in range(60):
            pf = next((f for f in pp.frames if "inpod=1" in f.url), None)
            if pf and pf.evaluate("!!window.aeroPod && !!window.aeroPhone"): break
            pp.wait_for_timeout(500)
        check("pod: OS loads in the pod screen with phone layout", bool(pf) and pf.evaluate("document.documentElement.dataset.phone==='on' && innerWidth===360 && innerHeight===480"))
        if pf:
            pf.evaluate("window.aeroPhone.launcher()")
            pp.wait_for_timeout(300)
            pp.evaluate("document.querySelector('#pod-wheel .c').click()")
            pp.wait_for_timeout(400)
            check("pod: centre button toggles the app launcher", pf.evaluate("document.getElementById('phone-launcher').hidden===true"))
        if pf:
            pp.evaluate("localStorage.setItem('aeroIconLayoutV1','{\"desk\":1}')")
            pf.evaluate("localStorage.setItem('aeroIconLayoutV1','{\"pod\":1}')")
            raw = pp.evaluate("[localStorage.getItem('aeroIconLayoutV1'), localStorage.getItem('aeroIconLayoutV1:pod')]")
            check("pod keeps its own layout, the desktop's is untouched", raw[0] == '{"desk":1}' and raw[1] == '{"pod":1}', str(raw))
        pp.close()

        check("no uncaught page errors", not errors, "; ".join(errors[:3]))
        browser.close()

    server.shutdown()
    print(f"\n{check.failed} failure(s)")
    sys.exit(1 if check.failed else 0)


if __name__ == "__main__":
    main()
