// SmartCal weather and air quality.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

function isCurrentlyDaytime(cw) {
  if (cw && cw.is_day !== undefined) return Number(cw.is_day) === 1;
  const hr = new Date().getHours();
  return hr >= 6 && hr < 18;
}

function getDynamicWeatherSvg(code, isDay = true, size = 34) {
  const s = (inner) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" style="display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.18))">${inner}</svg>`;
  if (code === 0) {
    if (isDay) {
      return s(`
        <defs><radialGradient id="sunG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="70%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#EA580C"/></radialGradient></defs>
        <g stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round">
          <line x1="24" y1="4" x2="24" y2="9"/><line x1="24" y1="39" x2="24" y2="44"/>
          <line x1="4" y1="24" x2="9" y2="24"/><line x1="39" y1="24" x2="44" y2="24"/>
          <line x1="9.8" y1="9.8" x2="13.4" y2="13.4"/><line x1="34.6" y1="34.6" x2="38.2" y2="38.2"/>
          <line x1="38.2" y1="9.8" x2="34.6" y2="13.4"/><line x1="13.4" y1="34.6" x2="9.8" y2="38.2"/>
        </g>
        <circle cx="24" cy="24" r="10.5" fill="url(#sunG)"/>
      `);
    } else {
      return s(`
        <defs><linearGradient id="moonG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FEF08A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient></defs>
        <path d="M29.5 10.5A13.5 13.5 0 1 0 38.5 29.5 10.5 10.5 0 0 1 29.5 10.5Z" fill="url(#moonG)"/>
        <circle cx="15" cy="14" r="1.4" fill="#FEF08A"/><circle cx="36" cy="13" r="1.1" fill="#FEF08A"/><circle cx="39" cy="20" r="1.5" fill="#FDE047"/>
      `);
    }
  }
  if (code <= 3) {
    if (isDay) {
      return s(`
        <circle cx="18" cy="18" r="8" fill="#F59E0B"/>
        <path d="M16 35H34A7 7 0 0 0 34 21 9.5 9.5 0 0 0 16.5 19 6.5 6.5 0 0 0 16 35Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.2"/>
      `);
    } else {
      return s(`
        <path d="M22 9A9 9 0 1 0 30 22 7 7 0 0 1 22 9Z" fill="#FBBF24"/>
        <path d="M15 36H34A7 7 0 0 0 34 22 9.5 9.5 0 0 0 16.5 20 6.5 6.5 0 0 0 15 36Z" fill="#64748B" stroke="#94A3B8" stroke-width="1.2"/>
        <circle cx="11" cy="13" r="1.2" fill="#FEF08A"/>
      `);
    }
  }
  if (code <= 48) {
    return s(`
      <path d="M14 26H34A6.5 6.5 0 0 0 34 13 9 9 0 0 0 17 12 6 6 0 0 0 14 26Z" fill="${isDay ? '#CBD5E1' : '#475569'}"/>
      <g stroke="#94A3B8" stroke-width="2.4" stroke-linecap="round">
        <line x1="10" y1="31" x2="38" y2="31"/><line x1="13" y1="36" x2="35" y2="36"/><line x1="16" y1="41" x2="32" y2="41"/>
      </g>
    `);
  }
  if (code <= 67 || (code >= 80 && code <= 82)) {
    return s(`
      <path d="M14 28H34A6.5 6.5 0 0 0 34 15 9 9 0 0 0 17 14 6 6 0 0 0 14 28Z" fill="${isDay ? '#94A3B8' : '#334155'}"/>
      <g stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round">
        <line x1="17" y1="32" x2="14" y2="40"/><line x1="24" y1="32" x2="21" y2="40"/><line x1="31" y1="32" x2="28" y2="40"/>
      </g>
    `);
  }
  if (code <= 77) {
    return s(`
      <path d="M14 28H34A6.5 6.5 0 0 0 34 15 9 9 0 0 0 17 14 6 6 0 0 0 14 28Z" fill="${isDay ? '#CBD5E1' : '#475569'}"/>
      <g fill="#38BDF8" font-size="11" font-weight="bold" text-anchor="middle">
        <text x="16" y="39">❄</text><text x="24" y="42">❄</text><text x="32" y="39">❄</text>
      </g>
    `);
  }
  return s(`
    <path d="M14 27H34A6.5 6.5 0 0 0 34 14 9 9 0 0 0 17 13 6 6 0 0 0 14 27Z" fill="#334155"/>
    <polygon points="25,27 19,36 24,36 22,44 31,34 26,34" fill="#FACC15"/>
  `);
}

function wCodeInfo(code, isDay = true){
  if(code===0) return isDay
    ? ["☀️", tr("صاف و آفتابی (روز)", "ساماڵ و هەتاوی (ڕۆژ)", "Clear & Sunny (Day)")]
    : ["🌙", tr("آسمان صاف و مهتابی (شب)", "ئاسمانی ساماڵ (شەو)", "Clear Starry Sky (Night)")];
  if(code<=3) return isDay
    ? ["⛅", tr("نیمه‌ابری (روز)", "نیمچە هەوری (ڕۆژ)", "Partly Cloudy (Day)")]
    : ["☁️🌙", tr("نیمه‌ابری (شب)", "نیمچە هەوری (شەو)", "Partly Cloudy (Night)")];
  if(code<=48) return [isDay ? "🌫️" : "🌫️🌙", tr(isDay ? "مه‌آلود (روز)" : "مه‌آلود (شب)", "تەم و مژ", isDay ? "Foggy (Day)" : "Foggy (Night)")];
  if(code<=67) return ["🌧️", tr(isDay ? "بارانی (روز)" : "بارانی (شب)", "باراناوی", isDay ? "Rainy (Day)" : "Rainy (Night)")];
  if(code<=77) return ["❄️", tr(isDay ? "برفی (روز)" : "برفی (شب)", "بەفراوی", isDay ? "Snowy (Day)" : "Snowy (Night)")];
  return ["⛈️", tr("رگبار و رعدوبرق", "ڕەهێڵە و هەورەبرووسکە", "Thunderstorm & Showers")];
}
let wNotifEnabled=safeStorageJson("w_notif_v11",false);
function hasNotifPermissionGranted(){
  if(window.AndroidBridge && typeof window.AndroidBridge.hasNotificationPermission==="function"){
    try{ return !!window.AndroidBridge.hasNotificationPermission(); }catch(e){}
  }
  if("Notification" in window) return Notification.permission==="granted";
  return false;
}
if(wNotifEnabled && !hasNotifPermissionGranted()){
  wNotifEnabled=false;
  localStorage.setItem("w_notif_v11","false");
}
function updateNotifBtnUI(){
  const btn=document.getElementById("wNotifBtn");
  if(!btn)return;
  const active = !!(wNotifEnabled && hasNotifPermissionGranted());
  btn.textContent=active?tr("🔔 هشدار","🔔 ئاگاداری","🔔 Alerts"):tr("🔕 هشدار","🔕 ئاگاداری","🔕 Alerts");
  btn.style.background=active?"var(--pri)":"var(--card)";
  btn.style.color=active?"var(--onpri)":"var(--pri)";
}
async function toggleWeatherNotif(){
  if(!wNotifEnabled){
    if(window.AndroidBridge && typeof window.AndroidBridge.hasNotificationPermission==="function"){
      if(!window.AndroidBridge.hasNotificationPermission()){
        try{ if(window.AndroidBridge.requestNotificationPermission) window.AndroidBridge.requestNotificationPermission(); }catch(e){}
        try{
          if(window.AndroidBridge.showNativeToast){
            window.AndroidBridge.showNativeToast(tr("برای فعال‌سازی هشدار جوی، ابتدا مجوز اعلان را تأیید کنید", "بۆ چالاککردنی ئاگاداری کەشوهەوا، مۆڵەتی ئاگادارکردنەوە بدە", "Please grant Notification permission first"));
          }
        }catch(e){}
        updateNotifBtnUI();
        return;
      }
    } else if("Notification" in window){
      let perm = Notification.permission;
      if(perm==="default"){
        perm = await Notification.requestPermission().catch(()=>"denied");
      }
      if(perm!=="granted"){
        showAppNotice(tr("برای فعال‌سازی هشدار تغییر وضعیت جوی، ابتدا مجوز اعلان (Notifications) را در مرورگر مجاز کنید.", "بۆ چالاککردنی ئاگاداری کەشوهەوا، مۆڵەتی ئاگادارکردنەوە لە وێبگەڕەکەت چالاک بکە.", "Please allow Notification permission in your browser to enable weather alerts."));
        wNotifEnabled=false;
        localStorage.setItem("w_notif_v11","false");
        updateNotifBtnUI();
        return;
      }
    }
    wNotifEnabled=true;
    localStorage.setItem("w_notif_v11","true");
    updateNotifBtnUI();
    sendWeatherAlert(
      tr("هشدار هوشمند وضعیت جوی فعال شد","ئاگاداری زیرەکی کەشوهەوا چالاک کرا","Smart Weather Alerts Enabled"),
      tr("در صورت تغییر وضعیت هوا یا ناسالم شدن شاخص آلودگی، به شما اطلاع داده می‌شود.","لە کاتی گۆڕانی کەشوهەوا یان پیسبوونی هەوادا ئاگادارت دەکەینەوە.","You will be notified of weather or air quality changes.")
    );
  }else{
    wNotifEnabled=false;
    localStorage.setItem("w_notif_v11","false");
    updateNotifBtnUI();
  }
}
function sendWeatherAlert(title,body){
  if(!wNotifEnabled || !hasNotifPermissionGranted()) return;
  playAlarmTone();
  if(window.NativePlatformBridge && typeof window.NativePlatformBridge.showNotification === "function"){
    try{window.NativePlatformBridge.showNotification(title,body);}catch(e){}
  }
  if(window.AndroidBridge && window.AndroidBridge.showAlertNotification){
    try{window.AndroidBridge.showAlertNotification(title,body);}catch(e){}
  }
  if("Notification" in window && Notification.permission==="granted"){
    try{new Notification(title,{body,tag:"smartcal-weather-alert",renotify:true});}catch(e){}
  }
  const banner=document.createElement("div");
  banner.style.cssText="position:fixed;top:16px;left:12px;right:12px;max-width:430px;margin:0 auto;z-index:99;background:var(--pri);color:var(--onpri);padding:12px 14px;border-radius:16px;box-shadow:0 10px 26px rgba(0,0,0,0.25);display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px";
  banner.innerHTML=`<div><b>⚠️ ${esc(title)}</b><div style="font-size:11.5px;opacity:.95;margin-top:2px">${esc(body)}</div></div><button onclick="this.parentElement.remove()" style="background:rgba(255,255,255,0.22);border:none;color:inherit;padding:5px 10px;border-radius:10px;font-weight:700;cursor:pointer">${tr("باشه","باشە","OK")}</button>`;
  document.body.appendChild(banner);
  setTimeout(()=>{ if(banner.parentNode) banner.remove(); }, 7000);
}
let lastAqiValue = null;
const AQI_CACHE_TTL_MS = 3 * 60 * 60 * 1000;

