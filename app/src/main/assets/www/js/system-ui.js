// Extracted from app.js (modularization)
// =========================================================================
// SAFE GLOBAL FONT SCALE CONTROLLER (90% - 118%, Layout-Preserving)
// =========================================================================
function applyFontScaleUI(pct) {
  const num = Math.max(90, Math.min(118, Number(pct) || 100));
  const scale = +(num / 100).toFixed(3);
  // Cap bottom navigation scale slightly so 4 tabs never overflow horizontally
  const navScale = +(Math.min(num, 106) / 100).toFixed(3);
  document.documentElement.style.setProperty("--font-scale", String(scale));
  document.documentElement.style.setProperty("--nav-scale", String(navScale));

  ["setFontScale", "styleFontScale"].forEach(id => {
    const rng = document.getElementById(id);
    if (rng && Number(rng.value) !== num) rng.value = String(num);
  });

  const valText = (cfg.lang === "en" ? `${num}%` : `${fa(num)}٪`);
  ["fontScaleVal", "styleFontScaleVal"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = valText;
  });

  const titleTxt = tr(
    "🔎 اندازه نوشته‌ها و خوانایی برنامه",
    "🔎 قەبارەی نووسینەکان و خوێندنەوە",
    "🔎 Text Size & Readability"
  );
  ["fontScaleTitle", "styleFontScaleTitle"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = titleTxt;
  });

  const labels = [
    tr("کوچک", "بچووک", "Small"),
    tr("استاندارد", "ئاسایی", "Default"),
    tr("بزرگ", "گەورە", "Large"),
    tr("خیلی بزرگ", "زۆر گەورە", "XL")
  ];
  document.querySelectorAll(".fs-chip").forEach((btn, i) => {
    if (labels[i % 4]) btn.textContent = labels[i % 4];
    const target = Number(btn.getAttribute("data-fs"));
    btn.classList.toggle("act", Math.abs(target - num) <= 2);
  });
}

function onFontScaleInput(val) {
  const num = Math.max(90, Math.min(118, Number(val) || 100));
  cfg.fontScale = num;
  localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg));
  try { localStorage.setItem("smartcal_font_scale", String(num)); if (window.AndroidBridge && AndroidBridge.saveFontScale) AndroidBridge.saveFontScale(num); } catch (e) {}
  applyFontScaleUI(num);
}

function setFontScalePreset(val) {
  onFontScaleInput(val);
}


// =========================================================================
// SYSTEM THEME, DYNAMIC COLOR (MATERIAL YOU) & OS UI SYNC CONTROLLER
// =========================================================================
function updateSystemSyncLabels() {
  const tEl = document.getElementById("systemSyncTitle");
  if (tEl) {
    tEl.textContent = tr(
      "🎨 هماهنگی با رنگ و تم گوشی",
      "🎨 هاوئاهەنگی لەگەڵ ڕەنگ و دۆخی مۆبایل",
      "🎨 Match Phone Color & Dark Mode"
    );
  }
  const sEl = document.getElementById("systemSyncSub");
  if (sEl) {
    sEl.textContent = cfg.systemSync
      ? tr("فعال • رنگ والپیپر و حالت شب/روز گوشی روی تم انتخابی شما اعمال شده", "چالاک • ڕەنگی مۆبایل لەسەر ڕووکارە هەڵبژێردراوەکەت جێبەجێ کراوە", "Active • Phone wallpaper accent & dark mode applied to your chosen theme")
      : tr("تطبیق رنگ والپیپر (Material You) و حالت شب/روز گوشی روی تم انتخابی شما", "گونجاندنی ڕەنگی مۆبایل و دۆخی تاریک/ڕووناک لەسەر ڕووکاری خۆت", "Adapt device wallpaper color (Material You) & dark mode to your selected theme");
  }
}

