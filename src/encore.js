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
        function applyLocalVolume(pct) {
            try {
                const handle = PlayUISoundEvent("Encore.LocalVol." + snapVolume(pct));
                $.Schedule(0.35, () => {
                    try { if (handle != null) StopUISoundEvent(handle); } catch (_) {}
                });
            } catch (e) {
                log("Volume change failed " + e);
            }
        }

        let playing = -1, playbackId = 0, allowMove = false, lastToggle = -Infinity;
        let pendingSwitch = false;
        let music = null, musicLevel = 50;
        function silence() {
            if (music===null) return;
            try { StopUISoundEvent(music); } catch (e) { log("Music stop: "+e); }
            music = null;
        }
        function soundtrack() {
            silence();
            if (playing<0) return;
            if (recorded && recorded.indexOf(playing)<0) return;
            applyLocalVolume(musicLevel);
            if (!musicLevel) return;
            const event = "Encore.LocalMusic.D"+playing;
            try {
                music = PlayUISoundEvent(event);
                log("Music event "+event+" handle "+music);
            } catch (e) { log("Music unavailable: "+e); }
        }
        const CLOSE = -2, MOVE = -3, STOP = -4, BIND = -7;
        const BIND_RANDOM = -10, BIND_REPLAY = -11, BIND_STOP = -12;
        const bindActions = {[BIND]:"menu", [BIND_RANDOM]:"random", [BIND_REPLAY]:"replay", [BIND_STOP]:"stop"};
        const RANDOM = -8, REPLAY = -9;
        let lastEmote = -1;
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
        function directTarget(trace, failure) {
            try {
                for (let p=host;valid(p);p=p.GetParent()) {
                    if (p.BHasClass("watching_broadcast") || p.BHasClass("replay_playback")) return "";
                }
                const top=hud.FindChildTraverse("TopBar");
                if (!valid(top)) return "";
                // Walk the actual roster, including hidden Hideout panels. Skip
                // children of player rows so extra badges are never candidates.
                const stack=[top], heroes={};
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
                            local={slot:p.id,hero:id};
                        }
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
                return {name:target,key:local.slot+"/"+local.hero+"/"+target};
            } catch (e) { log("Local slot unavailable: "+e); }
            return "";
        }
        // false means the local target is unsafe. null means a rejected scene write.
        function writeChoice(value) {
            try {
                if (!valid(controller) || !sceneReady || !selectedTarget) return false;
                const currentTarget=directTarget(false);
                if (!currentTarget || currentTarget.key!==selectedTarget.key) return false;
                const local=currentTarget.name;
                return controller.SetAG2ControlParameterSymbol(local,"emote","footlights_"+value)===false ? null : true;
            } catch (e) {
                log("Animation selection unavailable: "+e);
                return null;
            }
        }
        // END SCENE ADAPTER
        let sceneNumber=0;
        function releaseController(keepTarget=false) {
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
            closePicker();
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
            silence();
            lastFormState = "";
            const active = playing >= 0 || pendingSwitch;
            pendingSwitch=false;
            const ticket = ++playbackId;
            playing = -1;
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
        function updateMovementMode() {
            const ticket=++playbackId, target=selectedTarget;
            if (!target || !ensureController()) { stop(); return; }
            const deadline=Date.now()+1500;
            function apply() {
                if (ticket!==playbackId || !current() || target!==selectedTarget) return;
                if (!sceneReady && Date.now()<deadline) { $.Schedule(.025,apply); return; }
                if (!writeChoice(allowMove ? "unlock" : "lock")) { stop(); return; }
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

        function replayEmote() {
            if (lastEmote === -1) return;
            choose(lastEmote);
        }

        function randomEmote() {
            let choice = Math.floor(Math.random() * names.length);
            let attempts = 0;
            while (choice === playing || unavailable(choice)) {
                attempts++;
                if (attempts > 50) return -1;
                choice = Math.floor(Math.random() * names.length);
            }
            return choice;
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
                const choice = randomEmote();
                if (choice >= 0) choose(choice, true);
            } else if (action === "replay" && lastEmote >= 0) {
                choose(lastEmote, true);
            }
        }
        function requestDance(i,target) {
            const switching = !lobby && (playing>=0 || pendingSwitch) && selectedTarget && selectedTarget.key===target.key;
            pendingSwitch=!!switching;
            if (switching) log("Switch "+(names[playing]||"pending")+" -> "+names[i]+" on scene "+sceneNumber);
            const ticket = ++playbackId;
            if (!lobby) selectedTarget=target;
            silence();
            playing = -1;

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
                    const sent=writeChoice((allowMove ? "move" : "dance")+i);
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
                        lastFormState = werewolfFormState();
                        checkFormAt = Date.now() + 120;
                        lastEmote = i;
                        soundtrack();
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
            if (!switching) { begin(); return; }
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
                finishing = true;
                mouseDown = -1;
                const id = ++releaseId;
                // Keep Mouse1 in Panorama through the release and activation
                // events. Returning the cursor inside onmouseup can leak a shot.
                $.Schedule(.045,()=>{
                    if (releaseId !== id || !current() || !wheel.visible) return;
                    finishing = false;
                    if (picking && bindActions[i]!==editingBind) closePicker();
                    if (modal() || i === CLOSE) hide();
                    else if (i === PREV || i === NEXT) changePage(i === NEXT ? 1 : -1);
                    else if (i === STOP) { hide(); stop(true); }
                    else if (i === REPLAY) replayEmote();
                    else if (i === RANDOM) {
                        const choice = randomEmote();
                        if (choice >= 0) choose(choice);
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
                    } else if (slot(i)<names.length) choose(slot(i));
                });
                return true;
            }
            p.SetPanelEvent("onmousedown",()=>{
                if (wheel.visible && !finishing) {
                    mouseDown = i;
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
            p.hittest = true;
            wedges.push({panel:p,i:i});
            p.style.backgroundColor = "#ffffff01";
            p.SetPanelEvent("onmouseover",()=>{ if (wheel.visible) showPreview(i); });
            p.SetPanelEvent("onmouseout",()=>{ if (wheel.visible && preview === i) showPreview(-1); });
            bindClick(p,i);
        }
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
        let revision = 0, volumeEdited = false, moveEdited = false, refreshVolume = null;
        const registered = {};
        let ignoreShortcutUntil = 0;
        const lastShortcutAt = { random: 0, replay: 0, stop: 0 };
        function triggerShortcut(action, source) {
            if (!current() || picking || modal()) return;
            const now = Date.now();
            if (now < ignoreShortcutUntil) return;
            if (now - (lastShortcutAt[action] || 0) < 220) return;
            lastShortcutAt[action] = now;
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
        const settingsURL = "https://devvenheimer.github.io/DeadlockEncore/settings.html?shortcuts=3";
        function listenForKey(key) {
            if (!key || registered[key]) return;
            try {
                $.RegisterKeyBind("", keyCode(key), ()=>{
                    if (!current() || picking || finishing) return;
                    if (menuKey===key) toggle();
                    else if (Date.now() >= ignoreShortcutUntil) handleEmoteKey(key);
                });
                registered[key] = true;
            } catch (_) {}
        }
        function reservedKey(key) {
            return key==="W" || key==="A" || key==="S" || key==="D";
        }
        function keyTaken(key) {
            return key === menuKey || key === randomKey || key === replayKey || key === stopKey;
        }
        function prefs() { return {key:menuKey,volume:musicLevel,move:allowMove,random:randomKey,replay:replayKey,stop:stopKey}; }
        function validPrefs(p) {
            return p && menuKeys.indexOf(p.key)>=0 && typeof p.move==="boolean"
                && typeof p.volume==="number" && p.volume>=0 && p.volume<=100 && p.volume%5===0;
        }
        function storageError() {
            pending = null;
            if (valid(prefsPanel)) prefsPanel.DeleteAsync(0);
            prefsPanel=null;
            offline = true;
            closePicker();
            paintButtons();
            log("Settings unavailable. Use Menu key to retry.");
            const attempt=revision;
            if (!prefsReady) $.Schedule(20,()=>{
                if (current() && offline && revision===attempt) requestPrefs(false);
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
                    if (!volumeEdited && musicLevel!==p.volume) {
                        musicLevel=p.volume;
                        applyLocalVolume(musicLevel);
                        if (refreshVolume) refreshVolume();
                        if (playing>=0 && musicLevel>0 && music===null) soundtrack();
                    }
                }
                if (hint.text.indexOf("   /   DEADLOCK ENCORE")>=0) hint.text=menuKey+"   /   DEADLOCK ENCORE";
                if (p===null && response.fresh===true) {
                    command("cl_hud_telemetry_net_quality_graph_show 0");
                    command('bind M "cl_hud_telemetry_net_quality_graph_show 2"');
                    log("First setup bound M");
                    requestPrefs(true);
                } else if (volumeEdited || moveEdited || (p && reservedKey(p.key))) saveSoon();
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
        function requestPrefs(save) {
            if (!current()) return;
            try {
                if (!valid(prefsPanel) || offline) {
                    if (valid(prefsPanel)) prefsPanel.DeleteAsync(0);
                    prefsPanel=box(make("CitadelHTMLPanel",root,"EncoreStorage"),2,2,0,0);
                    prefsPanel.style.opacity="0.01";
                    $.RegisterEventHandler("HTMLTitle",prefsPanel,onPrefs);
                }
                offline=false;
                const request={n:++revision};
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
            const fontSz = 17;
            const text = label(p,id+"Text","",0,Math.round((h-22)/2),196,24,fontSz,"#ffffff");
            function paint(hover) {
                const on = (action === MOVE && allowMove) || (picking && bindActions[action]===editingBind);
                const isStop = action === STOP;
                const accent = isStop ? "#ff969e" : "#75cfff";
                p.style.border = "2px solid " + (hover ? "#ffffff" : accent);
                p.style.backgroundColor = isStop ? (hover ? "#9d3347" : "#331d30f5")
                    : on ? (hover ? "#168ddc" : "#0969ad") : (hover ? "#1d4978" : "#101c34f5");
                text.text = action === RANDOM ? "Random Dance" :
                    action === REPLAY ? "Replay Last" :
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
        const paintBind = button("EncoreBind",BIND,96,42);
        const paintRandom = button("EncoreRandom",RANDOM,224,42);
        const paintReplay = button("EncoreReplay",REPLAY,274,42);
        let extraOpen = false;
        const extraToggle = box(make("Panel", actions, "EncoreExtraToggle"), 236, 40, 0, 34);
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

        const extraPanel = box(make("Panel", actions, "EncoreExtraPanel"), 236, 122, 0, 80);
        extraPanel.style.borderRadius = "8px";
        extraPanel.style.border = "2px solid #75cfff";
        extraPanel.style.backgroundColor = "#0c1629f2";
        extraPanel.visible = false;
        extraPanel.hittest = true;
        extraPanel.hittestchildren = true;
        extraPanel.SetPanelEvent("onmousedown", consume);
        extraPanel.SetPanelEvent("onmouseup", consume);

        function setExtraOpen(open) {
            extraOpen = !!open;
            extraPanel.visible = extraOpen;
            if (!extraOpen && picking && editingBind !== "menu") closePicker();
            paintExtraToggle(false);
        }
        function bindSetting(panel, apply) {
            let down = false, consumed = false;
            function activate() {
                if (!consumed && wheel.visible && !finishing && !modal()) {
                    consumed = true;
                    $.Schedule(.06, () => { consumed = false; });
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

        function paintButtons() {
            paintMove(false); paintStop(false); paintBind(false); paintRandom(false); paintReplay(false);
            paintExtraToggle(false); paintRandomKey(false); paintReplayKey(false); paintStopKey(false);
        }
        paintButtons();
        changePage(0);
        sceneControls(actions);
        let volumeBuilt = false;
        // The optional native slider
        // is created after the shortcut has opened the wheel and acquired the cursor.
        function buildVolume() {
            const volumeBox = box(make("Panel",actions,"EncoreMusic"),196,70,844,180);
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
                log("Music "+v+"%");
                musicLevel = v;
                applyLocalVolume(v);
                if (v>0 && playing>=0 && music===null) soundtrack();
            }
            syncLocalSlider = makeNativeSlider(
                volumeBox, "EncoreVolume", 164, 14, 45, 41,
                musicLevel,
                (v) => setVolume(v, false)
            );
            refreshVolume=()=>setVolume(musicLevel,true);
            refreshVolume();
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
            if (now >= findAt && (!valid(keyPanel) || !valid(stopKeyPanel) || !valid(detKeyPanel))) {
                findAt = now + 1500;
                if (!valid(keyPanel)) {
                    keyPanel = hud.FindChildTraverse("net_quality_in_graph");
                    keyParent = valid(keyPanel) ? keyPanel.GetParent() : null;
                    if (valid(keyPanel)) keyHigh = panelShown(keyPanel, keyParent);
                }
                if (!valid(stopKeyPanel)) {
                    stopKeyPanel = hud.FindChildTraverse("frame_time_label");
                    stopKeyParent = valid(stopKeyPanel) ? stopKeyPanel.GetParent() : null;
                    if (valid(stopKeyPanel)) stopKeyHigh = panelShown(stopKeyPanel, stopKeyParent);
                }
                if (!valid(detKeyPanel)) {
                    detKeyPanel = hud.FindChildTraverse("net_numbers_detailed");
                    detKeyParent = valid(detKeyPanel) ? detKeyPanel.GetParent() : null;
                    detReady = false;
                    detActive = false;
                }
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
        listenForKey(menuKey);
        $.Schedule(0.15, () => applyLocalVolume(musicLevel));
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
                        const sent = writeChoice((allowMove ? "move" : "dance") + danceIdx);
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
