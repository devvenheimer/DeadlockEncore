"use strict";
// The wheel owns the mouse only while its input surface is visible.
(function createEncoreWheel() {
function snapVolume(rawValue) {
    if (!Number.isFinite(rawValue)) {
        return 0;
    }

    let volume = Math.round(rawValue / 5) * 5;
    if (volume <= 0) {
        volume = 0;
    }
    if (volume > 100) {
        volume = 100;
    }
    return volume;
}

function formatRelayStatus(state, peerCount, pingMs) {
    if (state === "ok") {
        let text = "Connected";
        if (peerCount > 0) {
            text += " (" + peerCount + ")";
        }
        if (pingMs >= 0) {
            text += "  •  " + pingMs + " ms";
        }
        return text;
    }

    if (state === "connecting") {
        return "Relay  •  Connecting...";
    }
    if (state === "error") {
        return "Relay  •  Reconnecting...";
    }
    return "Relay  •  Standby";
}

function nextStopAllState(isArmed, isSecondClick) {
    if (isArmed && isSecondClick) {
        return { armed: false, shouldStop: true, label: "Force stop all" };
    }

    return { armed: true, shouldStop: false, label: "Force stop all?" };
}

function togglePlayerMute(muteMap, playerKey, kind) {
    if (!muteMap[playerKey]) {
        muteMap[playerKey] = { dance: false, music: false };
    }

    muteMap[playerKey][kind] = !muteMap[playerKey][kind];
    return muteMap[playerKey][kind];
}

function getEncoreMuteList(players, peerRoles, localPlayerKey) {
    const list = [];

    for (const player of players) {
        if (player.isBot || player.key === localPlayerKey) {
            continue;
        }

        const role = peerRoles[player.key];
        if (role !== "u" && role !== "o") {
            continue;
        }

        let badge = "E";
        if (role === "o") {
            badge = "EO";
        }
        list.push({ key: player.key, name: player.name, badge: badge });
    }

    return list;
}

function isPracticeBot(player, isHideout, seenPractice) {
    if (player.isLocal) {
        return false;
    }

    if (isHideout && (player.id === 1 || player.id === 6)) {
        let looksLikeDummy = player.isBot;
        if (player.id === 1 && player.name === "Infernus") {
            looksLikeDummy = true;
        }
        if (player.id === 6 && player.name === "Abrams") {
            looksLikeDummy = true;
        }
        if (/^Bot[01]$/i.test(player.name)) {
            looksLikeDummy = true;
        }

        if (looksLikeDummy && !seenPractice[player.id]) {
            seenPractice[player.id] = true;
            return true;
        }
    }

    if (player.isBot || /^Bot\s*\d+$/i.test(player.name)) {
        return true;
    }

    return false;
}

function buildRoomKey(isHideout, humans) {
    let allNamed = true;
    for (const h of humans) {
        if (h.name.length === 0) {
            allNamed = false;
        }
    }

    const tokens = [];
    for (const h of humans) {
        if (isHideout) {
            if (allNamed) {
                tokens.push(h.name);
            } else if (h.name) {
                tokens.push(h.name + "#" + h.id);
            } else {
                tokens.push("h" + h.id);
            }
        } else {
            if (h.name) {
                tokens.push(h.name + ":" + h.id);
            } else {
                tokens.push("h" + h.id + ":" + h.id);
            }
        }
    }

    tokens.sort();
    if (isHideout) {
        return "H|" + JSON.stringify(tokens);
    }
    return "M|" + JSON.stringify(tokens);
}

function parsePeerRoster(rawRoster) {
    const byTag = {};
    const byHero = {};

    if (!rawRoster) {
        return { byTag: byTag, byHero: byHero };
    }

    const entries = rawRoster.split(",");
    for (const entry of entries) {
        const parts = entry.split(":");
        if (parts.length < 2 || parts.length > 3) {
            continue;
        }

        const hid = Number(parts[0]);
        const role = parts[1];
        let tag = "";
        if (parts.length === 3) {
            tag = parts[2];
        }

        if (!Number.isInteger(hid) || hid < 1 || hid > 255) {
            continue;
        }
        if (role !== "u" && role !== "o") {
            continue;
        }

        if (tag) {
            byTag[hid + ":" + tag] = role;
        } else {
            byHero[hid] = role;
        }
    }

    return { byTag: byTag, byHero: byHero };
}

function getTopBarBadgeStyle(role) {
    if (role === "o") {
        return { text: "EO", width: "26px", bg: "#2e1f04f5", border: "1.5px solid #ffd54f", color: "#ffe885" };
    }
    if (role === "u") {
        return { text: "E", width: "17px", bg: "#0a2618f0", border: "1.5px solid #4dff9a", color: "#6dffaf" };
    }
    return null;
}

function resolvePeerPlayback(globalSee, globalHear, muteEntry) {
    let danceMuted = false;
    let musicMuted = false;

    if (muteEntry) {
        danceMuted = !!muteEntry.dance;
        musicMuted = !!muteEntry.music;
    }

    const allowDance = globalSee && !danceMuted;
    const hearAllowed = globalHear && !musicMuted;

    let keepAudioRunning = false;
    if (allowDance || hearAllowed) {
        keepAudioRunning = true;
    }

    let silentMute = true;
    if (hearAllowed) {
        silentMute = false;
    }

    return { allowDance: allowDance, keepAudioRunning: keepAudioRunning, silentMute: silentMute };
}
    const host = $.GetContextPanel();
    const names = ["Orange Justice", "True Heart", "Take the L", "Infinite Dab", "Dance Moves", "Wiggle", "Squat Kick", "Breakin'", "Groove Jam", "Pop Lock", "Zany", "Reanimated", "Boneless", "Freestylin'", "Tidy", "Showstopper", "Popular Vibe", "I'm A Mystery", "Billy Bounce", "Lunar Party", "Get Griddy", "Scenario", "Rollie", "Out West", "Gangnam Style", "Hips Don't Lie", "Go Mufasa", "Verve", "Smooth Moves", "Pumpernickel", "Say So", "Introducing"];
    const recorded = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31];
    const playOnceMs = {"4": 8167, "7": 8567};
    const limitedRigs = /*LIMITS*/{};
    function valid(p) { try { return !!p && p.IsValid(); } catch (_) { return false; } }
    function log(text) { try { $.Msg("[Deadlock Encore] " + text); } catch (_) {} }
    function sound(name) { try { $.DispatchEvent("PlaySoundEffect",name); } catch (_) {} }
    function make(kind, parent, id, attrs) {
        const p = $.CreatePanel(kind, parent, id, attrs || {});
        p.hittest = false;
        p.hittestchildren = false;
        return p;
    }
    function box(p, w, h, x, y) {
        p.style.width = w + "px";
        p.style.height = h + "px";
        p.style.position = x + "px " + y + "px 0px";
        return p;
    }
    function label(parent,id,text,x,y,w,h,size,color) {
        const p = box(make("Label",parent,id),w,h,x,y);
        p.style.fontSize = size + "px";
        p.style.fontWeight = "bold";
        p.style.textAlign = "center";
        p.style.color = color;
        p.style.textShadow = "0px 2px 3px #000000cc";
        p.text = text;
        return p;
    }
    // Keep global bindings independent of the mount's panel and playback closures.
    function keyDispatcher(handlers, key) {
        return () => { if (handlers[key]) handlers[key](); };
    }
    function mount() {
        if (!valid(host)) return;
        let hud = host.GetParent();
        if (!valid(hud)) { $.Schedule(0.2, boot); return; }
        while (valid(hud.GetParent())) hud = hud.GetParent();
        const old = hud.FindChildTraverse("EncoreNative");
        if (valid(old)) {
            const oldWheel = old.FindChildTraverse("EncoreWheel");
            if (valid(oldWheel) && oldWheel.visible) $.DispatchEvent("CitadelConCommand","hud_free_cursor 0");
            old.visible = false;
            old.DeleteAsync(0);
        }
        const root = make("Panel",hud,"EncoreNative");
        root.style.width = "100%";
        root.style.height = "100%";
        root.style.zIndex = "1100";
        try { make("GlobalClassListener",root,"",{classes:"gShopOpen gScoreboardOpen gItemDraftOpen"}); } catch (_) {}
        // The game normally owns Mouse1. Give the open wheel a real, focused
        // full-screen input surface, including the gaps between wedge targets.
        const capture = make("Panel",root,"EncoreInput");
        capture.style.width = capture.style.height = "100%";
        capture.style.backgroundColor = "#00000001";
        capture.visible = false;
        capture.hittest = capture.hittestchildren = true;
        const wheel = make("Panel",capture,"EncoreWheel");
        wheel.visible = false;
        wheel.style.width = "540px";
        wheel.style.height = "540px";
        wheel.style.horizontalAlign = "center";
        wheel.style.verticalAlign = "center";
        function layer(name) {
            const p = box(make("Image",wheel,"",{texturewidth:"1080px",textureheight:"1080px"}),540,540,0,0);
            p.SetImage("s2r://panorama/images/footlights/" + name + ".vsvg");
            return p;
        }
        layer("ring");
        const highlight = layer("sector");
        highlight.visible = false;
        const poses = layer("poses");
        const pageCount = Math.ceil(names.length/8);
        let page = 0;
        const wedges = [];
        const pageLabel = label(wheel,"EncorePage","",222,213,96,24,16,"#8ed8ff");
        const PREV = -5, NEXT = -6;
        function slot(i) { return page*8+i; }
        function unavailable(index) {
            try {
                const level = hud.FindChildTraverse("PlayerLevel");
                const image = valid(level) && level.FindChildTraverse("HeroImage");
                const slots = valid(image) && limitedRigs[Number(image.heroid)];
                return !!slots && slots.indexOf(index) < 0;
            } catch (_) { return false; }
        }
        function changePage(delta) {
            page = (page+delta+pageCount)%pageCount;
            pageLabel.text = pageCount === 1 ? "EMOTES" : "PAGE "+(page+1)+" / "+pageCount;
            const image = page === 0 ? "poses" : "poses_"+(page+1);
            poses.SetImage("s2r://panorama/images/footlights/"+image+".vsvg");
            for (const w of wedges) w.panel.hittest = slot(w.i)<names.length;
            showPreview(-1);
        }
        const title = label(wheel,"EncoreName","",171,250,198,36,24,"#ffffff");
        const caption = label(wheel,"EncoreHint","",173,293,194,26,15,"#c8d6ec");
        const hint = label(root,"EncoreReady","M   /   DEADLOCK ENCORE",0,0,640,34,18,"#bde6ff");
        hint.style.horizontalAlign = "center";
        hint.style.verticalAlign = "center";
        hint.style.marginTop = "26%";
        let readyUntil = Date.now()+6000;
        const ENCORE_VERSION = "2.2.1";
        const VERSION_URL = "https://relay.243521.xyz/version";
        function isNewerVersion(latest, cur) {
            const a = String(latest || "").split(".").map(Number);
            const b = String(cur || "").split(".").map(Number);
            if (a.length < 2 || a.some(n => !Number.isInteger(n) || n < 0)) return false;
            for (let i = 0; i < Math.max(a.length, b.length); i++) {
                const av = a[i] || 0, bv = b[i] || 0;
                if (av !== bv) return av > bv;
            }
            return false;
        }
        (function checkVersionOnce() {
            function isPlayableHud() {
                try {
                    const level = hud.FindChildTraverse("PlayerLevel");
                    const img = valid(level) && level.FindChildTraverse("HeroImage");
                    if (valid(img) && Number(img.heroid) > 0) return true;
                    const top = getTopBar();
                    if (!valid(top)) return false;
                    const stack = [top];
                    while (stack.length) {
                        const node = stack.pop();
                        if (!valid(node)) continue;
                        if (node.paneltype === "CitadelHudTopBarPlayer" || /^TopBarPlayer[0-9]+$/.test(node.id)) {
                            const b = getRowHeroBadge(node);
                            if (valid(b) && Number(b.heroid) > 0) return true;
                            continue;
                        }
                        const ch = node.Children() || [];
                        for (let i = 0; i < ch.length; i++) stack.push(ch[i]);
                    }
                } catch (_) {}
                return false;
            }
            function displayWhenReady(latest) {
                const msg = "Encore v" + latest + " is available (you're on v" + ENCORE_VERSION + ")";
                let tries = 0;
                function pollReady() {
                    if (!valid(root) || !valid(hint)) return;
                    if (isPlayableHud() || ++tries >= 60) {
                        $.Schedule(2.5, () => {
                            if (!valid(root) || !valid(hint)) return;
                            hint.text = msg;
                            hint.style.color = "#ffc096";
                            readyUntil = Date.now() + 10000;
                            hint.visible = true;
                            log("Displayed update banner: " + msg);
                        });
                        return;
                    }
                    $.Schedule(1.0, pollReady);
                }
                pollReady();
            }
            try {
                if (typeof hud.GetAttributeString === "function" && hud.GetAttributeString("encore_ver_checked", "") === "1") return;
                if (typeof hud.SetAttributeString === "function") hud.SetAttributeString("encore_ver_checked", "1");
            } catch (_) {}
            $.Schedule(2.0, () => {
                if (!valid(root)) return;
                let vp = null, done = false;
                function cleanup() {
                    if (done) return;
                    done = true;
                    if (valid(vp)) { try { vp.DeleteAsync(0); } catch (_) {} }
                    vp = null;
                }
                try {
                    vp = $.CreatePanel("CitadelHTMLPanel", root, "EncoreVersionCheck");
                    vp.hittest = vp.hittestchildren = false;
                    vp.style.width = vp.style.height = "2px";
                    vp.style.opacity = "0.01";
                    vp.style.position = "0px 0px 0px";
                    $.RegisterEventHandler("HTMLTitle", vp, (src, text) => {
                        if (done || src !== vp || typeof text !== "string") return;
                        const m = /^ENR:VER:([0-9]+\.[0-9]+(?:\.[0-9]+)?)$/.exec(text.trim());
                        if (!m) return;
                        const latest = m[1];
                        cleanup();
                        if (isNewerVersion(latest, ENCORE_VERSION)) {
                            log("Update available: v" + latest + " (current v" + ENCORE_VERSION + ")");
                            displayWhenReady(latest);
                        }
                    });
                    vp.SetURL(VERSION_URL + "?v=" + ENCORE_VERSION);
                    $.Schedule(10.0, cleanup);
                } catch (_) {
                    cleanup();
                }
            });
        })();
const rosterIds=[1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 27, 31, 35, 50, 52, 58, 60, 63, 64, 65, 66, 67, 69, 72, 76, 77, 78, 79, 80, 81, 84, 85, 86, 87, 88];
// Per-hero concurrent remote playback adapter for the release wheel HUD.
// Rendering layer only: no transport, no UI status labels, no debug hooks.
let playerMutes = Object.create(null);
let cachedTopBar = null;
const rowHeroBadges = new WeakMap();
function getTopBar() {
    if (valid(cachedTopBar)) return cachedTopBar;
    cachedTopBar = valid(hud) ? hud.FindChildTraverse("TopBar") : null;
    return valid(cachedTopBar) ? cachedTopBar : null;
}
function getRowHeroBadge(row) {
    const cached = rowHeroBadges.get(row);
    if (valid(cached)) return cached;
    const badge = row.FindChildTraverse("HeroBadge");
    if (valid(badge)) {
        rowHeroBadges.set(row, badge);
        return badge;
    }
    rowHeroBadges.delete(row);
    return null;
}

const rosterPlayback = (function () {
    const heroIds = rosterIds;
    const MAX_ONESHOT_MS = 30000;
    const MAX_LOOP_MS = 7500000;
    const BUSY_COOLDOWN_MS = 340;
    const PULSE_OFF_S = 0.42;
    const BRIEF_STOP_S = 0.35;
    const HIDE_RETRY_S = 0.12;
    const RELEASE_DELAY_S = 0.36;
    const RELEASE_RETRY_S = 0.20;
    const AUDIO_SWITCH_S = 0.12;
    const MONITOR_ACTIVE_S = 0.10;
    const MONITOR_IDLE_S = 0.20;

    function loadPolicy() {
        const defaults = {
            remoteVolume: 50,
            shareDanceTeam: true,
            shareDanceEnemy: true,
            shareMusicTeam: true,
            shareMusicEnemy: true,
            seeDanceTeam: true,
            seeDanceEnemy: true,
            hearMusicTeam: true,
            hearMusicEnemy: true
        };
        try {
            if (valid(hud) && hud.__encoreExtraPrefs && typeof hud.__encoreExtraPrefs === "object") {
                const p = hud.__encoreExtraPrefs;
                if (typeof p.remoteVolume === "number" && p.remoteVolume >= 0 && p.remoteVolume <= 100 && p.remoteVolume % 5 === 0)
                    defaults.remoteVolume = p.remoteVolume;
                for (const k of [
                    "shareDanceTeam", "shareDanceEnemy", "shareMusicTeam", "shareMusicEnemy",
                    "seeDanceTeam", "seeDanceEnemy", "hearMusicTeam", "hearMusicEnemy"
                ]) {
                    if (typeof p[k] === "boolean") defaults[k] = p[k];
                }
            }
            if (valid(hud)) hud.__encoreExtraPrefs = defaults;
        } catch (_) {}
        return defaults;
    }

    const policy = loadPolicy();

    function applyRemoteVolume(pct) {
        const v = Math.max(0, Math.min(100, Math.round(pct / 5) * 5));
        policy.remoteVolume = v;
        try {
            const h = PlayUISoundEvent("Encore.RemoteVol." + v);
            $.Schedule(BRIEF_STOP_S, () => { try { if (h != null) StopUISoundEvent(h); } catch (_) {} });
        } catch (e) {
            log("RemoteVol event failed " + e);
        }
    }

    function applyLocalVolume(pct) {
        const v = Math.max(0, Math.min(100, Math.round(pct / 5) * 5));
        try {
            const h = PlayUISoundEvent("Encore.LocalVol." + v);
            $.Schedule(BRIEF_STOP_S, () => { try { if (h != null) StopUISoundEvent(h); } catch (_) {} });
        } catch (e) {
            log("LocalVol event failed " + e);
        }
    }

    const states = Object.create(null);
    const trackedIds = [];
    if (Array.isArray(heroIds)) {
        for (let i = 0; i < heroIds.length; i++) {
            const id = heroIds[i];
            if (!Number.isInteger(id) || id <= 0 || states[id]) continue;
            states[id] = {
                seen: 0,
                busy: 0,
                ticket: 0,
                activeToken: 0,
                generation: 0,
                active: -1,
                audioActive: -1,
                audioMuted: false,
                audioTicket: 0,
                pendingAudio: null,
                pending: false,
                touched: false,
                needsRestore: false,
                needsRestoreSince: 0,
                absentSince: null,
                panel: null,
                startedAt: 0,
                lastDance: -1,
                lastMask: 15,
                lastUntil: 0,
                lastEnemy: false
            };
            trackedIds.push(id);
        }
    }

    let closed = false;

    // Pure-VPK v3: 4 concurrent soundstack-tracked remote dance slots (zero hero .vmdl_c overrides!)
    const NUM_V3_SLOTS = 4;
    const v3Slots = [];
    for (let s = 0; s < NUM_V3_SLOTS; s++) {
        v3Slots.push({ idx: s, heroId: 0, m3dHandle: null, danceId: -1, stopTimer: 0,
            starting: false, releasing: false, visible: false, audible: false });
    }
    function getV3Slot(heroId) {
        for (let s = 0; s < NUM_V3_SLOTS; s++) {
            if (v3Slots[s].heroId === heroId) return v3Slots[s];
        }
        return null;
    }
    function allocV3Slot(heroId) {
        let existing = getV3Slot(heroId);
        if (existing) return existing;
        for (let s = 0; s < NUM_V3_SLOTS; s++) {
            if (!v3Slots[s].heroId) {
                v3Slots[s].heroId = heroId;
                return v3Slots[s];
            }
        }
        // Evict slot 0 if >4 simultaneous remote dancers
        const ev = v3Slots[0];
        // A delayed release would either leak the old handle or silence the new owner.
        const old = states[ev.heroId];
        ++ev.stopTimer;
        if (ev.m3dHandle != null) stopSound(ev.heroId, ev.m3dHandle);
        ev.m3dHandle = null;
        ev.danceId = -1;
        ev.starting = ev.releasing = false;
        fireBrief(ev.heroId, old, "amute");
        fireSlotCmd(ev.idx, "hideoff");
        // A pending begin() or unrelated policy refresh must not steal the slot back.
        ++old.ticket;
        old.pending = old.touched = old.audioMuted = false;
        old.activeToken = 0;
        old.active = old.audioActive = old.lastDance = -1;
        old.lastUntil = 0;
        old.panel = null;
        ev.heroId = heroId;
        return ev;
    }
    function fireSlotCmd(slotIdx, cmd) {
        try {
            const h = PlayUISoundEvent("Encore.S" + slotIdx + "." + cmd);
            $.Schedule(BRIEF_STOP_S, () => { try { if (h != null) StopUISoundEvent(h); } catch (_) {} });
        } catch (e) {
            log("Slot " + slotIdx + " cmd " + cmd + " failed " + e);
        }
    }
    function captureLocalEnt() {
        try {
            if (typeof PlayLocalHeroSound === "function") {
                const h = PlayLocalHeroSound("Encore.CaptureLocal");
                $.Schedule(BRIEF_STOP_S, () => { try { if (h != null && typeof StopLocalHeroSound === "function") StopLocalHeroSound(h); } catch (_) {} });
            }
        } catch (_) {}
    }
    $.Schedule(0.5, captureLocalEnt);
    function startV3Slot(heroId, state, danceId, allowSee, allowHear) {
        const sl = allocV3Slot(heroId);
        // The 30 ms start is already owned by this slot. A policy edit must
        // neither cancel that callback nor re-select the track on a live handle.
        if (!sl.releasing && sl.danceId === danceId && (sl.starting || sl.m3dHandle != null)) {
            if (sl.audible !== allowHear) fireBrief(heroId, state, allowHear ? "aunmute" : "amute");
            if (sl.visible !== allowSee) fireSlotCmd(sl.idx, allowSee ? "on" : "audio_only");
            sl.audible = allowHear;
            sl.visible = allowSee;
            return;
        }
        captureLocalEnt();
        sl.stopTimer++;
        sl.releasing = false;
        sl.visible = allowSee;
        sl.audible = allowHear;
        const wantMute = !allowHear;
        fireBrief(heroId, state, wantMute ? "amute" : "aunmute");
        fireBrief(heroId, state, "audio_" + danceId);
        fireSlotCmd(sl.idx, allowSee ? "on" : "audio_only");
        if (sl.m3dHandle == null || sl.danceId !== danceId) {
            if (sl.m3dHandle != null) {
                stopSound(heroId, sl.m3dHandle);
                sl.m3dHandle = null;
            }
            sl.danceId = danceId;
            // Brief 1-frame delay so encore_r{hero}_audio_track opvar lands before track_1 index read
            const tok = sl.stopTimer;
            sl.starting = true;
            $.Schedule(0.03, () => {
                if (closed || sl.heroId !== heroId || sl.stopTimer !== tok) return;
                sl.starting = false;
                try {
                    sl.m3dHandle = PlayUISoundEvent("Encore.S" + sl.idx + ".R" + heroId + ".M3D");
                    log("V3 slot " + sl.idx + " started Encore.S" + sl.idx + ".R" + heroId + ".M3D dance=" + danceId + " see=" + allowSee + " hear=" + allowHear + " h=" + sl.m3dHandle);
                } catch (e) {
                    log("V3 slot M3D start failed " + e);
                }
            });
        }
    }
    function releaseV3Slot(heroId, reason) {
        const sl = getV3Slot(heroId);
        if (!sl) return;
        if (sl.releasing && reason !== "respawn" && reason !== "force-stop-all") return;
        sl.releasing = true;
        sl.starting = false;
        const tok = ++sl.stopTimer;
        const st = states[heroId];
        if (st) fireBrief(heroId, st, "amute");
        fireSlotCmd(sl.idx, "hideoff");
        log("V3 slot " + sl.idx + " hideoff hero=" + heroId + " reason=" + reason);
        // Keep M3D alive silently for 0.36s so (x,y,z) keeps tracking during 0xFFFFFF white restore!
        $.Schedule(RELEASE_DELAY_S, () => {
            if (sl.stopTimer !== tok) return;
            if (sl.m3dHandle != null) {
                stopSound(heroId, sl.m3dHandle);
                sl.m3dHandle = null;
            }
            fireSlotCmd(sl.idx, "release");
            sl.heroId = 0;
            sl.danceId = -1;
            sl.releasing = false;
            log("V3 slot " + sl.idx + " released hero=" + heroId);
        });
    }

    function getState(heroId) {
        return Number.isInteger(heroId) && heroId > 0 ? (states[heroId] || null) : null;
    }

    function cycleTable() {
        if (!valid(hud)) return null;
        let table = hud.__encoreRosterCycles;
        if (!table || typeof table !== "object") {
            table = Object.create(null);
            hud.__encoreRosterCycles = table;
        }
        return table;
    }

    function bumpCycle(heroId) {
        const table = cycleTable();
        if (!table) return 0;
        const next = (Number(table[heroId]) || 0) + 1;
        table[heroId] = next;
        return next;
    }

    function ownsCycle(heroId, token) {
        if (!token || !valid(hud)) return false;
        const table = hud.__encoreRosterCycles;
        return !!table && table[heroId] === token;
    }

    function signal(heroId, state, key) {
        try {
            const id = PlayUISoundEvent("Encore.R" + heroId + "." + key);
            log("Roster hero " + heroId + " signal " + key + " handle " + id + " cycle " + state.generation);
            return id;
        } catch (e) {
            log("Roster hero " + heroId + " signal failure " + key + " " + e);
            return null;
        }
    }

    function stopSound(heroId, id) {
        try { if (id != null) StopUISoundEvent(id); }
        catch (e) { log("Roster hero " + heroId + " sound cleanup failed " + e); }
    }

    function fireBrief(heroId, state, key) {
        const id = signal(heroId, state, key);
        $.Schedule(BRIEF_STOP_S, () => stopSound(heroId, id));
    }

    function stopAudio(heroId, state, reason) {
        ++state.audioTicket;
        state.pendingAudio = null;
        if (state.audioActive < 0) return;
        state.audioActive = -1;
        state.audioMuted = false;
        log("Roster hero " + heroId + " audio stop " + reason);
        if (!state.activeToken) releaseV3Slot(heroId, reason);
    }

    // Pure-VPK v3: M3D soundevent is driven directly by v3Slots (keeps tracking across mute/unmute!)
    function syncAudio(heroId, state, danceId, allowHear, allowSee) {
        if (danceId < 0) {
            stopAudio(heroId, state, "stop");
            return;
        }
        const wantMute = !allowHear;
        state.audioActive = danceId;
        state.audioMuted = wantMute;
        startV3Slot(heroId, state, danceId, !!allowSee, allowHear);
    }

    function scheduleClearVisuals(heroId, state, token, reason) {
        state.activeToken = 0;
        state.active = -1;
        state.touched = false;
        state.busy = Date.now() + BUSY_COOLDOWN_MS;
        log("Roster hero " + heroId + " stop " + reason + " cycle " + token);
        if (reason !== "switch" && !(reason === "policy-hide" && state.audioActive >= 0))
            releaseV3Slot(heroId, reason);
    }

    // Runs on a LIVE respawned hero (or Force stop all) to actively overwrite 0x03fe01 -> 0xffffff!
    function pulseRestoreWhite(heroId, state, reason) {
        const tok = state.generation = bumpCycle(heroId);
        if (!tok) return;
        state.activeToken = 0;
        state.active = -1;
        state.touched = false;
        state.needsRestore = false;
        log("Roster hero " + heroId + " restore_white (" + reason + ") cycle " + tok);
        releaseV3Slot(heroId, reason);
    }

    function cancelVisual(heroId, state, reason, forceClear) {
        ++state.ticket;
        const wasPending = state.pending;
        state.pending = false;
        if (state.activeToken && ownsCycle(heroId, state.activeToken)) {
            scheduleClearVisuals(heroId, state, state.activeToken, reason);
        } else if (forceClear && (state.touched || wasPending)) {
            const tok = state.generation = bumpCycle(heroId);
            if (tok) scheduleClearVisuals(heroId, state, tok, reason + "-force");
        } else {
            state.active = -1;
        }
    }

    function awaitRestore(state) {
        if (!state.needsRestore) {
            state.needsRestore = true;
            state.needsRestoreSince = Date.now();
            state.absentSince = null;
        }
        wakeMonitor();
    }

    function cancel(heroId, state, reason) {
        const wasVisual = !!(state.activeToken || state.touched || state.pending);
        if ((reason === "dead" || reason === "clear" || reason === "target-lost") && wasVisual) {
            awaitRestore(state);
        }
        const forceClear = reason === "dead" || reason === "target-lost" || reason === "clear" || reason === "remote-stop";
        state.lastDance = -1;
        state.lastUntil = 0;
        state.panel = null;
        cancelVisual(heroId, state, reason, forceClear);
        stopAudio(heroId, state, reason);
    }

    function forceStopAll() {
        wakeMonitor();
        if (closed || !current()) return;
        const roster = scanRoster();
        for (let i = 0; i < trackedIds.length; i++) {
            const id = trackedIds[i];
            const state = states[id];
            const liveRow = roster && roster.eligible[id];
            const active = state.activeToken || state.pending || state.audioActive >= 0 || state.lastDance >= 0 || state.touched || state.needsRestore;
            if (!active && !liveRow) continue;
            ++state.ticket;
            state.pending = false;
            state.lastDance = -1;
            state.lastUntil = 0;
            state.panel = null;
            stopAudio(id, state, "force-stop-all");
            if (liveRow) {
                pulseRestoreWhite(id, state, "force-stop-all");
            } else {
                awaitRestore(state);
                cancelVisual(id, state, "force-stop-all", true);
            }
        }
        for (let s = 0; s < NUM_V3_SLOTS; s++) {
            if (v3Slots[s].heroId) releaseV3Slot(v3Slots[s].heroId, "force-stop-all");
            else fireSlotCmd(s, "release");
        }
        log("Force stop all executed");
    }

    function teamBucket(row) {
        try {
            for (let p = row; valid(p); p = p.GetParent()) {
                if (p.id === "TeamFriendly" || p.id === "TeamEnemy" || p.paneltype === "CitadelHudTopBarTeam") return p;
            }
        } catch (_) {}
        return null;
    }

    function teamClass(row) {
        try {
            for (let p = row; valid(p); p = p.GetParent()) {
                if (p.BHasClass("team1")) return "team1";
                if (p.BHasClass("team2")) return "team2";
            }
        } catch (_) {}
        return "";
    }

    function isEnemyRow(row, localRow, unknown = false) {
        try {
            if (valid(localRow)) {
                const lt = teamBucket(localRow), rt = teamBucket(row);
                if (lt && rt) return lt !== rt;
                const lc = teamClass(localRow), rc = teamClass(row);
                if (lc && rc) return lc !== rc;
            }
            for (let p = row; valid(p); p = p.GetParent()) {
                if (p.BHasClass("Enemy") || p.BHasClass("enemy")) return true;
                if (p.BHasClass("Friendly") || p.BHasClass("friend")) return false;
                if (p.id === "TeamEnemy") return true;
                if (p.id === "TeamFriendly") return false;
            }
        } catch (_) {}
        return unknown;
    }

    function isBotRow(row, id, hideout) {
        if (row.BHasClass("Bot") || row.BHasClass("IsBot") || row.BHasClass("BotPlayer") || row.isbot === true) {
            return true;
        }
        const kids = [row];
        while (kids.length) {
            const item = kids.pop();
            if (!valid(item)) continue;
            if (item.BHasClass("PlayerName")) {
                const name = String(item.text || "").trim();
                if (/^Bot\s*\d+$/i.test(name)) return true;
                if (hideout && ((id === 1 && name === "Infernus") || (id === 6 && name === "Abrams"))) {
                    return true;
                }
            }
            const children = item.Children() || [];
            for (let i = 0; i < children.length; i++) {
                if (valid(children[i])) kids.push(children[i]);
            }
        }
        return false;
    }

    function scanRoster() {
        try {
            if (!valid(hud) || !valid(host)) return null;
            const top = getTopBar();
            if (!valid(top)) return null;
            let hideout = false;
            const anchors = [top, host];
            for (let a = 0; a < anchors.length; a++) {
                for (let p = anchors[a]; valid(p); p = p.GetParent()) {
                    if (p.BHasClass("watching_broadcast") || p.BHasClass("replay_playback")) return null;
                    if (p.BHasClass("connectedToHideout")) hideout = true;
                }
            }
            const stack = [top];
            const rows = [];
            const counts = Object.create(null);
            const rowIds = Object.create(null);
            let localHero = 0;
            let localRow = null;
            let unknown = 0;
            while (stack.length) {
                const row = stack.pop();
                if (!valid(row)) return null;
                if (row.paneltype !== "CitadelHudTopBarPlayer" && !/^TopBarPlayer[0-9]+$/.test(row.id)) {
                    const children = row.Children() || [];
                    for (let i = 0; i < children.length; i++) stack.push(children[i]);
                    continue;
                }
                if (row.id) {
                    if (rowIds[row.id]) return null;
                    rowIds[row.id] = true;
                }
                const badge = getRowHeroBadge(row);
                const id = valid(badge) ? Number(badge.heroid) : 0;
                if (!Number.isInteger(id) || id <= 0) {
                    unknown++;
                    continue;
                }
                counts[id] = (counts[id] || 0) + 1;
                const isLocal = row.BHasClass("LocalPlayer");
                if (isLocal) {
                    if (localHero || row.BHasClass("Disconnected")) return null;
                    localHero = id;
                    localRow = row;
                    continue;
                }
                rows.push({
                    panel: row,
                    id,
                    dead: row.BHasClass("Dead"),
                    disconnected: row.BHasClass("Disconnected")
                });
            }
            if (!localHero || unknown > 0) return null;
            const eligible = Object.create(null);
            const deadIds = Object.create(null);
            for (let i = 0; i < rows.length; i++) {
                const entry = rows[i];
                const id = entry.id;
                if (!states[id]) continue;
                if (id === localHero || counts[id] !== 1) continue;
                if (isBotRow(entry.panel, id, hideout)) continue;
                if (entry.dead && !entry.disconnected) {
                    deadIds[id] = true;
                    continue;
                }
                if (entry.disconnected) continue;
                entry.enemy = isEnemyRow(entry.panel, localRow);
                eligible[id] = entry;
            }
            return { eligible, deadIds, localHero, hideout };
        } catch (_) {
            return null;
        }
    }

    function canSee(isEnemy, peerMask) {
        return isEnemy
            ? (!!(peerMask & 2) && policy.seeDanceEnemy)
            : (!!(peerMask & 1) && policy.seeDanceTeam);
    }

    function canHear(isEnemy, peerMask) {
        return isEnemy
            ? (!!(peerMask & 8) && policy.hearMusicEnemy)
            : (!!(peerMask & 4) && policy.hearMusicTeam);
    }

    function applyState(heroId, state, danceId, until, peerMask, row) {
        const muted = pair.playerMute(heroId,row.panel);
        const playback = resolvePeerPlayback(canSee(row.enemy, peerMask),
            policy.remoteVolume > 0 && canHear(row.enemy, peerMask), muted);
        const allowSee = playback.allowDance;
        state.panel = row.panel;
        state.lastDance = danceId;
        wakeMonitor();
        state.lastMask = peerMask;
        state.lastUntil = until;
        state.lastEnemy = row.enemy;
        state.needsRestore = false;

        if (!playback.keepAudioRunning)
            stopAudio(heroId, state, "policy-disabled");
        else syncAudio(heroId, state, danceId, allowSee && !playback.silentMute, allowSee);

        if (!allowSee) {
            cancelVisual(heroId, state, "policy-hide", false);
            return;
        }
        if (state.active === danceId && state.activeToken) {
            return;
        }
        cancelVisual(heroId, state, "switch", false);
        const token = state.ticket;
        state.pending = true;
        function begin() {
            if (closed || !current() || token !== state.ticket) return;
            const fresh = scanRoster();
            const cur = fresh && fresh.eligible[heroId];
            if (!cur || !canSee(cur.enemy, state.lastMask)) {
                state.pending = false;
                return;
            }
            const now = Date.now();
            if (now >= until) {
                state.pending = false;
                return;
            }
            const wait = state.busy - now;
            if (wait > 0) {
                $.Schedule(Math.max(0.001, Math.min(0.05, wait / 1000)), begin);
                return;
            }
            state.pending = false;
            const cycle = state.generation = bumpCycle(heroId);
            if (!cycle) return;
            state.active = danceId;
            state.touched = true;
            state.panel = cur.panel;
            state.startedAt = now;
            state.activeToken = cycle;
            startV3Slot(heroId, state, danceId, true, !state.audioMuted);
        }
        begin();
    }

    function receive(heroId, seq, danceId, remainingMs, peerMask) {
        if (closed || !current()) return false;
        const state = getState(heroId);
        if (!state) return false;
        if (!Number.isSafeInteger(seq) || seq <= state.seen) return false;
        if (!Number.isInteger(danceId) || danceId < -1 || danceId >= names.length) return false;
        const mask = Number.isInteger(peerMask) && peerMask >= 0 && peerMask <= 15 ? peerMask : 15;
        if (danceId === -1) {
            state.seen = seq;
            cancel(heroId, state, "remote-stop");
            return true;
        }
        const oneShot = Object.prototype.hasOwnProperty.call(playOnceMs, danceId);
        const clipMs = oneShot ? Number(playOnceMs[danceId]) : 0;
        if (oneShot) {
            if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs) ||
                remainingMs < 0 || remainingMs > MAX_ONESHOT_MS) return false;
        } else if (remainingMs !== undefined && remainingMs !== null &&
            (typeof remainingMs !== "number" || !Number.isFinite(remainingMs) ||
                remainingMs < 0 || remainingMs > MAX_LOOP_MS)) {
            return false;
        }
        const roster = scanRoster();
        const row = roster && roster.eligible[heroId];
        if (!row) {
            cancel(heroId, state, roster && roster.deadIds && roster.deadIds[heroId] ? "dead" : "ineligible");
            return false;
        }
        state.seen = seq;
        const effectiveMs = oneShot ? Math.min(remainingMs, clipMs) : (remainingMs > 0 ? remainingMs : 0);
        if (oneShot && effectiveMs <= 0) {
            cancel(heroId, state, "expired");
            return true;
        }
        const until = effectiveMs > 0 ? Date.now() + effectiveMs : Infinity;
        if (state.lastDance !== danceId) {
            cancelVisual(heroId, state, "switch", false);
        }
        applyState(heroId, state, danceId, until, mask, row);
        if (Number.isFinite(until)) {
            const seenSeq = seq;
            $.Schedule(Math.max(0.001, (until - Date.now()) / 1000), () => {
                if (state.seen === seenSeq && state.lastDance === danceId) {
                    cancel(heroId, state, "elapsed");
                }
            });
        }
        return true;
    }

    function reapplyPolicy(onlyHero) {
        if (closed || !current()) return;
        const roster = scanRoster();
        for (let i = 0; i < trackedIds.length; i++) {
            const id = trackedIds[i];
            const state = states[id];
            if (state.lastDance < 0 || (onlyHero !== undefined && id !== onlyHero)) continue;
            const row = roster && roster.eligible[id];
            if (!row || Date.now() >= state.lastUntil) {
                cancel(id, state, roster && roster.deadIds && roster.deadIds[id] ? "dead" : "policy-drop");
                continue;
            }
            applyState(id, state, state.lastDance, state.lastUntil, state.lastMask, row);
        }
    }

    function clear(heroId) {
        if (closed) return false;
        const state = getState(heroId);
        if (!state) return false;
        state.seen = 0;
        cancel(heroId, state, "clear");
        return true;
    }

    function reset() {
        if (closed) return;
        for (let i = 0; i < trackedIds.length; i++) {
            const id = trackedIds[i];
            const state = states[id];
            state.seen = 0;
            cancel(id, state, "reset");
        }
    }

    function close() {
        if (closed) return;
        closed = true;
        for (let i = 0; i < trackedIds.length; i++) {
            cancel(trackedIds[i], states[trackedIds[i]], "closed");
        }
    }

    let monitorScheduled = false;
    function wakeMonitor() {
        if (closed || monitorScheduled) return;
        monitorScheduled = true;
        $.Schedule(MONITOR_ACTIVE_S, monitor);
    }

    function monitor() {
        monitorScheduled = false;
        if (closed) return;
        if (!current()) {
            close();
            return;
        }
        let live = false;
        for (let i = 0; i < trackedIds.length; i++) {
            const state = states[trackedIds[i]];
            if (state.activeToken || state.pending || state.audioActive >= 0 || state.lastDance >= 0 || state.touched || state.needsRestore) {
                live = true;
                break;
            }
        }
        if (live) {
            const roster = scanRoster();
            const now = Date.now();
            for (let i = 0; i < trackedIds.length; i++) {
                const id = trackedIds[i];
                const state = states[id];
                if (!state.activeToken && !state.pending && state.audioActive < 0 && state.lastDance < 0 && !state.touched && !state.needsRestore) continue;
                if (roster && roster.deadIds && roster.deadIds[id]) {
                    // A confirmed death is not a disconnect, even on a long respawn.
                    state.absentSince = null;
                    if (state.activeToken || state.pending || state.audioActive >= 0 || state.lastDance >= 0 || state.touched) {
                        cancel(id, state, "dead");
                    }
                    continue;
                }
                const row = roster && roster.eligible[id];
                if (!row) {
                    if (state.activeToken || state.pending || state.audioActive >= 0 || state.lastDance >= 0 || state.touched) {
                        cancel(id, state, "target-lost");
                    }
                    if (state.needsRestore) {
                        if (roster && state.absentSince === null) state.absentSince = now;
                        if ((roster && now - state.absentSince >= 20000) ||
                            now - state.needsRestoreSince >= 120000) state.needsRestore = false;
                    }
                    continue;
                }
                // Hero just respawned alive after dying while hidden! Force live 0x03fe01 -> 0xffffff restore!
                if (state.needsRestore && state.lastDance < 0 && !state.activeToken) {
                    pulseRestoreWhite(id, state, "respawn");
                    continue;
                }
                if (state.panel !== row.panel) state.panel = row.panel;
                if (state.lastDance >= 0 && row.enemy !== state.lastEnemy) {
                    log("Roster hero " + id + " team flipped -> " + (row.enemy ? "enemy" : "teammate"));
                    applyState(id, state, state.lastDance, state.lastUntil, state.lastMask, row);
                }
            }
        }
        if (live) wakeMonitor();
    }

    $.Schedule(0.15, () => applyRemoteVolume(policy.remoteVolume));
    return { receive, clear, close, reset, forceStopAll, policy, isEnemyRow, applyRemoteVolume, applyLocalVolume, reapplyPolicy };
})();