function toggleSystemSync(enabled) {
  cfg.systemSync = !!enabled;
  if (cfg.systemSync) {
    cfg.theme = "auto";
  }
  localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg));
  applyCfg();
  updateSystemSyncLabels();
  if (typeof syncThemeAndStatusBar === "function") syncThemeAndStatusBar();
  if (window.AndroidBridge && window.AndroidBridge.showNativeToast) {
    try {
      window.AndroidBridge.showNativeToast(
        cfg.systemSync
          ? tr("هماهنگی با رنگ و تم گوشی فعال شد ✅", "هاوئاهەنگی لەگەڵ ڕەنگی مۆبایل چالاک کرا ✅", "Matched with device color & theme ✅")
          : tr("حالت انتخاب دستی رنگ و تم فعال شد", "دۆخی هەڵبژاردنی دەستی چالاک کرا", "Manual color & theme mode enabled")
      );
    } catch (e) {}
  }
}




// =========================================================================
// WIDGET CALENDAR DATA SYNC (Holidays, Events, Notes, Weekends, FirstDay)
// =========================================================================
let __lastWidgetCalSig = "";
function syncWidgetCalendarToNative() {
  if (!window.AndroidBridge || typeof window.AndroidBridge.syncWidgetCalendarData !== "function") return;
  try {
    const isGreg = (cfg.calType === "gregorian" || cfg.lang === "en");
    const holidays = [];
    const remotes = [];
    const events = [];
    const noteDays = [];
    const curGregYear = new Date().getFullYear();
    const yearsToSync = isGreg ? [curGregYear - 1, curGregYear, curGregYear + 1] : [tod.jy - 1, tod.jy, tod.jy + 1];

    if (isGreg) {
      // Sync current year's Gregorian months mapped from Jalali getEv + notes
      const y = curGregYear;
      for (let gm = 1; gm <= 12; gm++) {
        const dim = new Date(y, gm, 0).getDate();
        for (let gd = 1; gd <= dim; gd++) {
          const j = toJ(y, gm, gd);
          const evs = getEv(j.jy, j.jm, j.jd) || [];
          const hasHol = evs.some(e => e[1] === 1);
          const hasRem = !hasHol && evs.some(e => e[1] === 2);
          const hasEv = evs.length > 0;
          const dk = dayKey(j.jy, j.jm, j.jd);
          const hasNote = Array.isArray(notes[dk]) && notes[dk].length > 0;
          const key = `${y}-${gm}-${gd}`;
          if (hasHol) holidays.push(key);
          if (hasRem) remotes.push(key);
          if (hasEv) events.push(key);
          if (hasNote) noteDays.push(key);
        }
      }
    } else {
      const y = tod.jy;
      for (let jm = 1; jm <= 12; jm++) {
        const dim = mLen(y, jm);
        for (let jd = 1; jd <= dim; jd++) {
          const evs = getEv(y, jm, jd) || [];
          const hasHol = evs.some(e => e[1] === 1);
          const hasRem = !hasHol && evs.some(e => e[1] === 2);
          const hasEv = evs.length > 0;
          const dk = dayKey(y, jm, jd);
          const hasNote = Array.isArray(notes[dk]) && notes[dk].length > 0;
          const key = `${y}-${jm}-${jd}`;
          if (hasHol) holidays.push(key);
          if (hasRem) remotes.push(key);
          if (hasEv) events.push(key);
          if (hasNote) noteDays.push(key);
        }
      }
    }

    const payload = JSON.stringify({
      cal: isGreg ? "gregorian" : (cfg.calType || "jalali"),
      firstDay: Number(cfg.firstDay || 0),
      weekends: Array.isArray(cfg.weekends) ? cfg.weekends : [6],
      holidays,
      remotes,
      events,
      notes: noteDays
    });
    if (payload !== __lastWidgetCalSig) {
      __lastWidgetCalSig = payload;
      window.AndroidBridge.syncWidgetCalendarData(payload);
    }
  } catch (e) {}
}


