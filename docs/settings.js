"use strict";
// The fragment stays in the browser. Older profiles have no emote shortcuts.
(function () {
    const name = "deadlock.encore";
    function validKey(key) {
        return typeof key === "string" && /^(?:[A-Z0-9]|F[1-9]|F1[0-2]|INS|DEL|HOME|END|PGUP|PGDN|UPARROW|DOWNARROW|LEFTARROW|RIGHTARROW|SPACE|TAB|ENTER|BACKSPACE|CAPSLOCK|SCROLLLOCK|NUMLOCK)$/.test(key);
    }
    function valid(p) {
        return p && validKey(p.key)
            && Number.isInteger(p.volume) && p.volume >= 0 && p.volume <= 100 && p.volume % 5 === 0
            && typeof p.move === "boolean";
    }
    function clean(p) {
        function optional(key) {
            return validKey(key) && key!==p.key && !["W","A","S","D","BACKSPACE"].includes(key) ? key : "";
        }
        const random=optional(p.random);
        return {key:p.key, volume:p.volume, move:p.move, random, replay:p.replay===random ? "" : optional(p.replay)};
    }
    function sync() {
        if (!location.hash || location.hash.length > 512) return;
        let n;
        try {
            const req = JSON.parse(decodeURIComponent(location.hash.slice(1)));
            if (!Number.isSafeInteger(req.n)) return;
            n = req.n;
            if (req.save !== undefined) {
                if (!valid(req.save)) throw Error();
                localStorage.setItem(name, JSON.stringify(clean(req.save)));
            }
            const raw = localStorage.getItem(name);
            const p = JSON.parse(raw || "null");
            document.title = "FL1:" + JSON.stringify({n, fresh:raw === null, prefs:valid(p) ? clean(p) : null});
        } catch (_) {
            document.title = "FL1:" + JSON.stringify({n, error:true});
        }
    }
    window.addEventListener("hashchange",sync);
    sync();
})();
