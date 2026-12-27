// Extracted from app.js (modularization)
// =========================================================================
// ADAPTIVE PLATFORM, SCREEN & KEYBOARD ENGINE
// =========================================================================
(function initAdaptiveEnvironment() {
  function detectPlatformAndViewport() {
    const ua = navigator.userAgent || "";
    const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    let os = "linux";
    if (/iPhone|iPad|iPod/i.test(ua) || isIPadOS) os = "ios";
    else if (/Android/i.test(ua)) os = "android";
    else if (/Macintosh|Mac OS X/i.test(ua)) os = "macos";
    else if (/Windows/i.test(ua)) os = "windows";

    const w = window.innerWidth || 390;
    const device = w >= 1100 ? "desktop" : (w >= 768 ? "tablet" : "mobile");
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    const root = document.documentElement;
    root.setAttribute("data-os", os);
    root.setAttribute("data-device", device);
    root.setAttribute("data-standalone", standalone ? "true" : "false");
  }

  detectPlatformAndViewport();
  window.addEventListener("resize", detectPlatformAndViewport, { passive: true });
  window.addEventListener("orientationchange", detectPlatformAndViewport, { passive: true });

  // Live OS Light/Dark Mode sync when theme is set to auto
  try {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      if (typeof cfg !== "undefined" && (cfg.theme === "auto" || cfg.systemSync) && typeof applyCfg === "function") {
        applyCfg();
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onSchemeChange);
    else if (mq.addListener) mq.addListener(onSchemeChange);
  } catch (e) {}

  // Desktop keyboard shortcuts (ArrowLeft/ArrowRight, T=Today, N=New Note, Esc=Close Modal)
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "Escape") {
      if (typeof closeModals === "function") closeModals();
      return;
    }
    const anyModalOpen = !!document.querySelector(".modal.open");
    if (anyModalOpen) return;

    const isCalTab = document.getElementById("view-cal")?.classList.contains("active");
    if (!isCalTab) return;

    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const isRtl = document.documentElement.dir === "rtl";
      const delta = (e.key === "ArrowLeft") ? (isRtl ? 1 : -1) : (isRtl ? -1 : 1);
      if (typeof chMon === "function") {
        e.preventDefault();
        chMon(delta);
      }
    } else if (e.key === "t" || e.key === "T") {
      document.getElementById("todBtn")?.click();
    } else if (e.key === "n" || e.key === "N") {
      if (typeof openNoteModal === "function") {
        e.preventDefault();
        openNoteModal();
      }
    }
  });
})();


