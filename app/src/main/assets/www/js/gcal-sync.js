// Extracted from app.js (modularization)
// =========================================================================
// OPTIONAL GOOGLE & PERSONAL CALENDAR SYNC (Android Native + PWA OAuth + ICS)
// =========================================================================
// (gcalCfg & gcalEvents initialized above before startup applyCfg/render)

function isNativeAndroidCalAvailable() {
  return !!(window.AndroidBridge && typeof window.AndroidBridge.getCalendarEvents === "function");
}

function saveGcalClientId(val) {
  gcalCfg.clientId = String(val || "").trim();
  localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
}


function triggerManualUpdateCheck() {
  if (window.AndroidBridge && typeof window.AndroidBridge.checkUpdateManual === "function") {
    try { window.AndroidBridge.checkUpdateManual(); } catch (e) {}
  } else {
    showAppNotice(tr("نسخه وب همیشه به‌صورت خودکار به‌روزرسانی می‌شود.", "وەشانی وێب هەمیشە بە شێوەی خۆکار نوێ دەبێتەوە.", "The web/PWA version updates automatically."));
  }
}

function updateGcalSettingsUI() {
  const titleEl = document.getElementById("gcalBoxTitle");
  const badgeEl = document.getElementById("gcalModeBadge");
  const statusEl = document.getElementById("gcalStatusText");
  const cidWrap = document.getElementById("gcalClientIdWrap");
  const cidInp = document.getElementById("gcalClientIdInput");
  const connBtn = document.getElementById("gcalConnectBtn");
  const syncBtn = document.getElementById("gcalSyncNowBtn");
  const discBtn = document.getElementById("gcalDisconnectBtn");
  const icsBtn = document.getElementById("gcalExportIcsBtn");
  const nSyncLbl = document.getElementById("nSyncGcalLbl");

  if (titleEl) titleEl.textContent = tr("📅 همگام‌سازی با تقویم شخصی و گوگل", "📅 هاوکاتکردن لەگەڵ ڕۆژژمێری گووگڵ", "📅 Google & Personal Calendar Sync");
  if (nSyncLbl) nSyncLbl.textContent = tr("📅 ثبت همزمان در تقویم گوگل / گوشی", "📅 تۆمارکردنی هاوکات لە ڕۆژژمێری گووگڵ", "📅 Also save to Google / Device Calendar");
  if (syncBtn) syncBtn.textContent = tr("🔄 همگام‌سازی الان", "🔄 هاوکاتکردن ئێستا", "🔄 Sync Now");
  if (discBtn) discBtn.textContent = tr("🔌 قطع اتصال", "🔌 پچڕاندنی پەیوەندی", "🔌 Disconnect");
  if (icsBtn) icsBtn.textContent = tr("📥 خروجی تقویم (.ics)", "📥 هەناردەکردنی ڕۆژژمێر (.ics)", "📥 Export (.ics)");
  const updBtn = document.getElementById("checkUpdateBtn");
  if (updBtn) {
    updBtn.style.display = (window.AndroidBridge && typeof window.AndroidBridge.checkUpdateManual === "function") ? "inline-flex" : "none";
    updBtn.textContent = tr("🔄 بررسی بروزرسانی برنامه", "🔄 پشکنینی نوێکردنەوەی بەرنامە", "🔄 Check for App Update");
  }

  const nativeMode = isNativeAndroidCalAvailable();
  if (cidWrap) cidWrap.style.display = nativeMode ? "none" : "flex";
  if (cidInp && gcalCfg.clientId) cidInp.value = gcalCfg.clientId;

  if (badgeEl) {
    badgeEl.textContent = nativeMode
      ? tr("اندروید بومی", "ئەندرۆیدی خۆماڵی", "Android Native")
      : tr("نسخه وب / OAuth", "وەشانی وێب / OAuth", "Web OAuth");
  }

  const connected = Boolean(gcalCfg.enabled);
  if (discBtn) discBtn.style.display = connected ? "inline-flex" : "none";
  if (connBtn) {
    connBtn.textContent = connected
      ? tr("✅ متصل است", "✅ پەیوەستە", "✅ Connected")
      : (nativeMode
          ? tr("🔗 اتصال به تقویم گوشی/گوگل", "🔗 پەیوەستکردن بە ڕۆژژمێری مۆبایل", "🔗 Connect Device / Google Cal")
          : tr("🔗 ورود با اکانت گوگل", "🔗 چوونەژوورەوە بە گووگڵ", "🔗 Sign in with Google"));
  }

  if (statusEl) {
    if (connected) {
      const cnt = Array.isArray(gcalEvents) ? gcalEvents.length : 0;
      const tStr = gcalCfg.lastSync ? new Date(gcalCfg.lastSync).toLocaleTimeString(cfg.lang === "en" ? "en-US" : "fa-IR", { hour: "2-digit", minute: "2-digit" }) : "--:--";
      statusEl.style.color = "#16a34a";
      statusEl.textContent = tr(
        `✅ متصل • ${fa(cnt)} رویداد همگام‌سازی شد (آخرین بروزرسانی: ${fa(tStr)})`,
        `✅ پەیوەستە • ${fa(cnt)} بۆنە هاوکات کرا (کۆتا نوێکردنەوە: ${fa(tStr)})`,
        `✅ Connected • ${cnt} events synced (Last sync: ${tStr})`
      );
    } else {
      statusEl.style.color = "var(--sec)";
      statusEl.textContent = nativeMode
        ? tr("غیرفعال • با اتصال، رویدادهای تقویم گوگل گوشی شما مستقیم نمایش داده می‌شوند", "ناچالاک • بە پەیوەستبوون بۆنەکانی گووگڵت پیشان دەدرێن", "Off • Connect to sync your device's Google Calendar directly")
        : tr("غیرفعال • برای اتصال مستقیم در PWA، شناسه OAuth Client ID را وارد کنید یا از خروجی .ics استفاده کنید", "ناچالاک • بۆ پەیوەندی ڕاستەوخۆ لە PWA، کۆدی OAuth Client ID بنووسە یان .ics بەکاربهێنە", "Off • Enter Google OAuth Client ID for live sync or use .ics export");
    }
  }
}

