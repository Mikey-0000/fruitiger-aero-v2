/* AERO OS v2.6 - user profiles.
   Every localStorage key that starts with "aero" is stored under "p:<profile>:" for
   non-default profiles, so each user gets a separate desktop, wallpaper and files.
   The default profile keeps the original key names, so existing data is untouched.
   This file must load BEFORE any script that reads settings. */
(() => {
    "use strict";
    if (window.__aeroProfile) return;
    const ACTIVE = "aeroActiveProfile", LIST = "aeroProfileList";
    const proto = Storage.prototype, raw = {
        get: proto.getItem, set: proto.setItem, del: proto.removeItem, key: proto.key
    };
    let ls;
    try { ls = window.localStorage; ls.length; } catch { return; } // sandboxed or blocked storage: nothing to scope
    let name = "";
    try { name = raw.get.call(ls, ACTIVE) || ""; } catch { /* storage blocked */ }
    const shared = k => k === ACTIVE || k === LIST || k === "aeroInstalledV1";
    const prefix = name ? `p:${name}:` : "";
    const scope = (area, k) => (area === ls && prefix && typeof k === "string" && k.startsWith("aero") && !shared(k)) ? prefix + k : k;
    proto.getItem = function (k) { return raw.get.call(this, scope(this, k)); };
    proto.setItem = function (k, v) { return raw.set.call(this, scope(this, k), v); };
    proto.removeItem = function (k) { return raw.del.call(this, scope(this, k)); };

    // storage events carry raw keys: translate them back for this profile and drop other profiles' events
    const nativeAdd = window.addEventListener;
    window.addEventListener = function (type, fn, opts) {
        if (type === "storage" && typeof fn === "function" && prefix) {
            const wrapped = function (e) {
                if (e.key && e.key.startsWith("p:") && !e.key.startsWith(prefix)) return;
                if (e.key && e.key.startsWith("aero") && !shared(e.key)) return;
                const key = e.key && e.key.startsWith(prefix) ? e.key.slice(prefix.length) : e.key;
                fn.call(this, { key, newValue: e.newValue, oldValue: e.oldValue, storageArea: e.storageArea, url: e.url, type: "storage" });
            };
            return nativeAdd.call(this, type, wrapped, opts);
        }
        return nativeAdd.call(this, type, fn, opts);
    };

    function list() { try { const l = JSON.parse(raw.get.call(ls, LIST) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } }
    function logicalKeys() {
        const out = [];
        for (let i = 0; i < ls.length; i++) {
            const k = raw.key.call(ls, i); if (!k) continue;
            if (prefix) { if (k.startsWith(prefix)) out.push(k.slice(prefix.length)); }
            else if (!k.startsWith("p:")) out.push(k);
        }
        return out;
    }
    window.__aeroProfile = {
        name: name || "default",
        isDefault: !name,
        list: () => ["default", ...list()],
        keys: logicalKeys,
        add(n) {
            n = String(n || "").trim().replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 20);
            if (!n || n.toLowerCase() === "default" || list().some(x => x.toLowerCase() === n.toLowerCase())) return null;
            raw.set.call(ls, LIST, JSON.stringify([...list(), n])); return n;
        },
        remove(n) {
            if (!n || n === "default") return;
            raw.set.call(ls, LIST, JSON.stringify(list().filter(x => x !== n)));
            const p = `p:${n}:`, kill = [];
            for (let i = 0; i < ls.length; i++) { const k = raw.key.call(ls, i); if (k && k.startsWith(p)) kill.push(k); }
            kill.forEach(k => raw.del.call(ls, k));
            if (name === n) { raw.del.call(ls, ACTIVE); }
        },
        switchTo(n) { if (n === "default") raw.del.call(ls, ACTIVE); else raw.set.call(ls, ACTIVE, n); location.reload(); }
    };
})();