function aqiMeta(aqi){
  if(aqi<=50)return[tr("پاک (سالم)","پاک (تەندروست)","Good (Clean)"),"#059669","rgba(5,150,105,0.14)"];
  if(aqi<=100)return[tr("قابل قبول","گونجاو","Moderate"),"#D97706","rgba(217,119,6,0.15)"];
  if(aqi<=150)return[tr("ناسالم برای گروه‌های حساس","ناتەندروست بۆ هەستیارەکان","Unhealthy for Sensitive"),"#EA580C","rgba(234,88,12,0.16)"];
  if(aqi<=200)return[tr("ناسالم برای همه","ناتەندروست بۆ هەمووان","Unhealthy"),"#DC2626","rgba(220,38,38,0.16)"];
  return[tr("بسیار ناسالم / خطرناک","زۆر مەترسیدار","Hazardous"),"#7F1D1D","rgba(127,29,29,0.22)"];
}

function calcLinearAqi(val, breakpoints) {
  if (!isFinite(val) || val < 0) return null;
  for (const [cLo, cHi, iLo, iHi] of breakpoints) {
    if (val <= cHi) {
      return Math.round(((iHi - iLo) / (cHi - cLo)) * (Math.max(val, cLo) - cLo) + iLo);
    }
  }
  return 500;
}

// Official US EPA May 2024 PM2.5 & PM10 AQI Breakpoints
function pm25ToUsAqi(pm25) {
  const c = Math.floor(Number(pm25) * 10) / 10;
  return calcLinearAqi(c, [
    [0.0, 9.0, 0, 50],
    [9.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 125.4, 151, 200],
    [125.5, 225.4, 201, 300],
    [225.5, 325.4, 301, 400],
    [325.5, 500.4, 401, 500]
  ]);
}

function pm10ToUsAqi(pm10) {
  const c = Math.floor(Number(pm10));
  return calcLinearAqi(c, [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 504, 301, 400],
    [505, 604, 401, 500]
  ]);
}

// Reactive EPA NowCast over last 12 hours + immediate rain/wind washout responsiveness
function calcEpaNowCast(hourlyArr, currentVal) {
  const vals = [];
  if (Array.isArray(hourlyArr)) {
    for (const v of hourlyArr) {
      const n = Number(v);
      if (v !== null && v !== undefined && isFinite(n) && n >= 0) vals.push(n);
    }
  }
  const cur = (currentVal !== null && currentVal !== undefined && isFinite(Number(currentVal)) && Number(currentVal) >= 0)
    ? Number(currentVal) : null;
  if (cur !== null) {
    if (!vals.length || Math.abs(vals[vals.length - 1] - cur) > 0.2) vals.push(cur);
    else vals[vals.length - 1] = cur;
  }
  if (!vals.length) return null;
  const recent = vals.slice(-12);
  if (recent.length === 1) return recent[0];
  const cMax = Math.max(...recent);
  const cMin = Math.min(...recent);
  if (cMax <= 0) return 0;
  const w = Math.max(0.5, cMin / cMax);
  let num = 0, den = 0;
  for (let i = 0; i < recent.length; i++) {
    const pwr = recent.length - 1 - i;
    const wt = Math.pow(w, pwr);
    num += recent[i] * wt;
    den += wt;
  }
  const nowCast = den > 0 ? (num / den) : recent[recent.length - 1];
  // If current hour cleared sharply (e.g. rain/wind washout), react immediately instead of lagging on yesterday's smog
  if (cur !== null && cur < nowCast * 0.85) {
    return (0.72 * cur) + (0.28 * nowCast);
  }
  return nowCast;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readFreshAqiCache(cityName) {
  try {
    const raw = JSON.parse(localStorage.getItem("aqi_cache_" + cityName) || "null");
    if (!raw || typeof raw !== "object") return null; // Discard legacy bare numbers without timestamps!
    const aqi = Number(raw.aqi);
    const ts = Number(raw.updatedAt || 0);
    if (!isFinite(aqi) || aqi < 0 || aqi > 500) return null;
    if (!ts || (Date.now() - ts) > AQI_CACHE_TTL_MS) return null;
    return raw;
  } catch (e) {
    return null;
  }
}

async function fetchJsonWithNativeFallback(url, timeoutMs = 8000, allowProxy = false) {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(tid);
    if (res && res.ok) return await res.json();
  } catch (e) {}
  try {
    if (window.NativePlatformBridge && typeof window.NativePlatformBridge.fetchUrlAsync === "function") {
      const txt = await window.NativePlatformBridge.fetchUrlAsync(url, timeoutMs);
      if (txt) return JSON.parse(txt);
    } else if (window.AndroidBridge && typeof window.AndroidBridge.fetchUrlNativeAsync === "function" && typeof fetchUrlNativePromise === "function") {
      const txt = await fetchUrlNativePromise(url, timeoutMs);
      if (txt) return JSON.parse(txt);
    }
  } catch (e) {}
  if (allowProxy && typeof fetchTextViaProxy === "function") {
    try {
      const txt = await fetchTextViaProxy(url, Math.max(timeoutMs, 7500));
      if (txt) return JSON.parse(txt);
    } catch (e) {}
  }
  return null;
}

