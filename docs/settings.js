"use strict";
// The fragment stays in the browser. Only return the three validated preferences.
(function () {
    const name = "deadlock.encore";
    function valid(p) {
        return p && typeof p.key === "string" && /^(?:[A-Z0-9]|F[1-9]|F1[0-2]|INS|DEL|HOME|END|PGUP|PGDN|UPARROW|DOWNARROW|LEFTARROW|RIGHTARROW|SPACE|TAB|ENTER|BACKSPACE|CAPSLOCK|SCROLLLOCK|NUMLOCK)$/.test(p.key)
            && Number.isInteger(p.volume) && p.volume >= 0 && p.volume <= 100 && p.volume % 5 === 0
            && typeof p.move === "boolean";
    }
    function clean(p) { return {key:p.key, volume:p.volume, move:p.move}; }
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