let relayBadgeUpdater = null;
const pair=(function(){
    const relayUrl="https://relay.243521.xyz/bridge";
    let outageDelay = 0.5, checkDue = 0, checkToken = 0;
    function scheduleCheck(delay) {
        const token = ++checkToken;
        checkDue = Date.now() + delay * 1000;
        $.Schedule(delay, () => { if (!closed && token === checkToken) check(); });
    }
    function wakeCheck() {
        outageDelay = 0.5;
        if (checkDue > Date.now() + 250) scheduleCheck(0.25);
    }
    let last="",panel=null,roomInfo=null,closed=false,retry=0,live=0,heard=false;
    let dance=-1,sentTo="",command=0,sentAt=0,ack=0,peerCount=0,pingMs=-1,connState="standby";
    const activeHeroes=Object.create(null);
    const peerRoles=Object.create(null);
    const peerByHero=Object.create(null);

    function nameTag(name){
        const s=String(name||"").trim().toLowerCase();
        return s ? hash128(s).slice(0,8) : "";
    }

    function clearPeerRoles(){
        for(const k of Object.keys(peerRoles))delete peerRoles[k];
        for(const k of Object.keys(peerByHero))delete peerByHero[k];
    }

    // Hideout keeps its room across hero changes. Disambiguate identical names
    // by hero, as EV itself only identifies the hero.
    function muteKey(id,nt){
        return nt && !roomInfo.duplicates.has(nt) ? nt : nt+":"+id;
    }

    function playerMute(id,row){
        if(!roomInfo)return null;
        return playerMutes[muteKey(id,nameTag(rowPlayerName(row)))];
    }

    function syncTopBarBadges(removeAll){
        const players=!removeAll && !closed && valid(mutePanel) && mutePanel.visible ? [] : null;
        const roles=players && Object.create(peerRoles);
        let localKey="";
        const top=getTopBar();
        if(!valid(top)){
            if(players)renderMuteRows([]);
            return;
        }
        let hideout=false;
        for(const node of [top,host]){
            for(let p=node;valid(p);p=p.GetParent()){
                if(p.BHasClass("connectedToHideout"))hideout=true;
            }
        }
        const stack=[top],practice=Object.create(null);
        while(stack.length){
            const row=stack.pop();
            if(!valid(row))continue;
            if(row.paneltype!=="CitadelHudTopBarPlayer" && !/^TopBarPlayer[0-9]+$/.test(row.id)){
                const ch=row.Children()||[];
                for(let i=0;i<ch.length;i++)stack.push(ch[i]);
                continue;
            }
            const area=row.FindChildTraverse("HeroImageArea")||row.FindChildTraverse("HeroContents")||row;
            if(!valid(area))continue;
            let tag=area.FindChildTraverse("EncoreModBadge");
            if(removeAll){
                if(valid(tag))tag.DeleteAsync(0);
                continue;
            }
            const badge=getRowHeroBadge(row);
            const id=valid(badge)?Number(badge.heroid):0;
            const isLocal=row.BHasClass("LocalPlayer");
            const name=rowPlayerName(row);
            const bot=row.BHasClass("Bot")||row.BHasClass("IsBot")||row.BHasClass("BotPlayer")||row.isbot===true;
            const skip=isPracticeBot({id,name,isLocal,isBot:bot},hideout,practice);
            let role="";
            if(Number.isInteger(id) && id>0){
                const nt=nameTag(name),key=id+":"+nt;
                if(!skip)role=nt ? peerRoles[key] : peerByHero[id];
                if(players && roomInfo && !row.BHasClass("Disconnected")){
                    if(isLocal)localKey=key;
                    if(!nt)roles[key]=peerByHero[id];
                    players.push({key,name,isBot:skip});
                }
            }
            const style=getTopBarBadgeStyle(role);
            if(!style){
                if(valid(tag))tag.visible=false;
                continue;
            }
            if(!valid(tag)){
                tag=$.CreatePanel("Panel",area,"EncoreModBadge");
                tag.hittest=tag.hittestchildren=false;
                tag.style.horizontalAlign="right";
                tag.style.verticalAlign="top";
                tag.style.marginTop="2px";
                tag.style.marginRight="2px";
                tag.style.zIndex="25";
                tag.style.height="17px";
                tag.style.borderRadius="4px";
                const lbl=$.CreatePanel("Label",tag,"EncoreModBadgeText");
                lbl.hittest=false;
                lbl.style.width="100%";
                lbl.style.height="100%";
                lbl.style.textAlign="center";
                lbl.style.horizontalAlign="center";
                lbl.style.verticalAlign="center";
                lbl.style.fontSize="11px";
                lbl.style.fontWeight="bold";
                lbl.style.marginTop="1px";
            }
            tag.visible=true;
            const lbl=tag.FindChildTraverse("EncoreModBadgeText");
            tag.style.width=style.width;
            tag.style.backgroundColor=style.bg;
            tag.style.border=style.border;
            if(valid(lbl)){lbl.text=style.text;lbl.style.color=style.color;}
        }
        if(players){
            // Filter by relay identity first, then use the persistent Hideout mute key.
            const peers=getEncoreMuteList(players.reverse(),roles,localKey);
            for(const peer of peers){
                const [id,nt]=peer.key.split(":");
                peer.id=Number(id);
                peer.key=muteKey(peer.id,nt);
            }
            renderMuteRows(peers);
        }
    }

    function emitBadge(){
        if(relayBadgeUpdater)relayBadgeUpdater(connState,peerCount,pingMs);
    }

    function status(text,state){
        if(state)connState=state;
        emitBadge();
        if(text===last)return;
        last=text;
        if(text)log("Relay "+text);
    }

    function hash128(str){
        let h1=0xdeadbeef,h2=0x41c6ce57,h3=0x9e3779b9,h4=0x85ebca6b;
        for(let i=0;i<str.length;i++){
            const ch=str.charCodeAt(i);
            h1=Math.imul(h1^ch,2654435761);
            h2=Math.imul(h2^ch,1597334677);
            h3=Math.imul(h3^ch,2246822519);
            h4=Math.imul(h4^ch,3266489917);
        }
        function mix(a,b){
            a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
            return ((a^(a>>>16))>>>0).toString(16).padStart(8,"0");
        }
        return mix(h1,h2)+mix(h2,h3)+mix(h3,h4)+mix(h4,h1);
    }


    // Cache the control, never the displayed name. Rows can change occupants.
    const nameLabels = new WeakMap();
    function rowPlayerName(row){
        const label = nameLabels.get(row);
        if(valid(label) && label.BHasClass("PlayerName")){
            const text = String(label.text||"").trim();
            if(text && !text.startsWith("{s:"))return text;
        }
        const container = row.FindChildTraverse("PlayerNameNWContainer");
        // Search the name section first, with a fallback for custom HUDs.
        const roots = valid(container) ? [container,row] : [row];
        for(const root of roots){
            const kids=[root];
            while(kids.length){
                const item=kids.pop();
                if(!valid(item))continue;
                if(item.BHasClass("PlayerName")){
                    const text=String(item.text||"").trim();
                    if(text && !text.startsWith("{s:")){
                        nameLabels.set(row,item);
                        return text;
                    }
                }
                const ch=item.Children()||[];
                for(let i=ch.length-1;i>=0;i--)kids.push(ch[i]);
            }
        }
        nameLabels.delete(row);
        return "";
    }

    // The relay already refreshes badges on peer, role and disconnect events.
    // Only rescan the top bar when the local roster changes or the mute UI is open.
    let badgeRows=[];
    function refreshRosterBadges(t){
        const rows=t ? t.rows : [];
        const changed=rows.length!==badgeRows.length || rows.some((r,i)=>{
            const old=badgeRows[i];
            return old.row!==r.row || old.id!==r.id || old.name!==r.name || old.isLocal!==r.isLocal;
        });
        if(changed || (valid(mutePanel) && mutePanel.visible))syncTopBarBadges(false);
        badgeRows=rows;
    }

    function scanRoom(){
        const top=getTopBar();
        if(!valid(top))return null;
        let hideout=false;
        for(const node of [top,host]){
            for(let p=node;valid(p);p=p.GetParent()){
                if(p.BHasClass("watching_broadcast")||p.BHasClass("replay_playback"))return null;
                if(p.BHasClass("connectedToHideout"))hideout=true;
            }
        }
        const stack=[top],practice=Object.create(null),humans=[];
        let mine=0,myTag="",localRow=null;
        while(stack.length){
            const row=stack.pop();
            if(!valid(row))return null;
            if(row.paneltype!=="CitadelHudTopBarPlayer" && !/^TopBarPlayer[0-9]+$/.test(row.id)){
                const ch=row.Children()||[];
                for(let i=0;i<ch.length;i++)stack.push(ch[i]);
                continue;
            }
            const badge=getRowHeroBadge(row);
            const id=valid(badge)?Number(badge.heroid):0;
            if(!Number.isInteger(id)||id<=0)return null;
            const isLocal=row.BHasClass("LocalPlayer");
            const name=rowPlayerName(row);
            const bot=row.BHasClass("Bot")||row.BHasClass("IsBot")||row.BHasClass("BotPlayer")||row.isbot===true;
            if(isPracticeBot({id,name,isLocal,isBot:bot},hideout,practice))continue;
            if(isLocal){
                if(mine)return null;
                mine=id;
                localRow=row;
                myTag=nameTag(name);
            }
            humans.push({id,name:name.toLowerCase(),row,isLocal});
        }
        if(!mine || humans.length<2)return null;
        if(!rosterIds.includes(mine))return null;
        const room=hash128(buildRoomKey(hideout,humans));
        const seen=new Set(),duplicates=new Set();
        for(const h of humans){
            if(seen.has(h.name))duplicates.add(nameTag(h.name));
            seen.add(h.name);
        }
        return {room,mine,myTag,hideout,duplicates,humans:humans.length,rows:humans,localRow};
    }

    function clearAllPeers(){
        for(const k of Object.keys(activeHeroes)){
            rosterPlayback.clear(Number(k));
            delete activeHeroes[k];
        }
    }

    function drop(){
        heard=false;
        clearAllPeers();
        clearPeerRoles();
        syncTopBarBadges(false);
        const old=panel;
        panel=roomInfo=null;
        peerCount=0;
        pingMs=-1;
        if(valid(old))old.DeleteAsync(0);
    }

    function fail(msg,delay){
        drop();
        retry=Date.now()+delay;
        status(msg,"error");
    }


    // Only address other Encore users already in this room. Never send the
    // team switches, the raw player list, or the identity of non-users.
    function recipients(current){
        if (!current || current.room !== roomInfo.room || current.mine !== roomInfo.mine ||
            current.myTag !== roomInfo.myTag) return "";
        const policy = rosterPlayback.policy;
        const seen = new Set(), duplicate = new Set(), targets = [];
        for (const h of current.rows) {
            if (h.isLocal || h.row.BHasClass("Disconnected")) continue;
            const tag = nameTag(h.name);
            if (!(tag ? peerRoles[h.id+":"+tag] : peerByHero[h.id])) continue;
            const key = h.id+"."+tag;
            if (seen.has(key)) { duplicate.add(key); continue; }
            seen.add(key);
            const enemy = rosterPlayback.isEnemyRow(h.row, current.localRow, null);
            // With an unknown team, only deliver channels enabled for BOTH teams.
            const visual = enemy === null ? policy.shareDanceTeam && policy.shareDanceEnemy
                : enemy ? policy.shareDanceEnemy : policy.shareDanceTeam;
            if (!visual) continue;
            const audio = enemy === null ? policy.shareMusicTeam && policy.shareMusicEnemy
                : enemy ? policy.shareMusicEnemy : policy.shareMusicTeam;
            targets.push([key, audio ? "b" : "d"]);
        }
        return targets.filter(t => !duplicate.has(t[0])).map(t => t.join(".")).sort().join(",");
    }

    function emit(remaining=0){
        if(!valid(panel)||!roomInfo)return;
        sentAt=Date.now();
        // @ cannot be mistaken for an audience mask by a pre-update bridge.
        panel.SetURL(relayUrl+"#"+[roomInfo.room,roomInfo.mine,command,dance,"@"+sentTo,
            roomInfo.myTag||"",remaining].join(":"));
    }

    function send(id, roster){
        try{
            if (!closed && id >= 0) wakeCheck();
            if(closed||!valid(panel)||!roomInfo)return;
            const duration = playOnceMs[id] || 0;
            const remaining = duration ? Math.min(duration, Math.max(0, Math.ceil(start+duration-Date.now()))) : 0;
            const to = id>=0 && (!duration || remaining>0) ? recipients(roster || scanRoom()) : "";
            const effective = to ? id : -1;
            if (dance===effective && sentTo===to) return;
            dance=effective;
            sentTo=to;
            ++command;
            emit(to ? remaining : 0);
        }catch(e){fail("Relay unavailable",8000);}
    }

    function syncPolicy(){
        send(playing);
    }

    function report(source,text){
        if(closed||source!==panel||!valid(panel)||typeof text!=="string"||text.length>240)return;
        const p=text.split(":");
        if(p[0]!=="ENR"||p.length<3)return;
        const state=p[2];
        live=Date.now();
        heard=true;
        if (state==="OK" || state==="PR" || state==="EV") wakeCheck();
        if(state==="OK"){
            peerCount=Math.max(0,Number(p[3])||0);
            ack=Number(p[4])||ack;
            if(p.length>=6){
                const ms=Number(p[5]);
                if(Number.isFinite(ms)&&ms>=0&&ms<=9999)pingMs=Math.round(ms);
            }
            status(peerCount>0
                ? "Connected ("+peerCount+")"+(pingMs>=0?" "+pingMs+"ms":"")
                : "Connected"+(pingMs>=0?" "+pingMs+"ms":""),"ok");
            return;
        }
        if(state==="PR"){
            clearPeerRoles();
            const roster=parsePeerRoster(p.slice(3).join(":"));
            Object.assign(peerByHero,roster.byHero);
            for(const key of Object.keys(roster.byTag)){
                if(/^[0-9]+:[0-9a-f]{8}$/.test(key))peerRoles[key]=roster.byTag[key];
            }
            syncTopBarBadges(false);
            syncPolicy();
            return;
        }
        if(state==="EV" && p.length>=8){
            const hid=Number(p[3]),seq=Number(p[4]),did=Number(p[5]),left=Number(p[6]),pm=Number(p[7]);
            if(!Number.isInteger(hid)||hid<=0||hid>255)return;
            if(roomInfo && hid===roomInfo.mine)return;
            if(!Number.isSafeInteger(seq)||did<-1||did>=names.length||left<0||left>30000)return;
            activeHeroes[hid]=true;
            rosterPlayback.receive(hid,seq,did,left,pm);
            return;
        }
        if(state==="LV" && p.length>=4){
            const hid=Number(p[3]);
            if(Number.isInteger(hid)&&hid>0){
                const tag=p[4], prefix=hid+":";
                if(tag)delete peerRoles[prefix+tag];
                else delete peerByHero[hid];
                if(!peerByHero[hid] && !Object.keys(peerRoles).some(k=>k.startsWith(prefix))){
                    rosterPlayback.clear(hid);
                    delete activeHeroes[hid];
                }
                syncTopBarBadges(false);
            }
            return;
        }
        if(state==="WAIT"){pingMs=-1;status("Connecting","connecting");return;}
        if(state==="LOST"){sentTo="";dance=-1;clearAllPeers();clearPeerRoles();syncTopBarBadges(false);peerCount=0;pingMs=-1;status("Reconnecting","error");return;}
    }

    let muteRoom = null;
    function openRoom(t){
        if(muteRoom!==t.room)playerMutes=Object.create(null);
        muteRoom=t.room;
        roomInfo={room:t.room,mine:t.mine,myTag:t.myTag,hideout:t.hideout,duplicates:t.duplicates};
        panel=$.CreatePanel("CitadelHTMLPanel",root,"EncorePair");
        panel.hittest=panel.hittestchildren=false;
        panel.style.width=panel.style.height="2px";
        panel.style.opacity="0.01";
        panel.style.position="0px 0px 0px";
        $.RegisterEventHandler("HTMLTitle",panel,report);
        heard=false;
        live=Date.now();
        ack=0;
        peerCount=0;
        pingMs=-1;
        sentTo="";
        dance=-1;
        command=1;
        try { if (typeof PlayLocalHeroSound === "function") { const ch = PlayLocalHeroSound("Encore.CaptureLocal"); $.Schedule(0.18, () => { try { if (ch != null && typeof StopLocalHeroSound === "function") StopLocalHeroSound(ch); } catch (_) {} }); } } catch (_) {}
        log("Relay join room="+t.room.slice(0,10)+" mode="+(t.hideout?"hideout":"match")+" humans="+t.humans+" hero="+t.mine);
        status("Connecting","connecting");
        emit();
    }

    function close(){
        closed=true;
        drop();
        syncTopBarBadges(true);
        playerMutes=Object.create(null);
        rosterPlayback.close();
    }

    function check(){
        if(closed)return;
        if(!current()){close();return;}
        let fast = playing >= 0;
        try{
            const t=scanRoom(),now=Date.now();
            if(t && t.hideout) fast=true; // scanRoom requires at least one other human.
            if(!t){
                if(panel)drop();
                status("","standby");
            }else if(!panel){
                if(now>=retry)openRoom(t);
            }else if(!valid(panel)){
                drop();
                retry=now+350;
            }else if(roomInfo.room!==t.room || roomInfo.mine!==t.mine || roomInfo.myTag!==t.myTag){
                // Old HTMLTitle callbacks must fail the source identity check.
                drop();
                openRoom(t);
            }else if(now-live>35000){
                fail(heard?"Relay timed out":"Relay unreachable",6000);
            }else if(playing>=0){
                send(playing,t);
            }
            refreshRosterBadges(t);
            if(heard && valid(panel) && now>=retry && connState!=="error" && connState!=="connecting") fast=true;
            // Standby with no room still needs to discover arriving players.
            if(!fast && !t && now>=retry) {
                outageDelay=0.5;
                scheduleCheck(0.5);
                return;
            }
        }catch(e){fail("Relay unavailable",8000);}
        if(fast) {
            outageDelay=0.5;
            scheduleCheck(0.25);
        }else{
            scheduleCheck(outageDelay);
            outageDelay=Math.min(4, outageDelay*2);
        }
    }
    scheduleCheck(.25);
    return {send,close,syncPolicy,refreshBadge:emitBadge,playerMute,refreshMutes:()=>syncTopBarBadges(false)};
})();

        let playing = -1, playbackId = 0, allowMove = false, lastToggle = -Infinity;
        let pendingSwitch = false;
        let music = null, musicLevel = 50, changeId = 0;
        function silence() {
            changeId++;
            if (music===null) return;
            try { StopUISoundEvent(music); } catch (e) { log("Music stop: "+e); }
            music = null;
        }
        function soundtrack() {
            silence();
            if (playing<0) return;
            if (recorded && recorded.indexOf(playing)<0) return;
            rosterPlayback.applyLocalVolume(musicLevel);
            if (!musicLevel) return;
            const event = "Encore.LocalMusic.D"+playing;
            try {
                music = PlayUISoundEvent(event);
                log("Music event "+event+" handle "+music);
            } catch (e) { log("Music unavailable: "+e); }
        }
        const CLOSE = -2, MOVE = -3, STOP = -4, BIND = -7, STOP_ALL = -13;
        let stopAllArmed = false, stopAllConfirmDown = false;
        let paintStopAll = null, stopAllLabel = "Force stop all";
        function disarmStopAll() {
            if (!stopAllArmed && !stopAllConfirmDown) return;
            stopAllArmed = false;
            stopAllConfirmDown = false;
            stopAllLabel = "Force stop all";
            if (paintStopAll) paintStopAll(false);
        }
        const BIND_RANDOM = -10, BIND_REPLAY = -11, BIND_STOP = -12;
        const bindActions = {[BIND]:"menu", [BIND_RANDOM]:"random", [BIND_REPLAY]:"replay", [BIND_STOP]:"stop"};