function parseWaqiTimestampMs(timeObj) {
  if (!timeObj) return Date.now();
  if (typeof timeObj === "string") {
    const raw = timeObj.trim();
    const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) && !/[Z+-]\d{2}/.test(raw)
      ? raw.replace(" ", "T") + "+03:30"
      : raw;
    const t = Date.parse(normalized);
    return isFinite(t) ? t : Date.now();
  }
  if (timeObj.iso) {
    const t = Date.parse(timeObj.iso);
    if (isFinite(t)) return t;
  }
  const sStr = timeObj.s || timeObj.stime;
  if (sStr) {
    const tz = (typeof timeObj.tz === "string" && /^[+-]\d{2}:\d{2}$/.test(timeObj.tz)) ? timeObj.tz : "+03:30";
    const t = Date.parse(String(sStr).trim().replace(" ", "T") + tz);
    if (isFinite(t)) return t;
  }
  const vRaw = timeObj.v !== undefined ? timeObj.v : timeObj.vtime;
  if (vRaw && isFinite(Number(vRaw))) {
    // WAQI time.v / vtime is often local-time encoded; subtract tz offset if present
    let ms = Number(vRaw) * 1000;
    if (typeof timeObj.tz === "string") {
      const m = timeObj.tz.match(/^([+-])(\d{2}):(\d{2})$/);
      if (m) {
        const sign = m[1] === "-" ? -1 : 1;
        const offMs = sign * (Number(m[2]) * 60 + Number(m[3])) * 60 * 1000;
        if (Math.abs(Date.now() - (ms - offMs)) < Math.abs(Date.now() - ms)) ms -= offMs;
      }
    }
    return ms;
  }
  return Date.now();
}

function usAqiToPm25(aqi) {
  const v = Number(aqi);
  if (!isFinite(v) || v < 0) return null;
  const bps = [
    [0.0, 9.0, 0, 50],
    [9.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 125.4, 151, 200],
    [125.5, 225.4, 201, 300],
    [225.5, 325.4, 301, 500]
  ];
  for (const [cl, ch, il, ih] of bps) {
    if (v <= ih) {
      return Math.round((((v - il) / (ih - il)) * (ch - cl) + cl) * 10) / 10;
    }
  }
  return 350;
}

function iqairPollutantName(code) {
  const map = { p2: "PM2.5", p1: "PM10", o3: "O₃", n2: "NO₂", s2: "SO₂", co: "CO" };
  return map[String(code || "").toLowerCase()] || "";
}

async function fetchIqairJson(url, timeoutMs = 9000) {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(tid);
    if (res) {
      const txt = await res.text();
      if (txt) {
        try { return JSON.parse(txt); } catch (e) {}
      }
    }
  } catch (e) {}
  return await fetchJsonWithNativeFallback(url, timeoutMs, true);
}

