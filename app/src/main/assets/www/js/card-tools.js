// Extracted from app.js (modularization)
// =========================================================================
// UNIVERSAL CARD REORDERING ENGINE (ALL VIEWS + PERSISTENT LOCALSTORAGE)
// =========================================================================
const CARD_ORDER_KEY = "smartcal_card_order_v1";
const CARD_LABELS = {
  weatherCard:   () => tr("🌤️ کارت آب‌وهوا", "🌤️ کارتی کەشوهەوا", "🌤️ Weather Card"),
  calCard:       () => tr("📅 کارت تقویم", "📅 کارتی ڕۆژژمێر", "📅 Calendar Card"),
  dayDetailCard: () => tr("📝 جزئیات روز و یادداشت", "📝 وردەکاریی ڕۆژ", "📝 Day Details & Notes"),
  countdownCard: () => tr("⏳ روزشمار رویدادها", "⏳ ڕۆژژمێری بۆنەکان", "⏳ Event Countdowns"),
  monthEvCard:   () => tr("📌 مناسبت‌های ماه", "📌 بۆنەکانی مانگ", "📌 Month Events"),
  mktGoldBlock:  () => tr("🪙 بازار طلا و سکه", "🪙 بازاڕی زێڕ و سکە", "🪙 Gold & Coins"),
  mktFxBlock:    () => tr("💵 نرخ ارزهای خارجی", "💵 نرخی دراوەکان", "💵 Foreign Exchange"),
  notesProgBlock:   () => tr("📊 نوار پیشرفت کارها", "📊 پێشکەوتنی ئەرکەکان", "📊 Progress Bar"),
  notesQuickBlock:  () => tr("✍️ ثبت سریع یادداشت", "✍️ تۆماری خێرا", "✍️ Quick Entry"),
  notesFilterBlock: () => tr("🔍 جستجو و فیلترها", "🔍 گەڕان و فلتەر", "🔍 Search & Filters"),
  notesListBlock:   () => tr("🗂️ لیست یادداشت‌ها", "🗂️ لیستی تێبینییەکان", "🗂️ Notes List"),
  falDaily:      () => tr("🌟 طالع روزانه", "🌟 بەختی ڕۆژانە", "🌟 Daily Horoscope"),
  falAstral:     () => tr("🌌 پیام صور فلکی", "🌌 پەیامی ئەستێرەکان", "🌌 Celestial Reading"),
  falTarot:      () => tr("🃏 کارت تاروت", "🃏 کارتی تارۆت", "🃏 Tarot Card"),
  falHafez:      () => tr("📜 فال حافظ", "📜 فاڵی حافز", "📜 Hafez Omen")
};

function getSavedCardOrder() {
  try { return JSON.parse(localStorage.getItem(CARD_ORDER_KEY) || "{}"); } catch (e) { return {}; }
}

function saveGroupOrder(groupName, container) {
  if (!container) return;
  const ids = [...container.querySelectorAll(`:scope > [data-reorder-group="${groupName}"]`)]
    .map(el => el.getAttribute("data-reorder-item"))
    .filter(Boolean);
  const all = getSavedCardOrder();
  all[groupName] = ids;
  localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(all));
}

function injectDragBarsForGroup(groupName, container) {
  if (!container) return;
  const items = [...container.querySelectorAll(`:scope > [data-reorder-group="${groupName}"]`)];
  items.forEach(el => {
    const id = el.getAttribute("data-reorder-item");
    let bar = el.querySelector(":scope > .card-drag-bar");
    const labelText = CARD_LABELS[id] ? CARD_LABELS[id]() : id;
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "card-drag-bar";
      bar.innerHTML = `
        <span class="cdb-lbl">${labelText}</span>
        <div class="card-move-btns">
          <button type="button" class="cmv-btn" title="${tr('انتقال به بالا','گواستنەوە بۆ سەرەوە','Move up')}" data-action="moveReorderCard" data-p0="${groupName}" data-t0="s" data-p1="${id}" data-t1="s" data-p2="-1" data-t2="n">▲</button>
          <button type="button" class="cmv-btn" title="${tr('انتقال به پایین','گواستنەوە بۆ خوارەوە','Move down')}" data-action="moveReorderCard" data-p0="${groupName}" data-t0="s" data-p1="${id}" data-t1="s" data-p2="1" data-t2="n">▼</button>
        </div>
      `;
      el.insertBefore(bar, el.firstChild);
    } else {
      const lbl = bar.querySelector(".cdb-lbl");
      if (lbl) lbl.textContent = labelText;
    }
  });
}

