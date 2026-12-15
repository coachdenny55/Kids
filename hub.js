// Shared by the hub and every app: offline support, and a grown-up-only way
// back to the hub. Any element with data-hub-exit must be pressed and held
// (about 1.5 seconds) to leave, so a quick toddler tap does nothing.
(function () {
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
  // One set of simple, flat, single-color grey icons for every app's grown-up
  // controls: the settings gear and the sound speaker (a line through it = off).
  // Use: el.innerHTML = HubIcons.svg("gear" | "sound" | "sound-off").
  var GEAR = "M19.96 10.02L22.85 10.19L22.85 13.81L19.96 13.98L19.03 16.23L20.95 18.4L18.4 20.95L16.23 19.03L13.98 19.96L13.81 22.85L10.19 22.85L10.02 19.96L7.77 19.03L5.6 20.95L3.05 18.4L4.97 16.23L4.04 13.98L1.15 13.81L1.15 10.19L4.04 10.02L4.97 7.77L3.05 5.6L5.6 3.05L7.77 4.97L10.02 4.04L10.19 1.15L13.81 1.15L13.98 4.04L16.23 4.97L18.4 3.05L20.95 5.6L19.03 7.77Z" +
    "M12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z";
  var SPEAKER = "M2.5 8.5h4.2L12.5 3.8v16.4L6.7 15.5H2.5Z";
  var WAVES = "M15.6 8.6a4.8 4.8 0 0 1 0 6.8M18.6 5.6a9 9 0 0 1 0 12.8";
  var maskN = 0;
  function svg(name) {
    var body;
    if (name === "gear") {
      body = '<path fill="currentColor" fill-rule="evenodd" d="' + GEAR + '"/>';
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
  // play() returns the playing source (call .stop() to cut it), or null if the
  // file isn't ready yet (it starts loading then, so the next tap works).
  var sbufs = {}, swait = {};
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
      try { var p = ctx.decodeAudioData(x.response, done, function () { done(null); }); if (p && p.catch) p.catch(function () {}); }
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
  window.HubSounds = { load: loadAll, play: play, ready: function (url) { return !!sbufs[url]; } };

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

  function init() { Array.prototype.forEach.call(document.querySelectorAll("[data-hub-exit]"), wire); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
