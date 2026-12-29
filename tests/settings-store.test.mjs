// Settings single-owner store tests: schema, migration, cold-start
// round-trip, reset/import consistency, corrupted-blob fallback.
// Run from the repo root with: node --test tests/settings-store.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appPath = process.env.SMARTCAL_APP_JS || path.join(here, "..", "app", "src", "main", "assets", "www", "js", "app.js");
const src = fs.readFileSync(path.join(path.dirname(appPath), "settings-store.js"), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src + ";Object.assign(this,{loadSettings,saveSettingsToStore,validateSettings,defaultSettings,clampFontScale,SETTINGS_KEY,FONT_SCALE_KEY});", ctx);
const { loadSettings, saveSettingsToStore, validateSettings, defaultSettings, SETTINGS_KEY, FONT_SCALE_KEY } = ctx;
const plain = v => JSON.parse(JSON.stringify(v));

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    map,
  };
}

test("cold-start round-trip: font scale and theme persist after full close/reopen", () => {
  const storage = fakeStorage();
  const bridgeCalls = [];
  const bridge = { saveFontScale: n => bridgeCalls.push(n) };
  const cfg = loadSettings(storage, defaultSettings("android17"), 0);
  cfg.fontScale = 112;
  cfg.ui = "glassdark";
  cfg.theme = "dark";
  saveSettingsToStore(storage, cfg, bridge);
  // Simulate process death: brand-new load from storage only. The bridge
  // still holds a stale value (100) and must not overwrite the user choice.
  const reopened = loadSettings(storage, defaultSettings("android17"), 100);
  assert.equal(reopened.fontScale, 112);
  assert.equal(reopened.ui, "glassdark");
  assert.equal(reopened.theme, "dark");
  assert.equal(storage.getItem(FONT_SCALE_KEY), "112");
  assert.deepEqual(bridgeCalls, [112]);
});

test("explicit user choice wins over native seed; seed only fills a vacuum", () => {
  const withChoice = fakeStorage({ [SETTINGS_KEY]: JSON.stringify({ fontScale: 95 }) });
  assert.equal(loadSettings(withChoice, defaultSettings(), 118).fontScale, 95);
  const mirrorOnly = fakeStorage({ [FONT_SCALE_KEY]: "108" });
  assert.equal(loadSettings(mirrorOnly, defaultSettings(), 90).fontScale, 108);
  const fresh = fakeStorage();
  assert.equal(loadSettings(fresh, defaultSettings(), 104).fontScale, 104);
  assert.equal(loadSettings(fakeStorage(), defaultSettings(), 0).fontScale, 100);
});

test("migration preserves existing settings, keys and unknown fields", () => {
  const storage = fakeStorage({
    [SETTINGS_KEY]: JSON.stringify({
      theme: "dark", ui: "cyber", fontScale: 110, lang: "ku",
      waqiToken: "keep-me", futureField: { x: 1 },
    }),
    cal_notes_v4: JSON.stringify({ "1405-1-1": [{ t: "note" }] }),
  });
  const cfg = loadSettings(storage, defaultSettings(), 100);
  assert.equal(cfg._v, 1);
  assert.equal(cfg.theme, "dark");
  assert.equal(cfg.lang, "ku");
  assert.equal(cfg.waqiToken, "keep-me");
  assert.deepEqual(plain(cfg.futureField), { x: 1 });
  saveSettingsToStore(storage, cfg, null);
  assert.ok(storage.getItem("cal_notes_v4").includes("note")); // unrelated key untouched
});

test("reset clears every source consistently", () => {
  const storage = fakeStorage({
    [SETTINGS_KEY]: JSON.stringify({ fontScale: 118, ui: "brutal", waqiToken: "k" }),
    [FONT_SCALE_KEY]: "118",
  });
  const bridgeCalls = [];
  const reset = { ...defaultSettings("ios26"), waqiToken: "k" };
  saveSettingsToStore(storage, reset, { saveFontScale: n => bridgeCalls.push(n) });
  assert.equal(loadSettings(storage, defaultSettings(), 118).fontScale, 100);
  assert.equal(storage.getItem(FONT_SCALE_KEY), "100");
  assert.deepEqual(bridgeCalls, [100]);
});

test("import applies everywhere: blob, mirror and bridge agree", () => {
  const storage = fakeStorage({ [FONT_SCALE_KEY]: "118" });
  const bridgeCalls = [];
  const imported = validateSettings({ fontScale: 92, ui: "paper", theme: "light" }, defaultSettings());
  saveSettingsToStore(storage, imported, { saveFontScale: n => bridgeCalls.push(n) });
  const reopened = loadSettings(storage, defaultSettings(), 118);
  assert.equal(reopened.fontScale, 92);
  assert.equal(reopened.ui, "paper");
  assert.equal(storage.getItem(FONT_SCALE_KEY), "92");
  assert.deepEqual(bridgeCalls, [92]);
});