window.onNativeCalendarPermissionResult = function(granted) {
  if (granted) {
    gcalCfg.enabled = true;
    localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
    syncPersonalCalendar(true);
  } else {
    showAppNotice(tr("مجوز دسترسی به تقویم گوشی داده نشد.", "مۆڵەتی دەستگەیشتن بە ڕۆژژمێر نەدرا.", "Calendar permission was not granted."));
  }
  updateGcalSettingsUI();
};

function connectPersonalCalendar() {
  if (isNativeAndroidCalAvailable()) {
    try {
      if (window.AndroidBridge.hasCalendarPermission && window.AndroidBridge.hasCalendarPermission()) {
        gcalCfg.enabled = true;
        localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
        syncPersonalCalendar(true);
      } else if (window.AndroidBridge.requestCalendarPermission) {
        window.AndroidBridge.requestCalendarPermission();
      }
    } catch (e) {}
    return;
  }

  // PWA Google OAuth 2.0 via Google Identity Services
  const cid = (document.getElementById("gcalClientIdInput")?.value || gcalCfg.clientId || "").trim();
  if (!cid) {
    showAppNotice(tr(
      "برای اتصال مستقیم نسخه PWA به اکانت گوگل، ابتدا Google OAuth Client ID خود را در کادر بالا وارد کنید (یا از دکمه 📅 Google در یادداشت‌ها و خروجی .ics بدون نیاز به کلید استفاده کنید).",
      "بۆ پەیوەندی ڕاستەوخۆی PWA بە گووگڵ، سەرەتا Google OAuth Client ID لە خانەی سەرەوە بنووسە.",
      "Please enter your Google OAuth Client ID above to enable live PWA sync (or use quick Google Calendar links / .ics export)."
    ));
    return;
  }
  saveGcalClientId(cid);
  if (!window.google || !google.accounts || !google.accounts.oauth2) {
    showAppNotice(tr("کتابخانه گوگل هنوز بارگذاری نشده است؛ اتصال اینترنت را بررسی کرده و دوباره بزنید.", "کتێبخانەی گووگڵ هێشتا بار نەکراوە؛ ئینتەرنێتەکەت بپشکنە.", "Google Identity library is still loading. Check internet and retry."));
    return;
  }
  try {
    const tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: cid,
      scope: "https://www.googleapis.com/auth/calendar.events",
      callback: (resp) => {
        if (resp && resp.access_token) {
          gcalAccessToken = resp.access_token;
          gcalCfg.enabled = true;
          localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
          syncPersonalCalendar(true);
        }
      }
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  } catch (e) {
    showAppNotice("Google OAuth Error: " + (e?.message || e));
  }
}

function disconnectPersonalCalendar() {
  gcalCfg.enabled = false;
  gcalCfg.lastSync = 0;
  gcalAccessToken = "";
  gcalEvents = [];
  localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
  localStorage.removeItem(GCAL_STORE_KEY);
  updateGcalSettingsUI();
  render();
}

