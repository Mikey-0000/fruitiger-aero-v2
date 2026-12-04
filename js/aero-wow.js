/* AERO OS wow layer: live 3D wallpapers (WebGL), easter eggs, guided tour */
(() => {
    "use strict";
    const root = document.documentElement;
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const settings = () => read("aeroSystemSettingsV1", {});
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const flat = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-flat");

    /* ================= 3D wallpaper (fragment-shader scenes) ================= */
    const FRAG = `precision highp float;
uniform vec2 R; uniform float T; uniform vec2 M; uniform float SUN; uniform float CLOUD; uniform int SCENE;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); i = mod(i, 289.); vec2 j = mod(i + 1., 289.); return mix(mix(h21(i), h21(vec2(j.x, i.y)), f.x), mix(h21(vec2(i.x, j.y)), h21(j), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vn(p); p *= 2.03; a *= .5; } return s; }
vec3 skyCol(vec3 rd, vec3 sd){
  float k = clamp(rd.y, 0., 1.), day = smoothstep(-.15, .35, SUN), glow = pow(max(dot(rd, sd), 0.), 8.);
  vec3 hor = mix(vec3(.05,.08,.22), vec3(.78,.90,1.0), day);
  vec3 top = mix(vec3(.01,.02,.08), vec3(.20,.50,.92), day);
  vec3 c = mix(hor, top, pow(k, .55));
  float warm = smoothstep(.45, 0., abs(SUN)) * smoothstep(-.3, .1, SUN);
  c += vec3(1., .5, .25) * warm * pow(max(dot(rd, sd), 0.), 3.) * .9;
  c += vec3(1., .9, .7) * glow * .35 * day;
  c += vec3(1., .95, .85) * smoothstep(.9995, .9999, dot(rd, sd)) * 2.;
  float cl = smoothstep(.5 - CLOUD*.35, .8, fbm(rd.xz / (rd.y + .35) * 1.4 + vec2(T * .015, 0.)));
  c = mix(c, mix(vec3(.25,.27,.33), vec3(1.), day) * (1. - CLOUD*.35), cl * smoothstep(0., .25, rd.y) * (.35 + CLOUD*.6));
  if (SUN < -.05) { vec2 st = rd.xz / (rd.y + .2) * 60.; float s = step(.985, h21(floor(st))) * smoothstep(0., .2, rd.y); c += vec3(s) * (1. - day); }
  return c;
}
vec3 ocean(vec2 uv){
  vec3 sd = normalize(vec3(.3, SUN, -.9));
  float yaw = M.x * .35, pit = M.y * .12;
  vec3 rd = normalize(vec3(uv.x, uv.y + pit - .12, -1.35));
  float cy = cos(yaw), sy = sin(yaw); rd = vec3(rd.x*cy - rd.z*sy, rd.y, rd.x*sy + rd.z*cy);
  if (rd.y >= 0.) return skyCol(rd, sd);
  float t = min(2.2 / -rd.y, 70.); float lod = exp(-t * .05); vec2 p = rd.xz * t + vec2(0., T * .9);
  float h = sin(p.x*.9 + T*.7)*.5 + sin(p.y*.7 + T*.9)*.4 + sin((p.x+p.y)*1.7 + T*1.3)*.2 + vn(p*1.3 + T*.2)*.4;
  vec2 d = vec2(cos(p.x*.9 + T*.7)*.45 + cos((p.x+p.y)*1.7+T*1.3)*.34, cos(p.y*.7 + T*.9)*.28 + cos((p.x+p.y)*1.7+T*1.3)*.34);
  d *= lod; h *= .35 + .65 * lod; vec3 n = normalize(vec3(-d.x*.22, 1., -d.y*.22));
  vec3 rf = reflect(rd, n); rf.y = abs(rf.y);
  float fres = pow(1. - max(dot(-rd, n), 0.), 4.) * .85 + .1;
  vec3 deep = mix(vec3(.01,.04,.09), vec3(.02,.28,.42), smoothstep(-.2, .5, SUN)) + vec3(0., .12, .12) * h * .15;
  vec3 c = mix(deep, skyCol(rf, sd), fres);
  c += vec3(1., .9, .75) * pow(max(dot(rf, sd), 0.), 120.) * 1.6 * smoothstep(-.1, .2, SUN);
  c += vec3(1.) * smoothstep(.62, .95, h) * .14;
  float fog = 1. - exp(-t * .05); c = mix(c, skyCol(vec3(rd.x, .01, rd.z), sd), fog * .85);
  return c;
}
vec3 forest(vec2 uv){
  vec3 sd = normalize(vec3(.2, SUN, -.9)); vec3 rd = normalize(vec3(uv.x*1.1 + M.x*.05, uv.y*.8 + .2 + M.y*.04, -1.));
  vec3 c = skyCol(rd, sd);
  vec2 sun2 = vec2(.25 - M.x*.02, .12 + SUN*.5);
  float day = smoothstep(-.15, .35, SUN);
  for (int i = 0; i < 6; i++) {
    float L = float(i), z = (L + 1.) / 6.;
    float x = uv.x + M.x * (.015 + .05 * z) + T * .002 * z;
    float N = 7. + L * 4.;
    float f = fract(x * N), id = floor(x * N);
    float hh = .5 + .5 * h21(vec2(id, L));
    float tooth = (1. - abs(f*2. - 1.)) * .1 * hh * (1. + z);
    float ridge = -.28 + z * -.16 + .06 * sin(x * 2.5 + L * 2.) + tooth;
    ridge = -.38 + L * .06 + .05 * sin(x * 2.5 + L * 2.) + tooth + (1. - z) * .12;
    if (uv.y + M.y * .01 * z < ridge) {
      vec3 base = mix(vec3(.02,.06,.05), vec3(.06,.22,.12), z) * (.25 + .9 * day);
      vec3 fogc = skyCol(normalize(vec3(rd.x, .05, rd.z)), sd);
      c = mix(base, fogc, clamp(.62 - z * .55 + .12, 0., .75) * (.55 + .45 * day));
    }
  }
  vec2 q = uv - sun2; float ray = pow(max(0., 1. - length(q) * .8), 3.) * (.5 + .5 * sin(atan(q.y, q.x) * 18. + T * .2));
  c += vec3(1., .85, .55) * ray * .22 * smoothstep(-.1, .3, SUN);
  if (uv.y < -.62) c = mix(c, vec3(.02,.07,.04) * (.3 + day), smoothstep(-.62, -.7, uv.y) + .4);
  float ff = step(.9965, h21(floor((uv + vec2(M.x*.1, T*.01)) * 60. + sin(T + floor(uv.x*60.)) * .3))); c += vec3(.9, 1., .5) * ff * (1. - day) * .9;
  return c;
}
vec3 city(vec2 uv){
  vec3 sd = normalize(vec3(.1, SUN, -.9)); vec3 rd = normalize(vec3(uv.x*1.1 + M.x*.05, uv.y*.8 + .3 + M.y*.04, -1.));
  vec3 c = skyCol(rd, sd); float day = smoothstep(-.1, .3, SUN);
  for (int i = 0; i < 5; i++) {
    float L = float(i), z = (L + 1.) / 5.;
    float x = uv.x + M.x * (.02 + .07 * z); float N = 5. + L * 3.5;
    float id = floor(x * N), f = fract(x * N);
    float hh = .25 + .6 * h21(vec2(id, L + 3.));
    float top = -.55 + L * .02 + hh * (.5 + z * .3) - (1. - z) * .1;
    if (f > .06 && f < .94 && uv.y < top) {
      float wx = floor(f * 10.), wy = floor((uv.y + 1.) * 22. * (1. + z));
      float lit = step(.8 - (1. - day) * .14, h21(vec2(wx + id * 7., wy + L))) * step(fract((uv.y + 1.) * 22. * (1. + z)), .6) * step(.15, fract(f * 10.));
      vec3 wc = mix(vec3(1., .85, .5), mix(vec3(.3, 1., .95), vec3(1., .3, .8), h21(vec2(id, wy))), step(.6, h21(vec2(wx, id))));
      vec3 body = mix(vec3(.03,.04,.1), vec3(.45,.55,.7), day) * (.4 + .6 * z) ;
      vec3 fogc = skyCol(normalize(vec3(rd.x, .06, rd.z)), sd);
      c = mix(body, fogc, (1. - z) * .6);
      c += wc * lit * (1. - day * .75) * (.5 + .5 * z);
    }
  }
  if (uv.y < -.62) { float g = fract(uv.x * 14. / (-uv.y - .5)) ; c = mix(c, vec3(.02,.03,.08), .9) + vec3(.1,.8,.9) * step(.97, g) * (1. - day) * .5; }
  return c;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y;
  vec3 c = SCENE == 0 ? ocean(uv) : SCENE == 1 ? forest(uv) : city(uv);
  c = pow(c, vec3(.92)); c *= 1. - .35 * dot(uv * .8, uv * .8);
  gl_FragColor = vec4(c, 1.);
}`;
    const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
    let cv = null, gl = null, prog = null, u = {}, raf = 0, mode = "off", mx = 0, my = 0, tx = 0, ty = 0, t0 = performance.now(), failed = false;
    const SUNMAP = { night: -.35, dawn: .08, day: .65, golden: .2, dusk: .02 };
    function ensure() {
        if (cv || failed) return !failed;
        const stage = document.getElementById("wallpaper-layer")?.parentElement; if (!stage) return false;
        cv = document.createElement("canvas"); cv.id = "wall3d-canvas"; cv.setAttribute("aria-hidden", "true"); stage.appendChild(cv);
        gl = cv.getContext("webgl", { antialias: false }) || cv.getContext("experimental-webgl");
        if (!gl) { failed = true; cv.remove(); cv = null; return false; }
        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
        const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) { failed = true; cv.remove(); cv = null; return false; }
        prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ["R", "T", "M", "SUN", "CLOUD", "SCENE"].forEach(n => u[n] = gl.getUniformLocation(prog, n));
        cv.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
        cv.addEventListener("webglcontextrestored", () => { try { const m = mode; cv.remove(); cv = null; gl = null; prog = null; u = {}; setMode(m); } catch { /* ignore */ } });
        addEventListener("pointermove", e => { tx = e.clientX / innerWidth * 2 - 1; ty = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
        return true;
    }
    function size() { if (!cv) return; const s = .8; const w = Math.max(320, Math.round(innerWidth * s)), h = Math.max(200, Math.round(innerHeight * s)); if (cv.width !== w) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }
    let lastDraw = 0;
    function draw(now) {
        raf = requestAnimationFrame(draw); if (document.hidden || root.classList.contains("has-maximised")) return; if (now - lastDraw < 14) return; lastDraw = now;
        size(); mx += (tx - mx) * .06; my += (ty - my) * .06;
        const w = root.dataset.weather, cloud = w === "storm" ? 1 : w === "rain" ? .85 : w === "cloudy" ? .6 : w === "fog" ? .7 : w === "snow" ? .7 : .12;
        const sun = SUNMAP[root.dataset.tod] ?? .5;
        gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, flat() ? 3. : (now - t0) / 1000); gl.uniform2f(u.M, flat() ? 0 : mx, flat() ? 0 : my); gl.uniform1f(u.SUN, sun); gl.uniform1f(u.CLOUD, cloud); gl.uniform1i(u.SCENE, { ocean: 0, forest: 1, city: 2 }[mode] ?? 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function setMode(m) {
        mode = ["ocean", "forest", "city"].includes(m) ? m : "off";
        if (mode === "off") { cancelAnimationFrame(raf); raf = 0; if (cv) cv.style.display = "none"; root.classList.remove("wall3d-on"); return true; }
        if (!ensure()) { notify("3D wallpaper", "Your browser or graphics driver can't run WebGL, so the live scene is unavailable."); root.classList.remove("wall3d-on"); return false; }
        cv.style.display = "block"; root.classList.add("wall3d-on"); if (!raf) raf = requestAnimationFrame(draw); return true;
    }
    const apply = () => setMode(settings().wall3d || "off");
    window.addEventListener("storage", e => { if (e.key === "aeroSystemSettingsV1") apply(); });
    setTimeout(apply, 800);
    window.aeroWall3D = { set: m => { try { const s = settings(); s.wall3d = m; localStorage.setItem("aeroSystemSettingsV1", JSON.stringify(s)); } catch { /* ignore */ } return setMode(m); }, mode: () => mode, running: () => !!raf, failed: () => failed };

    /* ================= Easter eggs ================= */
    const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]; let kpos = 0;
    window.addEventListener("keydown", e => {
        if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
        if (kpos === KONAMI.length) { kpos = 0; party(); }
    });
    function party() {
        notify("🎉 You found it!", "Konami code accepted. Pop the bubbles!");
        try { window.aeroSound?.play("chime"); } catch { /* ignore */ }
        root.classList.add("party"); setTimeout(() => root.classList.remove("party"), 9000); bubbleGame();
    }
    function bubbleGame() {
        if (document.getElementById("bubble-panic")) return;
        const box = document.createElement("div"); box.id = "bubble-panic"; box.innerHTML = `<div class="bp-hud">🫧 Bubble Panic <b id="bp-s">0</b> · <span id="bp-t">20</span>s</div>`; document.body.appendChild(box);
        let score = 0, left = 20; const S = box.querySelector("#bp-s"), TT = box.querySelector("#bp-t");
        const sp = setInterval(() => { if (left <= 0) return; const b = document.createElement("i"); const sz = 34 + Math.random() * 60; b.style.cssText = `left:${Math.random() * 92}%;width:${sz}px;height:${sz}px;animation-duration:${3 + Math.random() * 3}s`; b.onpointerdown = e => { e.stopPropagation(); b.remove(); score += Math.round(100 / sz * 10); S.textContent = score; try { window.aeroFX?.burst(e.clientX, e.clientY, 8); window.aeroSound?.play("pop"); } catch { /* ignore */ } }; box.appendChild(b); setTimeout(() => b.remove(), 6500); }, 260);
        const tm = setInterval(() => { left--; TT.textContent = left; if (left <= 0) { clearInterval(tm); clearInterval(sp); notify("Bubble Panic", `You scored ${score}!`); try { const best = Math.max(score, Number(localStorage.getItem("aeroPanicBest")) || 0); localStorage.setItem("aeroPanicBest", best); } catch { /* ignore */ } setTimeout(() => box.remove(), 1200); } }, 1000);
        window.__panic = { score: () => score };
    }
    window.aeroEggs = { party, bubbleGame };

    /* ================= Guided tour ================= */
    const STEPS = [
        { sel: "#start-button", t: "Start menu", x: "Everything starts here. Search apps, files and settings, or shut down." },
        { sel: "#pinned-apps", t: "Quick launch", x: "Your favourite apps live here. Hover to see them grow." },
        { sel: "#desktop-icons", t: "Desktop icons", x: "Double-click to open. Drag them around, or right-click for more." },
        { sel: "#fish-tank", t: "Your pet fish", x: "Feed it by clicking the water. It changes with how you use AERO OS." },
        { sel: "#desk-switcher, .desk-switcher, #taskbar .desktops", t: "Virtual desktops", x: "Switch between desktops 1 to 3. Press Ctrl+Alt+Left or Right for a 3D flip." },
        { sel: "#notification-bell, .tray-bell, #tray-bell", t: "Notifications", x: "Grouped by app, with snooze and open buttons." },
        { sel: "#taskbar", t: "Ctrl+K is your shortcut", x: "Press Ctrl+K to search apps, files, notes and settings, or type a sum. F1 shows every shortcut." },
        { sel: "#desktop", t: "That's the tour!", x: "Try the Run box (Win+R) and type: wall3d ocean, season autumn, or tour to see this again." }
    ];
    let tourEl = null, tourI = 0;
    function endTour() { tourEl?.remove(); tourEl = null; try { localStorage.setItem("aeroTourDoneV1", "1"); } catch { /* ignore */ } }
    function showStep() {
        const st = STEPS[tourI]; let el = null; for (const s of st.sel.split(",")) { el = document.querySelector(s.trim()); if (el && el.getBoundingClientRect().width) break; el = null; }
        const r = (el || document.body).getBoundingClientRect(), pad = 8;
        tourEl.querySelector(".tour-hole").style.cssText = el ? `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px` : "left:50%;top:50%;width:0;height:0";
        const card = tourEl.querySelector(".tour-card"); card.querySelector("h3").textContent = st.t; card.querySelector("p").textContent = st.x; card.querySelector(".tour-n").textContent = `${tourI + 1} / ${STEPS.length}`;
        card.querySelector("[data-a=next]").textContent = tourI === STEPS.length - 1 ? "Done" : "Next ▸"; card.querySelector("[data-a=back]").disabled = tourI === 0;
        const below = !el || r.top < innerHeight / 2; card.style.top = el ? (below ? Math.min(innerHeight - 190, r.bottom + 20) : Math.max(10, r.top - 190)) + "px" : "40%"; card.style.left = Math.max(10, Math.min(innerWidth - 340, (el ? r.left : innerWidth / 2 - 160))) + "px";
    }
    function tour() {
        if (tourEl) return; tourI = 0;
        tourEl = document.createElement("div"); tourEl.id = "tour"; tourEl.innerHTML = `<div class="tour-hole"></div><div class="tour-card" role="dialog" aria-label="Guided tour"><small class="tour-n"></small><h3></h3><p></p><div class="tour-btns"><button data-a="skip">Skip</button><button data-a="back">◂ Back</button><button data-a="next" class="go">Next ▸</button></div></div>`;
        tourEl.addEventListener("click", e => { const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return; if (a === "skip") endTour(); else if (a === "back") { tourI = Math.max(0, tourI - 1); showStep(); } else if (tourI >= STEPS.length - 1) endTour(); else { tourI++; showStep(); } });
        document.body.appendChild(tourEl); showStep();
    }
    addEventListener("keydown", e => { if (tourEl && e.key === "Escape") endTour(); }, true);
    window.aeroTour = { start: tour, end: endTour, active: () => !!tourEl, steps: STEPS.length };
    // first-run tour for brand-new profiles only
    setTimeout(() => { try { if (!localStorage.getItem("aeroTourDoneV1") && !localStorage.getItem("aeroFileSystemV1") && !document.getElementById("desktop")?.inert) tour(); } catch { /* ignore */ } }, 6000);

    /* ================= Run words and palette entries ================= */
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const out = [];
        if (match("tour", "help", "guide", "welcome")) out.push({ k: "Action", t: "Take the guided tour", s: "", go: tour });
        ["off", "ocean", "forest", "city"].forEach(m => { if (match("3d wallpaper", "live", "scene", m)) out.push({ k: "Wallpaper", t: `3D wallpaper: ${m}`, s: m === "off" ? "Back to the picture" : "Live scene that follows your mouse", go: () => window.aeroWall3D.set(m) }); });
        ["autumn", "spring", "summer", "winter", "christmas", "newyear", "halloween", "auto", "off"].forEach(s => { if (match("season", s)) out.push({ k: "Season", t: `Season: ${s}`, s: "", go: () => window.aeroSeason?.set(s === "auto" ? undefined : s) }); });
        ["aquarium", "ribbons", "bubbles", "starfield", "matrix", "pipes"].forEach(s => { if (match("screensaver", s)) out.push({ k: "Screensaver", t: `Screensaver: ${s}`, s: "Preview it now", go: () => { try { const c = settings(); c.screensaverStyle = s; localStorage.setItem("aeroSystemSettingsV1", JSON.stringify(c)); } catch { /* ignore */ } window.aeroScreensaver?.start(); } }); });
        return out;
    });
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:wall3d|3d|scene)\s*(\w*)$/))) { const n = m[1] || "ocean"; window.aeroWall3D.set(n); return true; }
        if (l === "tour" || l === "help me") { tour(); return true; }
        if ((m = l.match(/^screensaver\s+(\w+)$/))) { try { const c = settings(); c.screensaverStyle = m[1]; localStorage.setItem("aeroSystemSettingsV1", JSON.stringify(c)); } catch { /* ignore */ } window.aeroScreensaver?.start(); return true; }
        if (l === "konami" || l === "up up down down") { party(); return true; }
        return prev ? prev(l) : false;
    };
})();
