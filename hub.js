// Shared by the hub and every app: offline support, and a grown-up-only way
// back to the hub. Any element with data-hub-exit must be pressed and held
// (about 1.5 seconds) to leave, so a quick toddler tap does nothing.
(function () {
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }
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
  function init() { Array.prototype.forEach.call(document.querySelectorAll("[data-hub-exit]"), wire); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