function applySavedCardOrders() {
  const saved = getSavedCardOrder();
  const groupContainers = {
    cal: document.getElementById("view-cal"),
    mkt: document.getElementById("mktBlocksWrap"),
    notes: document.getElementById("notesBlocksWrap"),
    fal: document.getElementById("falContent")
  };
  Object.keys(groupContainers).forEach(g => {
    const cont = groupContainers[g];
    if (!cont) return;
    const order = saved[g];
    if (Array.isArray(order) && order.length) {
      order.forEach(id => {
        const el = cont.querySelector(`:scope > [data-reorder-group="${g}"][data-reorder-item="${id}"]`);
        if (el) cont.appendChild(el);
      });
    }
    injectDragBarsForGroup(g, cont);
  });
}

function moveReorderCard(groupName, itemId, dir) {
  const groupContainers = {
    cal: document.getElementById("view-cal"),
    mkt: document.getElementById("mktBlocksWrap"),
    notes: document.getElementById("notesBlocksWrap"),
    fal: document.getElementById("falContent")
  };
  const cont = groupContainers[groupName];
  if (!cont) return;
  const items = [...cont.querySelectorAll(`:scope > [data-reorder-group="${groupName}"]`)];
  const idx = items.findIndex(el => el.getAttribute("data-reorder-item") === itemId);
  if (idx === -1) return;
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= items.length) return;
  if (dir < 0) {
    cont.insertBefore(items[idx], items[targetIdx]);
  } else {
    cont.insertBefore(items[targetIdx], items[idx]);
  }
  saveGroupOrder(groupName, cont);
  items[idx].scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function toggleLayoutEditMode(enable) {
  const next = typeof enable === "boolean" ? enable : !document.body.classList.contains("layout-edit-mode");
  if (next) closeModals();
  document.body.classList.toggle("layout-edit-mode", next);
  applySavedCardOrders();
  const bTxt = document.getElementById("layoutEditBannerTxt");
  if (bTxt) bTxt.textContent = tr("🔀 جابه‌جایی کارت‌ها فعال است", "🔀 گۆڕینی شوێنی کارتەکان چالاکە", "🔀 Card Reorder Mode Active");
  const rBtn = document.getElementById("layoutResetBtn");
  if (rBtn) rBtn.textContent = tr("♻️ پیش‌فرض", "♻️ بنەڕەتی", "♻️ Reset");
  const dBtn = document.getElementById("layoutDoneBtn");
  if (dBtn) dBtn.textContent = tr("✅ ذخیره", "✅ پاشەکەوت", "✅ Done");
}

function resetCardOrder() {
  localStorage.removeItem(CARD_ORDER_KEY);
  const defaults = {
    cal: ["weatherCard", "calCard", "dayDetailCard", "monthEvCard"],
    mkt: ["mktGoldBlock", "mktFxBlock"],
    notes: ["notesProgBlock", "notesQuickBlock", "notesFilterBlock", "notesListBlock"],
    fal: ["falDaily", "falAstral", "falTarot", "falHafez"]
  };
  const groupContainers = {
    cal: document.getElementById("view-cal"),
    mkt: document.getElementById("mktBlocksWrap"),
    notes: document.getElementById("notesBlocksWrap"),
    fal: document.getElementById("falContent")
  };
  Object.keys(defaults).forEach(g => {
    const cont = groupContainers[g];
    if (!cont) return;
    defaults[g].forEach(id => {
      const el = cont.querySelector(`:scope > [data-reorder-group="${g}"][data-reorder-item="${id}"]`);
      if (el) cont.appendChild(el);
    });
    injectDragBarsForGroup(g, cont);
  });
}