test("corrupted blob falls back safely without losing unrelated keys", () => {
  const storage = fakeStorage({
    [SETTINGS_KEY]: "{not json!!",
    cal_notes_v4: "{\"1405-1-1\":[]}",
    [FONT_SCALE_KEY]: "106",
  });
  const cfg = loadSettings(storage, defaultSettings("classic"), 0);
  assert.equal(cfg.ui, "classic");
  assert.equal(cfg.fontScale, 106); // mirror still honoured
  assert.ok(storage.getItem("cal_notes_v4"));
  const wrongType = fakeStorage({ [SETTINGS_KEY]: JSON.stringify([1, 2, 3]) });
  assert.equal(loadSettings(wrongType, defaultSettings(), 0).fontScale, 100);
});

test("validation coerces bad known fields and drops pollution keys", () => {
  const out = validateSettings({
    theme: "neon", color: 99, calType: "hijri", lang: "de",
    fontScale: 500, firstDay: 9, weekends: [6, 6, 9, "x"],
    countryCode: "iran", notifCals: ["jalali", "evil"],
    ["__proto__"]: { polluted: true },
  }, defaultSettings());
  assert.equal(out.theme, "auto");
  assert.equal(out.color, 0);
  assert.equal(out.calType, "jalali");
  assert.equal(out.lang, "fa");
  assert.equal(out.fontScale, 118);
  assert.equal(out.firstDay, 0);
  assert.deepEqual(plain(out.weekends), [6]);
  assert.equal(out.countryCode, "IR");
  assert.deepEqual(plain(out.notifCals), ["jalali"]);
  assert.equal({}.polluted, undefined);
});

test("regression v84.16: persistCfg works after app.js declares its own saveSettings", () => {
  // Real load order from index.html: settings-store.js first, app.js later.
  // app.js declares function saveSettings(reload) (the settings UI handler)
  // which itself calls persistCfg(). If the store's write function shares
  // that name, the later declaration overrides it and persistCfg() recurses
  // until RangeError — every design/settings control stopped reacting.
  const storage = fakeStorage();
  const c = { localStorage: storage, window: {} };
  vm.createContext(c);
  vm.runInContext(src, c);
  vm.runInContext("function saveSettings(reload=false){ persistCfg(); }", c);
  vm.runInContext(
    "cfg = loadSettings(localStorage, defaultSettings('android17'), 0);" +
    "cfg.theme = 'dark'; cfg.ui = 'glassdark'; cfg.font = 'sahel';" +
    "cfg.lang = 'ku'; cfg.calType = 'kurdish'; cfg.showG = false; cfg.fontScale = 112;",
    c
  );
  vm.runInContext("persistCfg()", c); // must not throw / recurse
  const stored = JSON.parse(storage.getItem(SETTINGS_KEY));
  assert.equal(stored.theme, "dark");
  assert.equal(stored.ui, "glassdark");
  assert.equal(stored.font, "sahel");
  assert.equal(stored.lang, "ku");
  assert.equal(stored.calType, "kurdish");
  assert.equal(stored.showG, false);
  assert.equal(stored.fontScale, 112);
  assert.equal(storage.getItem(FONT_SCALE_KEY), "112");
  // Cold start: design choices survive a full close/reopen.
  const reopened = loadSettings(storage, defaultSettings("android17"), 100);
  assert.equal(reopened.theme, "dark");
  assert.equal(reopened.ui, "glassdark");
  assert.equal(reopened.fontScale, 112);
});

test("regression v84.16: no duplicate top-level function names across www js modules", () => {
  // All www scripts share one global scope; a duplicated function name
  // silently overrides the earlier module (the saveSettings collision).
  const jsDir = path.dirname(appPath);
  const seen = new Map();
  const dupes = [];
  for (const file of fs.readdirSync(jsDir).filter(f => f.endsWith(".js")).sort()) {
    const code = fs.readFileSync(path.join(jsDir, file), "utf8");
    for (const m of code.matchAll(/^function ([A-Za-z_$][A-Za-z0-9_$]*)/gm)) {
      if (seen.has(m[1])) dupes.push(`${m[1]}: ${seen.get(m[1])} + ${file}`);
      else seen.set(m[1], file);
    }
  }
  assert.deepEqual(dupes, []);
});