const RANDOM = -8
const REPLAY = -9
const HIDE_WEAPONS = -14
let lastEmote = -1
let hideWeapons = false;
        let start = 0, mouseDown = -1, preview = -1;
        let ownsCursor = false, releaseId = 0, finishing = false;
        let controller = null, sceneHost = null, sceneReady = false;
        let lastDanceKey = null;
        let selectedTarget=null, checkTargetAt=0;
        // BEGIN SCENE ADAPTER
        const lobby = false;
        function sceneVisibility() {}
        function sceneControls() {}
        function prepareController() {
            // Bind the scene at gameplay time. Apply the camera and game-map
            // flag in the same layout pass, before the panel becomes visible.
            sceneHost = make("Panel",root,"EncoreSceneHost");
            box(sceneHost,32,32,0,0);
            sceneHost.style.horizontalAlign = sceneHost.style.verticalAlign = "center";
            sceneHost.style.opacity = "0.05";
            controller = box(make("CitadelScenePanel",sceneHost,"EncoreController",{
                camera:"default_camera", use_game_map:"true"
            }),32,32,0,0);
            controller.hittest = controller.hittestchildren = false;
            const target = controller;
            $.RegisterEventHandler("GameScenePanelSceneLoaded",target,()=>{
                if (target === controller) {
                    sceneReady = true;
                    sceneHost.style.opacity = "0";
                    log("Game map scene "+sceneNumber+" loaded");
                }
            });
            $.RegisterEventHandler("GameScenePanelSceneUnloaded",target,()=>{
                if (target === controller && sceneReady) resetScene();
            });
        }
        // EntityNames uses hero data keys, not display names or rig filenames.
        const heroNames={"1": "hero_inferno", "2": "hero_gigawatt", "3": "hero_hornet", "4": "hero_ghost", "6": "hero_atlas", "7": "hero_wraith", "8": "hero_forge", "10": "hero_chrono", "11": "hero_dynamo", "12": "hero_kelvin", "13": "hero_haze", "14": "hero_astro", "15": "hero_bebop", "16": "hero_nano", "17": "hero_orion", "18": "hero_krill", "19": "hero_shiv", "20": "hero_tengu", "25": "hero_warden", "27": "hero_yamato", "31": "hero_lash", "35": "hero_viscous", "50": "hero_synth", "52": "hero_mirage", "58": "hero_viper", "60": "hero_magician", "63": "hero_vampirebat", "64": "hero_drifter", "65": "hero_priest", "66": "hero_frank", "67": "hero_bookworm", "69": "hero_doorman", "72": "hero_punkgoat", "76": "hero_necro", "77": "hero_fencer", "78": "hero_deadpack", "79": "hero_familiar", "80": "hero_werewolf", "81": "hero_unicorn", "84": "hero_ratking", "85": "hero_chessmaster", "86": "hero_artist", "87": "hero_nurse", "88": "hero_baba"};
        const firstSlotTarget=null;
        if (!firstSlotTarget) log("Hero-name targeting active for all slots");
        let targetCache = null;
        function stillUnique(cached) {
            // Recheck the existing badges without traversing the TopBar. A peer can
            // switch to our hero mid-burst, making a named write ambiguous.
            for (let i=0; i<cached.peers.length; i++) {
                const badge=cached.peers[i];
                if (!valid(badge)) return false;
                const id=Number(badge.heroid);
                if (!(id>0) || id===cached.hero) return false;
            }
            return true;
        }
        function directTarget(trace, failure) {
            try {
                const cached = targetCache;
                targetCache = null;
                for (let p=host;valid(p);p=p.GetParent()) {
                    if (p.BHasClass("watching_broadcast") || p.BHasClass("replay_playback")) return "";
                }
                const now = Date.now();
                if (!trace && !failure && cached && now >= cached.at && now - cached.at < 120 &&
                    valid(cached.top) && valid(cached.row) && valid(cached.badge) &&
                    cached.row.id === cached.slot && cached.row.BHasClass("LocalPlayer") &&
                    !cached.row.BHasClass("Dead") && !cached.row.BHasClass("Disconnected") &&
                    Number(cached.badge.heroid) === cached.hero && stillUnique(cached)) {
                    targetCache = cached;
                    return cached.target;
                }
                const top=hud.FindChildTraverse("TopBar");
                if (!valid(top)) return "";
                // Walk the actual roster, including hidden Hideout panels. Skip
                // children of player rows so extra badges are never candidates.
                const stack=[top], heroes={};
                const peers=[];
                let local=null, unknown=0;
                while (stack.length) {
                    const p=stack.pop();
                    if (!valid(p)) continue;
                    if (p.paneltype==="CitadelHudTopBarPlayer" || /^TopBarPlayer[0-9]+$/.test(p.id)) {
                        const badge=p.FindChildTraverse("HeroBadge");
                        const id=valid(badge) ? Number(badge.heroid) : 0;
                        if (id>0) heroes[id]=(heroes[id]||0)+1;
                        else unknown++;
                        if (p.BHasClass("LocalPlayer")) {
                            if (local || p.BHasClass("Disconnected") || p.BHasClass("Dead")) return "";
                            local={slot:p.id,hero:id,row:p,badge:badge};
                        } else peers.push(badge);
                        continue;
                    }
                    const children=p.Children()||[];
                    for (let i=0;i<children.length;i++) stack.push(children[i]);
                }
                if (!local) return "";
                if (failure) failure.duplicate = heroes[local.hero] > 1;
                // The packaged HUD uses hero names for all local slots.
                // A named lookup would be ambiguous with two matching heroes.
                const target=firstSlotTarget && local.slot==="TopBarPlayer0" ? firstSlotTarget :
                    (!unknown && heroes[local.hero]===1 && heroNames[local.hero]) || "";
                if (trace) log("Local "+local.slot+" hero "+local.hero+" target "+
                    (target || "unresolved")+" matching "+(heroes[local.hero]||0)+" unknown "+unknown);
                if (!target) return "";
                local.target = {name:target,key:local.slot+"/"+local.hero+"/"+target};
                local.at = now;
                local.top = top;
                local.peers = peers;
                targetCache = local;
                return local.target;
            } catch (e) { log("Local slot unavailable: "+e); }
            return "";
        }
        // false means the local target is unsafe. null means a rejected scene write.
        function writeChoice(value) {
            try {
                if (!valid(controller) || !sceneReady || !selectedTarget) { targetCache=null; return false; }
                const currentTarget=directTarget(false);
                if (!currentTarget || currentTarget.key!==selectedTarget.key) { targetCache=null; return false; }
                const local=currentTarget.name;
                if (controller.SetAG2ControlParameterSymbol(local,"emote","footlights_"+value)===false) {
                    targetCache=null;
                    return null;
                }
                return true;
            } catch (e) {
                targetCache=null;
                log("Animation selection unavailable: "+e);
                return null;
            }
        }
        // END SCENE ADAPTER
        let sceneNumber=0;
        function releaseController(keepTarget=false) {
            targetCache=null;
            if (lobby) return;
            // Invalidate callbacks before Panorama starts tearing down the scene.
            const stale = sceneHost, oldPanel = controller, id = sceneNumber;
            sceneHost = controller = null;
            if (!keepTarget) selectedTarget = null;
            sceneReady = false;
            if (valid(stale)) {
                stale.visible = false;
                stale.DeleteAsync(0);
                log("Scene "+id+" deletion requested");
                $.Schedule(.15,()=>{
                    if (!valid(stale) && !valid(oldPanel)) log("Scene "+id+" removed");
                    else $.Schedule(.85,()=>log("Scene "+id+
                        (valid(stale)||valid(oldPanel)?" still valid after 1 second":" removed")));
                });
            }
        }
        function ensureController() {
            if (valid(controller)) return true;
            releaseController(true);
            try {
                log("Creating scene "+(++sceneNumber));
                prepareController();
                return true;
            } catch (e) {
                releaseController(true);
                log("Scene setup: "+e);
                status("Animation control unavailable",true);
                return false;
            }
        }
        function resetScene() {
            silence();
            lastFormState = "";
            pendingSwitch=false;
            lastDanceKey = null;
            releaseController();
            sceneReady = false;
            selectedTarget=null;
            playing = -1;
            pair.send(-1);
            playbackId++;
            hide();
        }
        function status(message,error) {
            hint.text = message;
            hint.style.color = error ? "#ffc096" : "#bde6ff";
            readyUntil = Date.now() + (error ? 4000 : 1250);
            hint.visible = true;
        }
        function consume() { return true; }
        for (const event of ["onmousedown","onmouseup","onactivate","oncontextmenu"])
            capture.SetPanelEvent(event,consume);
        function command(text) { $.DispatchEvent("CitadelConCommand",text); }
        function cursor(on) {
            if (ownsCursor === on) return;
            command(on ? "hud_free_cursor 1" : "hud_free_cursor 0");
            ownsCursor = on;
        }
        function hide() {
            disarmStopAll();
            closePicker();
            volumeDrag = false;
            remoteVolDrag = false;
            setExtraOpen(false);
            releaseId++;
            finishing = false;
            capture.visible = false;
            try { capture.SetAcceptsFocus(false); } catch (_) {}
            root.hittestchildren = false;
            wheel.visible = false;
            mouseDown = preview = -1;
            cursor(false);
            sceneVisibility();
        }
        // Observe the player's existing movement actions. Keep the bindings
        // laid out when the wheel closes. They can only end a current dance.
        const movement = [];
        try {
            const watch = box(make("Panel",root,"EncoreMovement"),8,2,0,0);
            watch.style.opacity = "0.01";
            for (const action of ["MoveForward","MoveBackwards","MoveLeft","MoveRight"]) {
                const b = make("CitadelBinding",watch,"",{action:action,glyphstyle:"light",solid:"false"});
                movement.push(box(b,2,2,2*movement.length,0));
            }
        } catch (e) { log("Movement indicator unavailable: "+e); }
        function moving() {
            return movement.some(b => valid(b) && (b.BHasClass("IsPressed") ||
                (b.BHasClass("DownActivated") && !b.BHasClass("HasUpAction"))));
        }
        function stop(force) {
            targetCache=null;
            silence();
            lastFormState = "";
            const active = playing >= 0 || pendingSwitch;
            pendingSwitch=false;
            const ticket = ++playbackId;
            playing = -1;
            pair.send(-1);
            if (force && !active && !lobby && !selectedTarget) {
                // A previous stop can be silently dropped. Only reopen the
                // scene to recover a dance we sent to this same local hero.
                const local = directTarget(false);
                if (!local || local.key !== lastDanceKey) { releaseController(); return; }
                if (!ensureController()) return;
                selectedTarget = local;
            }
            const target = selectedTarget;
            if (active && target && !valid(controller)) ensureController();
            sceneVisibility();
            const deadline=Date.now()+4000;
            function cancelled() {
                return ticket!==playbackId || !current() || selectedTarget!==target;
            }
            function complete(sent) {
                releaseController();
                if (!sent && force) {
                    status("Could not stop dance. Try Force stop again.",true);
                    log("Force stop unavailable for local hero");
                }
            }
            function pulseWhenReady() {
                if (cancelled()) return;
                if (force && !sceneReady) {
                    if (valid(controller) && Date.now()<deadline) $.Schedule(.025,pulseWhenReady);
                    else complete(false);
                    return;
                }
                let sent=writeChoice("stop");
                const delays=force ? [.055,.14,.24,.35,.48,.64,.85,1.05,1.25] : [.055,.14,.24,.35,.48];
                for (const delay of delays) $.Schedule(delay,()=>{
                    if (cancelled()) return;
                    // writeChoice revalidates the original hero and slot on every pulse.
                    if (writeChoice("stop")) sent=true;
                    if (delay===delays[delays.length-1]) complete(sent);
                });
            }
            if (force || (active && target)) pulseWhenReady();
            else releaseController();
            if (wheel.visible) showPreview(-1);
        }
        function danceSymbol(idx) {
            return (hideWeapons ? (allowMove ? "wmove" : "wdance") : (allowMove ? "move" : "dance")) + idx;
        }
        function updateWeaponMode(forceShow) {
            const ticket=++playbackId, target=selectedTarget;
            if (!target || !ensureController()) {
                if (forceShow) releaseController();
                else stop();
                return;
            }
            const deadline=Date.now()+1500;
            const sym = (forceShow || !hideWeapons) ? "wshow" : (allowMove ? "whide_m" : "whide");
            function apply() {
                if (ticket!==playbackId || !current() || target!==selectedTarget) return;
                if (!sceneReady && Date.now()<deadline) { $.Schedule(.025,apply); return; }
                // One control write is enough for the additive weapon layer.
                // Repeating the same symbol re-enters the looping state and
                // resets the dance clock on every toggle.
                const sent=writeChoice(sym);
                if (sent===false) {
                    if (forceShow) releaseController();
                    else stop();
                    return;
                }
                if (ticket===playbackId) releaseController(playing>=0);
            }
            apply();
        }
        function updateMovementMode() {
            const ticket=++playbackId, target=selectedTarget;
            if (!target || !ensureController()) { stop(); return; }
            const deadline=Date.now()+1500;
            function apply() {
                if (ticket!==playbackId || !current() || target!==selectedTarget) return;
                if (!sceneReady && Date.now()<deadline) { $.Schedule(.025,apply); return; }
                if (!writeChoice(hideWeapons ? danceSymbol(playing) : (allowMove ? "unlock" : "lock"))) { stop(); return; }
                $.Schedule(.08,()=>{
                    if (ticket===playbackId && playing>=0) releaseController(true);
                });
            }
            apply();
        }