// =========================================================================
// UNIVERSAL THEMED SELECT PICKER CONTROLLER (Replaces Native OS Dropdowns)
// =========================================================================
(function initSmartSelectPicker() {
  const overlay = document.getElementById("smartSelectPicker");
  const titleEl = document.getElementById("spTitle");
  const closeBtn = document.getElementById("spCloseBtn");
  const searchWrap = document.getElementById("spSearchWrap");
  const searchInput = document.getElementById("spSearchInput");
  const listEl = document.getElementById("spList");
  if (!overlay || !listEl) return;

  let activeSelect = null;
  let lastOpenTs = 0;

  const FONT_PREVIEW_MAP = {
    vazirmatn: "'Vazirmatn','Inter',sans-serif",
    iransans: "'IRANSans','Inter',Tahoma,sans-serif",
    estedad: "'IBM Plex Sans Arabic','Inter',sans-serif",
    sahel: "'Sahel','Inter',sans-serif",
    notosans: "'Noto Sans Arabic','Inter',sans-serif",
    notonaskh: "'Noto Naskh Arabic','Inter',Georgia,serif",
    dastkhat: "'Cairo','Inter',sans-serif"
  };

  function getPickerTitle(selEl) {
    const id = selEl.id || "";
    const map = {
      styleLangSel: tr("🌍 زبان برنامه", "🌍 زمانی بەرنامە", "🌍 App Language"),
      styleThemeSel: tr("🌙 حالت پوسته", "🌙 دۆخی ڕووناک/تاریک", "🌙 Theme Mode"),
      styleFontSel: tr("🔤 فونت برنامه", "🔤 فۆنتی بەرنامە", "🔤 App Font"),
      styleCalTypeSel: tr("📅 نوع تقویم اصلی", "📅 جۆری ڕۆژژمێری سەرەکی", "📅 Primary Calendar"),
      setFirstDay: tr("📆 روز شروع هفته", "📆 ڕۆژی دەستپێکی هەفتە", "📆 First Day of Week"),
      setCity: tr("📍 انتخاب شهر", "📍 هەڵبژاردنی شار", "📍 Select City"),
      countryEvSelect: tr("🏳️ مناسبت‌های کشور", "🏳️ بۆنەکانی وڵات", "🏳️ Country Holidays"),
      convMode: tr("🔄 نوع تبدیل تاریخ", "🔄 جۆری گۆڕینی بەروار", "🔄 Conversion Mode"),
      nCat: tr("🏷️ دسته‌بندی یادداشت", "🏷️ پۆلی تێبینی", "🏷️ Note Category"),
      nPrio: tr("⚡ اولویت یادداشت", "⚡ لەپێشینەی تێبینی", "⚡ Priority"),
      bDay: tr("🎂 روز تولد", "🎂 ڕۆژی لەدایکبوون", "🎂 Birth Day"),
      bMon: tr("🎂 ماه تولد", "🎂 مانگی لەدایکبوون", "🎂 Birth Month"),
      bYear: tr("🎂 سال تولد", "🎂 ساڵی لەدایکبوون", "🎂 Birth Year"),
      nDay: tr("📅 روز یادداشت", "📅 ڕۆژی تێبینی", "📅 Day"),
      nMon: tr("📅 ماه یادداشت", "📅 مانگی تێبینی", "📅 Month"),
      nYear: tr("📅 سال یادداشت", "📅 ساڵی تێبینی", "📅 Year"),
      cDay: tr("📅 روز", "📅 ڕۆژ", "📅 Day"),
      cMon: tr("📅 ماه", "📅 مانگ", "📅 Month"),
      cYear: tr("📅 سال", "📅 ساڵ", "📅 Year"),
      d1Day: tr("📅 روز اول", "📅 ڕۆژی یەکەم", "📅 Start Day"),
      d1Mon: tr("📅 ماه اول", "📅 مانگی یەکەم", "📅 Start Month"),
      d1Year: tr("📅 سال اول", "📅 ساڵی یەکەم", "📅 Start Year"),
      d2Day: tr("📅 روز دوم", "📅 ڕۆژی دووەم", "📅 End Day"),
      d2Mon: tr("📅 ماه دوم", "📅 مانگی دووەم", "📅 End Month"),
      d2Year: tr("📅 سال دوم", "📅 ساڵی دووەم", "📅 End Year")
    };
    if (map[id]) return map[id];
    const prev = selEl.previousElementSibling;
    if (prev && prev.textContent && prev.textContent.trim().length < 48) {
      return prev.textContent.trim().replace(/:$/, "");
    }
    return tr("انتخاب گزینه", "هەڵبژاردنی بژاردە", "Select Option");
  }

  function renderOptions(filterTxt = "") {
    if (!activeSelect) return;
    const q = filterTxt.trim().toLowerCase();
    const isFontSel = activeSelect.id === "styleFontSel";
    const curVal = activeSelect.value;
    listEl.innerHTML = "";

    const opts = Array.from(activeSelect.options || []);
    let matchedCount = 0;
    opts.forEach((opt, idx) => {
      const label = (opt.textContent || "").trim();
      if (q && !label.toLowerCase().includes(q)) return;
      matchedCount++;
      const btn = document.createElement("button");
      btn.type = "button";
      const isSel = opt.value === curVal;
      btn.className = "sp-opt" + (isSel ? " selected" : "");
      if (isFontSel && FONT_PREVIEW_MAP[opt.value]) {
        btn.style.fontFamily = FONT_PREVIEW_MAP[opt.value];
      }
      const txtSpan = document.createElement("span");
      txtSpan.textContent = label;
      const radioSpan = document.createElement("span");
      radioSpan.className = "sp-opt-radio";
      btn.appendChild(txtSpan);
      btn.appendChild(radioSpan);

      btn.addEventListener("click", () => {
        if (!activeSelect) return;
        const changed = activeSelect.value !== opt.value;
        activeSelect.value = opt.value;
        activeSelect.selectedIndex = idx;
        closeSmartSelectPicker();
        if (changed) {
          activeSelect.dispatchEvent(new Event("input", { bubbles: true }));
          activeSelect.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
      listEl.appendChild(btn);
    });

    if (!matchedCount) {
      const empty = document.createElement("div");
      empty.style.cssText = "text-align:center;padding:18px 8px;font-size:12.5px;color:var(--sec)";
      empty.textContent = tr("موردی یافت نشد", "هیچ ئەنجامێک نەدۆزرایەوە", "No matching options");
      listEl.appendChild(empty);
    }
  }

  window.openSmartSelectPicker = function(selEl) {
    if (selEl && selEl.id === "styleFontSel" && typeof applyLanguage === "function") {
      try { applyLanguage(); } catch (e) {}
    }
    if (!selEl || selEl.disabled) return;
    const now = Date.now();
    if (now - lastOpenTs < 180) return;
    lastOpenTs = now;

    activeSelect = selEl;
    try { selEl.blur(); } catch (e) {}
    titleEl.textContent = getPickerTitle(selEl);

    const optCount = (selEl.options && selEl.options.length) || 0;
    if (optCount >= 14) {
      searchWrap.classList.add("show");
      searchInput.value = "";
      searchInput.placeholder = tr("🔍 جستجو در گزینه‌ها...", "🔍 گەڕان لە بژاردەکان...", "🔍 Search options...");
    } else {
      searchWrap.classList.remove("show");
      searchInput.value = "";
    }

    renderOptions("");
    overlay.inert = false;
    overlay.classList.add("open");

    requestAnimationFrame(() => {
      const selectedBtn = listEl.querySelector(".sp-opt.selected");
      if (selectedBtn && selectedBtn.scrollIntoView) {
        selectedBtn.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
  };

  window.closeSmartSelectPicker = function() {
    if (document.activeElement && overlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    overlay.classList.remove("open");
    overlay.inert = true;
    activeSelect = null;
  };

  overlay.addEventListener("click", () => closeSmartSelectPicker());
  closeBtn.addEventListener("click", () => closeSmartSelectPicker());
  searchInput.addEventListener("input", () => renderOptions(searchInput.value));

  // Wrap every <select> in .sp-select-wrap with a transparent hit-layer button so Android WebView / iOS Safari
  // NEVER receive a native touch/click on <select> and NEVER open the ugly OS radio dialog!
  function wrapAllSelects() {
    document.querySelectorAll("select").forEach((selEl) => {
      if (selEl.dataset.spWrapped === "1") return;
      selEl.dataset.spWrapped = "1";
      selEl.setAttribute("tabindex", "-1");
      selEl.setAttribute("aria-hidden", "true");

      const wrap = document.createElement("div");
      wrap.className = "sp-select-wrap";
      // Preserve inline layout styles (flex, min-width, margin-top) on wrapper
      if (selEl.style.flex) { wrap.style.flex = selEl.style.flex; selEl.style.flex = "1"; }
      if (selEl.style.minWidth) { wrap.style.minWidth = selEl.style.minWidth; selEl.style.minWidth = "0"; }
      if (selEl.style.marginTop) { wrap.style.marginTop = selEl.style.marginTop; selEl.style.marginTop = "0"; }

      const parent = selEl.parentNode;
      if (!parent) return;
      parent.insertBefore(wrap, selEl);
      wrap.appendChild(selEl);

      const hitBtn = document.createElement("button");
      hitBtn.type = "button";
      hitBtn.className = "sp-select-hit";
      hitBtn.setAttribute("aria-label", getPickerTitle(selEl));
      hitBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSmartSelectPicker(selEl);
      });
      wrap.appendChild(hitBtn);
    });
  }

  wrapAllSelects();

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSmartSelectPicker();
      return;
    }
    const selEl = e.target && e.target.tagName === "SELECT" ? e.target : null;
    if (selEl && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      openSmartSelectPicker(selEl);
    }
  }, true);
})();


