# Contributing to AERO OS

AERO OS is plain HTML, CSS and JavaScript with no build step. Fork it, change it, send a pull request.

## Run it

```sh
git clone https://github.com/Mikey-0000/fruitiger-aero-v2.git
cd fruitiger-aero-v2
python3 -m http.server 8000     # then open http://localhost:8000
```

## Add an app

1. Make `apps/<id>/index.html`. It is a normal page loaded in an iframe. Include `../../js/profile.js` first and `../../js/app-base.js` at the end so it gets the shared glass styles and settings.
2. Add `{ id, title, icon, src, w, h, aliases }` to the `APPS` array in `js/aero-apps.js`.
3. Add its path to `PRECACHE` in `js/aero-system.js` so it works offline.
4. Add a `window.__yourhook` to the page that tests can call, and a check in `tests/smoke.py`.

Apps talk to the shell with `parent.postMessage({ aero: "open", id }, location.origin)` or call `parent.aeroApps`, `parent.aeroNotify` and friends directly (same origin).

## Tests

```sh
pip install playwright && playwright install chromium
python3 tests/smoke.py
```

The smoke test boots the desktop, opens every app and exercises the main features. It also runs on every push.

## Style

- Keep it dependency-free and offline-friendly.
- New effects must respect `prefers-reduced-motion`, the Accessibility settings and the frame governor (`js/aero-governor.js`).
- Storage keys start with `aero` and are profile-scoped by `js/profile.js`.
- Small, focused commits and pull requests are easiest to review.

By contributing you agree your work is released under the MIT licence.