function wheelHint( index , switching , blocked) {
 if (blocked) {
 return "Unavailable" 
}
let prefix = "";
if (switching)
   prefix = "Switch / " 
  let duration = playOnceMs[index]
  if (duration) {
  let seconds = duration / 1000
  return prefix + "Once " + seconds.toFixed(1) + "s"
  }
 return prefix + "Loops"
 }
        function showPreview(i) {
            if (i >= 0 && slot(i) >= names.length) i = -1;
            preview = i;
            highlight.visible = i >= 0;
            if (i >= 0) highlight.style.transform = "rotateZ(" + (i*45) + "deg)";
            title.text = i < 0 ? (playing < 0 ? "Pick a dance" : names[playing]) : names[slot(i)];
            title.style.fontSize = title.text.length > 17 ? "16px" : title.text.length > 14 ? "18px" : "24px";
            if (i < 0) {
                caption.text = playing < 0 ? "Click a pose   /   "+menuKey+" exit" : "Pick another to switch";
            } else {
caption.text = wheelHint (slot(i), playing >= 0 , unavailable(slot(i)) )
            }
        }
        function show() {
            ensureWedges();
            disarmStopAll();
            releaseId++;
            try {
                log("Wheel open / local HUD");
                if (lobby) prepareController();
            } catch (e) { log("Scene setup: "+e); }
            cancel.style.backgroundColor = "#00000000";
            hint.visible = false;
            showPreview(-1);
            capture.visible = true;
            root.hittestchildren = true;
            wheel.hittestchildren = true;
            wheel.visible = true;
            sceneVisibility();
            cursor(true);
            function focusWheel() {
                if (!current() || !wheel.visible || finishing || modal()) return;
                try { capture.SetAcceptsFocus(true); } catch (_) {}
                try { capture.SetFocus(); } catch (_) {}
            }
            focusWheel();
            if (!volumeBuilt) {
                volumeBuilt = true;
                try { buildVolume(); } catch (e) { log("Music panel unavailable: "+e); }
            }
            // The first layout pass can happen after the free-cursor command.
            $.Schedule(.016,focusWheel);
            sound("UI.Settings.Hover");
        }
        function modal() {
            if (root.BHasClass("gShopOpen") || root.BHasClass("gScoreboardOpen") ||
                root.BHasClass("gItemDraftOpen")) return true;
            for (let p = hud.FindChildTraverse("EscapeMenu"); valid(p); p = p.GetParent())
                if (p.BHasClass("ShowEscapeMenu")) return true;
            const chat = hud.FindChildTraverse("ChatInput");
            return valid(chat) && typeof chat.BHasKeyFocus === "function" && chat.BHasKeyFocus();
        }