// Re-apply saved order on startup & whenever Horoscope re-renders
setTimeout(() => { try { applySavedCardOrders(); } catch (e) {} }, 60);



// ====== IN-APP SMART UPDATE NOTIFIER (v70.3) ======
const APP_CURRENT_VER = "84.11";
let _pendingUpdateInfo = null;

function cmpSemVer(a, b) {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function isAndroidAppEnv() {
  if (window.__SMARTCAL_PLATFORM__ === "chrome" || window.__SMARTCAL_PLATFORM__ === "windows") return false;
  return !!(window.AndroidBridge || location.protocol === "file:" || location.hostname === "appassets.androidplatform.net");
}

function showAppNotice(msg, durationMs) {
  const t = document.getElementById("cleanNoticeToast");
  if (!t) return;
  const text = String(msg == null ? "" : msg).trim();
  if (!text) return;
  t.textContent = text;
  t.style.textAlign = (text.includes("\n") || text.length > 90) ? "start" : "center";
  t.classList.add("show");
  clearTimeout(window.__cleanNoticeTimer);
  const autoMs = durationMs || (text.length > 110 ? 7500 : 4500);
  window.__cleanNoticeTimer = setTimeout(() => { t.classList.remove("show"); }, autoMs);
}
function showCleanLangNotice(msg) { showAppNotice(msg, 4500); }
window.showToast = function(msg, durationMs = 3400) { showAppNotice(msg, durationMs); };

function showAppUpdateBanner(info) {
  const el = document.getElementById("appUpdateBanner");
  if (!el || !info || !info.version) return;
  _pendingUpdateInfo = info;
  const titleEl = document.getElementById("updBannerTitle");
  const verEl = document.getElementById("updBannerVer");
  const descEl = document.getElementById("updBannerDesc");
  const btnEl = document.getElementById("updNowBtn");
  const laterEl = document.getElementById("updLaterBtn");
  if (titleEl) {
    titleEl.textContent = tr("✨ نسخه جدید در دسترس است", "✨ وەشانی نوێ بەردەستە", "✨ New Update Available");
  }
  if (verEl) verEl.textContent = "v" + String(info.version).replace(/^v/i, "");
  if (descEl) {
    const defDesc = tr(
      "نسخه جدید تقویم هوشمند با امکانات و بهبودهای تازه آماده است.",
      "وەشانی نوێی ڕۆژژمێری زیرەک بە تایبەتمەندیی نوێ ئامادەیە.",
      "A new version of SmartCal is ready with fresh features and improvements."
    );
    const notesPrefix = tr("تغییرات: ", "گۆڕانکارییەکان: ", "What's new: ");
    descEl.textContent = info.notes ? (notesPrefix + info.notes) : defDesc;
  }
  if (btnEl) {
    btnEl.textContent = isAndroidAppEnv()
      ? tr("⬇️ دریافت نسخه جدید", "⬇️ وەرگرتنی وەشانی نوێ", "⬇️ Get Update")
      : tr("🔄 بروزرسانی فوری", "🔄 نوێکردنەوەی دەستبەجێ", "🔄 Update Now");
  }
  if (laterEl) {
    laterEl.textContent = tr("بعداً", "دواتر", "Later");
  }
  el.classList.add("open");
}

function dismissAppUpdateBanner() {
  const el = document.getElementById("appUpdateBanner");
  if (el) el.classList.remove("open");
  if (_pendingUpdateInfo && _pendingUpdateInfo.version) {
    localStorage.setItem("smartcal_upd_dismiss_ver", String(_pendingUpdateInfo.version));
    localStorage.setItem("smartcal_upd_dismiss_ts", String(Date.now()));
  }
}

async function applyAppUpdateNow() {
  if (isAndroidAppEnv()) {
    const url = (_pendingUpdateInfo && _pendingUpdateInfo.apk_url) || "https://github.com/Siavicii/SmartCalender-Android/releases/latest";
    if (window.AndroidBridge && typeof window.AndroidBridge.openExternalUrl === "function") {
      try { window.AndroidBridge.openExternalUrl(url); } catch (e) { window.location.href = url; }
    } else {
      window.location.href = url;
    }
    dismissAppUpdateBanner();
    return;
  }
  // Web / PWA: clear caches and hard reload
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.update()));
    }
  } catch (e) {}
  location.reload(true);
}

