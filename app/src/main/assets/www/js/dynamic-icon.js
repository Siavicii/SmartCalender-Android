// SmartCal dynamic day-icon and status-badge drawing.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

function drawRoundedRectSafe(ctx, x, y, w, h, r) {
  const rad = Math.min(r || 0, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawExactCenteredText(ctx, text, cx, cy, fontStr, fillStyle) {
  ctx.save();
  ctx.font = fontStr;
  ctx.fillStyle = fillStyle;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.direction = "ltr";
  const str = String(text ?? "").trim();
  const m = ctx.measureText(str);
  const hasBBox = (m.actualBoundingBoxLeft !== undefined && m.actualBoundingBoxRight !== undefined &&
                   m.actualBoundingBoxAscent !== undefined && m.actualBoundingBoxDescent !== undefined);
  let x, y;
  if (hasBBox) {
    const glyphW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const glyphH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x = cx - glyphW / 2 + m.actualBoundingBoxLeft;
    y = cy - glyphH / 2 + m.actualBoundingBoxAscent;
  } else {
    x = cx - m.width / 2;
    y = cy + 12;
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

function timeStrToMinutes(tStr) {
  if (!tStr || !tStr.includes(":")) return null;
  const parts = tStr.split(":").map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}


function isPhoneDarkMode() {
  const sysDark = isSystemDarkNow();
  const tMode = (typeof cfg !== "undefined" && cfg && cfg.theme) || "auto";
  if (tMode === "dark") return true;
  if (tMode === "light") return false;
  return sysDark;
}

function generateDayIconDataUrl(dayNumStr, monthName, accentHex, isDark, weekDayStr = "") {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const ctx = c.getContext("2d");

  const useDarkIcon = (typeof isDark === "boolean") ? isDark : isPhoneDarkMode();
  const bgColor = useDarkIcon ? "#090D16" : "#EEF2F7";
  const surfaceColor = useDarkIcon ? "#131C2E" : "#FFFFFF";
  const borderColor = useDarkIcon ? "rgba(110,168,255,0.28)" : "rgba(27,110,243,0.16)";
  const primaryText = useDarkIcon ? "#F8FAFC" : "#0F172A";
  const secondaryText = useDarkIcon ? "#CBD5E1" : "#334155";
  const accent = useDarkIcon ? "#6EA8FF" : (accentHex || "#1B6EF3");

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, S, S);

  ctx.fillStyle = surfaceColor;
  drawRoundedRectSafe(ctx, 22, 22, 468, 468, 102);
  ctx.fill();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  drawRoundedRectSafe(ctx, 22, 22, 468, 468, 102);
  ctx.stroke();

  const toFa = s => String(s ?? "").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const isEn = (typeof cfg !== "undefined" && cfg && cfg.lang === "en");

  const wdText = String(weekDayStr ?? "").trim();
  const wdSize = wdText.length >= 8 ? 64 : 76;
  drawExactCenteredText(ctx, wdText, S / 2, 108, `800 ${wdSize}px 'Vazirmatn', 'Inter', system-ui, sans-serif`, secondaryText);

  const dayStrClean = (isEn ? String(dayNumStr ?? "") : toFa(dayNumStr ?? "")).trim();
  const numFontSize = dayStrClean.length >= 2 ? 216 : 240;
  drawExactCenteredText(ctx, dayStrClean, S / 2, 264, `900 ${numFontSize}px 'Vazirmatn', 'Inter', system-ui, sans-serif`, primaryText);

  const mText = String(monthName ?? "").trim();
  const mSize = mText.length >= 8 ? 66 : 78;
  drawExactCenteredText(ctx, mText, S / 2, 418, `900 ${mSize}px 'Vazirmatn', 'Inter', system-ui, sans-serif`, accent);

  return c.toDataURL("image/png");
}

function updateChromeExtensionDynamicIcon(dayNumStr, monthName, accentHex, isDark, weekDayStr = "") {
  if (typeof chrome === "undefined" || !chrome.action || !chrome.action.setIcon) return;
  try {
    const S = 128;
    const c = document.createElement("canvas");
    c.width = S; c.height = S;
    const ctx = c.getContext("2d");
    const useDark = (typeof isDark === "boolean") ? isDark : isPhoneDarkMode();
    ctx.fillStyle = useDark ? "#131C2E" : "#FFFFFF";
    drawRoundedRectSafe(ctx, 4, 4, 120, 120, 26);
    ctx.fill();
    ctx.strokeStyle = useDark ? "#6EA8FF" : (accentHex || "#1B6EF3");
    ctx.lineWidth = 4;
    drawRoundedRectSafe(ctx, 4, 4, 120, 120, 26);
    ctx.stroke();

    const toFa = s => String(s ?? "").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
    const isEn = (typeof cfg !== "undefined" && cfg && cfg.lang === "en");
    const dayStr = (isEn ? String(dayNumStr ?? "") : toFa(dayNumStr ?? "")).trim();
    const mStr = String(monthName ?? "").trim();

    drawExactCenteredText(ctx, dayStr, S / 2, 54, `900 ${dayStr.length >= 2 ? 56 : 64}px 'Vazirmatn', 'Inter', sans-serif`, useDark ? "#F8FAFC" : "#0F172A");
    drawExactCenteredText(ctx, mStr, S / 2, 102, `800 ${mStr.length >= 7 ? 20 : 24}px 'Vazirmatn', 'Inter', sans-serif`, useDark ? "#6EA8FF" : (accentHex || "#1B6EF3"));
    const imgData = ctx.getImageData(0, 0, S, S);
    chrome.action.setIcon({ imageData: { 128: imgData } });
  } catch (e) {}
}

// 2. Redesigned Android Status Bar Day-Number Icon (Ultra-Crisp Monochrome Alpha-Mask Calendar Page with Huge Day Number)
function generateStatusBarBadgeDataUrl(dayNumStr) {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const ctx = c.getContext("2d");

  ctx.clearRect(0, 0, S, S);

  ctx.fillStyle = "#FFFFFF";
  drawRoundedRectSafe(ctx, 4, 4, 120, 120, 32);
  ctx.fill();

  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000000";

  const cleanStr = String(dayNumStr ?? "").trim();
  const isTwoDigits = cleanStr.length >= 2;
  const fontSize = isTwoDigits ? 76 : 88;
  ctx.font = `900 ${fontSize}px 'Vazirmatn', 'Inter', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cleanStr, S / 2, 68);

  ctx.globalCompositeOperation = "source-over";
  return c.toDataURL("image/png");
}

// 3. Dedicated Notification Drawer Day-Date Card Icon (Clean, high-contrast calendar tile showing Month + Huge Day Number + Weekday)
function generateNotifDrawerIconDataUrl(dayNumStr, monthName, accentHex, isDark, weekDayStr = "") {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const ctx = c.getContext("2d");

  ctx.fillStyle = isDark ? "#0F131A" : "#FFFFFF";
  drawRoundedRectSafe(ctx, 0, 0, S, S, 52);
  ctx.fill();

  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.10)";
  ctx.lineWidth = 2;
  drawRoundedRectSafe(ctx, 14, 14, S - 28, S - 28, 42);
  ctx.stroke();

  ctx.fillStyle = isDark ? "#94A3B8" : "#64748B";
  ctx.font = "700 24px 'Vazirmatn', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(weekDayStr || monthName, S / 2, 54);

  ctx.fillStyle = isDark ? "#F8FAFC" : "#0F172A";
  ctx.font = "800 96px 'Vazirmatn', 'Inter', system-ui, sans-serif";
  ctx.fillText(dayNumStr, S / 2, 134);

  ctx.fillStyle = accentHex || "#1B6EF3";
  ctx.font = "700 22px 'Vazirmatn', system-ui, sans-serif";
  ctx.fillText(monthName, S / 2, 206);

  return c.toDataURL("image/png");
}

let statusNotifEnabled = safeStorageJson("cal_status_notif_v1", true);
let lastNotifSignature = "";

function getSelectedNotifCals() {
  const allowed = ["jalali", "kurdish", "gregorian"];
  const raw = Array.isArray(cfg && cfg.notifCals) ? cfg.notifCals : allowed;
  const clean = allowed.filter(c => raw.includes(c));
  return clean.length ? clean : ["jalali", "kurdish", "gregorian"];
}

function renderStatusNotifCalChips() {
  const box = document.getElementById("statusNotifCalsBox");
  const wrap = document.getElementById("statusNotifCalsWrap");
  const lbl = document.getElementById("statusNotifCalsLbl");
  if (wrap) wrap.classList.toggle("is-off", !statusNotifEnabled);
  if (lbl) lbl.textContent = tr("📅 تقویم‌های نمایش‌داده‌شده در اعلان:", "📅 ڕۆژژمێرە پیشاندراوەکان لە ئاگادارکردنەوەدا:", "📅 Calendars shown in notification:");
  if (!box) return;
  const active = getSelectedNotifCals();
  const labels = {
    jalali: tr("☀️ شمسی", "☀️ هەتاوی", "☀️ Jalali"),
    kurdish: tr("🏔️ کوردی", "🏔️ کوردی", "🏔️ Kurdish"),
    gregorian: tr("🌍 میلادی", "🌍 زایینی", "🌍 Gregorian")
  };
  box.querySelectorAll(".sn-cal-chip").forEach(btn => {
    const key = btn.getAttribute("data-ncal");
    const isAct = active.includes(key);
    btn.classList.toggle("act", isAct);
    btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    if (labels[key]) btn.textContent = (isAct ? "✓ " : "") + labels[key];
  });
}

function toggleStatusNotifCalendar(calKey) {
  const allowed = ["jalali", "kurdish", "gregorian"];
  if (!allowed.includes(calKey)) return;
  const cur = getSelectedNotifCals();
  const idx = cur.indexOf(calKey);
  if (idx >= 0) {
    if (cur.length <= 1) {
      if (typeof showAppNotice === "function") {
        showAppNotice(tr("حداقل یک تقویم باید برای نمایش در نوار اعلان فعال بماند.", "بەلایەنی کەم یەک ڕۆژژمێر دەبێت چالاک بێت.", "At least one calendar must stay selected for the notification."), 2600);
      }
      return;
    }
    cur.splice(idx, 1);
  } else {
    cur.push(calKey);
  }
  cfg.notifCals = allowed.filter(c => cur.includes(c));
  localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg));
  lastNotifSignature = "";
  renderStatusNotifCalChips();
  updatePersistentStatusDate(true);
}

window.onNativeNotificationPermissionResult = function(granted) {
  updateStatusDateBtnUI();
  updateNotifBtnUI();
  if (granted && statusNotifEnabled) {
    lastNotifSignature = "";
    updatePersistentStatusDate(true);
  }
};
