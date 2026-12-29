// Boot: theme/lang before first paint (extracted for CSP)
(function(){
  try {
    var root = document.documentElement;
    var raw = localStorage.getItem("cal_cfg_v4");
    var c = raw ? JSON.parse(raw) : {};
    var lang = c.lang || "fa";
    root.lang = lang;
    root.dir = (lang === "en") ? "ltr" : "rtl";
    var ua = navigator.userAgent || "";
    var isApple = /iPhone|iPad|iPod|Macintosh/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var defUi = isApple ? "ios26" : (/Android/i.test(ua) ? "android17" : "classic");
    var ui = c.ui || defUi;
    if (c.autoFestive !== false) {
      var now = new Date(), gm = now.getMonth() + 1, gd = now.getDate();
      // Same windows as festive-theme.js getAutoFestiveThemeId(), so the
      // first paint already matches the detected occasion theme (the old
      // narrower boot windows missed e.g. Dec 26-30 and Farvardin 7-13).
      if ((gm === 12 && gd >= 24) || (gm === 1 && gd <= 2)) ui = "christmas";
      else if (gm === 12 && (gd === 20 || gd === 21)) ui = "yalda";
      else if ((gm === 3 && gd >= 19) || (gm === 4 && gd <= 2)) ui = "nowruz";
    }
    var sysDark = (window.AndroidBridge && typeof window.AndroidBridge.isSystemDarkMode === "function")
      ? !!window.AndroidBridge.isSystemDarkMode()
      : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var darkOnly = (ui === "cyber" || ui === "amoled" || ui === "yalda" || ui === "glassdark" || ui === "brutal");
    var isDark = darkOnly || (c.systemSync ? sysDark : (c.theme === "dark" || ((c.theme === "auto" || !c.theme) && sysDark)));
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    root.setAttribute("data-ui", ui);
    var cols = [["#1B6EF3","#60A5FA"],["#0D9488","#2DD4BF"],["#7C3AED","#A78BFA"],["#E11D48","#FB7185"],["#D97706","#FBBF24"],["#16A34A","#4ADE80"]];
    var isFest = (ui === "nowruz" || ui === "christmas" || ui === "yalda" || ui === "birthday");
    if (!isFest) {
      var pair = cols[Number(c.color) || 0] || cols[0];
      var pri = isDark ? pair[1] : pair[0];
      root.style.setProperty("--pri", pri);
      root.style.setProperty("--pri-bg", pri + "26");
    }
    var fs = Math.max(90, Math.min(118, Number(c.fontScale) || Number(localStorage.getItem("smartcal_font_scale")) || 100));
    root.style.setProperty("--font-scale", String(+(fs/100).toFixed(3)));
    root.style.setProperty("--nav-scale", String(+(Math.min(fs,106)/100).toFixed(3)));
    window.__bootLang = lang;
  } catch (e) {}
})();