async function checkForAppUpdate(manual = false) {
  if (!manual && (window.__SMARTCAL_PLATFORM__ === "chrome" || window.__SMARTCAL_PLATFORM__ === "windows")) return;
  const isAnd = isAndroidAppEnv();
  const urls = isAnd
    ? [
        "https://cdn.jsdelivr.net/gh/Siavicii/SmartCalender-Android@main/version.json",
        "https://raw.githubusercontent.com/Siavicii/SmartCalender-Android/main/version.json",
        "https://raw.githubusercontent.com/Siavicii/SmartCalender-Android/main/app/src/main/assets/www/version.json"
      ]
    : [
        "./version.json",
        "https://cdn.jsdelivr.net/gh/Siavicii/SmartCalender-Android@main/version.json",
        "https://raw.githubusercontent.com/Siavicii/SmartCalender-Android/main/version.json"
      ];

  for (const u of urls) {
    try {
      const r = await fetch(u + (u.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) continue;
      const data = await r.json();
      if (!data || !data.version) continue;
      if (cmpSemVer(data.version, APP_CURRENT_VER) > 0) {
        const disVer = localStorage.getItem("smartcal_upd_dismiss_ver");
        const disTs = Number(localStorage.getItem("smartcal_upd_dismiss_ts") || 0);
        if (!manual && disVer === String(data.version) && (Date.now() - disTs) < 86400000) {
          return false;
        }
        showAppUpdateBanner(data);
        return true;
      } else {
        if (manual) showAppNotice(tr(`✅ برنامه شما به‌روز است (نسخه فعلی: v${APP_CURRENT_VER}).`, `✅ ئەپەکەت نوێیە (وەشانی ئێستا: v${APP_CURRENT_VER}).`, `✅ Your app is up to date (current: v${APP_CURRENT_VER}).`));
        return false;
      }
    } catch (e) {}
  }
  if (manual) showAppNotice(tr("⚠️ امکان بررسی بروزرسانی وجود ندارد. اتصال اینترنت را بررسی کنید.", "⚠️ پشکنینی نوێکردنەوە سەرنەکەوت. هێڵی ئینتەرنێت بپشکنە.", "⚠️ Unable to check for updates. Please check your internet connection."));
  return false;
}

const UPD_LAST_CHK_KEY = "smartcal_upd_last_chk_ts";
const _origCheckForAppUpdate = checkForAppUpdate;
checkForAppUpdate = async function(manual = false) {
  localStorage.setItem(UPD_LAST_CHK_KEY, String(Date.now()));
  return _origCheckForAppUpdate(manual);
};
// Reset stale dismissal state when app version changes after an upgrade
try {
  const prevSeenVer = localStorage.getItem("smartcal_last_app_ver");
  if (prevSeenVer && prevSeenVer !== APP_CURRENT_VER) {
    localStorage.removeItem("smartcal_upd_dismiss_ver");
    localStorage.removeItem("smartcal_upd_dismiss_ts");
  }
  localStorage.setItem("smartcal_last_app_ver", APP_CURRENT_VER);
} catch (e) {}

let _updCheckInFlight = false;
const _origCheckForAppUpdate2 = checkForAppUpdate;
checkForAppUpdate = async function(manual = false) {
  if (_updCheckInFlight) return false;
  _updCheckInFlight = true;
  try {
    return await _origCheckForAppUpdate2(manual);
  } finally {
    _updCheckInFlight = false;
  }
};

setTimeout(() => { try { checkForAppUpdate(false); } catch (e) {} }, 4500);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  const lastTs = Number(localStorage.getItem(UPD_LAST_CHK_KEY) || 0);
  if (Date.now() - lastTs >= 3600000) {
    setTimeout(() => { try { checkForAppUpdate(false); } catch (e) {} }, 1200);
  }
});