const _nativeCalPending = new Map();
let _nativeCalReqSeq = 1;
window.__onNativeCalendarEvents = function(reqId, jsonStr) {
  const cb = _nativeCalPending.get(reqId);
  if (cb) {
    _nativeCalPending.delete(reqId);
    cb(jsonStr || "[]");
  }
};
function fetchNativeCalendarEventsPromise(startMs, endMs) {
  if (window.AndroidBridge && typeof window.AndroidBridge.getCalendarEventsAsync === "function") {
    return new Promise(resolve => {
      const reqId = "cal_" + (_nativeCalReqSeq++);
      const tid = setTimeout(() => {
        if (_nativeCalPending.has(reqId)) {
          _nativeCalPending.delete(reqId);
          resolve("[]");
        }
      }, 6000);
      _nativeCalPending.set(reqId, (raw) => {
        clearTimeout(tid);
        resolve(raw);
      });
      try {
        window.AndroidBridge.getCalendarEventsAsync(reqId, startMs, endMs);
      } catch (e) {
        clearTimeout(tid);
        _nativeCalPending.delete(reqId);
        resolve("[]");
      }
    });
  }
  return Promise.resolve(
    (window.AndroidBridge && typeof window.AndroidBridge.getCalendarEvents === "function")
      ? window.AndroidBridge.getCalendarEvents(startMs, endMs)
      : "[]"
  );
}

