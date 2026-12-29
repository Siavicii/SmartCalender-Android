// SmartCal settings store: the single owner of user settings.
//
// Before this module, settings had three sources of truth (the cal_cfg_v4
// blob, a separate smartcal_font_scale key, and Android SharedPreferences
// via the bridge) and the native value overwrote the user's choice at every
// load — the structural root of "font size / settings do not save".
//
// Rules now:
// - cal_cfg_v4 is the only source of truth; it carries a schema version
//   (_v) and is validated/coerced on every load and save.
// - The separate font-scale key and the Android bridge are write-through
//   mirrors, updated by saveSettingsToStore() so they can never diverge or
//   resurrect an old value after reset/import.
// - The bridge value is only an initial seed when the user has never
//   chosen a font scale; an explicit user choice always wins.
// Loaded before app.js; functions read the global `cfg` lazily at call time.

// [settings-store:start]
const SETTINGS_KEY = "cal_cfg_v4";
const FONT_SCALE_KEY = "smartcal_font_scale";
const SETTINGS_SCHEMA_VERSION = 1;

function clampFontScale(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(90, Math.min(118, Math.round(n)));
}

function defaultSettings(adaptiveUi) {
  return {
    _v: SETTINGS_SCHEMA_VERSION,
    theme: "auto", color: 0, ui: adaptiveUi || "classic",
    city: "35.6892,51.3890,تهران", province: "تهران",
    showW: true, showG: true, calType: "jalali", lang: "fa",
    font: "vazirmatn", fontScale: 100, firstDay: 0, weekends: [6],
    autoLoc: false, autoSyncCalLang: true, autoFestive: true,
    countryCode: "IR", showCountryHol: true, showWorldDays: true,
    notifCals: ["jalali", "kurdish", "gregorian"]
  };
}

// Validate + coerce a settings object. Unknown keys are preserved (forward
// compatibility, API keys, exactLoc, ...); known keys are type-checked so a
// corrupted or hand-edited blob can never break startup.
function validateSettings(raw, defaults) {
  const base = defaults || defaultSettings();
  const out = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[k] = v;
    }
  }
  const str = (k, max, fallback) => {
    out[k] = (typeof out[k] === "string" && out[k] && out[k].length <= max) ? out[k] : fallback;
  };
  const bool = (k, fallback) => { out[k] = typeof out[k] === "boolean" ? out[k] : fallback; };
  if (!["auto", "dark", "light"].includes(out.theme)) out.theme = base.theme;
  out.color = Number.isInteger(out.color) && out.color >= 0 && out.color <= 5 ? out.color : base.color;
  str("ui", 40, base.ui);
  str("city", 200, base.city);
  if (typeof out.province !== "string" || out.province.length > 80) out.province = base.province || "";
  if (typeof out.prayerCity !== "string" || out.prayerCity.length > 200) delete out.prayerCity;
  bool("showW", base.showW); bool("showG", base.showG);
  if (!["jalali", "kurdish", "gregorian"].includes(out.calType)) out.calType = base.calType;
  if (!["fa", "ku", "en"].includes(out.lang)) out.lang = base.lang;
  str("font", 40, base.font);
  out.fontScale = clampFontScale(out.fontScale) || base.fontScale;
  out.firstDay = Number.isInteger(out.firstDay) && out.firstDay >= 0 && out.firstDay <= 6 ? out.firstDay : base.firstDay;
  out.weekends = Array.isArray(out.weekends)
    ? [...new Set(out.weekends.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))]
    : base.weekends.slice();
  bool("autoLoc", base.autoLoc);
  bool("autoSyncCalLang", base.autoSyncCalLang);
  bool("autoFestive", base.autoFestive);
  bool("showCountryHol", base.showCountryHol);
  bool("showWorldDays", base.showWorldDays);
  if (typeof out.systemSync !== "boolean") delete out.systemSync;
  out.countryCode = (typeof out.countryCode === "string" && /^[A-Za-z]{2}$/.test(out.countryCode))
    ? out.countryCode.toUpperCase() : base.countryCode;
  out.notifCals = Array.isArray(out.notifCals)
    ? out.notifCals.filter(c => ["jalali", "kurdish", "gregorian"].includes(c))
    : [];
  if (!out.notifCals.length) out.notifCals = base.notifCals.slice();
  for (const k of ["waqiToken", "iqairKey"]) {
    if (typeof out[k] !== "string" || out[k].length > 200) delete out[k];
  }
  if (out.exactLoc !== undefined &&
      (!out.exactLoc || typeof out.exactLoc !== "object" || Array.isArray(out.exactLoc))) {
    delete out.exactLoc;
  }
  out._v = SETTINGS_SCHEMA_VERSION;
  return out;
}

// Load settings from storage. `seedFontScale` is the Android bridge value:
// used only when neither the blob nor the mirror key holds a user choice.
// A corrupted blob falls back to defaults; unrelated storage keys are
// never touched.
function loadSettings(storage, defaults, seedFontScale) {
  const base = defaults || defaultSettings();
  let raw = null;
  try {
    const text = storage.getItem(SETTINGS_KEY);
    if (text) raw = JSON.parse(text);
  } catch (e) { raw = null; }
  const hadBlob = !!(raw && typeof raw === "object" && !Array.isArray(raw));
  const blobFont = hadBlob ? clampFontScale(raw.fontScale) : 0;
  let mirrorFont = 0;
  try { mirrorFont = clampFontScale(storage.getItem(FONT_SCALE_KEY)); } catch (e) {}
  const cfg = validateSettings(hadBlob ? raw : {}, base);
  if (blobFont) cfg.fontScale = blobFont;               // explicit user choice wins
  else if (mirrorFont) cfg.fontScale = mirrorFont;      // earlier user choice (pre-schema)
  else if (clampFontScale(seedFontScale)) cfg.fontScale = clampFontScale(seedFontScale);
  return cfg;
}

// The single write path. Validates, writes the blob, and mirrors the font
// scale to the separate key and the Android bridge so all three copies
// always agree (reset/import included).
// NOTE: must NOT be named saveSettings — app.js (loaded later) declares
// its own saveSettings(reload) UI handler, which would override this
// function and make persistCfg() recurse until stack overflow (v84.16
// regression: every design/settings control stopped reacting).
function saveSettingsToStore(storage, cfgObj, bridge) {
  const clean = validateSettings(cfgObj, defaultSettings(cfgObj && cfgObj.ui));
  try { storage.setItem(SETTINGS_KEY, JSON.stringify(clean)); } catch (e) {}
  try { storage.setItem(FONT_SCALE_KEY, String(clean.fontScale)); } catch (e) {}
  try {
    const b = bridge || (typeof window !== "undefined" ? window.AndroidBridge : null);
    if (b && typeof b.saveFontScale === "function") b.saveFontScale(clean.fontScale);
  } catch (e) {}
  return clean;
}

// Persist the global `cfg` through the store and keep the in-memory object
// identical to what was written. Every former direct
// localStorage.setItem("cal_cfg_v4", ...) call site goes through here.
function persistCfg() {
  if (typeof cfg === "undefined" || !cfg) return;
  const clean = saveSettingsToStore(localStorage, cfg);
  for (const k of Object.keys(cfg)) if (!(k in clean)) delete cfg[k];
  Object.assign(cfg, clean);
}
// [settings-store:end]