// ====== DELAYED FRIENDLY PERMISSION GUIDE (4s after launch) ======
function checkMissingCorePermissions() {
  let needNotif = false, needLoc = false;
  if (window.AndroidBridge) {
    try { if (window.AndroidBridge.hasNotificationPermission && !window.AndroidBridge.hasNotificationPermission()) needNotif = true; } catch (e) {}
    try { if (window.AndroidBridge.hasLocationPermission && !window.AndroidBridge.hasLocationPermission()) needLoc = true; } catch (e) {}
  } else {
    if (typeof Notification !== "undefined" && Notification.permission === "default") needNotif = true;
  }
  return { needNotif, needLoc };
}

function dismissPermGuide() {
  const ov = document.getElementById("permGuideOverlay");
  if (ov) ov.classList.remove("open");
  localStorage.setItem("smartcal_perm_guide_ts", String(Date.now()));
}

function grantGuidedPermissions() {
  const { needNotif, needLoc } = checkMissingCorePermissions();
  dismissPermGuide();
  if (window.AndroidBridge) {
    if (needNotif && window.AndroidBridge.requestNotificationPermission) {
      try { window.AndroidBridge.requestNotificationPermission(); } catch (e) {}
    }
    if (needLoc && window.AndroidBridge.requestLocationPermission) {
      setTimeout(() => {
        try { window.AndroidBridge.requestLocationPermission(); } catch (e) {}
      }, needNotif ? 1400 : 100);
    }
  } else {
    if (needNotif && typeof Notification !== "undefined" && Notification.requestPermission) {
      try { Notification.requestPermission(); } catch (e) {}
    }
    if (needLoc && typeof detectUserLocation === "function") {
      try { detectUserLocation(true); } catch (e) {}
    }
  }
}

setTimeout(() => {
  try {
    const lastTs = Number(localStorage.getItem("smartcal_perm_guide_ts") || 0);
    if (Date.now() - lastTs < 7 * 86400000) return;
    const { needNotif, needLoc } = checkMissingCorePermissions();
    if (!needNotif && !needLoc) return;
    const nEl = document.getElementById("permGuideNotifItem");
    const lEl = document.getElementById("permGuideLocItem");
    if (nEl) nEl.style.display = needNotif ? "flex" : "none";
    if (lEl) lEl.style.display = needLoc ? "flex" : "none";
    const ov = document.getElementById("permGuideOverlay");
    if (ov) ov.classList.add("open");
  } catch (e) {}
}, 4000);


// =========================================================================
// v81.1 UX: TOP TOOLS DROPDOWN, TODAY BRIEFING & WIDGET DEEP-LINK
// =========================================================================
function toggleTopToolsMenu(ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  const menu = document.getElementById("topToolsMenu");
  if (!menu) return;
  if (menu.classList.contains("open")) {
    closeTopToolsMenu(false);
  } else {
    menu.classList.add("open");
    try { history.pushState({ toolsMenu: true }, ""); } catch (e) {}
  }
}
function closeTopToolsMenu(fromPopOrModal = false) {
  const menu = document.getElementById("topToolsMenu");
  if (!menu || !menu.classList.contains("open")) return;
  menu.classList.remove("open");
  if (!fromPopOrModal && history.state && history.state.toolsMenu) {
    try { history.back(); } catch (e) {}
  }
}
document.addEventListener("click", (e) => {
  if (!e.target || !e.target.closest || !e.target.closest(".top-tools-wrap")) {
    closeTopToolsMenu(false);
  }
});

