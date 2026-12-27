// Splash titles (extracted for CSP)
(function(){
  var l = window.__bootLang || "fa";
  var tEl = document.getElementById("splashAppTitle");
  var mEl = document.getElementById("splashMetaRow");
  if (tEl) tEl.textContent = l === "en" ? "Smart Cal" : (l === "ku" ? "ڕۆژژمێری زیرەک • Smart Cal" : "تقویم هوشمند • Smart Cal");
  if (mEl) mEl.textContent = l === "en" ? "Smart All-in-One Calendar" : (l === "ku" ? "ڕۆژژمێری زیرەکی گشتی" : "تقویم هوشمند جامع");
})();
window.__splashStartMs = Date.now();
window.__dismissSmartSplash = function() {
  if (window.__splashDone) return;
  window.__splashDone = true;
  var isExtPopup = (window.__SMARTCAL_PLATFORM__ === "chrome");
  var elapsed = Date.now() - (window.__splashStartMs || 0);
  var waitMs = isExtPopup ? 0 : Math.max(0, 180 - elapsed);
  setTimeout(function() {
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        document.body.classList.remove("app-booting");
        var sp = document.getElementById("smartSplash");
        if (sp) {
          sp.classList.add("hide");
          setTimeout(function() { if (sp && sp.parentNode) sp.remove(); }, 360);
        }
      });
    });
  }, waitMs);
};
// Fast safety fallback (1.0s max)
setTimeout(function(){ if (window.__dismissSmartSplash) window.__dismissSmartSplash(); }, 1000);