async function fetchRealtimeAqi(lat, lon, forceIqair = false) {
  const latN = Number(lat), lonN = Number(lon);
  const bust = Date.now();
  const cityNameCur = (typeof cfg === "object" && cfg && cfg.city) ? (cfg.city.split(",")[2] || "تهران") : "تهران";
  const cachedCityAqi = readFreshAqiCache(cityNameCur);

  const hasIqairKey = !!(typeof cfg === "object" && cfg && cfg.iqairKey && String(cfg.iqairKey).trim());
  const iqairKey = hasIqairKey ? encodeURIComponent(String(cfg.iqairKey).trim()) : "";
  const iqairUrl = `https://api.airvisual.com/v2/nearest_city?lat=${latN}&lon=${lonN}&key=${iqairKey}`;

  window.__lastIqairDiag = { code: "SKIPPED", detail: "" };
  window.__lastWaqiDiag = { code: "PENDING", detail: "" };

  // Priority 1: IQAir (AirVisual) — with 15-min rate-limit cache guard for free Community plan (5 req/min)
  if (hasIqairKey) {
    if (!forceIqair && cachedCityAqi && cachedCityAqi.source === "iqair" && (Date.now() - Number(cachedCityAqi.updatedAt || 0) < 15 * 60 * 1000)) {
      window.__lastIqairDiag = { code: "OK", detail: cachedCityAqi.station || "cached" };
      return cachedCityAqi;
    }
    const iqData = await fetchIqairJson(iqairUrl, 9000);
    if (iqData && iqData.status === "success" && iqData.data && iqData.data.current && iqData.data.current.pollution) {
      const d = iqData.data;
      const pol = d.current.pollution;
      const stAqi = Number(pol.aqius);
      if (isFinite(stAqi) && stAqi >= 0 && stAqi <= 500) {
        const coords = Array.isArray(d.location?.coordinates) ? d.location.coordinates : null;
        const dist = (coords && coords.length >= 2) ? haversineKm(latN, lonN, Number(coords[1]), Number(coords[0])) : 0;
        const tsMs = pol.ts ? Date.parse(pol.ts) : Date.now();
        const ageMs = isFinite(tsMs) ? Math.abs(Date.now() - tsMs) : 0;
        if (dist <= 110 && ageMs <= 12 * 3600 * 1000) {
          const mainCode = String(pol.mainus || "p2").toLowerCase();
          const directPm25 = (pol.p2 && isFinite(Number(pol.p2.conc))) ? Number(pol.p2.conc) : null;
          const derivedPm25 = (directPm25 !== null) ? directPm25 : (mainCode === "p2" ? usAqiToPm25(stAqi) : null);
          const stationLabel = [d.city, d.state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join("، ").slice(0, 60);
          window.__lastIqairDiag = { code: "OK", detail: stationLabel || "IQAir" };
          return {
            aqi: Math.round(stAqi),
            pm25: derivedPm25,
            pm10: (pol.p1 && isFinite(Number(pol.p1.conc))) ? Number(pol.p1.conc) : null,
            mainPollutant: iqairPollutantName(mainCode),
            source: "iqair",
            station: stationLabel,
            updatedAt: Date.now()
          };
        } else {
          window.__lastIqairDiag = { code: "STALE_OR_FAR", detail: `dist=${Math.round(dist)}km` };
        }
      }
    } else if (iqData && iqData.status === "fail") {
      const em = String(iqData.data?.message || "");
      if (/incorrect_api_key|api_key_expired/i.test(em)) {
        window.__lastIqairDiag = { code: "INVALID_KEY", detail: em };
      } else if (/limit_reached/i.test(em)) {
        window.__lastIqairDiag = { code: "RATE_LIMIT", detail: em };
        if (cachedCityAqi && cachedCityAqi.source === "iqair" && (Date.now() - Number(cachedCityAqi.updatedAt || 0) < 2 * 3600 * 1000)) {
          return cachedCityAqi;
        }
      } else {
        window.__lastIqairDiag = { code: "API_FAIL", detail: em };
      }
    } else {
      window.__lastIqairDiag = { code: "NETWORK_BLOCKED", detail: "no_response" };
    }
  }

  // Helper: Fetch Official Tehran AQCC (airnow.tehran.ir — direct SDRA source) when coordinates are in Tehran
  const isInTehran = (latN >= 35.45 && latN <= 35.95 && lonN >= 51.00 && lonN <= 51.75);
  const fetchTehranAirNow = async () => {
    if (!isInTehran) return null;
    const targetUrl = "https://airnow.tehran.ir/";
    let html = null;
    try {
      if (window.NativePlatformBridge && typeof window.NativePlatformBridge.fetchUrlAsync === "function") {
        html = await window.NativePlatformBridge.fetchUrlAsync(targetUrl, 6500);
      } else if (window.AndroidBridge && typeof window.AndroidBridge.fetchUrlNativeAsync === "function" && typeof fetchUrlNativePromise === "function") {
        html = await fetchUrlNativePromise(targetUrl, 6500);
      }
    } catch (e) {}
    if (!html && typeof fetchTextViaProxy === "function") {
      try { html = await fetchTextViaProxy(targetUrl, 6500); } catch (e) {}
    }
    if (!html || html.length < 300) return null;

    const toEnDigits = s => String(s || "")
      .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

    // Try extracting embedded per-station coordinates + AQI objects if present in page script
    try {
      const stationRe = /\{[^{}]*"(?:Lat|lat|Latitude)"\s*:\s*([0-9.]+)[^{}]*"(?:Lng|Lon|lng|lon|Longitude)"\s*:\s*([0-9.]+)[^{}]*"(?:AQI|Aqi|aqi|Aqi3h)"\s*:\s*"?(\d{1,3})"?[^{}]*\}/g;
      const found = [];
      let m;
      while ((m = stationRe.exec(html)) !== null) {
        const sLat = Number(m[1]), sLon = Number(m[2]), sAqi = Number(m[3]);
        if (sLat > 35 && sLat < 36.2 && sLon > 50.5 && sLon < 52.2 && sAqi >= 5 && sAqi <= 500) {
          const nameM = m[0].match(/"(?:Name|StationName|Title|name|title)"\s*:\s*"([^"]{2,50})"/);
          found.push({
            aqi: sAqi,
            dist: haversineKm(latN, lonN, sLat, sLon),
            name: nameM ? nameM[1].trim() : "تهران"
          });
        }
      }
      if (found.length) {
        found.sort((a, b) => a.dist - b.dist);
        const best = found[0];
        return {
          aqi: Math.round(best.aqi),
          pm25: usAqiToPm25(best.aqi),
          pm10: null,
          distKm: Math.round(best.dist * 10) / 10,
          localArea: (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : "تهران",
          source: "tehran_aqcc",
          station: best.name,
          updatedAt: Date.now()
        };
      }
    } catch (e) {}

    // Fallback: Official city-wide live AQI badge (lblAqi3h = شاخص برخط / هم‌اکنون)
    const mLive = html.match(/id="[^"]*lblAqi3h[^"]*"[^>]*>\s*([0-9۰-۹٠-٩]{1,3})\s*</i)
      || html.match(/id="[^"]*lblAqi24h[^"]*"[^>]*>\s*([0-9۰-۹٠-٩]{1,3})\s*</i);
    if (mLive) {
      const aqiVal = Number(toEnDigits(mLive[1]));
      if (isFinite(aqiVal) && aqiVal >= 5 && aqiVal <= 500) {
        return {
          aqi: Math.round(aqiVal),
          pm25: usAqiToPm25(aqiVal),
          pm10: null,
          distKm: null,
          localArea: (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : "تهران",
          source: "tehran_aqcc",
          station: tr("شرکت کنترل کیفیت هوای تهران", "کۆنترۆڵی هەوای تاران", "Tehran AQCC"),
          updatedAt: Date.now()
        };
      }
    }
    return null;
  };

  // Helper: Free CORS-enabled Sensor.Community ground PM2.5 sensors within 15 km
  const fetchSensorCommunity = async () => {
    try {
      const scUrl = `https://data.sensor.community/airrohr/v1/filter/area=${latN.toFixed(4)},${lonN.toFixed(4)},15`;
      const arr = await fetchJsonWithNativeFallback(scUrl, 5500, false);
      if (!Array.isArray(arr) || !arr.length) return null;
      const pts = [];
      for (const rec of arr) {
        const vals = Array.isArray(rec.sensordatavalues) ? rec.sensordatavalues : [];
        const p2Obj = vals.find(v => v && v.value_type === "P2");
        if (!p2Obj) continue;
        const pm25 = Number(p2Obj.value);
        if (!isFinite(pm25) || pm25 < 0.5 || pm25 > 450) continue;
        const slat = Number(rec.location?.latitude), slon = Number(rec.location?.longitude);
        const dist = (isFinite(slat) && isFinite(slon)) ? haversineKm(latN, lonN, slat, slon) : 15;
        const p1Obj = vals.find(v => v && v.value_type === "P1");
        const pm10 = (p1Obj && isFinite(Number(p1Obj.value)) && Number(p1Obj.value) <= 600) ? Number(p1Obj.value) : null;
        pts.push({ pm25, pm10, dist });
      }
      if (!pts.length) return null;
      pts.sort((a, b) => a.dist - b.dist);
      const top = pts.slice(0, 5);
      const sortedPm = top.map(x => x.pm25).sort((a, b) => a - b);
      const medPm25 = Math.round(sortedPm[Math.floor(sortedPm.length / 2)] * 10) / 10;
      const aqi = pm25ToUsAqi(medPm25);
      return {
        aqi: Math.round(aqi),
        pm25: medPm25,
        pm10: top[0].pm10 !== null ? Math.round(top[0].pm10 * 10) / 10 : null,
        distKm: Math.round(top[0].dist * 10) / 10,
        localArea: (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : cityNameCur,
        source: "sensor_community",
        station: tr("سنسور محلی", "سێنسەری ناوخۆیی", "Local Sensor"),
        updatedAt: Date.now()
      };
    } catch (e) { return null; }
  };

  const hasCustomTok = !!(typeof cfg === "object" && cfg && cfg.waqiToken && String(cfg.waqiToken).trim());
  const waqiTok = hasCustomTok ? encodeURIComponent(String(cfg.waqiToken).trim()) : "demo";
  const cityEnSlug = String((typeof CITY_EN_MAP === "object" && CITY_EN_MAP[cityNameCur]) ? CITY_EN_MAP[cityNameCur] : (isInTehran ? "Tehran" : "")).trim().toLowerCase();
  const waqiUrl = `https://api.waqi.info/feed/geo:${latN};${lonN}/?token=${waqiTok}`;
  const cityFeedUrl = (hasCustomTok && cityEnSlug && cityEnSlug !== "current location")
    ? `https://api.waqi.info/feed/${encodeURIComponent(cityEnSlug)}/?token=${waqiTok}`
    : "";
  const searchUrl = (hasCustomTok && cityEnSlug && cityEnSlug !== "current location")
    ? `https://api.waqi.info/search/?token=${waqiTok}&keyword=${encodeURIComponent(cityEnSlug)}`
    : "";
  const boundsUrl = `https://api.waqi.info/v2/map/bounds/?latlng=${(latN - 0.5).toFixed(3)},${(lonN - 0.5).toFixed(3)},${(latN + 0.5).toFixed(3)},${(lonN + 0.5).toFixed(3)}&token=${waqiTok}`;
  const omUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latN}&longitude=${lonN}&current=pm2_5,pm10,us_aqi,ozone,nitrogen_dioxide,dust&hourly=pm2_5,pm10&past_hours=12&forecast_hours=1&timezone=auto&_=${bust}`;

  // Fetch ALL ground-station sources (Tehran AQCC + WAQI 4 endpoints + Sensor.Community) and Open-Meteo in parallel!
  const [tehranOfficial, waqiData, cityFeedData, searchData, boundsData, scData, omData] = await Promise.all([
    fetchTehranAirNow().catch(() => null),
    fetchJsonWithNativeFallback(waqiUrl, hasCustomTok ? 8500 : 4500, hasCustomTok),
    cityFeedUrl ? fetchJsonWithNativeFallback(cityFeedUrl, 8500, true) : Promise.resolve(null),
    searchUrl ? fetchJsonWithNativeFallback(searchUrl, 8500, true) : Promise.resolve(null),
    hasCustomTok ? fetchJsonWithNativeFallback(boundsUrl, 8500, true) : Promise.resolve(null),
    fetchSensorCommunity().catch(() => null),
    fetchJsonWithNativeFallback(omUrl, 7500, false)
  ]);

  const PREFERRED_AGE_MS = 12 * 3600 * 1000;
  const MAX_FALLBACK_AGE_MS = 24 * 3600 * 1000;
  const MAX_DIST_KM = 95;

  // Check for explicit WAQI token error first
  const rawErrStr = String(
    (waqiData && waqiData.status === "error" && waqiData.data) ||
    (cityFeedData && cityFeedData.status === "error" && cityFeedData.data) ||
    (searchData && searchData.status === "error" && searchData.data) ||
    (boundsData && boundsData.status === "error" && boundsData.data) ||
    ""
  );
  if (/invalid key|quota|over quota/i.test(rawErrStr)) {
    window.__lastWaqiDiag = { code: "INVALID_KEY", detail: rawErrStr };
  } else if (!waqiData && !cityFeedData && !searchData && !boundsData) {
    window.__lastWaqiDiag = { code: "NETWORK_BLOCKED", detail: "no_response" };
  }

  // Collect all valid candidate stations across WAQI geo, named city feed, full city /search/, and /v2/map/bounds/
  const candidates = [];
  let diagNote = "";
  const fmtAgeFa = (ms) => {
    const hrs = Math.round(ms / 3600000);
    return hrs >= 48 ? `${fa(Math.round(hrs / 24))} روز پیش` : `${fa(Math.max(1, hrs))} ساعت پیش`;
  };

  const inspectSingleFeed = (payload) => {
    if (!payload || payload.status !== "ok" || !payload.data) return;
    const d = payload.data;
    const stAqi = Number(d.aqi);
    const geo = Array.isArray(d.city?.geo) ? d.city.geo : null;
    const stName = String(d.city?.name || "").slice(0, 60);
    const stTsMs = parseWaqiTimestampMs(d.time);
    const ageMs = isFinite(stTsMs) ? Math.abs(Date.now() - stTsMs) : 0;
    const dist = (geo && geo.length >= 2) ? haversineKm(latN, lonN, Number(geo[0]), Number(geo[1])) : 0;
    if (!isFinite(stAqi) || stAqi < 0 || stAqi > 500) {
      if (!diagNote) diagNote = tr(`ایستگاه ${stName || "نزدیک"} بدون عدد زنده`, `وێستگە بێ داتا`, `${stName || "station"} offline`);
      return;
    }
    if (dist > MAX_DIST_KM) {
      if (!diagNote) diagNote = tr(`نزدیک‌ترین ایستگاه در فاصله ${fa(Math.round(dist))} کیلومتری`, `${Math.round(dist)}km away`, `nearest ${Math.round(dist)}km away`);
      return;
    }
    if (ageMs > MAX_FALLBACK_AGE_MS) {
      if (!diagNote) diagNote = tr(`آخرین ثبت ایستگاه: ${fmtAgeFa(ageMs)}`, `دوایین داتا: ${fmtAgeFa(ageMs)}`, `last update ${Math.round(ageMs / 3600000)}h ago`);
      return;
    }
    // IMPORTANT: Never use Open-Meteo's satellite PM2.5 on a real ground station!
    // Use WAQI's iaqi.pm25 if in µg/m³ or derive consistent EPA 2024 µg/m³ from ground AQI.
    const derivedPm25 = usAqiToPm25(stAqi);
    candidates.push({
      uid: d.idx || null,
      aqi: Math.round(stAqi),
      pm25: derivedPm25,
      pm10: null,
      dist,
      ageMs,
      name: stName
    });
  };

  try { inspectSingleFeed(waqiData); } catch (e) {}
  try { inspectSingleFeed(cityFeedData); } catch (e) {}

  // Inspect ALL un-thinned city stations from WAQI /search/?keyword=<city> (finds Setad Bohran, Tarbiat Modares, etc.!)
  try {
    if (searchData && searchData.status === "ok" && Array.isArray(searchData.data) && searchData.data.length) {
      let freshestRejectedAge = Infinity;
      let offlineCount = 0;
      for (const st of searchData.data) {
        const stAqi = Number(st.aqi);
        if (!isFinite(stAqi) || stAqi < 0 || stAqi > 500) { offlineCount++; continue; }
        const geo = Array.isArray(st.station?.geo) ? st.station.geo : null;
        if (!geo || geo.length < 2) continue;
        const dist = haversineKm(latN, lonN, Number(geo[0]), Number(geo[1]));
        if (!isFinite(dist) || dist > MAX_DIST_KM) continue;
        const stTsMs = parseWaqiTimestampMs(st.time);
        const ageMs = isFinite(stTsMs) ? Math.abs(Date.now() - stTsMs) : 0;
        if (ageMs > MAX_FALLBACK_AGE_MS) {
          if (ageMs < freshestRejectedAge) freshestRejectedAge = ageMs;
          continue;
        }
        candidates.push({
          uid: st.uid || null,
          aqi: Math.round(stAqi),
          pm25: usAqiToPm25(stAqi),
          pm10: null,
          dist,
          ageMs,
          name: String(st.station?.name || "").slice(0, 60)
        });
      }
      if (!candidates.length && !diagNote) {
        if (isFinite(freshestRejectedAge)) {
          diagNote = tr(`تازه‌ترین داده ایستگاه‌های شهر مربوط به ${fmtAgeFa(freshestRejectedAge)} است`, `دوایین داتا: ${fmtAgeFa(freshestRejectedAge)}`, `freshest reading ${Math.round(freshestRejectedAge / 3600000)}h ago`);
        } else if (offlineCount > 0) {
          diagNote = tr(`${fa(offlineCount)} ایستگاه بررسی شد ولی آفلاین (-) بودند`, `${offlineCount} stations offline`, `${offlineCount} stations offline`);
        }
      }
    }
  } catch (e) {}

  try {
    if (boundsData && boundsData.status === "ok" && Array.isArray(boundsData.data) && boundsData.data.length) {
      let freshestRejectedAge = Infinity;
      let offlineCount = 0;
      for (const st of boundsData.data) {
        const stAqi = Number(st.aqi);
        if (!isFinite(stAqi) || stAqi < 0 || stAqi > 500) { offlineCount++; continue; }
        const slat = Number(st.lat), slon = Number(st.lon);
        if (!isFinite(slat) || !isFinite(slon)) continue;
        const dist = haversineKm(latN, lonN, slat, slon);
        if (dist > MAX_DIST_KM) continue;
        const stTsMs = parseWaqiTimestampMs(st.station?.time);
        const ageMs = isFinite(stTsMs) ? Math.abs(Date.now() - stTsMs) : 0;
        if (ageMs > MAX_FALLBACK_AGE_MS) {
          if (ageMs < freshestRejectedAge) freshestRejectedAge = ageMs;
          continue;
        }
        candidates.push({
          uid: st.uid || null,
          aqi: Math.round(stAqi),
          pm25: usAqiToPm25(stAqi),
          pm10: null,
          dist,
          ageMs,
          name: String(st.station?.name || "").slice(0, 60)
        });
      }
      if (!candidates.length && !diagNote) {
        if (isFinite(freshestRejectedAge)) {
          diagNote = tr(`تازه‌ترین داده ایستگاه‌های اطراف مربوط به ${fmtAgeFa(freshestRejectedAge)} است`, `دوایین داتا: ${fmtAgeFa(freshestRejectedAge)}`, `freshest reading ${Math.round(freshestRejectedAge / 3600000)}h ago`);
        } else if (offlineCount > 0) {
          diagNote = tr(`${fa(offlineCount)} ایستگاه یافت شد ولی همگی آفلاین (-) بودند`, `${offlineCount} stations offline`, `${offlineCount} stations offline`);
        }
      }
    }
  } catch (e) {}

  // Priority A: Nearest active WAQI ground sensor (if found & fresh — e.g. Setad Bohran / Tarbiat Modares)
  if (candidates.length) {
    const fresh12 = candidates.filter(c => c.ageMs <= PREFERRED_AGE_MS);
    const pool = fresh12.length ? fresh12 : candidates;
    pool.sort((a, b) => a.dist - b.dist);
    const chosen = pool[0];
    const isExactGps = !!(cfg && cfg.exactLoc && cfg.exactLoc.source === "gps");
    let finalStAqi = chosen.aqi;
    if (!isExactGps) {
      const near = pool.filter(s => s.dist <= 18).slice(0, 3);
      if (near.length >= 3) {
        const sortedVals = near.map(s => s.aqi).sort((a, b) => a - b);
        finalStAqi = sortedVals[1];
      }
    }
    window.__lastWaqiDiag = { code: "OK", detail: chosen.name };
    // Prefer Tehran AQCC if it found an even closer station, otherwise return closest WAQI station
    if (tehranOfficial && tehranOfficial.distKm !== null && tehranOfficial.distKm < chosen.dist) {
      return tehranOfficial;
    }
    return {
      aqi: finalStAqi,
      pm25: usAqiToPm25(finalStAqi),
      pm10: null,
      distKm: isFinite(chosen.dist) ? Math.round(chosen.dist * 10) / 10 : null,
      localArea: (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : cityNameCur,
      source: "station",
      station: chosen.name,
      updatedAt: Date.now()
    };
  }

  if (window.__lastWaqiDiag.code === "PENDING") {
    window.__lastWaqiDiag = { code: "NO_ACTIVE_STATION", detail: diagNote || (rawErrStr ? rawErrStr.slice(0, 50) : "") };
  }

  // Priority B: Official Tehran Air Quality Control Company (airnow.tehran.ir — direct SDRA source!)
  if (tehranOfficial && isFinite(Number(tehranOfficial.aqi))) {
    return tehranOfficial;
  }

  // Priority C: Local real-time Sensor.Community ground PM2.5 sensor within 15 km (free, CORS-enabled!)
  if (scData && isFinite(Number(scData.aqi))) {
    return scData;
  }

  // 2. Real-time EPA 2024 NowCast from live Open-Meteo PM2.5 & PM10 readings
  try {
    if (omData && omData.current) {
      const curPm25 = omData.current.pm2_5;
      const curPm10 = omData.current.pm10;
      const ncPm25 = calcEpaNowCast(omData.hourly?.pm2_5, curPm25);
      const ncPm10 = calcEpaNowCast(omData.hourly?.pm10, curPm10);
      const aqi25 = ncPm25 !== null ? pm25ToUsAqi(ncPm25) : null;
      const aqi10 = ncPm10 !== null ? pm10ToUsAqi(ncPm10) : null;
      let finalAqi = null;
      if (aqi25 !== null || aqi10 !== null) {
        finalAqi = Math.max(aqi25 ?? 0, aqi10 ?? 0);
      } else if (omData.current.us_aqi !== undefined && omData.current.us_aqi !== null && isFinite(Number(omData.current.us_aqi))) {
        finalAqi = Math.round(Number(omData.current.us_aqi));
      }
      if (finalAqi !== null && isFinite(finalAqi)) {
        return {
          aqi: Math.max(0, Math.min(500, Math.round(finalAqi))),
          pm25: curPm25 !== undefined && curPm25 !== null && isFinite(Number(curPm25)) ? Math.round(Number(curPm25) * 10) / 10 : null,
          pm10: curPm10 !== undefined && curPm10 !== null && isFinite(Number(curPm10)) ? Math.round(Number(curPm10) * 10) / 10 : null,
          o3: isFinite(Number(omData.current.ozone)) ? Math.round(Number(omData.current.ozone)) : null,
          no2: isFinite(Number(omData.current.nitrogen_dioxide)) ? Math.round(Number(omData.current.nitrogen_dioxide)) : null,
          dust: isFinite(Number(omData.current.dust)) ? Math.round(Number(omData.current.dust)) : null,
          localArea: (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : cityNameCur,
          source: "nowcast",
          station: "",
          updatedAt: Date.now()
        };
      }
    }
  } catch (e) {}
  return null;
}

function renderAqi(aqiInput){
  const isObj = (aqiInput && typeof aqiInput === "object");
  const aqi = isObj ? aqiInput.aqi : aqiInput;
  if(aqiInput!==undefined) lastAqiValue = aqiInput;
  const lblEl=document.getElementById("aqiLabel"),sEl=document.getElementById("aqiStatus"),boxEl=document.getElementById("aqiBar");
  const baseTitle = tr("شاخص کیفیت هوا","پێوەری کوالێتی هەوا","Air Quality Index");
  const titleHtml = `<span style="unicode-bidi:isolate">${baseTitle} <span dir="ltr" style="unicode-bidi:isolate">(AQI)</span>:</span>`;
  if(lblEl){
    lblEl.style.display = "flex";
    lblEl.style.flexDirection = "column";
    lblEl.style.gap = "2px";
  }
  if((!aqi&&aqi!==0) || !isFinite(Number(aqi))){
    if(lblEl)lblEl.innerHTML=`<span style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap">🌿 ${titleHtml} <b id="aqiVal" style="unicode-bidi:isolate">--</b></span>`;
    if(sEl){sEl.textContent=tr("نامشخص","نادیار","N/A");sEl.style.color="";sEl.style.background="";}
    if(boxEl){boxEl.style.borderColor="";boxEl.title="";}
    return;
  }
  const val=Math.round(Number(aqi));
  const [lbl,col,bg]=aqiMeta(val);
  let ico="🌿";
  if(val>50&&val<=100)ico="🌤️";
  else if(val>100&&val<=150)ico="😷";
  else if(val>150)ico="🚨";
  let srcTag = "";
  if (isObj) {
    if (aqiInput.source === "iqair") {
      srcTag = "IQAir";
    } else if (aqiInput.source === "tehran_aqcc" || aqiInput.source === "station" || aqiInput.source === "sensor_community") {
      const cleanSt = String(aqiInput.station || "").split(",")[0].split("(")[0].trim().slice(0, 28);
      const distStr = (aqiInput.distKm !== null && aqiInput.distKm !== undefined && isFinite(Number(aqiInput.distKm)))
        ? ` (${fa(aqiInput.distKm)} ${tr("کیلومتر", "کم", "km")})`
        : "";
      if (aqiInput.source === "tehran_aqcc") {
        srcTag = cleanSt
          ? `${cleanSt}${distStr}`
          : tr("کنترل کیفیت هوای تهران", "کۆنترۆڵی هەوای تاران", "Tehran AQCC");
      } else {
        srcTag = cleanSt
          ? `${tr("ایستگاه", "وێستگە", "Sensor")} ${cleanSt}${distStr}`
          : `${tr("ایستگاه زمینی", "وێستگەی زەمینی", "Ground Sensor")}${distStr}`;
      }
    } else {
      srcTag = tr("مدل ماهواره‌ای (تخمینی)", "مۆدێلی مانگی دەستکرد", "Satellite Model (Est.)");
    }
  }
  const subParts = [];
  if (isObj && aqiInput.pm25 !== null && aqiInput.pm25 !== undefined && isFinite(Number(aqiInput.pm25))) {
    const pmRaw = Number(aqiInput.pm25);
    const pmNumStr = fa(pmRaw < 35 ? (Math.round(pmRaw * 10) / 10) : Math.round(pmRaw));
    const pmLblStr = (cfg.lang === "en") ? "PM2.5" : `PM${fa("2.5")}`;
    subParts.push(`<span dir="ltr" style="unicode-bidi:isolate;font-variant-numeric:lining-nums tabular-nums">${pmLblStr}: ${pmNumStr}</span>`);
  } else if (isObj && aqiInput.mainPollutant) {
    const mpLbl = (cfg.lang === "en") ? aqiInput.mainPollutant : fa(aqiInput.mainPollutant);
    subParts.push(`${tr("آلاینده اصلی:", "پیسکەری سەرەکی:", "Main:")} <span dir="ltr" style="unicode-bidi:isolate">${mpLbl}</span>`);
  }
  if (srcTag) {
    subParts.push(esc(srcTag));
  }
  const subLineHtml = subParts.length
    ? `<span style="font-size:10.5px;color:var(--sec);font-weight:500;line-height:1.5;unicode-bidi:isolate">${subParts.join(" • ")}</span>`
    : "";
  if(lblEl)lblEl.innerHTML=`<span style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap">${ico} ${titleHtml} <b id="aqiVal" style="color:${col};unicode-bidi:isolate">${fa(val)}</b></span>${subLineHtml}`;
  if(sEl){sEl.textContent=lbl;sEl.style.color=col;sEl.style.background=bg;}
  if(boxEl){
    boxEl.style.borderColor=col+"55";
    const tipParts = [srcTag, isObj && aqiInput.station ? aqiInput.station : "", (isObj && aqiInput.pm25 != null) ? `PM2.5: ${aqiInput.pm25} µg/m³` : "", (isObj && aqiInput.pm10 != null) ? `PM10: ${aqiInput.pm10} µg/m³` : ""].filter(Boolean);
    boxEl.title = tipParts.join(" • ");
  }
  if (cfg && cfg.autoAtm && typeof applyAtmosphereSync === "function") {
    try { applyAtmosphereSync(); } catch (e) {}
  }
}
let lastWeatherDataObj = null;
let lastWeatherCityName = "";
function fmtTempHtml(val) {
  const n = Math.round(Number(val));
  if (!isFinite(n)) return "--°";
  const sign = n < 0 ? "−" : "";
  return `<span dir="ltr" style="unicode-bidi:isolate;display:inline-block">${sign}${fa(Math.abs(n))}°</span>`;
}
function fmtTempPlain(val) {
  const n = Math.round(Number(val));
  if (!isFinite(n)) return "--°";
  return n < 0 ? `\u200E−${fa(Math.abs(n))}°\u200E` : `${fa(n)}°`;
}

function getWeatherCacheSuffix(lat, lon, cityName) {
  if (cfg && cfg.exactLoc && isFinite(Number(cfg.exactLoc.lat)) && isFinite(Number(cfg.exactLoc.lon))) {
    return `loc_${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;
  }
  return String(cityName || "تهران");
}

function updateWeatherExpandUI() {
  const card = document.getElementById("weatherCard");
  if (!card) return;
  const isOpen = card.classList.contains("expanded");
  const btn = document.getElementById("wExpandBtn");
  const lbl = document.getElementById("wExpandLabel");
  const wrap = document.getElementById("wDetailsWrap");
  const hit = card.querySelector(".w-summary-hit");
  if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  if (hit) hit.setAttribute("aria-expanded", isOpen ? "true" : "false");
  if (wrap) wrap.setAttribute("aria-hidden", isOpen ? "false" : "true");
  if (lbl) {
    lbl.textContent = isOpen
      ? tr("بستن جزئیات", "داخستنی وردەکاری", "Hide details")
      : tr("جزئیات بیشتر و پیش‌بینی", "وردەکاری و پێشبینی زیاتر", "More details & forecast");
  }
}

function toggleWeatherDetails(ev) {
  if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
  if (document.body.classList.contains("layout-edit-mode")) return;
  const card = document.getElementById("weatherCard");
  if (!card) return;
  card.classList.toggle("expanded");
  updateWeatherExpandUI();
}

function renderWeatherData(data,cityName,isCached=false){
  if(data) { lastWeatherDataObj = data; lastWeatherCityName = cityName; }
  const ex = (cfg && cfg.exactLoc && typeof cfg.exactLoc === "object") ? cfg.exactLoc : null;
  const isBadArea = (s) => /^(?:ناحیه|بخش|حوزه|زون|zone|sector)\s*[۰-۹٠-٩0-9]+$/i.test(String(s || "").trim());
  const primaryTitle = (ex && ex.area && !isBadArea(ex.area)) ? ex.area : ((ex && ex.district && !isBadArea(ex.district)) ? ex.district : trCity(cityName));
  const wCityEl = document.getElementById("wCity");
  if (wCityEl) wCityEl.textContent = primaryTitle;

  const subEl = document.getElementById("wLocSub");
  if (subEl) {
    const parts = [];
    if (ex) {
      const hierarchy = [ex.district, (ex.city && ex.city !== ex.area) ? ex.city : ""].filter(Boolean);
      if (hierarchy.length) parts.push(`<span class="w-loc-chip">📍 ${esc(hierarchy.join("، "))}</span>`);
      if (ex.source === "gps") {
        const accStr = (ex.accuracyM && ex.accuracyM <= 999) ? ` (±${fa(ex.accuracyM)}${tr("م", "م", "m")})` : "";
        parts.push(`<span class="w-loc-badge">📡 ${tr("موقعیت دقیق GPS", "شوێنی وردی GPS", "Exact GPS")}${accStr}</span>`);
      } else {
        parts.push(`<span class="w-loc-badge" style="opacity:.82">🌐 ${tr("موقعیت تقریبی IP", "شوێنی IP", "Approx. IP")}</span>`);
      }
    }
    if (data && isFinite(Number(data.elevation)) && Number(data.elevation) > 0) {
      parts.push(`<span class="w-loc-chip">🏔️ ${tr("ارتفاع", "بەرزی", "Elev.")} ${fa(Math.round(Number(data.elevation)))}${tr("م", "م", "m")}</span>`);
    }
    if (parts.length) {
      subEl.innerHTML = parts.join("");
      subEl.style.display = "flex";
    } else {
      subEl.style.display = "none";
      subEl.innerHTML = "";
    }
  }

  const cw = data && (data.current_weather || (data.current ? {
    temperature: data.current.temperature_2m,
    weathercode: data.current.weather_code,
    windspeed: data.current.wind_speed_10m,
    is_day: data.current.is_day
  } : null));
  if(!data || !cw || !data.daily){
    document.getElementById("wDesc").textContent=tr("عدم دریافت اطلاعات جوی","نەبوونی زانیاری کەشوهەوا","Weather data unavailable");
    return;
  }
  const cur = data.current || {};
  const isDay = isCurrentlyDaytime(cw);
  const [ico,txt]=wCodeInfo(cw.weathercode, isDay);
  currentWeatherCode=cw.weathercode;
  currentWeatherIsDay=isDay;
  applyAtmosphereSync();

  const wIconEl = document.getElementById("wIcon");
  if (wIconEl) {
    wIconEl.innerHTML = getDynamicWeatherSvg(cw.weathercode, isDay, 34);
    wIconEl.setAttribute("data-emoji", ico);
    wIconEl.style.background = isDay ? "var(--pri-bg)" : "rgba(30, 41, 59, 0.45)";
  }

  document.getElementById("wTemp").innerHTML=fmtTempHtml(cw.temperature);
  document.getElementById("wDesc").textContent=txt;
  document.getElementById("wWind").textContent="💨 "+fa(Math.round(cw.windspeed||0))+" km/h";
  const hiLbl = tr("بیشینه","بەرزترین","H:");
  const loLbl = tr("کمینه","نزمترین","L:");
  document.getElementById("wHiLo").innerHTML=`${hiLbl} ${fmtTempHtml(data.daily.temperature_2m_max[0])} / ${loLbl} ${fmtTempHtml(data.daily.temperature_2m_min[0])}`;

  // Populate Hyper-Local Microclimate Metrics Strip (Feels-like, Humidity, Rain %, UV)
  const metBox = document.getElementById("wMetrics");
  if (metBox) {
    const hasRich = (cur.apparent_temperature !== undefined || cur.relative_humidity_2m !== undefined || Array.isArray(data.daily.precipitation_probability_max));
    if (hasRich) {
      metBox.style.display = "grid";
      const feelsV = cur.apparent_temperature !== undefined ? cur.apparent_temperature : cw.temperature;
      const humV = cur.relative_humidity_2m;
      const rainProbArr = data.daily.precipitation_probability_max || [];
      const rainV = isFinite(Number(rainProbArr[0])) ? Math.round(Number(rainProbArr[0])) : null;
      const uvArr = data.daily.uv_index_max || [];
      const uvV = isFinite(Number(uvArr[0])) ? Math.round(Number(uvArr[0]) * 10) / 10 : null;
      const fEl = document.getElementById("wFeelsVal"); if (fEl) fEl.innerHTML = fmtTempHtml(feelsV);
      const hEl = document.getElementById("wHumVal"); if (hEl) hEl.textContent = isFinite(Number(humV)) ? (fa(Math.round(Number(humV))) + (cfg.lang === "en" ? "%" : "٪")) : "--";
      const rEl = document.getElementById("wRainVal"); if (rEl) rEl.textContent = rainV !== null ? (fa(rainV) + (cfg.lang === "en" ? "%" : "٪")) : "--";
      const uEl = document.getElementById("wUvVal"); if (uEl) uEl.textContent = uvV !== null ? fa(uvV) : "--";
    } else {
      metBox.style.display = "none";
    }
  }

  const nowT = new Date();
  const timeStr = fa(String(nowT.getHours()).padStart(2,"0"))+":"+fa(String(nowT.getMinutes()).padStart(2,"0"));
  const isOfflineNow = (typeof navigator !== "undefined" && navigator.onLine === false);
  document.getElementById("wUpd").textContent=isCached?(isOfflineNow?tr("آفلاین • آخرین داده ذخیره‌شده","ئۆفلاین • دوایین داتا","Offline • Last saved"):tr("در حال بروزرسانی زنده...","نوێکردنەوەی زیندوو...","Updating live...")):(tr("بروزرسانی ","نوێکرایەوە ","Updated ")+timeStr);
  if(!isCached) updatePersistentStatusDate(false);

  const dBox=document.getElementById("wForecast");dBox.innerHTML="";
  const wdNames = getWD_SAT();
  const dCodes = data.daily.weathercode || data.daily.weather_code || [];
  const dRain = data.daily.precipitation_probability_max || [];
  for(let i=0;i<4;i++){
    const dt=new Date(data.daily.time[i]);
    const satIdx = (dt.getDay() + 1) % 7;
    const dName=i===0?tr("امروز","ئەمڕۆ","Today"):wdNames[satIdx];
    const [dIco]=wCodeInfo(dCodes[i], true);
    const rp = isFinite(Number(dRain[i])) ? Math.round(Number(dRain[i])) : 0;
    const rainTag = rp >= 25 ? `<span class="w-day-rain">💧${fa(rp)}${cfg.lang==="en"?"%":"٪"}</span>` : "";
    dBox.innerHTML+=`<div class="w-day">${dName} ${dIco}<b>${fmtTempHtml(data.daily.temperature_2m_max[i])} / ${fmtTempHtml(data.daily.temperature_2m_min[i])}</b>${rainTag}</div>`;
  }
}

let weatherFetching = false;
async function fetchWeather(force=false){
  if (weatherFetching && !force) return;
  weatherFetching = true;
  updateNotifBtnUI();
  const [latRaw,lonRaw,name]=cfg.city.split(",");
  const lat = (cfg && cfg.exactLoc && isFinite(Number(cfg.exactLoc.lat))) ? Number(cfg.exactLoc.lat).toFixed(5) : Number(latRaw || 35.6892).toFixed(5);
  const lon = (cfg && cfg.exactLoc && isFinite(Number(cfg.exactLoc.lon))) ? Number(cfg.exactLoc.lon).toFixed(5) : Number(lonRaw || 51.3890).toFixed(5);
  const cacheKey = getWeatherCacheSuffix(lat, lon, name);
  const displayPlace = (cfg && cfg.exactLoc && cfg.exactLoc.area) ? cfg.exactLoc.area : name;

  const cached=safeStorageJson("w_cache_"+cacheKey,null)||safeStorageJson("w_cache_"+name,null);
  const cachedAqiObj=readFreshAqiCache(cacheKey) || readFreshAqiCache(name);
  const prevAqiNum=cachedAqiObj ? Number(cachedAqiObj.aqi) : null;
  if(cached) renderWeatherData(cached,name,true);
  renderAqi(cachedAqiObj);
  const bust = Date.now();
  try{
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&forecast_days=5&timezone=auto&_=${bust}`;
    const [res, liveAqiObj]=await Promise.all([
      fetch(forecastUrl, {cache:"no-store"}),
      fetchRealtimeAqi(lat, lon).catch(()=>null)
    ]);
    const data=await res.json();
    if (data && data.current) {
      data.current_weather = {
        temperature: data.current.temperature_2m,
        weathercode: data.current.weather_code,
        windspeed: data.current.wind_speed_10m,
        is_day: data.current.is_day
      };
    }
    if (data && data.daily && data.daily.weather_code && !data.daily.weathercode) {
      data.daily.weathercode = data.daily.weather_code;
    }
    const prevCode=cached?.current_weather?.weathercode;
    const newCode=data?.current_weather?.weathercode;
    if(prevCode!==undefined && newCode!==undefined && prevCode!==newCode){
      const [,newTxt]=wCodeInfo(newCode, isCurrentlyDaytime(data.current_weather));
      sendWeatherAlert(
        tr(`تغییر شرایط جوی در ${displayPlace}`, `گۆڕانی کەشوهەوا لە ${displayPlace}`, `Weather change in ${displayPlace}`),
        tr(`وضعیت هوا به «${newTxt}» تغییر کرد (دما: ${fa(Math.round(data.current_weather.temperature))} درجه).`, `دۆخی هەوا گۆڕا بۆ «${newTxt}» (پلە: ${fa(Math.round(data.current_weather.temperature))}°).`, `Conditions changed to "${newTxt}" (${Math.round(data.current_weather.temperature)}°C).`)
      );
    }
    localStorage.setItem("w_cache_"+cacheKey,JSON.stringify(data));
    if (cacheKey !== name) localStorage.setItem("w_cache_"+name,JSON.stringify(data));
    renderWeatherData(data,name,false);

    if(liveAqiObj && isFinite(Number(liveAqiObj.aqi))){
      const aqi = Number(liveAqiObj.aqi);
      if(aqi>100 && (prevAqiNum===null || prevAqiNum<=100 || Math.abs(aqi-prevAqiNum)>=15)){
        sendWeatherAlert(
          tr(`هشدار آلودگی هوا در ${displayPlace}`, `ئاگاداری پیسبوونی هەوا لە ${displayPlace}`, `Air quality alert in ${displayPlace}`),
          tr(`شاخص آلودگی هوا به ${fa(Math.round(aqi))} (${aqiMeta(aqi)[0]}) رسید.`, `ئیندێکسی پیسبوونی هەوا گەیشتە ${fa(Math.round(aqi))} (${aqiMeta(aqi)[0]}).`, `AQI reached ${Math.round(aqi)} (${aqiMeta(aqi)[0]}).`)
        );
      }
      localStorage.setItem("aqi_cache_"+cacheKey,JSON.stringify(liveAqiObj));
      if (cacheKey !== name) localStorage.setItem("aqi_cache_"+name,JSON.stringify(liveAqiObj));
      renderAqi(liveAqiObj);
    } else if (!cachedAqiObj) {
      localStorage.removeItem("aqi_cache_"+cacheKey);
      renderAqi(null);
    }
  }catch(e){
    if(!cached) document.getElementById("wDesc").textContent=tr("حالت آفلاین • در انتظار اتصال اینترنت","دۆخی ئۆفلاین • چاوەڕوانی ئینتەرنێت","Offline mode • Waiting for connection");
    else { const uEl = document.getElementById("wUpd"); if (uEl) uEl.textContent = tr("آفلاین • آخرین داده ذخیره‌شده", "ئۆفلاین • دوایین داتا", "Offline • Cached"); }
  }finally{
    weatherFetching = false;
  }
}

// Debounced Weather & AQI Auto-Update when returning to the app (prevents burst duplicate calls)
let _lastResumeWeatherMs = 0;
function triggerResumeWeatherRefresh() {
  const nowMs = Date.now();
  if (nowMs - _lastResumeWeatherMs < 15000) return;
  _lastResumeWeatherMs = nowMs;
  fetchWeather(false);
  try { syncRemoteIrHolidays(false); } catch (e) {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") triggerResumeWeatherRefresh();
});
window.addEventListener("focus", () => {
  triggerResumeWeatherRefresh();
});
window.addEventListener("pageshow", () => {
  triggerResumeWeatherRefresh();
});

// Live Gold, Coin & Foreign Currency in Toman (v62.1 Parallel Multi-Source Live Fetcher)