// =========================================================================
// JUMP TO DATE, QUICK DAY/NIGHT TOGGLE & IN-CALENDAR TYPE SWITCHER
// =========================================================================
function syncQuickDayNightUI() {
  const selEl = document.getElementById("styleThemeSel");
  if (selEl) selEl.value = cfg.theme || "auto";
}


function updateCycleCalTypeBtnUI() {
  const btn = document.getElementById("cycleCalTypeBtn");
  if (!btn) return;
  const ct = cfg.calType || "jalali";
  const labelMap = {
    jalali: tr("تقویم: هجری شمسی (لمس برای تغییر)", "ڕۆژژمێر: هەتاوی (بۆ گۆڕین دابگرە)", "Calendar: Jalali (Tap to switch)"),
    kurdish: tr("تقویم: کوردی (لمس برای تغییر)", "ڕۆژژمێر: کوردی (بۆ گۆڕین دابگرە)", "Calendar: Kurdish (Tap to switch)"),
    gregorian: tr("تقویم: میلادی (لمس برای تغییر)", "ڕۆژژمێر: زایینی (بۆ گۆڕین دابگرە)", "Calendar: Gregorian (Tap to switch)")
  };
  btn.title = labelMap[ct] || labelMap.jalali;
}

function cycleCalendarType() {
  const order = ["jalali", "kurdish", "gregorian"];
  const cur = cfg.calType || "jalali";
  const next = order[(order.indexOf(cur) + 1) % order.length];
  cfg.calType = next;
  localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg));

  const gNow = new Date();
  const baseJ = (sel && sel.jy) ? sel : toJ(gNow.getFullYear(), gNow.getMonth() + 1, gNow.getDate());
  if (next === "gregorian") {
    const g = toG(baseJ.jy, baseJ.jm, baseJ.jd);
    vy = g.gy;
    vm = g.gm;
  } else if (next === "kurdish") {
    vy = baseJ.jy + 1321;
    vm = baseJ.jm;
  } else {
    vy = baseJ.jy;
    vm = baseJ.jm;
  }

  applyCfg();
  updateCycleCalTypeBtnUI();
  render();
  if (typeof updatePersistentStatusDate === "function") updatePersistentStatusDate(false);

  const toastNames = {
    jalali: tr("تقویم به هجری شمسی تغییر کرد", "ڕۆژژمێر بۆ هەتاوی گۆڕدرا", "Switched to Jalali calendar"),
    kurdish: tr("تقویم به کوردی تغییر کرد", "ڕۆژژمێر بۆ کوردی گۆڕدرا", "Switched to Kurdish calendar"),
    gregorian: tr("تقویم به میلادی تغییر کرد", "ڕۆژژمێر بۆ میلادی گۆڕدرا", "Switched to Gregorian calendar")
  };
  if (window.AndroidBridge && window.AndroidBridge.showNativeToast) {
    try { window.AndroidBridge.showNativeToast(toastNames[next]); } catch (e) {}
  }
}

