# AERO OS v2

A Frutiger Aero desktop that runs entirely in your browser: glass windows, glossy taskbar, a Start orb, gadgets, Flip 3D, a media player, notepad, file explorer, a mini web (Aero Net) with games and music, and soap bubbles you can pop.

![Desktop](docs/preview-desktop.webp)
![Windows](docs/preview-windows.webp)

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

## Run locally
Any static server works:
```
python3 -m http.server 8000
```
Then open http://localhost:8000

## Shortcuts
`Alt+1` to `Alt+5` launch apps, `Alt+Q` Flip 3D.

Designed and developed by Mikey0000.
