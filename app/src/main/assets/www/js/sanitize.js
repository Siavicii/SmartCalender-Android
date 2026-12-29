// SmartCal input sanitizers: untrusted data (backup files, remote
// holidays.json) is validated here before it is stored or rendered.
// Extracted from app.js (Phase 3 modularization, step 5). Loaded before app.js.

// [holidays-doc-sanitize:start]
// Validate + sanitize a holidays.json document before it is merged or stored.
// Remote copies come from several mirrors; anything that does not match the
// expected shape is dropped instead of trusted.
function sanitizeHolidaysDoc(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const capStr = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  const out = {};
  let recognized = false;
  for (const k of Object.keys(d)) {
    if (/^\d{4}$/.test(k) && Number(k) >= 1300 && Number(k) <= 1500 && d[k] && typeof d[k] === "object" && !Array.isArray(d[k])) {
      const year = {};
      for (const rawMd of Object.keys(d[k]).slice(0, 400)) {
        const md = normMonthDayKey(rawMd);
        if (!md) continue;
        const [mm, dd] = md.split("-").map(Number);
        if (!isValidJalaliDate(Number(k), mm, dd)) continue;
        const rawEntries = d[k][rawMd];
        if (!Array.isArray(rawEntries)) continue;
        const entries = [];
        for (const e of rawEntries.slice(0, 10)) {
          if (Array.isArray(e) && typeof e[0] === "string" && e[0]) entries.push([e[0].slice(0, 200), e[1] ? 1 : 0]);
          else if (typeof e === "string" && e) entries.push([e.slice(0, 200), 0]);
        }
        if (entries.length) year[md] = entries;
      }
      if (Object.keys(year).length) { out[k] = year; recognized = true; }
    }
  }
  if (d.emergency && typeof d.emergency === "object" && !Array.isArray(d.emergency)) {
    const emg = {};
    for (const rawDk of Object.keys(d.emergency).slice(0, 1000)) {
      const dk = normJalaliDateKey(rawDk);
      if (!dk || !Array.isArray(d.emergency[rawDk])) continue;
      const [ey, em, ed] = dk.split("-").map(Number);
      if (!isValidJalaliDate(ey, em, ed)) continue;
      const items = [];
      for (const it of d.emergency[rawDk].slice(0, 50)) {
        if (!it || typeof it !== "object" || typeof it.title !== "string" || !it.title) continue;
        items.push({
          title: it.title.slice(0, 300),
          reason: capStr(it.reason, 500),
          type: capStr(it.type, 40),
          scope: capStr(it.scope, 40),
          source: capStr(it.source, 120),
          nationwide: !!it.nationwide,
          isHoliday: !!it.isHoliday,
          cities: Array.isArray(it.cities) ? it.cities.filter(c => typeof c === "string").slice(0, 100).map(c => c.slice(0, 80)) : []
        });
      }
      if (items.length) emg[dk] = items;
    }
    out.emergency = emg;
    recognized = true;
  }
  if (d._meta && typeof d._meta === "object" && !Array.isArray(d._meta)) {
    out._meta = {
      source: capStr(d._meta.source, 120),
      last_time_ir_check_ts: Number(d._meta.last_time_ir_check_ts) || 0
    };
  }
  return recognized ? out : null;
}
// [holidays-doc-sanitize:end]