function openJumpDateModal() {
  const dS = document.getElementById("jdDay");
  const mS = document.getElementById("jdMon");
  const yS = document.getElementById("jdYear");
  if (!dS || !mS || !yS) return;

  const ct = cfg.calType || "jalali";
  const gNow = new Date();
  const baseJ = (sel && sel.jy) ? sel : toJ(gNow.getFullYear(), gNow.getMonth() + 1, gNow.getDate());
  const baseG = toG(baseJ.jy, baseJ.jm, baseJ.jd);

  dS.innerHTML = "";
  mS.innerHTML = "";
  yS.innerHTML = "";

  for (let d = 1; d <= 31; d++) {
    dS.innerHTML += `<option value="${d}">${ct === "gregorian" ? toLatDigits(d) : fa(d)}</option>`;
  }

  if (ct === "gregorian") {
    GM_EN.forEach((m, i) => mS.innerHTML += `<option value="${i + 1}">${toLatDigits(i + 1)} - ${m}</option>`);
    for (let y = 1960; y <= 2060; y++) yS.innerHTML += `<option value="${y}">${toLatDigits(y)}</option>`;
    dS.value = baseG.gd;
    mS.value = baseG.gm;
    yS.value = baseG.gy;
  } else if (ct === "kurdish") {
    getKM().forEach((m, i) => mS.innerHTML += `<option value="${i + 1}">${fa(i + 1)} - ${m}</option>`);
    for (let y = 2660; y <= 2760; y++) yS.innerHTML += `<option value="${y}">${fa(y)}</option>`;
    dS.value = baseJ.jd;
    mS.value = baseJ.jm;
    yS.value = baseJ.jy + 1321;
  } else {
    getJM().forEach((m, i) => mS.innerHTML += `<option value="${i + 1}">${fa(i + 1)} - ${m}</option>`);
    for (let y = 1340; y <= 1435; y++) yS.innerHTML += `<option value="${y}">${fa(y)}</option>`;
    dS.value = baseJ.jd;
    mS.value = baseJ.jm;
    yS.value = baseJ.jy;
  }

  document.getElementById("jumpDateTitle").textContent = tr("🔎 رفتن به تاریخ دلخواه", "🔎 چوون بۆ ڕێکەوتی دڵخواز", "🔎 Jump to Date");
  document.getElementById("jumpDateHint").textContent = tr(
    "سال، ماه و روز مورد نظر را انتخاب کنید تا تقویم مستقیم به آن تاریخ برود:",
    "ساڵ، مانگ و ڕۆژی مەبەست هەڵبژێرە تا ڕۆژژمێر ڕاستەوخۆ بۆی بڕوات:",
    "Select a year, month, and day to jump directly to that date:"
  );
  document.getElementById("jdGoBtn").textContent = tr("نمایش تاریخ در تقویم", "پیشاندان لە ڕۆژژمێر", "Go to Date");
  document.getElementById("jdTodayBtn").textContent = tr("امروز", "ئەمڕۆ", "Today");

  pushModalState();
  document.getElementById("jumpDateModal").classList.add("open");
}

function applyJumpDate() {
  const dS = document.getElementById("jdDay");
  const mS = document.getElementById("jdMon");
  const yS = document.getElementById("jdYear");
  if (!dS || !mS || !yS) return;

  const dayVal = Number(dS.value) || 1;
  const monVal = Number(mS.value) || 1;
  const yearVal = Number(yS.value) || 1405;
  const ct = cfg.calType || "jalali";

  if (ct === "gregorian") {
    const maxD = new Date(yearVal, monVal, 0).getDate();
    const safeD = Math.min(dayVal, maxD);
    const j = toJ(yearVal, monVal, safeD);
    sel = { ...j };
    vy = yearVal;
    vm = monVal;
  } else if (ct === "kurdish") {
    const jy = yearVal - 1321;
    const maxD = mLen(jy, monVal);
    const safeD = Math.min(dayVal, maxD);
    sel = { jy, jm: monVal, jd: safeD };
    vy = yearVal;
    vm = monVal;
  } else {
    const maxD = mLen(yearVal, monVal);
    const safeD = Math.min(dayVal, maxD);
    sel = { jy: yearVal, jm: monVal, jd: safeD };
    vy = yearVal;
    vm = monVal;
  }

  closeModals();
  if (calMode === "year") setCalMode("month");
  else render();
}



window.addEventListener("pagehide", function(){ try{ localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg)); if(cfg.fontScale) localStorage.setItem("smartcal_font_scale", String(cfg.fontScale)); }catch(e){} });
document.addEventListener("DOMContentLoaded", function(){
  ["styleFontScale","setFontScale"].forEach(function(id){
    var el=document.getElementById(id);
    if(el){ el.addEventListener("input", function(){ onFontScaleInput(el.value); }); el.addEventListener("change", function(){ onFontScaleInput(el.value); }); }
  });
});