let _briefingDismissedDay = "";
function dismissTodayBriefing() {
  _briefingDismissedDay = dayKey(tod.jy, tod.jm, tod.jd);
  const el = document.getElementById("todayBriefingBar");
  if (el) el.style.display = "none";
}

function renderTodayBriefingBar() {
  const bar = document.getElementById("todayBriefingBar");
  if (!bar) return;
  const todayK = dayKey(tod.jy, tod.jm, tod.jd);
  if (_briefingDismissedDay === todayK) { bar.style.display = "none"; return; }
  const chips = [];
  const todayNotes = (notes[todayK] || []).map(normNote).filter(n => !n.done);
  if (todayNotes.length > 0) {
    chips.push(`<span class="briefing-chip pri" data-action="switchTab" data-p0="notes" data-t0="s">📝 ${fa(todayNotes.length)} ${tr("یادداشت باز امروز", "تێبینی کراوەی ئەمڕۆ", "open note(s) today")}</span>`);
  }
  try {
    const recList = safeStorageJson("smartcal_recurring_v74", []);
    if (Array.isArray(recList) && recList.length) {
      const tom = d2j(j2d(tod.jy, tod.jm, tod.jd) + 1);
      const todWd = wDay(tod.jy, tod.jm, tod.jd);
      const tomWd = wDay(tom.jy, tom.jm, tom.jd);
      const todMLen = mLen(tod.jy, tod.jm);
      const tomMLen = mLen(tom.jy, tom.jm);
      const dueSoon = recList.filter(r => {
        if (!r) return false;
        const d = Number(r.day || 0);
        const freq = r.freq || "monthly";
        if (freq === "weekly") {
          const targetWd = ((d % 7) + 7) % 7;
          return targetWd === todWd || targetWd === tomWd;
        }
        if (freq === "yearly") {
          const rm = Number(r.month || 1);
          const matchTod = (rm === tod.jm && Math.min(d, todMLen) === tod.jd);
          const matchTom = (rm === tom.jm && Math.min(d, tomMLen) === tom.jd);
          return matchTod || matchTom;
        }
        // monthly (handles end-of-month rollover e.g. 30 Azar -> 1 Dey)
        return Math.min(d, todMLen) === tod.jd || Math.min(d, tomMLen) === tom.jd;
      });
      if (dueSoon.length) {
        chips.push(`<span class="briefing-chip warn" data-action="switchTab" data-p0="notes" data-t0="s">🔁 ${fa(dueSoon.length)} ${tr("قسط/یادآور نزدیک", "قست/یادخەرەوەی نزیک", "bill(s) due soon")}</span>`);
      }
    }
  } catch (e) {}
  if (!chips.length) {
    bar.style.display = "none";
    bar.innerHTML = "";
    return;
  }
  bar.innerHTML = `<div class="briefing-items">${chips.join("")}</div><button type="button" class="briefing-close" data-action="dismissTodayBriefing" title="${tr("بستن", "داخستن", "Dismiss")}">✕</button>`;
  bar.style.display = "flex";
}

window.onNativeWidgetOpenAction = function(actionName) {
  if (actionName === "open_today_details") {
    sel = { ...tod };
    if (typeof syncViewToCalType === "function") syncViewToCalType(cfg.calType || "jalali");
    switchTab("cal");
    render();
    setTimeout(() => {
      document.getElementById("dayDetailCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 220);
  }
};