function replayEmote ()  {
if (lastEmote === -1) {
return
}
choose(lastEmote)
}
//random emote button bad code prob, redo later

        function randomEmote () {
    let choice = Math.floor (Math.random() * names.length )

  let attempts = 0

 while (choice === playing || unavailable(choice)) {
attempts++
if (attempts > 50){


    return -1
}
    choice = Math.floor (Math.random() * names.length )

 }
    return choice
}
        function choose(i, shortcut = false) {
            if (!wheel.visible && !shortcut || modal()) return;
            if (unavailable(i)) { showPreview(i%8); return; }
            hide();
            const failure={};
            const target=lobby ? null : directTarget(true,failure);
            if (!lobby && !target) {
                status(failure.duplicate ? "Two of the same hero spawned — please switch hero" : "Unable to dance right now",true);
                log("Missing or ambiguous local hero, skipping dance");
                return;
            }
            if (!lobby && !allowMove && moving()) {
                if (playing >= 0) stop();
                return;
            }
            if (!lobby && !ensureController()) return;
            if (!sceneReady) {
                if (lobby) status("Waiting for game scene",true);
                const loading = controller;
                const generation = ++playbackId;
                const ticket = releaseId;
                const deadline = Date.now()+(lobby ? 5000 : 1500);
                function waitForScene() {
                    if (generation !== playbackId || loading !== controller) return;
                    if (!current() || ticket !== releaseId || wheel.visible || modal() ||
                        (!lobby && !allowMove && moving())) {
                        releaseController(playing>=0);
                        return;
                    }
                    if (sceneReady) { requestDance(i,target); return; }
                    if (Date.now() >= deadline) {
                        releaseController(playing>=0);
                        status("Scene load unconfirmed",true);
                        return;
                    }
                    $.Schedule(.05,waitForScene);
                }
                $.Schedule(.05,waitForScene);
                return;
            }
            requestDance(i,target);
        }
        function playShortcut(action) {
    if (modal()) return;

    if (action === "random") {
        let choice = randomEmote();

        if (choice >= 0) {
            choose(choice, true);
        }
    }
    else if (action === "replay" && lastEmote >= 0){
        choose(lastEmote, true)

    }
}
        function requestDance(i,target) {
            targetCache=null;
            const switching = !lobby && (playing>=0 || pendingSwitch) && selectedTarget && selectedTarget.key===target.key;
            const direct = false;
            pendingSwitch=!!switching;
            if (switching) log("Switch "+(names[playing]||"pending")+" -> "+names[i]+" on scene "+sceneNumber);
            const ticket = ++playbackId;
            if (!lobby) selectedTarget=target;
            silence();
            playing = -1;
            pair.send(-1);

            function ready() {
                if (ticket!==playbackId || !current()) return false;
                if ((!allowMove && moving()) || (!lobby && root.BHasClass("gShopOpen"))) {
                    stop();
                    return false;
                }
                return true;
            }
            function begin() {
                if (!ready()) return;
                // Queue just one future write. A busy frame must not drain a
                // whole burst, or replace its last selector with hold immediately.
                const began=Date.now();
                let previous=began, elapsed=0, fastUntil=256, attempts=0, rejected=0;
                function finish() {
                    if (!ready()) return;
                    if (playing!==i) {
                        stop();
                        status("Animation control unavailable",true);
                        return;
                    }
                    if (writeChoice("hold")===false) { stop(); return; }
                    // The hero graph owns the loop. Retain the identity for
                    // cancellation, but do not render a map during playback.
                    log("Releasing scene "+sceneNumber+" during "+names[i]);
                    releaseController(true);
                }
                function send() {
                    if (!ready()) return;
                    const now=Date.now(), gap=now-previous;
                    previous=now;
                    if (now-began>2200) {
                        log("Selector expired for "+names[i]+" after "+attempts+" writes");
                        finish();
                        return;
                    }
                    if (gap>=100) {
                        log("Selector gap "+gap+"ms on "+names[i]+" after "+attempts+" writes");
                        fastUntil=elapsed+160;
                    } else elapsed+=Math.max(0,gap);
                    const sent=writeChoice(danceSymbol(i));
                    if (sent===false) {
                        stop();
                        status("Animation control unavailable",true);
                        return;
                    }
                    attempts++;
                    if (!sent) rejected++;
                    if (sent && playing!==i) {
                        if (!lobby) lastDanceKey=target.key;
                        pendingSwitch=false;
                        start=Date.now();
                        playing=i;
                        pair.send(i);
                        lastFormState = werewolfFormState();
                        checkFormAt = Date.now() + 120;
lastEmote = i
                        if (direct) {
                            // Match the graph's 65 ms entry blend. A newer
                            // selection, stop, or volume change owns its own audio.
                            const song=changeId;
                            $.Schedule(.065,()=>{
                                if (song!==changeId || !ready() || playing!==i) return;
                                soundtrack();
                                log("Switch audio "+names[i]+" after "+(Date.now()-start)+"ms");
                            });
                        } else soundtrack();
                        sceneVisibility();
                        log("Requested "+names[i]+" on scene "+sceneNumber+" after "+(start-began)+"ms");
                        if (wheel.visible) showPreview(preview);
                    }
                    if (elapsed>=1240 || attempts>=55) {
                        log("Selector "+names[i]+" writes="+attempts+" rejected="+rejected+" span="+(now-began)+"ms");
                        $.Schedule(.085,finish);
                        return;
                    }
                    // Repeating the current selection does not reset its clock.
                    $.Schedule(elapsed<fastUntil ? .016 : elapsed<640 ? .032 : .060,send);
                }
                send();
            }
            // Wait for the previous motion to exit before sending the new selection.
            if (!switching || direct) { begin(); return; }
            // Let the old graph finish its 50 ms exit before requesting the
            // next clip. Never leave a delayed stop behind the new selector.
            let pulses=0, accepted=0;
            function exitMotion(){
                if (!ready()) return;
                const sent=writeChoice("stop");
                if (sent===false) { stop(); return; }
                if (sent) accepted++;
                if (++pulses<4 || (accepted<2 && pulses<8)) {
                    $.Schedule(.045,exitMotion);
                    return;
                }
                log("Local exit on scene "+sceneNumber+" accepted="+accepted+"/"+pulses);
                if (!accepted) { stop(); return; }
                // Retire the old scene after its stop pulse, then start with a
                // new map binding. Do not equate a sent selector with a pose.
                const oldScene=controller, oldHost=sceneHost;
                const earliest=Date.now()+85, deadline=Date.now()+1500;
                releaseController(true);
                function reconnect() {
                    if (!ready()) return;
                    const now=Date.now();
                    if (now>=deadline) {
                        log("Switch timed out: old panel valid="+valid(oldScene)+" new scene ready="+sceneReady);
                        stop();
                        status("Switch timed out. Try again.",true);
                        return;
                    }
                    if (!valid(oldHost) && !valid(oldScene)) {
                        if (!ensureController()) { stop(); return; }
                        selectedTarget=target;
                        if (sceneReady && now>=earliest) { begin(); return; }
                    }
                    $.Schedule(.015,reconnect);
                }
                $.Schedule(.025,reconnect);
            }
            exitMotion();
        }
        // Native HUD mouse events use the same local coordinates at every UI scale.
        // Horizontal runs approximate each annular sector, leaving the center inert.
        function hit(x,y) {
            const r2 = x*x+y*y;
            if (r2 < 118*118 || r2 > 268*268) return -1;
            return Math.round(Math.atan2(x,-y)*4/Math.PI+8)%8;
        }
        function bindClick(p,i) {
            function finish() {
                if (finishing || !wheel.visible || modal() || (i>=0 && slot(i)>=names.length)) return true;
                const canConfirmStopAll = i === STOP_ALL && stopAllArmed && stopAllConfirmDown;
                finishing = true;
                mouseDown = -1;
                const id = ++releaseId;
                // Keep Mouse1 in Panorama through the release and activation
                // events. Returning the cursor inside onmouseup can leak a shot.
                $.Schedule(.045,()=>{
                    if (releaseId !== id || !current() || !wheel.visible) return;
                    finishing = false;
                    if (i !== STOP_ALL) disarmStopAll();
                    if (picking && bindActions[i]!==editingBind) closePicker();
                    if (modal() || i === CLOSE) hide();
                    else if (i === PREV || i === NEXT) changePage(i === NEXT ? 1 : -1);
                    else if (i === STOP) { hide(); stop(true); }
                    else if (i === STOP_ALL) {
                        const next = nextStopAllState(stopAllArmed, canConfirmStopAll);
                        stopAllArmed = next.armed;
                        stopAllLabel = next.label;
                        stopAllConfirmDown = false;
                        if (paintStopAll) paintStopAll(false);
                        if (next.shouldStop) {
                            hide();
                            stop(true);
                            rosterPlayback.forceStopAll();
                        }
                    }
else if (i === REPLAY) {
    replayEmote()
    }
else if (i === RANDOM) {
let choice = randomEmote()
if (choice >= 0) {
    choose(choice)
}
}
                    else if (bindActions[i]) editKey(bindActions[i]);
                    else if (i === MOVE) {
                        moveEdited=true;
                        saveSoon();
                        allowMove = !allowMove;
                        paintButtons();
                        if (playing >= 0) {
                            if (!allowMove && moving()) stop();
                            else if (!lobby) updateMovementMode();
                        }
                    }
                    else if (i === HIDE_WEAPONS) {
                        hideWeaponsEdited=true;
                        hideWeapons = !hideWeapons;
                        saveSoon();
                        paintButtons();
                        if (playing >= 0 && !lobby) updateWeaponMode(false);
                    } else if (slot(i)<names.length) choose(slot(i));
                });
                return true;
            }
            p.SetPanelEvent("onmousedown",()=>{
                if (wheel.visible && !finishing) {
                    mouseDown = i;
                    if (i === STOP_ALL) stopAllConfirmDown = stopAllArmed;
                }
                return true;
            });
            p.SetPanelEvent("onmouseup",()=>{
                const down = mouseDown;
                mouseDown = -1;
                if (down === i) finish();
                return true;
            });
            p.SetPanelEvent("onactivate",finish);
            p.SetPanelEvent("oncontextmenu",consume);
        }
        function target(i,x,y,width,height) {
            const p = box(make("Panel",wheel,""),width,height,x,y);
            p.hittest = slot(i)<names.length;
            wedges.push({panel:p,i:i});
            p.style.backgroundColor = "#ffffff01";
            p.SetPanelEvent("onmouseover",()=>{ if (wheel.visible) showPreview(i); });
            p.SetPanelEvent("onmouseout",()=>{ if (wheel.visible && preview === i) showPreview(-1); });
            bindClick(p,i);
        }
        function ensureWedges() {
            if (wedges.length) return;
            for (let y=0;y<540;y+=12) {
                let from=0, slot=-1;
                for (let x=0;x<=540;x+=4) {
                    const i=hit(x+2-270,y+6-270);
                    if (i !== slot) {
                        if (slot>=0) target(slot,from,y,x-from,12);
                        slot=i; from=x;
                    }
                }
            }
        }
        function pageArrow(id,action,x,glyph) {
            const p = box(make("Panel",wheel,id),38,36,x,204);
            p.hittest = true;
            p.style.borderRadius = "8px";
            const arrow = label(p,id+"Label",glyph,0,0,38,36,26,"#e7f7ff");
            function paint(hover) {
                p.style.backgroundColor = hover ? "#147dd6" : "#244262";
                arrow.style.color = hover ? "#ffffff" : "#bde6ff";
            }
            paint(false);
            p.SetPanelEvent("onmouseover",()=>paint(true));
            p.SetPanelEvent("onmouseout",()=>paint(false));
            bindClick(p,action);
        }
        if (pageCount > 1) {
            pageArrow("EncorePrev",PREV,186,"\u2039");
            pageArrow("EncoreNext",NEXT,316,"\u203a");
        }
        // The middle offers a mouse-only exit if the shortcut isn't passed through by a menu.
        label(wheel,"","Close",210,321,120,26,15,"#a4c9f0");
        const cancel = box(make("Panel",wheel,"EncoreCancel"),110,31,215,315);
        cancel.hittest = true;
        cancel.SetPanelEvent("onmouseover",()=>{
            if (wheel.visible) { showPreview(-1); cancel.style.backgroundColor = "#92c2ff25"; }
        });
        cancel.SetPanelEvent("onmouseout",()=>{ cancel.style.backgroundColor = "#00000000"; });
        bindClick(cancel,CLOSE);

        // Align to the screen centre independently of the wheel's bounds so
        // the extra controls never push the ring or its hit targets sideways.
        const actions = make("Panel",capture,"EncoreActions");
        actions.style.horizontalAlign = actions.style.verticalAlign = "center";
        actions.style.width = "1040px";
        actions.style.height = "594px";
        actions.hittestchildren = true;
        // Gameplay owns the keyboard. Set up M only for an empty profile.
        // Never turn a stored key name into a console command on load.
        const quickKeys = ["M","H","I","K","L","O","U",".",",","/",";","'","[","]","\\","-","=","F6","F8","F9","F11","INS","DEL","HOME","END","PGUP","PGDN"];
        const menuKeys = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("").concat(
            [".",",","/",";","'","[","]","\\","-","=",
             "INS","DEL","HOME","END","PGUP","PGDN","UPARROW","DOWNARROW","LEFTARROW","RIGHTARROW",
             "SPACE","TAB","ENTER","BACKSPACE","CAPSLOCK","SCROLLLOCK","NUMLOCK"]);
        for (let i=1;i<=12;i++) menuKeys.push("F"+i);
        function keyCode(key) {
            const names={INS:"insert",DEL:"delete",PGUP:"pageup",PGDN:"pagedown",
                UPARROW:"up",DOWNARROW:"down",LEFTARROW:"left",RIGHTARROW:"right",
                ".":"period",",":"comma","/":"slash",";":"semicolon","'":"apostrophe",
                "[":"lbracket","]":"rbracket","\\":"backslash","-":"minus","=":"equal"};
            return "key_"+(names[key] || key.toLowerCase());
        }
        let menuKey = "M", picking = false, candidate = "", picker = null;
        let randomKey = ""
        let replayKey = ""
        let stopKey = "";
        let editingBind = "menu"
        let prefsReady = false, offline = false, prefsPanel = null, pending = null;
        let revision = 0, volumeEdited = false, remoteVolumeEdited = false, moveEdited = false, hideWeaponsEdited = false, refreshVolume = null, refreshRemoteVolume = null;
        const keyHandlers = hud.__encoreKeyHandlers || (hud.__encoreKeyHandlers = Object.create(null));
        for (const key of Object.keys(keyHandlers)) keyHandlers[key] = null;
        let ignoreShortcutUntil = 0;
        const lastShortcutAt = { random: 0, replay: 0, stop: 0 };
        function triggerShortcut(action, source) {
            if (!current() || picking || modal()) return;
            const now = Date.now();
            if (now < ignoreShortcutUntil) return;
            if (now - (lastShortcutAt[action] || 0) < 220) return;
            lastShortcutAt[action] = now;
            disarmStopAll();
            log("Shortcut " + action + " (" + source + ")");
            if (action === "random" || action === "replay") playShortcut(action);
            else if (action === "stop") stop(true);
        }
        function handleEmoteKey(key) {
            if (key === randomKey) triggerShortcut("random", "ui");
            else if (key === replayKey) triggerShortcut("replay", "ui");
            else if (key === stopKey) triggerShortcut("stop", "ui");
        }
        function listenForEmoteKeys() {
            if (randomKey) {
                listenForKey(randomKey);
                bindGameplayShortcut("random", randomKey, "");
            }
            if (replayKey){
                listenForKey(replayKey);
                bindGameplayShortcut("replay", replayKey, "");
            }
            if (stopKey){
                listenForKey(stopKey);
                bindGameplayShortcut("stop", stopKey, "");
            }
        }
        function shortcutLabel(key) {
            if (key === ""){
                return ("Unbound")
            }
            return key
        }
        function clearShortcut(action) {
            if (action === "random") {
                const old = randomKey;
                randomKey = "";
                bindGameplayShortcut("random", "", old);
            }
            if (action === "replay") {
                const old = replayKey;
                replayKey = "";
                bindGameplayShortcut("replay", "", old);
            }
            if (action === "stop") {
                const old = stopKey;
                stopKey = "";
                bindGameplayShortcut("stop", "", old);
            }
        }
        const settingsURL = "https://devvenheimer.github.io/DeadlockEncore/settings.html?shortcuts=5";
        function listenForKey(key) {
            if (!key || keyHandlers[key]) return;
            try {
                if (!(key in keyHandlers)) $.RegisterKeyBind("", keyCode(key), keyDispatcher(keyHandlers, key));
                keyHandlers[key] = ()=>{
                    if (!current() || picking || finishing) return;
                    if (menuKey===key) toggle();
                    else if (Date.now() >= ignoreShortcutUntil) handleEmoteKey(key);
                };
            } catch (_) {}
        }
        function reservedKey(key) {
           
            return key==="W" || key==="A" || key==="S" || key==="D";
        }
         function keyTaken(key) {
    return key === menuKey || key === randomKey || key === replayKey || key === stopKey;
}
        function prefs() { return {key:menuKey,volume:musicLevel,move:allowMove,random:randomKey,replay:replayKey,stop:stopKey,remoteVolume:rosterPlayback.policy.remoteVolume,hideWeapons:hideWeapons}; }
        function validPrefs(p) {
            return p && menuKeys.indexOf(p.key)>=0 && typeof p.move==="boolean"
                && typeof p.volume==="number" && p.volume>=0 && p.volume<=100 && p.volume%5===0;
        }
        const storageDelays = [20, 60, 180];
        let storageFailures = 0;
        function storageError() {
            pending = null;
            if (valid(prefsPanel)) prefsPanel.DeleteAsync(0);
            prefsPanel=null;
            offline = true;
            closePicker();
            paintButtons();
            log("Settings unavailable. Use Menu key to retry.");
            const attempt=revision;
            if (!prefsReady && storageFailures < storageDelays.length) $.Schedule(storageDelays[storageFailures++],()=>{
                if (current() && offline && revision===attempt) requestPrefs(false, true);
            });
        }
        function onPrefs(panel,title) {
            if (panel!==prefsPanel || !current() || !pending || typeof title!=="string"
                || title.length>256 || title.slice(0,4)!=="FL1:") return;
            let response;
            try { response=JSON.parse(title.slice(4)); } catch (_) { return; }
            if (!response || response.n!==pending.n) return;
            const p=response.prefs, saved=pending.save;
            if (response.error || (p!==null && !validPrefs(p))) { storageError(); return; }
            if (saved && (!p || p.key!==saved.key || p.volume!==saved.volume || p.move!==saved.move)) {
                storageError(); return;
            }
            // A cached helper may omit shortcuts it does not support.
            if (saved && ((p.random || "")!==saved.random || (p.replay || "")!==saved.replay || (p.stop || "")!==saved.stop)) {
                status("Emote shortcuts are for this session only",true);
            }
            pending=null;
            offline=false;
            storageFailures=0;
            if (!saved) {
                prefsReady=true;
                if (p) {
                    menuKey=reservedKey(p.key) ? "M" : p.key;
                    // Validate every stored shortcut before passing it to bind.
                    const used = [menuKey, "BACKSPACE"];
                    function restoreShortcut(key) {
                        if (menuKeys.indexOf(key)<0 || reservedKey(key) || used.indexOf(key)>=0) return "";
                        used.push(key);
                        return key;
                    }
                    randomKey = restoreShortcut(p.random);
                    replayKey = restoreShortcut(p.replay);
                    stopKey = restoreShortcut(p.stop);
                    listenForKey(menuKey);
                    listenForEmoteKeys();
                    if (!moveEdited && playing<0) allowMove=p.move;
                    if (!hideWeaponsEdited && playing<0 && typeof p.hideWeapons==="boolean") hideWeapons=p.hideWeapons;
                    if (!volumeEdited && musicLevel!==p.volume) {
                        musicLevel=p.volume;
                        rosterPlayback.applyLocalVolume(musicLevel);
                        if (refreshVolume) refreshVolume();
                        if (playing>=0 && musicLevel>0 && music===null) soundtrack();
                    }
                    if (!remoteVolumeEdited && typeof p.remoteVolume==="number" && p.remoteVolume>=0 && p.remoteVolume<=100 && p.remoteVolume%5===0 && rosterPlayback.policy.remoteVolume!==p.remoteVolume) {
                        rosterPlayback.applyRemoteVolume(p.remoteVolume);
                        rosterPlayback.reapplyPolicy();
                        if (refreshRemoteVolume) refreshRemoteVolume();
                    }
                }
                if (hint.text.indexOf("   /   DEADLOCK ENCORE")>=0) hint.text=menuKey+"   /   DEADLOCK ENCORE";
                if (p===null && response.fresh===true) {
                    command("cl_hud_telemetry_net_quality_graph_show 0");
                    command('bind M "cl_hud_telemetry_net_quality_graph_show 2"');
                    log("First setup bound M");
                    requestPrefs(true);
                } else if (volumeEdited || remoteVolumeEdited || moveEdited || hideWeaponsEdited || (p && reservedKey(p.key))) saveSoon();
                log("Settings loaded");
            }
            // Release the browser between saves. A new panel reuses localStorage.
            $.Schedule(20,()=>{
                if (current() && !pending && revision===response.n && valid(prefsPanel)) {
                    prefsPanel.DeleteAsync(0);
                    prefsPanel=null;
                }
            });
            paintButtons();
            if (wheel.visible) showPreview(preview);
        }
        function requestPrefs(save, automaticRetry=false) {
            if (!current()) return;
            if (!automaticRetry) storageFailures=0;
            const request={n:++revision};
            try {
                if (!valid(prefsPanel) || offline) {
                    if (valid(prefsPanel)) prefsPanel.DeleteAsync(0);
                    prefsPanel=box(make("CitadelHTMLPanel",root,"EncoreStorage"),2,2,0,0);
                    prefsPanel.style.opacity="0.01";
                    $.RegisterEventHandler("HTMLTitle",prefsPanel,onPrefs);
                }
                offline=false;
                if (save) request.save=prefs();
                pending=request;
                prefsPanel.SetURL(settingsURL+"#"+encodeURIComponent(JSON.stringify(request)));
                $.Schedule(12,()=>{ if (current() && pending===request) storageError(); });
            } catch (_) { storageError(); }
            paintButtons();
        }
        let saveId=0;
        function saveSoon() {
            const id=++saveId;
            $.Schedule(.25,()=>{
                if (current() && id===saveId && (prefsReady || offline)) requestPrefs(prefsReady);
            });
        }
        function closePicker() {
            if (!picking) return;
            picking=false;
            ignoreShortcutUntil=Date.now()+250;
            candidate="";
            if (valid(picker)) {
                try { picker.SetAcceptsFocus(false); } catch (_) {}
                picker.DeleteAsync(0);
            }
            picker=null;
            if (wheel.visible && current() && !modal()) {
                try { capture.SetFocus(); } catch (_) {}
            }
            paintButtons();
        }
        function applyKey(key) {
            if (!picking || !wheel.visible || modal() || !current() || offline || !prefsReady) { closePicker(); return; }
            if (key==="BACKSPACE" && editingBind!=="menu") clearShortcut(editingBind);
            else if (keyTaken(key) || reservedKey(key) || menuKeys.indexOf(key)<0) { closePicker(); return; }
            else if (editingBind === "random"){
                const old = randomKey;
                randomKey = key;
                bindGameplayShortcut("random", key, old); }
            else if (editingBind === "replay"){
                const old = replayKey;
                replayKey = key;
                bindGameplayShortcut("replay", key, old); }
            else if (editingBind === "stop"){
                const old = stopKey;
                stopKey = key;
                bindGameplayShortcut("stop", key, old); }
            else {
                const old=menuKey;
                command("bind "+quoteBindKey(key)+' "cl_hud_telemetry_net_quality_graph_show 2"');
                command("unbind "+quoteBindKey(old));
                menuKey=key;
                listenForKey(menuKey);
            }
            listenForEmoteKeys();
            lastToggle=Date.now();
            closePicker();
            ++saveId;
            requestPrefs(true);
            showPreview(-1);
            log(editingBind+" key changed to "+(editingBind==="menu" ? key : editingBind==="stop" ? shortcutLabel(stopKey) : shortcutLabel(prefs()[editingBind])));
        }
        function editKey(action = "menu") {
            if (picking) {
                if (candidate) applyKey(candidate);
                else closePicker();
                return;
            }
            if (offline) { requestPrefs(prefsReady); return; }
            if (!prefsReady) return;
            editingBind = action
            // Bind only to this short-lived, focused panel. Never register the
            // full keyboard on the game window or consume input after closing.
            const panel=box(make("Panel",actions,"EncoreListen"),230,54,244,42);
            panel.style.zIndex="50";
            picker=panel;
            picking=true;
            panel.style.backgroundColor="#101c34f5";
            panel.style.borderRadius="7px";
            const note=label(panel,"EncoreNote","Use a free key",0,6,196,22,15,"#ffda9d");
            label(panel,"",action==="menu" ? "Esc to cancel" : "Backspace clears / Esc exits",0,27,196,22,13,"#d4e4f6");
            function heard(key) {
                if (picker!==panel || !picking || !current() || !wheel.visible || modal()) return;
                if (!key || (key===menuKey && action==="menu")) {
                    lastToggle=Date.now();
                    closePicker();
                    return;
                }
                if (key==="BACKSPACE" && action!=="menu") { applyKey(key); return; }
                if (reservedKey(key)) {
                    candidate="";
                    note.text="WASD is for movement";
                    paintButtons();
                    return;
                }

               if (keyTaken(key)){
               candidate=""
               note.text="Key is already assigned"
               paintButtons();
               return
            }
                // Panorama cannot inspect custom console binds. Confirm common
                // gameplay keys with a click, so auto-repeat cannot accept.
                if (quickKeys.indexOf(key)<0) {
                    candidate=key;
                    note.text=action==="menu" ? "May replace a bind" : "May conflict with game";
                    paintButtons();
                } else applyKey(key);
            }
            try {
                panel.SetAcceptsFocus(true);
                panel.SetFocus();
                $.RegisterKeyBind(panel,"key_escape",()=>heard(""));
                for (const key of menuKeys) {
                    try { $.RegisterKeyBind(panel,keyCode(key),()=>heard(key)); } catch (_) {}
                }
            } catch (_) {
                closePicker();
                status("Key capture unavailable",true);
                return;
            }
            paintButtons();
            $.Schedule(10,()=>{ if (current() && picker===panel) closePicker(); });
        }
        function keyLabel(action) {
            if (offline) return "Save offline / Retry";
            if (!prefsReady) return "Loading settings...";
            if (picking && editingBind===action) return candidate ? "Use "+candidate+"?" : "Press a key...";
            if (action==="random") return "Random key   "+shortcutLabel(randomKey);
            if (action==="replay") return "Replay key   "+shortcutLabel(replayKey);
            if (action==="stop") return "Stop key     "+shortcutLabel(stopKey);
            return "Menu key    "+menuKey;
        }
        function button(id,action,y,h=44) {
            if (lobby && action === RANDOM) y = 370;
            if (lobby && action === REPLAY) y = 430;
            const p = box(make("Panel",actions,id),196,h,844,34+y);
            p.hittest = true;
            p.style.borderRadius = "7px";
            const fontSz = action === STOP_ALL ? 15 : action === HIDE_WEAPONS ? 15 : 17;
            const text = label(p,id+"Text","",0,Math.round((h-22)/2),196,24,fontSz,"#ffffff");
            function paint(hover) {
                const on = (action === MOVE && allowMove) || (action === HIDE_WEAPONS && hideWeapons) || (picking && bindActions[action]===editingBind);
                const isStop = action === STOP || action === STOP_ALL;
                const armed = action === STOP_ALL && stopAllArmed;
                const accent = armed ? "#ffb8be" : isStop ? "#ff969e" : "#75cfff";
                p.style.border = "2px solid " + (hover ? "#ffffff" : accent);
                p.style.backgroundColor = armed ? (hover ? "#b83a54" : "#80283cf5")
                    : isStop ? (hover ? "#9d3347" : "#331d30f5")
                    : on ? (hover ? "#168ddc" : "#0969ad") : (hover ? "#1d4978" : "#101c34f5");
                text.text = action === RANDOM ? "Random Dance" :
                    action === REPLAY ? "Replay Last" :
                    action === HIDE_WEAPONS ? (on ? "Hide weapons   ON" : "Hide weapons   OFF") :
                    action === STOP_ALL ? stopAllLabel :
                    bindActions[action] ? keyLabel(bindActions[action]) : action === STOP ? "Force stop" :
                    (on ? "Move & dance   ON" : "Move & dance   OFF");
            }
            p.SetPanelEvent("onmouseover",()=>paint(true));
            p.SetPanelEvent("onmouseout",()=>paint(false));
            bindClick(p,action);
            return paint;
        }
        const paintMove = button("EncoreMove",MOVE,0,42);
        const paintStop = button("EncoreStop",STOP,48,42);
        paintStopAll = button("EncoreStopAll",STOP_ALL,96,34);
        const paintBind = button("EncoreBind",BIND,138,42);
        const paintRandom = button("EncoreRandom",RANDOM,266,42);
        const paintReplay = button("EncoreReplay",REPLAY,316,42);
        const paintHideWeapons = button("EncoreHideWeapons",HIDE_WEAPONS,366,42);
        let extraOpen = false, remoteVolDrag = false;
        const relayBadge = box(make("Panel", actions, "EncoreRelayStatus"), 236, 34, 0, 0);
        relayBadge.style.borderRadius = "7px";
        relayBadge.style.border = "2px solid #456080";
        relayBadge.style.backgroundColor = "#0c1629f2";
        const relayBadgeText = label(relayBadge, "EncoreRelayStatusText", "Relay  •  Standby", 0, 7, 236, 20, 14, "#9cb6d4");
        relayBadgeUpdater = function (st, peers, ms) {
            if (!valid(relayBadge) || !valid(relayBadgeText)) return;
            relayBadgeText.text = formatRelayStatus(st, peers, ms);
            if (st === "ok") {
                const hasPeers = peers > 0;
                relayBadge.style.border = "2px solid " + (hasPeers ? "#5fe3a1" : "#75cfff");
                relayBadgeText.style.color = hasPeers ? "#a8ffd0" : "#bde6ff";
            } else if (st === "connecting") {
                relayBadge.style.border = "2px solid #ffcb7d";
                relayBadgeText.style.color = "#ffe0a8";
            } else if (st === "error") {
                relayBadge.style.border = "2px solid #ff969e";
                relayBadgeText.style.color = "#ffc0c5";
            } else {
                relayBadge.style.border = "2px solid #456080";
                relayBadgeText.style.color = "#9cb6d4";
            }
        };
        pair.refreshBadge();
        const extraToggle = box(make("Panel", actions, "EncoreExtraToggle"), 236, 40, 0, 42);
        extraToggle.hittest = true;
        extraToggle.style.borderRadius = "7px";
        const extraToggleText = label(extraToggle, "EncoreExtraToggleText", "", 0, 9, 236, 24, 16, "#ffffff");
        function paintExtraToggle(hover) {
            extraToggle.style.border = "2px solid " + (hover ? "#ffffff" : "#75cfff");
            extraToggle.style.backgroundColor = extraOpen
                ? (hover ? "#168ddc" : "#0969ad")
                : (hover ? "#1d4978" : "#101c34f5");
            extraToggleText.text = extraOpen ? "Additional Settings  ▲" : "Additional Settings  ▼";
        }
        extraToggle.SetPanelEvent("onmouseover", () => paintExtraToggle(true));
        extraToggle.SetPanelEvent("onmouseout", () => paintExtraToggle(false));

        const extraPanel = box(make("Panel", actions, "EncoreExtraPanel"), 236, 498, 0, 88);
        extraPanel.style.borderRadius = "8px";
        extraPanel.style.border = "2px solid #75cfff";
        extraPanel.style.backgroundColor = "#0c1629f2";
        extraPanel.visible = false;
        extraPanel.hittest = true;
        extraPanel.hittestchildren = true;
        extraPanel.SetPanelEvent("onmousedown", consume);
        extraPanel.SetPanelEvent("onmouseup", () => { remoteVolDrag = false; return true; });

        function setExtraOpen(open) {
            extraOpen = !!open;
            if (extraOpen && offline && !pending) requestPrefs(prefsReady);
            extraPanel.visible = extraOpen;
            if (!extraOpen) setMuteOpen(false);
            if (!extraOpen && picking && editingBind !== "menu") closePicker();
            paintExtraToggle(false);
        }
        function bindSetting(panel, apply) {
            let down = false, consumed = false;
            function activate() {
                if (!consumed && wheel.visible && !finishing && !modal()) {
                    consumed = true;
                    $.Schedule(.06, () => { consumed = false; });
                    disarmStopAll();
                    apply();
                }
                return true;
            }
            panel.SetPanelEvent("onmousedown", () => {
                if (wheel.visible && !finishing) { mouseDown = -1; down = true; consumed = false; }
                return true;
            });
            panel.SetPanelEvent("onmouseup", () => {
                const ok = down;
                down = false;
                return ok ? activate() : true;
            });
            panel.SetPanelEvent("onactivate", activate);
        }
        bindSetting(extraToggle, () => setExtraOpen(!extraOpen));

        const muteToggle = box(make("Panel",extraPanel,"EncoreMuteToggle"),216,30,10,456);
        muteToggle.hittest = true;
        muteToggle.style.borderRadius = "6px";
        const muteTitle = label(muteToggle,"EncoreMuteToggleText","Mute Players",0,5,212,20,14,"#ffffff");

        // The centered actions span x=-520..520. Keep the right edge at -532,
        // independently of the wheel and of the key listener inside actions.
        const mutePanel = make("Panel",capture,"EncoreMutePanel");
        mutePanel.visible = false;
        mutePanel.hittest = mutePanel.hittestchildren = true;
        mutePanel.style.horizontalAlign = mutePanel.style.verticalAlign = "center";
        mutePanel.style.borderRadius = "8px";
        mutePanel.style.border = "2px solid #75cfff";
        mutePanel.style.backgroundColor = "#0c1629f2";
        mutePanel.SetPanelEvent("onmousedown",()=>{ mouseDown=-1; disarmStopAll(); return true; });
        mutePanel.SetPanelEvent("onmouseup",()=>{ remoteVolDrag=false; return true; });
        const heading = label(mutePanel,"EncoreMuteHeading","Mute Players",0,10,232,24,17,"#ffffff");
        const muteCaption = label(mutePanel,"","Only affects you",0,34,232,20,13,"#a4c9f0");
        const empty = label(mutePanel,"EncoreMuteEmpty","No other Encore users in room",10,72,212,48,14,"#d4e6fa");
        const list = box(make("Panel",mutePanel,"EncoreMuteList"),232,1,0,58);
        list.style.overflow = "squish scroll";
        list.hittest = list.hittestchildren = true;
        let muteLayout = "";

        function paintMuteToggle(hover) {
            muteToggle.style.border = "2px solid " + (hover ? "#ffffff" : "#75cfff");
            muteToggle.style.backgroundColor = mutePanel.visible
                ? (hover ? "#168ddc" : "#0969ad") : (hover ? "#1d4978" : "#101c34f5");
            muteTitle.text = mutePanel.visible ? "Close Mute Players" : "Mute Players";
        }
        function setMuteOpen(open) {
            mutePanel.visible = !!open && extraOpen && wheel.visible;
            paintMuteToggle(false);
            if (mutePanel.visible) pair.refreshMutes();
            else muteLayout = ""; // The room and its mute state can change while hidden.
        }
        paintMuteToggle(false);
        muteToggle.SetPanelEvent("onmouseover",()=>paintMuteToggle(true));
        muteToggle.SetPanelEvent("onmouseout",()=>paintMuteToggle(false));
        bindSetting(muteToggle,()=>setMuteOpen(!mutePanel.visible));

        function heroLabel(id) {
            const hero = heroNames[id];
            if (!hero) return "Hero " + id;
            const localized = $.Localize && $.Localize("#"+hero);
            if (localized && localized !== "#"+hero) return localized;
            const name = hero.replace(/^hero_/,"").replace(/_/g," ");
            return name.charAt(0).toUpperCase()+name.slice(1);
        }
        function muteButton(row,peer,kind,x,w,refreshMusic) {
            const id = row.id + kind;
            const channel = kind.toLowerCase();
            const button = box(make("Panel",row,id),w,26,x,32);
            button.hittest = true;
            button.style.borderRadius = "5px";
            const text = label(button,id+"Text","",0,4,w-2,18,12,"#ffffff");
            function paint(hover) {
                const entry = playerMutes[peer.key];

                if (channel === "music" && setMusicLocked(button, text, !!(entry && entry.dance))) {
                    text.text = "Music OFF";
                    return;
                }
                const muted = entry && entry[channel];
                button.style.border = "1px solid " + (hover ? "#ffffff" : muted ? "#ff969e" : "#75cfff");
                button.style.backgroundColor = muted
                    ? (hover ? "#9d3347" : "#662538") : (hover ? "#168ddc" : "#0969ad");
                text.text = kind + (muted ? " OFF" : " ON");
            }
            paint(false);
            button.SetPanelEvent("onmouseover",()=>paint(true));
            button.SetPanelEvent("onmouseout",()=>paint(false));
            bindSetting(button,()=>{
                if (!mutePanel.visible || !valid(row) || !row.visible) return;
                if (channel === "music" && playerMutes[peer.key] && playerMutes[peer.key].dance) return;
                togglePlayerMute(playerMutes,peer.key,channel);
                const entry = playerMutes[peer.key];
                if (!entry.dance && !entry.music) delete playerMutes[peer.key];
                paint(false);
                if (refreshMusic) refreshMusic(false);
                rosterPlayback.reapplyPolicy(peer.id);
            });
            return paint;
        }
        function renderMuteRows(peers) {
            const viewport = capture.actuallayoutwidth / (capture.actualuiscale_x || 1);
            const width = viewport && viewport < 1560 ? 180 : 236;
            const layout = JSON.stringify([width,peers]);
            if (layout === muteLayout) return; // Keep hovered controls stable across roster polls.
            muteLayout = layout;
            for (const old of list.Children()) {
                old.visible = false;
                old.DeleteAsync(0);
            }
            const h = Math.max(68,Math.min(peers.length,11)*68);
            mutePanel.style.width = width+"px";
            mutePanel.style.height = (h+68)+"px";
            mutePanel.style.transform = "translateX(-"+(532+width/2)+"px)";
            heading.style.width = muteCaption.style.width = list.style.width = (width-4)+"px";
            list.style.height = h+"px";
            empty.style.width = (width-24)+"px";
            empty.visible = !peers.length;
            list.visible = !empty.visible;
            const w = width - (peers.length>11 ? 36 : 20);
            peers.forEach((peer,i)=>{
                const id = "EncoreMuteRow"+i;
                const row = box(make("Panel",list,id),w,64,8,i*68);
                row.hittestchildren = true;
                row.style.backgroundColor = "#111f38eb";
                row.style.borderRadius = "6px";
                const owner = peer.badge==="EO";
                const badge = label(row,id+"Badge",peer.badge,7,6,26,20,12,owner?"#ffe885":"#6dffaf");
                badge.style.backgroundColor = owner ? "#2e1f04" : "#0a2618";
                badge.style.border = "1px solid " + (owner ? "#ffd54f" : "#4dff9a");
                badge.style.borderRadius = "5px";
                const name = label(row,id+"Name",peer.name||heroLabel(peer.id),40,6,w-48,21,14,"#ffffff");
                name.style.textAlign = "left";
                name.style.whiteSpace = "nowrap";
                name.style.textOverflow = "ellipsis";
                const refreshMusic = muteButton(row,peer,"Music",w/2+3,w/2-9);
                muteButton(row,peer,"Dance",6,w/2-9,refreshMusic);
            });
        }

        function extraKeyBtn(id, action, y) {
            const p = box(make("Panel", extraPanel, id), 216, 30, 10, y);
            p.hittest = true;
            p.style.borderRadius = "6px";
            const t = label(p, id + "Text", "", 0, 6, 216, 20, 14, "#ffffff");
            function paint(hover) {
                const on = picking && bindActions[action] === editingBind;
                p.style.border = "2px solid " + (hover ? "#ffffff" : "#75cfff");
                p.style.backgroundColor = on
                    ? (hover ? "#168ddc" : "#0969ad")
                    : (hover ? "#1d4978" : "#101c34f5");
                t.text = keyLabel(bindActions[action]);
            }
            p.SetPanelEvent("onmouseover", () => paint(true));
            p.SetPanelEvent("onmouseout", () => paint(false));
            bindClick(p, action);
            return paint;
        }
        const paintRandomKey = extraKeyBtn("EncoreRandomKey", BIND_RANDOM, 10);
        const paintReplayKey = extraKeyBtn("EncoreReplayKey", BIND_REPLAY, 46);
        const paintStopKey = extraKeyBtn("EncoreStopKey", BIND_STOP, 82);

        function makeNativeSlider(parent, id, trackW, trackX, trackY, knobY, initialVal, onValue) {
            const track = box(make("Panel", parent, ""), trackW, 6, trackX, trackY);
            track.style.backgroundColor = "#385577";
            track.style.borderRadius = "3px";
            const fill = box(make("Panel", track, ""), 0, 6, 0, 0);
            fill.style.backgroundColor = "#75cfff";
            const knob = box(make("Panel", parent, ""), 14, 14, 0, knobY);
            knob.style.borderRadius = "7px";
            knob.style.backgroundColor = "#ffffff";

            function paintVisual(v) {
                const w = Math.round(v * trackW / 100);
                fill.style.width = w + "px";
                knob.style.position = (trackX - 7 + w) + "px " + knobY + "px 0px";
            }

            let slider = null;
            let syncing = false;
            try {
                slider = $.CreatePanel("Slider", parent, id, { direction: "horizontal" });
                if (valid(slider)) {
                    slider.AddClass("HorizontalSlider");
                    box(slider, trackW + 14, 28, trackX - 7, trackY - 11);
                    slider.hittest = true;
                    slider.hittestchildren = true;
                    slider.style.backgroundColor = "#00000000";
                    slider.min = 0;
                    slider.max = 100;
                    slider.value = initialVal;
                    const st = slider.FindChildTraverse("SliderTrack");
                    if (valid(st)) {
                        st.style.width = "100%";
                        st.style.height = "6px";
                        st.style.verticalAlign = "center";
                        st.style.backgroundColor = "#00000000";
                        st.hittest = true;
                    }
                    const sp = slider.FindChildTraverse("SliderTrackProgress");
                    if (valid(sp)) {
                        sp.style.height = "6px";
                        sp.style.verticalAlign = "center";
                        sp.style.backgroundColor = "#00000000";
                    }
                    const th = slider.FindChildTraverse("SliderThumb");
                    if (valid(th)) {
                        th.style.width = "16px";
                        th.style.height = "26px";
                        th.style.verticalAlign = "center";
                        th.style.backgroundColor = "#00000000";
                        th.hittest = true;
                    }
                    slider.SetPanelEvent("onmousedown", () => { mouseDown = -1; return true; });
                    slider.SetPanelEvent("onvaluechanged", () => {
                        if (syncing || !wheel.visible) return;
                        const raw = Number(slider.value);
                        if (!isFinite(raw)) return;
                        const snapped = snapVolume(raw);
                        paintVisual(snapped);
                        onValue(snapped);
                    });
                }
            } catch (_) {
                slider = null;
            }
            paintVisual(initialVal);
            return function sync(v) {
                paintVisual(v);
                if (valid(slider)) {
                    syncing = true;
                    try { slider.value = v; } catch (_) {}
                    syncing = false;
                }
            };
        }

        // Others' Music 3D spatial volume slider inside Additional Settings
        const rVolBox = box(make("Panel", extraPanel, "EncoreRemoteMusic"), 216, 56, 10, 120);
        rVolBox.style.borderRadius = "6px";
        rVolBox.style.border = "1px solid #4d88b5";
        rVolBox.style.backgroundColor = "#101c34f5";
        rVolBox.hittestchildren = true;
        label(rVolBox, "", "Others' Music", 10, 5, 130, 20, 14, "#ffffff").style.textAlign = "left";
        const rAmount = label(rVolBox, "EncoreRemotePercent", "", 142, 5, 64, 20, 14, "#8ed8ff");
        rAmount.style.textAlign = "right";
        let rLevel = -1;
        let syncRemoteSlider = null;
        function setRemoteVol(v, restore) {
            if (v === rLevel || (!restore && !wheel.visible)) return;
            const initial = rLevel < 0;
            rLevel = v;
            rAmount.text = v + "%";
            if (syncRemoteSlider && (initial || restore)) syncRemoteSlider(v);
            if (initial || restore) return;
            remoteVolumeEdited = true;
            saveSoon();
            disarmStopAll();
            log("Others' Music " + v + "%");
            rosterPlayback.applyRemoteVolume(v);
            rosterPlayback.reapplyPolicy();
        }
        syncRemoteSlider = makeNativeSlider(
            rVolBox, "EncoreRemoteVolume", 180, 18, 36, 32,
            rosterPlayback.policy.remoteVolume,
            (v) => setRemoteVol(v, false)
        );
        refreshRemoteVolume = () => setRemoteVol(rosterPlayback.policy.remoteVolume, true);
        refreshRemoteVolume();

        // 4 Audience / Privacy toggle rows: [Teammates (blue)] [Enemies (red)]

        function setMusicLocked(button, label, locked) {
            button.enabled = !locked;
            if (locked) {
                button.style.border = "1px solid #444d5b";
                button.style.backgroundColor = "#242b36";
                label.style.color = "#818998";
            } else {
                label.style.color = "#ffffff";
            }
            return locked;
        }
        const danceForMusic = {
            shareMusicTeam: "shareDanceTeam", shareMusicEnemy: "shareDanceEnemy",
            hearMusicTeam: "seeDanceTeam", hearMusicEnemy: "seeDanceEnemy"
        };
        const policyPainters = [];
        function audienceRow(y, titleText, teamKey, enemyKey, isOutgoing) {
            const row = box(make("Panel", extraPanel, "EncorePol_" + teamKey), 216, 62, 10, y);
            row.style.borderRadius = "6px";
            row.style.border = "1px solid #355070";
            row.style.backgroundColor = "#111f38eb";
            row.hittestchildren = true;
            const hdr = label(row, "", titleText, 8, 5, 200, 19, 13, "#d4e6fa");
            hdr.style.textAlign = "left";
            function makePill(id, text, key, x, isEnemyPill) {
                const pill = box(make("Panel", row, id), 96, 26, x, 28);
                pill.hittest = true;
                pill.style.borderRadius = "5px";
                const lbl = label(pill, id + "Text", text, 0, 5, 96, 18, 12, "#ffffff");
                function paint(hover) {

                    if (danceForMusic[key] && setMusicLocked(pill, lbl,
                            !rosterPlayback.policy[danceForMusic[key]])) return;
                    const on = !!rosterPlayback.policy[key];
                    if (isEnemyPill) {
                        pill.style.border = "1px solid " + (hover ? "#ffffff" : on ? "#ff7d8e" : "#6e4450");
                        pill.style.backgroundColor = on
                            ? (hover ? "#c9364c" : "#9d2638")
                            : (hover ? "#3a222d" : "#261820");
                        lbl.style.color = on ? "#ffffff" : "#9e7e86";
                    } else {
                        pill.style.border = "1px solid " + (hover ? "#ffffff" : on ? "#75cfff" : "#4b5c75");
                        pill.style.backgroundColor = on
                            ? (hover ? "#168ddc" : "#0969ad")
                            : (hover ? "#2b384e" : "#1a2233");
                        lbl.style.color = on ? "#ffffff" : "#8a9bb5";
                    }
                }
                pill.SetPanelEvent("onmouseover", () => paint(true));
                pill.SetPanelEvent("onmouseout", () => paint(false));
                function flip() {
                    if (!wheel.visible || finishing) return;
                    if (danceForMusic[key] && !rosterPlayback.policy[danceForMusic[key]]) return;
                    rosterPlayback.policy[key] = !rosterPlayback.policy[key];
                    for (const repaint of policyPainters) repaint();
                    log("Policy " + key + "=" + rosterPlayback.policy[key]);
                    if (isOutgoing) pair.syncPolicy();
                    else rosterPlayback.reapplyPolicy();
                }
                bindSetting(pill, flip);
                policyPainters.push(() => paint(false));
            }
            makePill("EncoreToggle_" + teamKey, "Teammates", teamKey, 8, false);
            makePill("EncoreToggle_" + enemyKey, "Enemies", enemyKey, 112, true);
        }
        audienceRow(184, "Who sees my dances", "shareDanceTeam", "shareDanceEnemy", true);
        audienceRow(252, "Who hears my music", "shareMusicTeam", "shareMusicEnemy", true);
        audienceRow(320, "Whose dances I see", "seeDanceTeam", "seeDanceEnemy", false);
        audienceRow(388, "Whose music I hear", "hearMusicTeam", "hearMusicEnemy", false);
        function paintButtons() {
            paintMove(false); paintStop(false); paintStopAll(false); paintBind(false); paintRandom(false); paintReplay(false); paintHideWeapons(false);
            paintExtraToggle(false); paintRandomKey(false); paintReplayKey(false); paintStopKey(false);
            for (let i = 0; i < policyPainters.length; i++) policyPainters[i]();
        }
        paintButtons();
        changePage(0);
        sceneControls(actions);
        let volumeBuilt = false, volumeDrag = false;
        // Use the same plain panel events as the wheel. The optional control
        // is created after the shortcut has opened the wheel and acquired the cursor.
        function buildVolume() {
            const volumeBox = box(make("Panel",actions,"EncoreMusic"),196,70,844,222);
            volumeBox.style.borderRadius = "7px";
            volumeBox.style.border = "2px solid #75cfff";
            volumeBox.style.backgroundColor = "#101c34f5";
            volumeBox.hittestchildren = true;
            label(volumeBox,"","Music",12,8,90,24,17,"#ffffff").style.textAlign = "left";
            const amount = label(volumeBox,"EncorePercent","",112,8,68,24,17,"#8ed8ff");
            amount.style.textAlign = "right";
            let level = -1;
            let syncLocalSlider = null;
            function setVolume(v,restore) {
                if (v===level || (!restore && !wheel.visible)) return;
                const initial = level<0;
                level = v;
                amount.text = v+"%";
                if (syncLocalSlider && (initial || restore)) syncLocalSlider(v);
                if (initial || restore) return;
                volumeEdited=true;
                saveSoon();
                disarmStopAll();
                log("Music "+v+"%");
                musicLevel = v;
                rosterPlayback.applyLocalVolume(v);
                if (v>0 && playing>=0 && music===null) soundtrack();
            }
            syncLocalSlider = makeNativeSlider(
                volumeBox, "EncoreVolume", 164, 14, 45, 41,
                musicLevel,
                (v) => setVolume(v, false)
            );
            refreshVolume=()=>setVolume(musicLevel,true);
            refreshVolume();
            capture.SetPanelEvent("onmouseup",()=>{ volumeDrag=false; remoteVolDrag=false; return true; });
        }

        function current() {
            return valid(host) && valid(root) && root.visible;
        }
        function toggle() {
            if (!current() || modal() || picking) return;
            const now = Date.now();
            if (now - lastToggle < 90) return;
            lastToggle = now;
            if (wheel.visible) { hide(); return; }
            paintButtons();
            try { show(); } catch (e) { hide(); log("open failed " + e); }
        }
        // Gameplay normally owns the keyboard. The menu binding sets the
        // network-quality graph to always, then we acknowledge it back to off.
        // Leave the server receive margin graph used by CustomLock alone.
        let keyPanel = null, keyHigh = false, findAt = 0;
        let stopKeyPanel = null, stopKeyHigh = false;
        let detKeyPanel = null, detReady = false, detRest = false, detActive = false;
        const detInitAt = Date.now() + 350;
        let keyParent = null, stopKeyParent = null, detKeyParent = null;
        function panelShown(p, par) {
            if (!valid(p) || !p.visible) return false;
            if (typeof p.BHasClass === "function" && p.BHasClass("Hidden")) return false;
            if (valid(par)) {
                if (!par.visible) return false;
                if (typeof par.BHasClass === "function" && par.BHasClass("Hidden")) return false;
            }
            return true;
        }
        function quoteBindKey(k) {
            return /^[A-Z0-9_]+$/.test(k) ? k : ('"' + k.replace(/\\/g, "\\\\").replace(/"/g, "") + '"');
        }
        function bindGameplayShortcut(action, newKey, oldKey) {
            const cmd = action === "stop" ? "cl_hud_telemetry_frametime_show 2"
                : action === "random" ? "cl_hud_telemetry_net_quality_graph_show 2; cl_hud_telemetry_frametime_show 2"
                : action === "replay" ? "toggle cl_hud_telemetry_net_detailed 2 0" : "";
            if (!cmd) return;
            try {
                if (oldKey && oldKey !== newKey && oldKey !== menuKey) command("unbind " + quoteBindKey(oldKey));
                if (newKey) {
                    command("bind " + quoteBindKey(newKey) + ' "' + cmd + '"');
                    if (action === "stop" || action === "random") command("cl_hud_telemetry_frametime_show 0");
                    if (action === "random") command("cl_hud_telemetry_net_quality_graph_show 0");
                }
            } catch (_) {}
        }
        function keyTick(now) {
            if (now >= findAt) {
                findAt = now + 1500;
                const findMenu = !valid(keyPanel), findStop = !valid(stopKeyPanel);
                if (findMenu) keyPanel = hud.FindChildTraverse("net_quality_in_graph");
                if (findStop) stopKeyPanel = hud.FindChildTraverse("frame_time_label");
                if (!valid(detKeyPanel)) {
                    detKeyPanel = hud.FindChildTraverse("net_numbers_detailed");
                    detReady = false;
                    detActive = false;
                }
                // Refresh occasionally in case the game reparented a live panel.
                keyParent = valid(keyPanel) ? keyPanel.GetParent() : null;
                stopKeyParent = valid(stopKeyPanel) ? stopKeyPanel.GetParent() : null;
                detKeyParent = valid(detKeyPanel) ? detKeyPanel.GetParent() : null;
                if (findMenu && valid(keyPanel)) keyHigh = panelShown(keyPanel, keyParent);
                if (findStop && valid(stopKeyPanel)) stopKeyHigh = panelShown(stopKeyPanel, stopKeyParent);
            } else {
                if (keyParent && !valid(keyParent) && valid(keyPanel)) keyParent = keyPanel.GetParent();
                if (stopKeyParent && !valid(stopKeyParent) && valid(stopKeyPanel)) stopKeyParent = stopKeyPanel.GetParent();
                if (detKeyParent && !valid(detKeyParent) && valid(detKeyPanel)) detKeyParent = detKeyPanel.GetParent();
            }
            const mHigh = panelShown(keyPanel, keyParent);
            const sHigh = panelShown(stopKeyPanel, stopKeyParent);
            const mRise = mHigh && !keyHigh;
            const sRise = sHigh && !stopKeyHigh;
            keyHigh = mHigh;
            stopKeyHigh = sHigh;

            if (mRise && sRise) {
                command("cl_hud_telemetry_net_quality_graph_show 0");
                command("cl_hud_telemetry_frametime_show 0");
                if (randomKey) triggerShortcut("random", "bind");
            } else if (mRise) {
                command("cl_hud_telemetry_net_quality_graph_show 0");
                if (picking) { lastToggle = now; closePicker(); }
                else toggle();
            } else if (sRise) {
                command("cl_hud_telemetry_frametime_show 0");
                if (stopKey) triggerShortcut("stop", "bind");
            }

            if (valid(detKeyPanel)) {
                const dShown = panelShown(detKeyPanel, detKeyParent);
                if (!detReady) {
                    if (now >= detInitAt) {
                        detRest = dShown;
                        detReady = true;
                        detActive = false;
                    }
                } else {
                    const dFlip = dShown !== detRest;
                    if (dFlip && !detActive) {
                        command("cl_hud_telemetry_net_detailed " + (detRest ? "2" : "0"));
                        if (replayKey) triggerShortcut("replay", "bind");
                    }
                    detActive = dFlip;
                }
            }
        }
        function extraKeyTick() {}
        listenForKey(menuKey);
        $.Schedule(0.15, () => rosterPlayback.applyLocalVolume(musicLevel));
        requestPrefs(false);
        let lastFormState = "", checkFormAt = 0;
        function werewolfFormState() {
            if (lobby || !selectedTarget || selectedTarget.name !== "hero_werewolf") return "";
            let tf = "0";
            try {
                const ch = hud.FindChildTraverse("crosshair");
                if (valid(ch)) {
                    const st = [ch];
                    while (st.length) {
                        const p = st.pop();
                        if (!valid(p)) continue;
                        if (p.BHasClass("transformed")) {
                            if (p.BHasClass("active")) { tf = "1"; break; }
                            const kids = p.Children() || [];
                            for (let i = 0; i < kids.length; i++) {
                                if (valid(kids[i]) && kids[i].BHasClass("active")) { tf = "1"; break; }
                            }
                            if (tf === "1") break;
                        }
                        const kids = p.Children() || [];
                        for (let i = 0; i < kids.length; i++) st.push(kids[i]);
                    }
                }
            } catch (_) {}
            let sig = "";
            try {
                const ab = hud.FindChildTraverse("hud_signature") || hud.FindChildTraverse("abilities");
                if (valid(ab)) {
                    const out = [];
                    const st = [ab];
                    while (st.length) {
                        const p = st.pop();
                        if (!valid(p)) continue;
                        if (p.BHasClass("ability_name")) out.push(String(p.text || ""));
                        else {
                            const kids = p.Children() || [];
                            for (let i = kids.length - 1; i >= 0; i--) st.push(kids[i]);
                        }
                    }
                    sig = out.join("|");
                }
            } catch (_) {}
            return tf + "|" + sig;
        }
        function reapplyLocalDance(danceIdx) {
            if (lobby || playing !== danceIdx || !selectedTarget) return;
            const target = selectedTarget;
            const ticket = ++playbackId;
            function stillActive() {
                if (ticket !== playbackId || !current() || playing !== danceIdx || selectedTarget !== target) return false;
                if ((!allowMove && moving()) || root.BHasClass("gShopOpen")) {
                    stop();
                    return false;
                }
                return true;
            }
            $.Schedule(0.12, () => {
                if (!stillActive()) return;
                releaseController(true);
                if (!ensureController()) return;
                const loadDeadline = Date.now() + 1500;
                function waitScene() {
                    if (!stillActive()) return;
                    if (!sceneReady) {
                        if (Date.now() >= loadDeadline) {
                            releaseController(true);
                            return;
                        }
                        $.Schedule(0.025, waitScene);
                        return;
                    }
                    const began = Date.now();
                    let attempts = 0, rejected = 0, syncedAudio = false;
                    function pulse() {
                        if (!stillActive()) return;
                        const now = Date.now();
                        const sent = writeChoice(danceSymbol(danceIdx));
                        if (sent === false) { stop(); return; }
                        attempts++;
                        if (!sent) rejected++;
                        else if (!syncedAudio) {
                            syncedAudio = true;
                            start = now;
                            soundtrack();
                        }
                        if (now - began >= 1800 || attempts >= 55) {
                            if (writeChoice("hold") === false) { stop(); return; }
                            log("Reapplied " + names[danceIdx] + " after form change on scene " + sceneNumber +
                                " writes=" + attempts + " rejected=" + rejected);
                            releaseController(true);
                            return;
                        }
                        $.Schedule(now - began < 320 ? 0.032 : 0.055, pulse);
                    }
                    pulse();
                }
                waitScene();
            });
        }
        function tick() {
            const now = Date.now();
            if (hint.visible && now >= readyUntil) hint.visible = false;
            keyTick(now);
            extraKeyTick(now);
            if (wheel.visible && modal()) hide();
            if (playing < 0) return;
            if (!lobby && now>=checkTargetAt) {
                checkTargetAt=now+100;
                const target=directTarget(false);
                if (!target || !selectedTarget || target.key!==selectedTarget.key) {
                    stop();
                    return;
                }
            }
            if (!lobby && selectedTarget && selectedTarget.name === "hero_werewolf" && now >= checkFormAt) {
                checkFormAt = now + 120;
                const fs = werewolfFormState();
                if (lastFormState && fs && fs !== lastFormState) {
                    log("Werewolf form changed during " + names[playing] + ": " + lastFormState + " -> " + fs);
                    lastFormState = fs;
                    reapplyLocalDance(playing);
                } else if (!lastFormState && fs) {
                    lastFormState = fs;
                }
            }
            if (playOnceMs[playing] && now-start >= playOnceMs[playing]) {
                // In-world clips return through a completion transition.
                // Portraits use the current HUD timer to return to idle.
                silence();
                playing = -1;
                pair.send(-1);
                playbackId++;
                if (lobby) writeChoice("stop");
                releaseController();
                sceneVisibility();
                if (wheel.visible) showPreview(preview);
            } else if (!allowMove && moving()) stop();
            else if (root.BHasClass("gShopOpen") && !lobby) stop();
        }
        function update() {
            if (!current()) {
                pair.close();
                silence();
                releaseController();
                // A replacement HUD already reclaimed the previous cursor.
                if (valid(root) && root.visible) {
                    hide();
                    root.DeleteAsync(0);
                }
                return;
            }
            try { tick(); }
            catch (e) {
                log("input: "+e);
                try { hide(); stop(); } catch (_) {}
            }
            $.Schedule(playing < 0 && !wheel.visible ? 0.050 : 0.016,update);
        }
        log("HUD ready, mouse wheel enabled / short-lived scene test");
        update();
    }
    function boot() {
        try { mount(); }
        catch (e) { log("mount failed: "+e); }
    }
    $.Schedule(0.05, boot);
})();
