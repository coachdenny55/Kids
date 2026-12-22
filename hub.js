// Shared by the hub and every app: offline support, and a grown-up-only way
// back to the hub. Any element with data-hub-exit must be pressed and held
// (about 1.5 seconds) to leave, so a quick toddler tap does nothing.
// Optional kid home button: a grey house beside each app's gear (or inside an
// element marked data-hub-home-slot) that goes to the hub with one tap. A
// grown-up turns it on or off just above the hold-for-all-apps button in any app's
// menu; the choice is shared by every app and kept on this device. Off by default.
(function () {
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  // One set of simple, flat, single-color grey icons for every app's grown-up
  // controls: the settings gear and the sound speaker (a line through it = off).
  // Use: el.innerHTML = HubIcons.svg("gear" | "home" | "sound" | "sound-off").
  var GEAR = "M19.96 10.02L22.85 10.19L22.85 13.81L19.96 13.98L19.03 16.23L20.95 18.4L18.4 20.95L16.23 19.03L13.98 19.96L13.81 22.85L10.19 22.85L10.02 19.96L7.77 19.03L5.6 20.95L3.05 18.4L4.97 16.23L4.04 13.98L1.15 13.81L1.15 10.19L4.04 10.02L4.97 7.77L3.05 5.6L5.6 3.05L7.77 4.97L10.02 4.04L10.19 1.15L13.81 1.15L13.98 4.04L16.23 4.97L18.4 3.05L20.95 5.6L19.03 7.77Z" +
    "M12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z";
  var HOUSE = "M12 2.4L1.3 11.7l1.6 1.8 1.6-1.4V21.6h5.8v-6.2h3.4v6.2h5.8V12.1l1.6 1.4 1.6-1.8Z";
  var SPEAKER = "M2.5 8.5h4.2L12.5 3.8v16.4L6.7 15.5H2.5Z";
  var WAVES = "M15.6 8.6a4.8 4.8 0 0 1 0 6.8M18.6 5.6a9 9 0 0 1 0 12.8";
  var maskN = 0;
  function svg(name) {
    var body;
    if (name === "gear") {
      body = '<path fill="currentColor" fill-rule="evenodd" d="' + GEAR + '"/>';
    } else if (name === "home") {
      body = '<path fill="currentColor" d="' + HOUSE + '"/>';
    } else if (name === "sound") {
      body = '<path fill="currentColor" d="' + SPEAKER + '"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="' + WAVES + '"/>';
    } else {
      // Muted: the speaker and its waves, with a gap cut around one diagonal line.
      var id = "hubmute" + (++maskN);
      body = '<mask id="' + id + '"><rect width="24" height="24" fill="#fff"/><path d="M3 3L21 21" stroke="#000" stroke-width="5.5" stroke-linecap="round"/></mask>' +
        '<g mask="url(#' + id + ')"><path fill="currentColor" d="' + SPEAKER + '"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="' + WAVES + '"/></g>' +
        '<path d="M3 3L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
    }
    return '<svg class="hub-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + "</svg>";
  }
  window.HubIcons = { GREY: "#8e8e93", svg: svg };

  // Recorded sounds, shared by every app. Files live in sounds/ (short mono .mp3,
  // which every iPad plays) and are listed in SOUND_FILES in apps.js, so the
  // service worker keeps them for offline use. Each file is fetched and decoded
  // once, into the app's own Web Audio context.
  //   HubSounds.load(ctx, ["sounds/a.mp3", ...], done)  // done() when all tried
  //   HubSounds.play(ctx, "sounds/a.mp3", {gain: .5, rate: 1, when: 0, dest: node})
  // Call load(null, [...]) as the page opens: with no ctx the files are decoded
  // without an AudioContext, which the iPad only allows after a touch, so even
  // the very first tap has its real sound ready.
  // play() returns the playing source (call .stop() to cut it), or null if the
  // file isn't ready yet (it starts loading then, so the next tap works).
  var sbufs = {}, swait = {};
  var offCtx = null;
  function decoder() {
    if (!offCtx) offCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    return offCtx;
  }
  function loadOne(ctx, url, cb) {
    if (sbufs[url]) { if (cb) cb(sbufs[url]); return; }
    if (swait[url]) { if (cb) swait[url].push(cb); return; }
    swait[url] = cb ? [cb] : [];
    function done(b) {
      var list = swait[url]; if (!list) return; delete swait[url];
      if (b) sbufs[url] = b;
      list.forEach(function (f) { f(b || null); });
    }
    var x = new XMLHttpRequest();
    x.open("GET", url, true); x.responseType = "arraybuffer";
    x.onload = function () {
      if (x.status && x.status !== 200) { done(null); return; }
      // Callback form: older iPads don't return a promise from decodeAudioData.
      try { var p = (ctx || decoder()).decodeAudioData(x.response, done, function () { done(null); }); if (p && p.catch) p.catch(function () {}); }
      catch (e) { done(null); }
    };
    x.onerror = function () { done(null); };
    x.send();
  }
  function loadAll(ctx, urls, cb) {
    var left = urls.length; if (!left) { if (cb) cb(); return; }
    urls.forEach(function (u) { loadOne(ctx, u, function () { if (--left === 0 && cb) cb(); }); });
  }
  function play(ctx, url, o) {
    o = o || {}; var b = sbufs[url];
    if (!b) { loadOne(ctx, url); return null; }
    try {
      var s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; if (o.rate) s.playbackRate.value = o.rate;
      g.gain.value = o.gain == null ? 1 : o.gain;
      s.connect(g); g.connect(o.dest || ctx.destination);
      s.start(o.when || 0);
      return s;
    } catch (e) { return null; }
  }
  // Denny's picks (Road Trip sound picker, Dec 2026): the same real recording for the same thing in every app.
  // Each list starts with his starred favorite, then the others he hearted. pick(key) gives the next file in the
  // list each time (round and round), so tapping the same cow again plays the next moo. Every file here is in
  // SOUND_FILES in apps.js, so it works offline.
  var PICKS = {
    car: ["car-horn-hilux"], truck: ["truck-air-horn"], tractor: ["tractor-horn-1"], train: ["train-horn-freight"],
    police: ["siren-wail"], ambulance: ["siren-yelp"], fire: ["siren-fire-la"],
    cow: ["animal-cow", "animal-cow-5", "animal-cow-4"], horse: ["animal-horse", "animal-horse-5"], pig: ["animal-pig-snorts"],
    chicken: ["animal-chicken-4", "animal-rooster", "animal-chicken-3"], sheep: ["animal-sheep-2", "animal-sheep-3"],
    goat: ["animal-goat-4", "animal-goat-5"], ducks: ["animal-ducks-3"], owl: ["animal-owl-3"], dog: ["animal-dog-2"],
    gull: ["animal-gull-2"], pigeon: ["animal-pigeon-dove"]
  };
  var pickAt = {};
  function url(n) { return "sounds/" + n + ".mp3"; }
  // urls for some keys (or all), to load ahead of time
  function pickUrls(keys) { var out = []; (keys || Object.keys(PICKS)).forEach(function (k) { (PICKS[k] || []).forEach(function (n) { out.push(url(n)); }); }); return out; }
  // the file to play now for key, or null; advance only once it has played (call pickDone)
  function pickNow(key) { var l = PICKS[key]; return l ? url(l[(pickAt[key] || 0) % l.length]) : null; }
  function pickDone(key) { pickAt[key] = (pickAt[key] || 0) + 1; }
  window.HubSounds = { load: loadAll, play: play, ready: function (u) { return !!sbufs[u]; },
    PICKS: PICKS, pickUrls: pickUrls, pickNow: pickNow, pickDone: pickDone };

  // One sound rule for every app (Denny, Dec 2026): sound always starts on, and the
  // only switch is Sound On/Off in each grown-up menu. Off is not saved; it lasts
  // until the app closes. Off also hands the iPad's audio back, so music from
  // another app keeps playing: Web Audio is suspended, speech and media stop, and
  // the page's audio session becomes "ambient" (mixes with others, never
  // interrupts them). On uses "playback" so sound works with the silent switch on.
  //   HubAudio.session()        // before starting sound: sets the session type
  //   HubAudio.set(on, ctx)     // the menu switch; ctx = the app's AudioContext
  //   HubAudio.quiet(e)         // true for touches on the gear or grown-up menu,
  //                             // which must not wake sound (or stop the music)
  var soundOn = true;
  function session() {
    try { if (navigator.audioSession) navigator.audioSession.type = soundOn ? "playback" : "ambient"; } catch (e) {}
  }
  function setSound(on, ctx) {
    soundOn = !!on;
    if (!soundOn) {
      try { if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) {}
      Array.prototype.forEach.call(document.querySelectorAll("audio,video"), function (m) { try { m.pause(); } catch (e) {} });
    }
    try {
      if (ctx && ctx.state !== "closed") {
        var p = soundOn ? ctx.resume() : ctx.suspend();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    session();
  }
  var QUIET = "#gear,#ring,#menu,#settings,#open-settings,[data-hub-quiet]", quietDown = false;
  function inQuiet(e) { var t = e && e.target; return !!(t && t.closest && t.closest(QUIET)); }
  // A touch that started on the gear stays quiet through its lift and click,
  // even though by then the grown-up menu has opened under the finger.
  ["pointerdown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { quietDown = inQuiet(e); }, { capture: true, passive: true });
  });
  function quiet(e) {
    if (inQuiet(e)) return true;
    var ty = e && e.type;
    return quietDown && (ty === "pointerup" || ty === "touchend" || ty === "click");
  }
  window.HubAudio = { session: session, set: setSound, quiet: quiet, on: function () { return soundOn; } };

  var HOLD_MS = 1500;
  var css = document.createElement("style");
  css.textContent =
    "[data-hub-exit]{position:relative;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}" +
    "[data-hub-exit]::before{content:'';position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(0,0,0,.12);pointer-events:none}" +
    "[data-hub-exit].holding::before{width:100%;transition:width " + HOLD_MS + "ms linear}";
  document.head.appendChild(css);
  function goHub() { location.href = "./"; }
  function wire(el) {
    var t = 0;
    function cancel() { clearTimeout(t); el.classList.remove("holding"); }
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault(); e.stopPropagation();
      cancel(); void el.offsetWidth; el.classList.add("holding");
      t = setTimeout(function () { el.classList.remove("holding"); goHub(); }, HOLD_MS);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { el.addEventListener(n, cancel); });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    // Keyboard users (Enter or Space) go straight back.
    el.addEventListener("click", function (e) { if (e.detail === 0) goHub(); });
  }
  // Rotation safety net. Right after the iPad turns, Safari (most of all a Home
  // Screen app) can fire "resize" while innerWidth/innerHeight still hold the
  // old size, so an app would draw sideways until the next resize. Look again a
  // few times after a turn, and fire "resize" once more if the size changed.
  var seenW = window.innerWidth, seenH = window.innerHeight;
  window.addEventListener("resize", function () { seenW = window.innerWidth; seenH = window.innerHeight; });
  function recheck() {
    if (window.innerWidth !== seenW || window.innerHeight !== seenH) window.dispatchEvent(new Event("resize"));
  }
  function turned() { [100, 300, 700, 1200].forEach(function (t) { setTimeout(recheck, t); }); }
  window.addEventListener("orientationchange", turned);
  if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", turned);

  // ---- Kid home button (grown-up setting, shared by all apps) ----
  var HOME_KEY = "hub.kidHome";
  // On unless a grown-up has chosen Off (nothing saved = On).
  function kidHomeOn() { try { return localStorage.getItem(HOME_KEY) !== "off"; } catch (e) { return true; } }
  css.textContent +=
    "#hubHome{position:fixed;border:0;margin:0;padding:0;background:none;border-radius:50%;color:#8e8e93;display:flex;align-items:center;justify-content:center;" +
    "opacity:.9;transition:opacity 1.5s;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;cursor:pointer}" +
    "#hubHome.dim{opacity:.4}#hubHome.press{opacity:.55;transition:none}#hubHome[hidden]{display:none}" +
    "#hubHome svg{width:64%;height:64%;display:block}" +
    ".hub-home-in{display:inline-flex;align-items:center;justify-content:center}.hub-home-in .hub-icon{width:22px;height:22px;display:block;color:#8e8e93}" +
    ".hub-kidhome{margin:14px 0 4px;text-align:left}" +
    ".hub-kidhome-h{font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#667;margin:0 0 8px}" +
    ".hub-kidhome-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
    ".hub-kidhome-row button{font:inherit;font-size:15px;font-weight:600;padding:10px 4px;border-radius:16px;border:3px solid #dde;background:#f4f6fa;color:#223;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}" +
    ".hub-kidhome-row button .hub-icon{width:22px;height:22px;color:#8e8e93}" +
    ".hub-kidhome-row button.sel{border-color:#2a7de1;background:#e4f0ff}" +
    ".hub-kidhome-tip{font-size:13px;color:#889;margin-top:8px;line-height:1.45}";
  var homeBtn = null, homeGear = null, homeSlot = null;
  function placeHome() {
    if (!homeBtn) return;
    var on = kidHomeOn();
    if (homeSlot) { homeSlot.style.display = on ? "" : "none"; return; }
    var r = homeGear.getBoundingClientRect(), cs = getComputedStyle(homeGear);
    // Follow the gear: hidden with it (?nogear), dimmed with it (it fades to 40%).
    if (!on || !r.width || cs.display === "none" || cs.visibility === "hidden") { homeBtn.hidden = true; return; }
    homeBtn.hidden = false;
    var gap = Math.round(r.width * 0.18);
    homeBtn.style.left = Math.round(r.right + gap) + "px";
    homeBtn.style.top = Math.round(r.top) + "px";
    homeBtn.style.width = Math.round(r.width) + "px";
    homeBtn.style.height = Math.round(r.height) + "px";
    homeBtn.style.zIndex = cs.zIndex === "auto" ? "5" : cs.zIndex;
    homeBtn.classList.toggle("dim", homeGear.classList.contains("dim"));
  }
  function makeHome() {
    homeGear = document.getElementById("gear");
    homeSlot = document.querySelector("[data-hub-home-slot]");
    if (!homeGear && !homeSlot) return; // the hub itself, or a page without grown-up controls
    if (homeSlot) homeGear = null;
    homeBtn = document.createElement("button");
    homeBtn.type = "button"; homeBtn.id = "hubHome";
    homeBtn.setAttribute("aria-label", "All apps");
    homeBtn.innerHTML = svg("home");
    homeBtn.hidden = true;
    // One tap, child-sized. Keep the touch from reaching the app underneath
    // (no pop, honk or drawing), and only go if the finger lifts on the house.
    var pressed = false;
    homeBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); pressed = true; homeBtn.classList.add("press"); });
    homeBtn.addEventListener("pointerup", function (e) { e.preventDefault(); e.stopPropagation(); var go = pressed; pressed = false; homeBtn.classList.remove("press"); if (go && kidHomeOn()) goHub(); });
    ["pointercancel", "pointerleave"].forEach(function (n) { homeBtn.addEventListener(n, function () { pressed = false; homeBtn.classList.remove("press"); }); });
    ["touchstart", "touchend", "mousedown", "click"].forEach(function (n) { homeBtn.addEventListener(n, function (e) { e.stopPropagation(); if (n === "click" && e.detail === 0 && kidHomeOn()) goHub(); }); });
    homeBtn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    if (homeSlot) { homeBtn.id = "hubHomeIn"; homeBtn.hidden = false; homeBtn.className = "ctl hub-home-in"; homeSlot.appendChild(homeBtn); }
    else {
      document.body.appendChild(homeBtn);
      if (window.MutationObserver) new MutationObserver(placeHome).observe(homeGear, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
      window.addEventListener("resize", function () { placeHome(); setTimeout(placeHome, 120); });
      window.addEventListener("load", placeHome);
    }
    placeHome();
  }
  // The grown-up choice, added just above every hold-for-all-apps button.
  var homeSets = [];
  function paintSets() {
    var on = kidHomeOn();
    homeSets.forEach(function (row) {
      row.children[0].className = on ? "" : "sel"; row.children[0].setAttribute("aria-pressed", on ? "false" : "true");
      row.children[1].className = on ? "sel" : ""; row.children[1].setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function setKidHome(on) {
    try { localStorage.setItem(HOME_KEY, on ? "on" : "off"); } catch (e) {}
    paintSets(); placeHome();
  }
  function addSetting(exitEl) {
    var box = document.createElement("div"); box.className = "hub-kidhome";
    box.innerHTML = '<div class="hub-kidhome-h">Home button for your child</div>' +
      '<div class="hub-kidhome-row" role="group" aria-label="Home button for your child">' +
      '<button type="button">Off</button><button type="button">' + svg("home") + 'On</button></div>' +
      '<div class="hub-kidhome-tip">On: a grey house ' + (homeSlot ? "beside Settings" : "beside the gear") +
      ' takes one tap back to all apps, so your child can pick another app. Off: only the hold button below leaves. ' +
      'This one choice applies to every app on this device. Turn it off to keep your child in one app.</div>';
    var row = box.children[1];
    row.children[0].addEventListener("click", function () { setKidHome(false); });
    row.children[1].addEventListener("click", function () { setKidHome(true); });
    homeSets.push(row);
    exitEl.parentNode.insertBefore(box, exitEl);
  }
  // Another app open in a second tab changed the choice.
  window.addEventListener("storage", function (e) { if (e.key === HOME_KEY) { paintSets(); placeHome(); } });
  window.addEventListener("pageshow", function () { paintSets(); placeHome(); });

  function init() {
    var exits = document.querySelectorAll("[data-hub-exit]");
    Array.prototype.forEach.call(exits, wire);
    makeHome();
    Array.prototype.forEach.call(exits, addSetting);
    paintSets();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