// Backup & Restore
// A backup file is untrusted input: strip API keys on export and validate
// structure/types on import so crafted notes/settings cannot inject markup.
const BACKUP_SECRET_KEYS = /^(waqiToken|iqairKey|geminiApiKey|geminiKey|apiKey|accessToken|refreshToken|token|secret|password)$/i;
function stripBackupSecrets(value, depth = 0) {
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.slice(0, 1000).map(v => stripBackupSecrets(v, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (BACKUP_SECRET_KEYS.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") continue;
    out[k] = stripBackupSecrets(v, depth + 1);
  }
  return out;
}
function sanitizeBackupNotes(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const [k, list] of Object.entries(raw)) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(k);
    if (!m || !isValidJalaliDate(+m[1], +m[2], +m[3]) || !Array.isArray(list)) continue;
    const clean = [];
    for (const item of list.slice(0, 500)) {
      const n = typeof item === "string" ? { t: item } : item;
      if (!n || typeof n !== "object" || typeof n.t !== "string") continue;
      clean.push({
        t: n.t.slice(0, 5000),
        tm: /^([01]\d|2[0-3]):[0-5]\d$/.test(n.tm || "") ? n.tm : "",
        cat: typeof n.cat === "string" ? n.cat.slice(0, 40) : "شخصی",
        prio: ["high", "med", "normal", "low"].includes(n.prio) ? n.prio : "normal",
        col: /^(#[0-9a-fA-F]{3,8}|rgba?\(\d{1,3},\d{1,3},\d{1,3}(,0?\.\d+)?\))$/.test(n.col || "") ? n.col : "",
        clDone: Array.isArray(n.clDone) ? n.clDone.filter(x => Number.isInteger(x) && x >= 0 && x < 1000).slice(0, 500) : [],
        pin: !!n.pin, done: !!n.done, fired: !!n.fired,
        alarmId: typeof n.alarmId === "string" ? n.alarmId.slice(0, 64) : ""
      });
    }
    if (clean.length) out[`${+m[1]}-${+m[2]}-${+m[3]}`] = clean;
  }
  return out;
}
function sanitizeBackup(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  const clean = {};
  if (obj.cfg && typeof obj.cfg === "object" && !Array.isArray(obj.cfg)) clean.cfg = stripBackupSecrets(obj.cfg);
  if (obj.notes) { const n = sanitizeBackupNotes(obj.notes); if (n) clean.notes = n; }
  const b = obj.birthCfg;
  if (b && typeof b === "object" && isValidJalaliDate(b.y, b.m, b.d)) {
    clean.birthCfg = { y: b.y, m: b.m, d: b.d, name: typeof b.name === "string" ? b.name.slice(0, 80) : "" };
  }
  return (clean.cfg || clean.notes || clean.birthCfg) ? clean : null;
}

// Full JSON backup file: same trust boundary as the text backup. Every
// storage key is parsed, type-checked and rebuilt; unknown keys are dropped
// and secrets never survive import (the device's own keys are preserved by
// the caller, exactly like the text-backup path).
function parseBackupValue(v) {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch (e) { return undefined; }
}
function sanitizeFullJsonBackup(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const out = {};
  const cfgIn = parseBackupValue(d.cal_cfg_v4);
  if (cfgIn && typeof cfgIn === "object" && !Array.isArray(cfgIn)) {
    const cfg = stripBackupSecrets(cfgIn);
    if (typeof cfg.city !== "string" || cfg.city.length > 200) delete cfg.city;
    out.cal_cfg_v4 = cfg;
  }
  const notesIn = parseBackupValue(d.cal_notes_v4);
  if (notesIn) { const n = sanitizeBackupNotes(notesIn); if (n && Object.keys(n).length) out.cal_notes_v4 = n; }
  const b = parseBackupValue(d.cal_birth_v1);
  if (b && typeof b === "object" && isValidJalaliDate(b.y, b.m, b.d)) {
    out.cal_birth_v1 = { y: b.y, m: b.m, d: b.d, name: typeof b.name === "string" ? b.name.slice(0, 80) : "" };
  }
  const citiesIn = parseBackupValue(d.cal_cities_v9);
  if (Array.isArray(citiesIn)) {
    const cities = [];
    for (const c of citiesIn.slice(0, 200)) {
      if (!c || typeof c !== "object" || typeof c.n !== "string" || !c.n) continue;
      const lat = Number(c.lat), lon = Number(c.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) continue;
      cities.push({ n: c.n.replace(/[<>"']/g, "").slice(0, 80), lat, lon,
                    p: typeof c.p === "string" ? c.p.replace(/[<>"']/g, "").slice(0, 80) : "" });
    }
    out.cal_cities_v9 = cities;
  }
  const evIn = parseBackupValue(d.cal_user_ev_v11);
  if (evIn && typeof evIn === "object" && !Array.isArray(evIn)) {
    const evs = {};
    for (const [k, list] of Object.entries(evIn)) {
      const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(k);
      if (!m || !isValidJalaliDate(+m[1], +m[2], +m[3]) || !Array.isArray(list)) continue;
      const clean = [];
      for (const ev of list.slice(0, 50)) {
        if (!Array.isArray(ev) || typeof ev[0] !== "string" || !ev[0]) continue;
        clean.push([ev[0].slice(0, 300), !!ev[1],
                    /^([01]\d|2[0-3]):[0-5]\d$/.test(ev[2] || "") ? ev[2] : "", !!ev[3]]);
      }
      if (clean.length) evs[`${+m[1]}-${+m[2]}-${+m[3]}`] = clean;
    }
    out.cal_user_ev_v11 = evs;
  }
  const statusIn = d.cal_status_notif_v1;
  if (statusIn === true || statusIn === "true") out.cal_status_notif_v1 = "true";
  else if (statusIn === false || statusIn === "false") out.cal_status_notif_v1 = "false";
  const aiIn = parseBackupValue(d.smartcal_ai_notes_cfg_v1);
  if (aiIn && typeof aiIn === "object" && !Array.isArray(aiIn)) {
    const ai = {};
    if (typeof aiIn.endpoint === "string" && /^https:\/\/[^\s"'<>]{1,500}$/.test(aiIn.endpoint)) ai.endpoint = aiIn.endpoint;
    out.smartcal_ai_notes_cfg_v1 = ai; // apiKey intentionally dropped
  }
  for (const k of ["smartcal_portfolio_v74", "smartcal_price_alerts_v74", "smartcal_recurring_v74"]) {
    const v = parseBackupValue(d[k]);
    if (Array.isArray(v)) out[k] = stripBackupSecrets(v);
  }
  const prefsIn = parseBackupValue(d.smartcal_mkt_prefs_v72);
  if (prefsIn && typeof prefsIn === "object" && !Array.isArray(prefsIn)) {
    out.smartcal_mkt_prefs_v72 = stripBackupSecrets(prefsIn);
  }
  return Object.keys(out).length ? out : null;
}
// [backup-sanitize:end]

// Shared storage helper: modules loaded before app.js use it at top level.
function safeStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined || raw === "") return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

