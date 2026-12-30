# AERO OS

[Live demo](https://mikey-0000.github.io/fruitiger-aero-v2/) · MIT licensed · [Contributing](CONTRIBUTING.md)

Free and open source. Fork it, theme it, add apps. No build step, no dependencies.

A Frutiger Aero desktop that runs entirely in your browser: glass windows, glossy taskbar, a Start orb, gadgets, Flip 3D, a media player, notepad, file explorer, a mini web (Aero Net) with games and music, and soap bubbles you can pop.

![Desktop](docs/preview-desktop.webp)
![Windows](docs/preview-windows.webp)
![Sunset theme](docs/preview-sunset.webp)
![Aero Net](docs/preview-aeronet.webp)
![Screensaver](docs/preview-screensaver.webp)

## What changed in v2

**Look**
- Rotating god rays, corner glow and vignette over the wallpaper
- Glass windows with a diagonal sheen, glowing active window, dimmed inactive ones
- Glossy Start orb with a slow halo, spotlight-on-hover taskbar icons, lit underline on the active app
- Start menu items slide in; toast notifications with an orb icon and countdown bar
- Canvas soap bubbles: iridescent, dodge the cursor, **click one to pop it**

**Performance**
- Wallpapers and icons converted to WebP, about 40 MB down to about 1.3 MB; music covers 4.6 MB down to 190 KB
- One canvas replaces hundreds of animated DOM bubbles; it pauses when the tab is hidden or a screen covers the desktop
- Adaptive quality: if frames run slow, effects step down automatically
- App windows (iframes) load lazily, only when first opened
- Pointer effects batched into one animation frame, window dragging batched too
- Removed a full-screen backdrop-filter and nested blurs; deferred scripts; dead CSS removed

**Fixes**
- Start button no longer contains a nested button
- Two gadget wallpaper paths pointed at files that did not exist
- Old saved wallpaper settings migrate to the new WebP files automatically

## Added after the first v2 release

- **Sound:** a synthesised startup chime, water-drop bloops, bubble pops and glassy tinks (no audio files; respects the Settings volume and mute)
- **Window motion:** windows shrink into their taskbar button with a ripple when closed or minimised
- **Aero Peek:** hover the strip at the right edge of the taskbar to see through every window; click it to show the desktop. Hover a taskbar app for a glass preview card (Alt+D also shows the desktop)
- **Atmosphere:** sky tint follows your clock, click empty desktop for water ripples, bubbles bounce off windows, a drifting sun flare, dandelion seeds and butterflies, optional wallpaper slideshow with cross-fade, and window glass that picks up the wallpaper colour
- **Themes:** Aqua, Lime Meadow, Sunset and Night Aero (Settings > Themes & Effects)
- **System:** volume and battery orbs with flyouts, a Recycle Bin that fills up, a swirling boot orb and a Welcome screen
- **Gadgets:** Aquarium (click to feed), Orb Weather and a CPU Gauge (weather and CPU values are simulated)
- **Screensaver:** an aquarium that starts after a minute idle, or press Alt+S
- **Aero Net:** quick-link tiles on the home page plus four new sites: Aero Paint, Aero Weather (simulated), Aero Photos and Bubble Pop

## Run locally
Any static server works:
```
python3 -m http.server 8000
```
Then open http://localhost:8000

## Shortcuts
`Alt+1` to `Alt+5` launch apps, `Alt+Q` Flip 3D, `Alt+D` show desktop, `Alt+S` screensaver.

Designed and developed by Mikey0000.

## v2.2 - Visual glam

- Glossy jelly controls (scrollbars, checkboxes, sliders, tabs, text fields) in every app
- Moving glass sheen on dragged windows, taskbar floor reflection, bloom and running-app glow
- Aurora gradients behind boot, login, shutdown and welcome screens
- Spring physics for windows and menus, launch bounce with bubble burst, bubble trail while dragging
- 3D tilt with moving gloss on gadgets and desktop icons, click flash, glass cursor glow
- Rain on the glass, fireflies at night, a fifth Sakura theme with falling petals, water caustics
- Slow wallpaper drift and optional live drifting clouds
- Two-column glass Start menu with search and glowing avatar, plus a glass desktop right-click menu

All of the new effects can be toggled in Settings > Themes & Effects.

## v2.3 - Feels like a real OS

- **Window snapping** to the left, right and top edges with a glass outline preview (also Ctrl+Alt+Arrows)
- **Aero Shake**: grab a window and shake it to minimise the rest; shake again to bring them back
- **Jump lists**: right-click a taskbar icon for recent Notepad files, Explorer places, Aero Net sites and more, with pinning
- **Lock screen** (Alt+L, Win+L or Ctrl+Alt+L) with a big clock and an optional password set in Settings
- **Live taskbar thumbnails**: hover previews are real snapshots of the app, and Flip 3D uses the live windows
- **Window restore**: open windows come back after a refresh; shutting down clears them
- **Media Player**: Bars, Bubbles, Ribbons and Tunnel visualisers with a glass now-playing card
- **Aero Net**: tabs (Ctrl+T, Ctrl+W), bookmarks bar, and new sites: Calculator, To-Do, Pixel Art
- **Explorer**: breadcrumbs, preview pane, and icon / large icon / list views
- **Weather**: optional real weather (open-meteo.com) drives clouds, rain, fog, storms with lightning and snow
- **Winter theme** with falling snow, five new wallpapers, a sun that moves across the sky with matching window shadows, and a boot screen that follows the time of day
- **Touch and mobile**: pointer-event dragging, edge swipes, small-screen layout
- **Installable PWA** that works offline after the first visit
- **Easter eggs**: Bloop the mascot (or type "bloop") opens Bubble Frenzy; the Konami code starts rainbow mode

The lock password is a convenience lock for the toy desktop, not real security.

## v2.4 - More OS depth

- **Task Manager** (Ctrl+Shift+Esc): running apps with live CPU/RAM graphs and an End task button
- **Clock and calendar flyout** on the taskbar clock, with an analogue dial and month view
- **Notification centre** (bell in the tray): history, Clear all, Do not disturb
- **Run box** (Ctrl+Alt+R or Win+R): `notepad`, `paint`, `aero://music`, `lock`, `theme sakura`
- **Desktop icon grid**: drag icons to snap to a grid (saved); right-click the desktop for New folder, New shortcut, Sticky note
- **Sticky Notes**: coloured glass notes anywhere on the desktop, saved in the browser
- **Virtual desktops**: 1-2-3 switcher, Ctrl+Alt+1/2/3 or Ctrl+Alt+Left/Right, with a slide animation
- **New apps**: Aero Terminal, Photo Viewer (Ken Burns slideshow), Paint (layers, bubble brush, save to Pictures), Games (Minesweeper, Solitaire, Snake), Clock (world clock, alarms, stopwatch, timer)
- **Looks**: window glass picks up the wallpaper colour behind it, breathing Start orb with ripples, reflective icons, parallax wallpaper (cursor or device tilt)
- **Sound packs** (Aero chimes, Soft piano, Retro bleeps) and **screensaver styles** (Aquarium, Ribbons, Bubbles)
- **Keyboard everything**: F1 shortcut sheet, arrow keys in menus
- **Accessibility**: high contrast, larger text, reduce glass
- **Backup and restore** the whole desktop as one file, and **share links** (`?theme=sakura&wall=night`)

## v2.5 - Make it feel alive

- **All Programs** in the Start menu: folders, recent items, and pin or unpin extra apps to the taskbar (right-click an entry)
- **App-specific window animations**: Terminal glitches in, Games bounces, Task Manager fades, Mail unfolds, and more
- **Moon and stars** that follow the real sky (the sun and flare already do), with the occasional shooting star
- **Pet fish aquarium**: click the water to feed, click a fish to say hi (right-click the desktop to hide or show it)
- **New apps**: Aero Mail (themed inbox, replies, notifications), Calculator, To-Do, Sound Recorder (saves to Music and plays in Media Player), Bloop Helper chat
- **Screenshots** (Ctrl+Alt+S, the camera in the tray, or `snip` in Run) saved to Pictures with a shutter click; optional real screen capture in Settings
- **Sticky note doodles** (the pencil on a note; Shift+click clears)
- **Real file handling**: copy, cut, paste, F2 inline rename, drag between Explorer and the desktop, files on the Desktop folder show as icons, Recycle Bin restore
- **Drag-and-drop uploads**: drop images, audio or text files onto the desktop or an Explorer folder
- **UAC-style prompt** for system changes (restoring a backup, restoring defaults)
- **Startup programs** and an optional **boot log**; a **different wallpaper per virtual desktop**
- **Theme Editor** with live preview, corner radius and saved named themes
- **Language packs**: English, Espanol, Francais, Deutsch (Settings > Accessibility, Language & Backup)
- **Install AERO OS** button with an offline-saving progress dialog, and **Performance mode** (automatic on slow devices)
- **Smoke test**: `python tests/smoke.py` boots the site, opens every app and checks for errors; a GitHub Action runs it on every push

## v2.6 - Apps, accounts and reach

**New apps**
- **Aero Tube**: paste a YouTube link, playlist link or video ID; plays in the official YouTube player (privacy-enhanced host). Queue, Watch later, saved playlists, a floating mini player and a playing glow on the taskbar and Start orb. Videos whose owners block embedding show a link to open them on YouTube. There is no search (that needs an API key).
- **Aero Radio**: glass tuner with five built-in internet stations plus your own stream URLs.
- **Calendar**: month view and events; reminders ring through the notification centre.
- **Contacts**: address book; Mail suggests these addresses and Contacts can start an email.
- **Notebook**: folders, notes and search across all folders.
- **Viewer**: open or drop a PDF or picture (zoom, rotate); files are not uploaded anywhere.
- **Weather**: opt-in city forecast (5 days) from open-meteo.
- **Games**: 2048 and Chess (you are white; simple AI; no castling or en passant; auto-queen).
- **Aero Net**: history page (`aero://history`, the clock button), and real websites in a frame (`https://...` or `example.com`). Many sites refuse to be framed, so a "open in new tab" note is always shown.

**OS feel**
- **Widgets board**: `Ctrl+Alt+W` (weather, coming up, to-do, sticky notes).
- **Snap layouts**: hover a window's Maximise button (halves, thirds, main+side, quarters).
- **Window switcher**: `Ctrl+Alt+Tab` with cards for each open window (browsers cannot capture the real Alt+Tab, and the cards show the app icon and title, not a live picture).
- **Volume mixer**: speaker icon in the tray (system sounds, Media Player, Tube, Radio).
- **Right-click menus** in Explorer, Notepad and Paint.
- **User accounts**: lock the screen and pick or add a user; each has separate files, wallpaper and settings (stored in the same browser under a per-user key prefix). Right-click a user chip to delete it.

**Reach and quality**
- **Sync link**: Settings > Accessibility and backup > Copy sync link (or Run: `sync`). Settings, notes, calendar and similar data travel inside the link; open it elsewhere to copy the desktop. Files are not included (use Backup). No QR code (it would need an encoder library).
- **Hotkey editor**: Settings, or Run: `hotkeys`. Remap Run, Screenshot, Flip 3D, Show desktop, Task Manager, shortcut sheet, widgets, switcher, lock, sticky note and mixer.
- **Tests**: `tests/smoke.py` now covers the new apps, mixer, widgets, snapping, switcher, hotkeys, context menus, mail replies, reminders, games, Aero Net, drag-and-drop upload, theme editor, sync and profiles.
- Shell shortcuts now also work while an app window has keyboard focus.

Not testable from the build environment: real YouTube playback and radio streams (network is blocked there).

**v2.6.1 - Aero Tube 3D**: the screen tilts toward your pointer with a moving highlight and a glowing floor, a Spin button flips it around, and the queue can be a vertical 3D coverflow (scroll, click the front card to play). Ambient glow takes its colours from the video's thumbnail. Also: Cinema dimming, Loop, Shuffle, playback speed, sleep timer, and keys (Space, arrows, N, M). Toggle 3D with the 🧊 button.

## v2.6.5 - Physical glass

- **Window physics:** windows wobble as you drag, keep their momentum when released, and bubbles pop where they land. Throw one at the left or right edge to snap it to half the screen, flick it upwards to maximise. Turn it off in settings (`physics: false`) or with reduced motion.
- **Depth of field:** the wallpaper softly blurs when a window is maximised, and icons drift with the pointer.
- **Live previews:** hover a taskbar button for a live snapshot of that app; the window switcher shows snapshots too.
- **Weather you can see and hear:** rain runs down the glass, lightning lights every window, and an Ambience slider in the mixer adds wind, water, rain, birds by day and crickets at night. `weather storm` in the Run box tries it.
- **Companion:** the aquarium fish comments on what you open and what the sky is doing.
- **New apps:** Beat Maker (16-step drum machine and piano), Block Builder (isometric 3D blocks you orbit), Photo Lab (filters, crop, rotate, save to Pictures).
- **Terminal:** `calc`, a tiny scripting language (`script demo`, then `run demo.aero`) and a text adventure (`adventure`).
- **Games:** Pong, Breakout and a bubble shooter.
- **Shell:** Ctrl+K command palette (apps, files, notes, events, contacts, themes, calculations), drag a window onto another's title bar to tab them (double-click a tab to pull it out), clipboard history (Ctrl+Alt+V), dock icons magnify on hover, and Start search can search everything.
- **Look:** Cyberpunk and Vaporwave themes with wallpapers, a more cinematic boot and shutdown.
- **Gamepad:** D-pad or stick = arrow keys, A = Enter, X = Space, B = Escape, Y = Flip 3D, bumpers switch windows, Start = Start menu, Back = palette.

## v2.7 - A living world

- **Seasons from the real calendar:** falling leaves in autumn, petals in spring, fireflies in summer, snow in winter, a string of lights at Christmas, fireworks on New Year's Eve and bats at Halloween. Try `season autumn` in the Run box (`season auto` to go back).
- **Water ripples:** the wallpaper shimmers where the pointer passes, and dragging a window sends ripples out.
- **Pet that evolves:** your fish becomes a gamer, writer, artist, hacker, musician, builder, listener or night owl depending on what you open and when, and grows from Fry to Elder as you feed it.
- **Aero Terrarium:** a sealed glass world where plants grow over days and fish breed. It catches up on elapsed time whenever you open it (a browser can't run it while closed, so it simulates the time you were away).
- **New apps:** Aero Studio (timeline video editor with transitions, captions, soundtrack and WebM export), Aero Draw (vector shapes, layers, SVG/PNG export, "Make wallpaper"), Pixel Studio (animation frames, GIF export), Code Lab (live HTML/CSS/JS), Mind Map, Aero Maps (world map with day/night and live weather), Focus Timer (dims the desktop and mutes notifications), Password Vault (AES-GCM encrypted with a master password).
- **Games:** Racing (pseudo-3D), Tower Defence, Falling Blocks, and an arcade scoreboard with medals and achievements that pop up as toasts.
- **Shell:** the 1-2-3 desktop switcher now flips like a cube, saved window layouts (`layout save coding`, `layout load coding`), voice commands (Ctrl+Alt+M or `voice`), notification centre grouped by app with Open/Snooze/Dismiss, file sharing through a link with no server (Ctrl+K then `share name`), theme editor colour wheel and per-theme share links.
- **Wow:** live 3D wallpapers rendered in a shader (ocean, forest, city) that follow the mouse, time of day and weather (`wall3d ocean` or Settings); Starfield, Matrix rain and Bubble pipes screensavers; a guided tour (`tour`); and some hidden things to find.

## v2.8 - Soft glass

A material pass: the same glass everywhere, lit by one light.

- **Layered glass windows** (`css/glass2.css`): frosted blur, grain, top-edge highlight, inner shadow, outer glow, refractive rim. Active windows clear up; unfocused ones frost over and go milky.
- **Sun-driven light** (`js/aero-glass.js`): one light source follows the clock (or `?tod=`). Shadows lengthen and glass warms toward dusk, and a moon light takes over at night.
- **Backdrop tint**: each window picks up a faint colour from the wallpaper behind it, and re-samples as you move it.
- **Specular sweep** when a window gains focus or you hover its title bar.
- **Aero details**: gleaming min/max, a red close button that pulses, gel buttons, shimmering progress bars, a deeper Start orb with a blooming ring, per-app colour glow under taskbar buttons, glass plates for desktop icons, soft tooltips.
- **Aero Peek**: rest on a taskbar button and every other window turns to a glass outline.
- **Motion**: spring window open, genie-squeeze minimise, blur-to-sharp menus.
- **Atmosphere**: bloom around the sun, drifting bokeh and dust behind the glass, glass lock screen with the clock on its own pane.
- **One design system**: `css/glass2.css` (shell) and `css/glass-app.css` (loaded by `app-base.js` into every app). Newer apps (Studio, Draw, Maps, Vault, Terrarium, Pixel, Focus, Mind Map, Code Lab, Synth, Blocks, Photo Lab) get the full material.
- **Settings > Themes & Effects**: glass quality (High/Balanced/Light), a single glass softness slider, sun lighting, bokeh, and a Water/Classic UI sound theme. Run words: `glass high|balanced|light`, `glass soft 40`, `bokeh`.
- Tab hidden = effects pause. Reduce glass and reduced-motion switch the extras off.

The "refractive edge" is a lit lens rim, not true optical distortion.

## v2.9 - Mind and space

- **Aero Assistant** (Ctrl+Space): an offline, rule-based orb. It opens and closes apps, tiles windows, saves and loads workspaces, sets timers and reminders, converts units, does maths and changes the look. No cloud AI is involved.
- **Smarter shell**: time-aware Start suggestions, a task-view timeline (Ctrl+Alt+Y), palette unit conversions and colour swatches, weather/focus/music-aware wallpaper, picture-in-picture, and an accessibility pass (labels, F6 region cycling, colour-blind-safe mode).
- **Windowing**: tiling (Alt+Shift+T), saved workspaces (Coding, Chill, Focus), and Mission Control (F9) with drag between desktops.
- **Feel**: rain and wipeable fog on the glass, magnetic snapping, bounce on drag release, throw-driven shadows, a sunrise boot and sunset shutdown, glass/aqua/retro cursors with a sparkle trail, and crystal and retro sound packs.
- **Nine new apps**: Music Studio, Notes 2, Calendar and Mail, Aero Chat (BroadcastChannel), Mini IDE, 3D Playground, Arcade 2 (with two-tab Pong and a daily challenge), Widget Builder and Theme Gallery. Photos gains collage and make-wallpaper.

## v3.0 - Everything glass

- **Glass FX**: water ripples on click, light leaks, an optional day-night cycle, optional titlebar refraction (Chromium, high quality), and a taskbar that fogs up when you run many windows (wipe it with the cursor).
- **Windowing**: snap layouts on hover over Maximise, window stacks (Shift-drop a window on another's titlebar, or `stack notepad explorer`), Quick Look (Space on a file in Explorer), undo (Ctrl+Shift+T reopens a closed window, Ctrl+Z restores a deleted file) and pop-out into a real browser window.
- **Living desktop**: an Aqua Pet (goldfish or jellyfish), a Trophies app, a Live Wallpaper Maker, icon packs, font and density options, a custom startup chime, backup/restore and shareable look links.
- **14 new apps**: Aero Browser 2, Weather Studio, Photo Booth, Paint 2, Calculator Suite, Flashcards, System Monitor, Bubble Pop and Aqua Snake, Chess and Checkers, Cozy Garden, Live Wallpaper Maker, Backup and Share, Trophies, Startup Chime Lab.

## v3.1 - Smoothness

- **Adaptive governor** (`js/aero-governor.js`): watches real frame pacing and trims effects in steps if frames drop (ambient canvases first, then lighter blur, then performance mode). Run `smooth status`, `smooth off`, `smooth 2` or `smooth reset`, or use Settings.
- **Quiet while moving**: ambient full-screen layers fade out while you drag or resize a window, so the blurred glass isn't re-rendered over moving effects.
- Light leaks no longer use a blend mode, and the taskbar fog and pet cost less per frame.

## v3.2 - Open anything, open source

- **Open anything**: the palette and Run box open files (text and code in Notepad, images in Photos, audio, PDF, video and everything else in Quick Look), folders and web addresses (in Aero Browser 2). Drop a file from your computer on the desktop, paste one, or use `open file` to import it. Files too big for browser storage open for the session only.
- **Open source**: MIT licence, contributing guide and issue templates.
- **Discoverable**: description, canonical, social cards, structured data, sitemap and robots.txt.

## v3.3 - Phone

- Phone mode switches on automatically on narrow or touch screens (`phone on|off|auto` in the Run box overrides it).
- Start opens a full-screen app launcher with search; windows become full-screen sheets that respect safe areas and the on-screen keyboard.
- Gestures: swipe up on the taskbar for Mission Control, swipe down on a title bar to minimise, swipe from the left edge for the launcher, long-press for the context menu.
- Apps restack to a single column; all 57 apps were audited for horizontal overflow at 390 px.
- Not verified on real devices: touch feel and iOS Safari quirks.

## v3.4 - Lumen

- Title-bar reflections slide across the glass as you drag a window; the focused window gets a pulsing rim light in the wallpaper's accent colour and inactive ones calm down.
- Depth of field: the wallpaper blurs behind the Start menu, launcher and palette.
- Accent colour is sampled from the current wallpaper and tints the taskbar and window rims.
- Genie open and minimise from the taskbar button; taskbar icons magnify under the cursor.
- Sun rays follow the weather (when live weather is on) or the time of day.
- Ambient sound (`ambient water|wind|chimes|mix|off`) is synthesised in the browser, with no audio files.
- Desktop glass cards (`cards on|off`): clock, calendar and now playing.
- New login screen: rotating light, orbiting avatar rings, tilt-with-mouse panel and a bloom into the desktop.
- Turn pieces off with `rays|genie|magnify|dof|lumen on|off`. All of it eases off automatically when the frame governor is working hard, and on phones.

## v3.5 - Interactive welcome

- Floating glass bubbles you can pop (click empty space to blow more); they drift away from the cursor, and the orb and light rays follow it.
- Letter-by-letter greeting by time of day, plus tiles for your most-used apps. Click one to skip ahead and open it on arrival.
- A progress bar fills while you wait (hover the tiles to pause it); Enter, Space, Esc or Continue skips.
- Plain 1.8 s welcome is kept for reduced-motion and when the frame governor is busy.

## v3.6 - Startup film

- A cinematic boot sequence: ribbons of light swirl in and converge into a glowing orb, a flare and shockwave burst out, and the AERO wordmark resolves with a light sweep, with a synthesised rising chord (no audio files).
- Plays on every cold boot. Click, Enter, Space or Esc skips it. `intro` in the Run box replays it, `intro off` / `intro on` toggles it. Skipped for reduced-motion and for automated tests.

## v3.7 - Effects Lab and consistency

- **Effects Lab** (`effects` in the Run box, or F8): live frame rate, Low / Medium / High, and a switch for each heavy layer (ambient canvases, bokeh, sky, nature, taskbar fog, gadgets, glass blur, Lumen).
- **Find what's slow** times each layer on your own computer and ranks them by milliseconds saved; one click turns off the top three. `fps` shows a frame counter on the desktop.
- Newer apps that were dark navy (Recorder, Viewer, Beat Maker, Pixel Studio, Draw, Planner, Notes+, Chat and others) now use the same light Aero blue as the rest. `dark apps` / `light apps` toggles it.

## v3.8 - Signature jellyfish

- The MIKEY-0000 signature is now a drawn jellyfish: a clear, white Frutiger-glass bell that pulses, nine tentacles and four oral arms that wave (SVG animation, no scripts per frame), twinkling specks, and the name in aqua with a white halo.
- It bobs gently and darts sideways when your pointer brushes past; hover speeds up the swim and shows "View the source on GitHub". Hidden on phones; calms down under the frame governor and reduced motion.

## v3.9 - Your own music in Aero Music

- **Import Music** now keeps what you import in your browser's own storage (IndexedDB), so tracks and videos survive refreshes. Nothing is uploaded anywhere and nothing is added to the site's files.
- File names like `Mariya_Takeuchi_-_Plastic_Love.m4a` become a tidy title and artist. Rows have a pencil (edit title and artist, look for the cover again) and a bin (remove from the library; your original file is untouched).
- Covers: a glossy generated cover appears straight away, then the app looks up the real cover online on your device (Apple's public search) and swaps it in. If you are offline the generated cover stays.

## v4.0: AERO pod

Type `pod` (or `ipod on`) in the Run box, or open `pod.html`, to run the whole OS inside a glossy Frutiger Aero music player. The screen is a real 360 x 480 window, so the phone layout applies exactly. Click wheel: MENU goes back (closes the launcher or minimises the window), the centre button opens or closes the app launcher, dragging round the ring scrolls, and the left, right and bottom marks send previous, next and play/pause to an open Aero Media Player. The pod is never the default: `pod` opens it for that visit, and the Desktop button under it (or `pod off`) returns to the normal desktop.

### v4.1: the pod grows up

The pod now boots to a Now Playing screen (big cover, title, artist, progress). MENU opens a classic list: Now Playing, Music, Apps, Visualiser, Settings and Sleep. Turn the wheel to move through lists and the centre selects; on Now Playing the wheel is the volume. Left and right marks skip tracks, the bottom mark plays or pauses, and the power tab on top sleeps the screen (any wheel move wakes it to a clock lock screen). The wheel clicks and ticks, the touch point glows, and the page behind the pod has a bubble backdrop tinted by the album cover. Pick Aqua, Lime, Pink or Silver below the pod, or Auto to follow the wallpaper accent, and use Clip for a picture or an 8 second recording of the pod (the browser asks to share this tab). `pod.html` is installable as its own app (`pod.webmanifest`); on a phone it scales up to fill the screen. Run words: `pod`, `pod pink`, `pod off`.

### v4.3: two interfaces, one app

The pod and the desktop share content (files, notes, music, apps, theme, wallpaper) but each keeps its own layout: icon positions, window layout, tiling, pinned and recent apps, gadgets, workspaces, and the phone/startup settings. Inside the pod these are stored under `<key>:pod` (see `js/pod-store.js`); the first time the pod reads one it starts from a copy of the desktop's, then the two drift apart independently.


### v4.5: faster start

If you started AERO in the last 6 hours, it now skips the startup film, shortens the boot bar and skips the welcome screen (login appears in about 1 second and the desktop about 1 second after that). Your first visit, and any visit after 6 hours away, still gets the full sequence. A click, Enter or Esc also skips the boot bar. Run word: `quick start off` keeps the full sequence every time. The pod's own files (`pod.css`, `pod-store.js`) now only load inside the pod, and four styles that are only needed after login (`welcome`, `intro`, `fxlab`, `banner`) load without blocking the first paint.

### v4.6: fluid startup film

The intro was rebuilt as a continuous animatic: six light ribbons now draw as comet trails along one spiral that tightens and speeds up smoothly (no more sudden spin changes), with soft motion blur, drifting aero bubbles, a slow camera push-in, an orb that pops in with a small overshoot and gloss, two shockwaves, AERO letters that rise in one by one, and a camera rush through the light at the end. Same 6.2 s length and sound. Run `intro` to replay it.

### Deploying to Cloudflare

The site is a static Workers Assets project (`wrangler.jsonc`, worker name `aero-os`). `bash scripts/build-cf.sh` stages the site into `dist/`, then `npx wrangler deploy` publishes it. Two ways to automate it:

1. **Workers Builds (no tokens):** Cloudflare dashboard, Workers & Pages, Create, import this GitHub repo. Build command `bash scripts/build-cf.sh`, deploy command `npx wrangler deploy`.
2. **GitHub Action:** add repo secrets `CLOUDFLARE_API_TOKEN` (Workers edit) and `CLOUDFLARE_ACCOUNT_ID`, and a repo variable `CLOUDFLARE_DEPLOY=true`. `.github/workflows/cloudflare.yml` then deploys on every push to `main`.

GitHub Pages keeps working in parallel.

### v4.6.1: install fix

The Install AERO OS dialog now ends with a real **Install app** button. Browsers only show their install prompt straight from a click, and the old flow asked after the offline save had finished, so it was silently ignored. If the browser offers no prompt (Safari, Firefox, or already installed) the dialog says how to add it from the browser menu or Share sheet.

The install dialog now closes itself: right after you press Install app, after a few seconds when the browser has no install prompt, and on Done, Esc, Enter or a click outside it.

### v4.6.3: windows no longer stack

Built-in apps all shared one default spot (130, 100), so opening several together, or restoring them after a reload or via startup apps, piled them on top of each other. A newly opened window now steps down-right until it clears the others, and a saved layout that was stacked restores as a cascade. Phone mode is unchanged.

### v4.7: motion batch

New `js/aero-motion.js`:
- **Glass pop-in:** windows grow out of the icon or taskbar button you used, with a blur-to-sharp and a light sweep across the title bar. Closing sends a few bubbles up from the taskbar.
- **Icon wave:** desktop icons swell and lift toward the pointer like a dock, and bounce when their app opens.
- **Startup cascade:** icons and pinned apps float up one after another after login.
- **Water drops:** clicking bare wallpaper sends out three ripples and a few droplets.
- **Shutdown:** the desktop is pulled into the start orb before the shutdown screen.

Turn them off in Settings > Animations, or with the Run words `motion off` / `motion on`. They also switch off for reduced-motion systems, flat accessibility mode and performance mode, and are skipped inside the pod.

### v4.7.1: desktop icons no longer collapse into one spot

The icon grid was re-measured whenever the desktop resized, including while it was hidden at zero size. That read as a 1-cell grid, pulled every icon into the top-left cell and saved it. The grid now ignores a collapsed desktop, and a layout that was already saved with icons sharing a cell is spread back out on load.
