# AERO OS v2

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