async function syncPersonalCalendar(manual = false) {
  if (!gcalCfg.enabled && !manual) return;
  const now = Date.now();
  const startMs = now - 60 * 86400000;
  const endMs = now + 180 * 86400000;

  if (isNativeAndroidCalAvailable()) {
    try {
      if (!window.AndroidBridge.hasCalendarPermission()) {
        if (manual) window.AndroidBridge.requestCalendarPermission();
        return;
      }
      const raw = await fetchNativeCalendarEventsPromise(startMs, endMs);
      const arr = JSON.parse(raw || "[]");
      gcalEvents = arr.map(ev => {
        const dt = new Date(Number(ev.startMs || 0));
        const gKey = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;
        const time = ev.allDay ? "" : `${String(dt.getHours()).padStart(2,"0")}:${String(dt.getMinutes()).padStart(2,"0")}`;
        return { title: ev.title || "رویداد", gKey, time, source: ev.calendarName || "Google" };
      });
      gcalCfg.enabled = true;
      gcalCfg.lastSync = Date.now();
      localStorage.setItem(GCAL_STORE_KEY, JSON.stringify(gcalEvents));
      localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
      updateGcalSettingsUI();
      render();
      if (manual && window.AndroidBridge.showNativeToast) {
        window.AndroidBridge.showNativeToast(tr("همگام‌سازی تقویم انجام شد", "هاوکاتکردن ئەنجامدرا", "Calendar synced"));
      }
    } catch (e) {}
    return;
  }

  // PWA Google Calendar API
  if (!gcalAccessToken) {
    if (manual) connectPersonalCalendar();
    return;
  }
  try {
    const tMin = encodeURIComponent(new Date(startMs).toISOString());
    const tMax = encodeURIComponent(new Date(endMs).toISOString());
    const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${tMin}&timeMax=${tMax}&singleEvents=true&orderBy=startTime&maxResults=250`, {
      headers: { Authorization: "Bearer " + gcalAccessToken }
    });
    if (!r.ok) {
      if (r.status === 401 && manual) { gcalAccessToken = ""; connectPersonalCalendar(); }
      return;
    }
    const data = await r.json();
    gcalEvents = (data.items || []).map(ev => {
      const startRaw = ev.start?.dateTime || ev.start?.date || "";
      const gKey = startRaw.slice(0, 10);
      const time = ev.start?.dateTime ? startRaw.slice(11, 16) : "";
      return { title: ev.summary || "Google Event", gKey, time, source: "Google" };
    }).filter(x => x.gKey.length === 10);
    gcalCfg.lastSync = Date.now();
    localStorage.setItem(GCAL_STORE_KEY, JSON.stringify(gcalEvents));
    localStorage.setItem(GCAL_CFG_KEY, JSON.stringify(gcalCfg));
    updateGcalSettingsUI();
    render();
  } catch (e) {}
}

function getPersonalCalEventsForGDate(gy, gm, gd) {
  if (!gcalCfg.enabled || !Array.isArray(gcalEvents) || !gcalEvents.length) return [];
  const k = `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
  return gcalEvents.filter(e => e.gKey === k);
}

async function pushNoteToPersonalCalendar(jy, jm, jd, tm, title, cat) {
  const g = toG(jy, jm, jd);
  const allDay = !tm;
  let startDt, endDt;
  if (tm) {
    const [hh, mm] = tm.split(":").map(Number);
    startDt = new Date(g.gy, g.gm - 1, g.gd, hh || 9, mm || 0, 0);
    endDt = new Date(startDt.getTime() + 3600000);
  } else {
    startDt = new Date(g.gy, g.gm - 1, g.gd, 9, 0, 0);
    endDt = new Date(g.gy, g.gm - 1, g.gd, 10, 0, 0);
  }

  if (isNativeAndroidCalAvailable() && window.AndroidBridge.hasCalendarPermission && window.AndroidBridge.hasCalendarPermission()) {
    try {
      window.AndroidBridge.addCalendarEvent(title, `Smart Cal • ${cat || ""}`, startDt.getTime(), endDt.getTime(), allDay);
      setTimeout(() => syncPersonalCalendar(false), 600);
      return;
    } catch (e) {}
  }

  if (gcalAccessToken) {
    try {
      const gKey = `${g.gy}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
      const body = allDay
        ? { summary: title, description: `Smart Cal • ${cat || ""}`, start: { date: gKey }, end: { date: gKey } }
        : { summary: title, description: `Smart Cal • ${cat || ""}`, start: { dateTime: startDt.toISOString() }, end: { dateTime: endDt.toISOString() } };
      await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
        method: "POST",
        headers: { Authorization: "Bearer " + gcalAccessToken, "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      setTimeout(() => syncPersonalCalendar(false), 600);
      return;
    } catch (e) {}
  }

  openGoogleCalQuickLink(g.gy, g.gm, g.gd, tm, title, cat);
}

function openGoogleCalQuickLink(gy, gm, gd, tm, title, cat) {
  const pad = n => String(n).padStart(2, "0");
  let datesParam = "";
  if (tm) {
    const [hh, mm] = tm.split(":").map(Number);
    const s = `${gy}${pad(gm)}${pad(gd)}T${pad(hh||9)}${pad(mm||0)}00`;
    const eH = Math.min(23, (hh || 9) + 1);
    const e = `${gy}${pad(gm)}${pad(gd)}T${pad(eH)}${pad(mm||0)}00`;
    datesParam = `${s}/${e}`;
  } else {
    const dStr = `${gy}${pad(gm)}${pad(gd)}`;
    datesParam = `${dStr}/${dStr}`;
  }
  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent("Smart Cal • " + (cat || ""))}&dates=${datesParam}`;
  window.open(url, "_blank");
}

function openQuickGoogleCalFromModal() {
  const txt = document.getElementById("nText")?.value?.trim() || "رویداد Smart Cal";
  const d = Number(document.getElementById("nDay")?.value || sel.jd);
  const m = Number(document.getElementById("nMon")?.value || sel.jm);
  const y = Number(document.getElementById("nYear")?.value || sel.jy);
  const tm = document.getElementById("nTime")?.value || "";
  const cat = document.getElementById("nCat")?.value || "شخصی";
  const g = toG(y, m, Math.min(d, mLen(y, m)));
  openGoogleCalQuickLink(g.gy, g.gm, g.gd, tm, txt, cat);
}

function exportAllNotesIcs() {
  const pad = n => String(n).padStart(2, "0");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Smart Cal//Calendar//FA"];
  let count = 0;
  Object.keys(notes || {}).forEach(k => {
    const [jy, jm, jd] = k.split("-").map(Number);
    if (!jy || !jm || !jd) return;
    const g = toG(jy, jm, jd);
    const dStr = `${g.gy}${pad(g.gm)}${pad(g.gd)}`;
    (notes[k] || []).forEach((raw, idx) => {
      const n = normNote(raw);
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:smartcal-${k}-${idx}@smartcal.app`);
      if (n.tm) {
        const [hh, mm] = n.tm.split(":").map(Number);
        lines.push(`DTSTART:${dStr}T${pad(hh||9)}${pad(mm||0)}00`);
        lines.push(`DTEND:${dStr}T${pad(Math.min(23,(hh||9)+1))}${pad(mm||0)}00`);
      } else {
        lines.push(`DTSTART;VALUE=DATE:${dStr}`);
        lines.push(`DTEND;VALUE=DATE:${dStr}`);
      }
      lines.push(`SUMMARY:${String(n.t || "").replace(/\r?\n/g, " ")}`);
      lines.push(`DESCRIPTION:Smart Cal (${n.cat || "شخصی"})`);
      lines.push("END:VEVENT");
      count++;
    });
  });
  lines.push("END:VCALENDAR");
  if (!count) {
    showAppNotice(tr("هیچ یادداشتی برای خروجی گرفتن وجود ندارد.", "هیچ تێبینییەک بۆ هەناردەکردن نییە.", "No notes available to export."));
    return;
  }
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "SmartCal-Events.ics";
  a.click();
}

setTimeout(() => {
  try {
    updateGcalSettingsUI();
    if (gcalCfg.enabled && isNativeAndroidCalAvailable()) syncPersonalCalendar(false);
  } catch (e) {}
}, 1450);


