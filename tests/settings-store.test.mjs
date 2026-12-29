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
vm.runInContext(src + ";Object.assign(this,{loadSettings,saveSettings,validateSettings,defaultSettings,clampFontScale,SETTINGS_KEY,FONT_SCALE_KEY});", ctx);
const { loadSettings, saveSettings, validateSettings, defaultSettings, SETTINGS_KEY, FONT_SCALE_KEY } = ctx;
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
  saveSettings(storage, cfg, bridge);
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
  saveSettings(storage, cfg, null);
  assert.ok(storage.getItem("cal_notes_v4").includes("note")); // unrelated key untouched
});

test("reset clears every source consistently", () => {
  const storage = fakeStorage({
    [SETTINGS_KEY]: JSON.stringify({ fontScale: 118, ui: "brutal", waqiToken: "k" }),
    [FONT_SCALE_KEY]: "118",
  });
  const bridgeCalls = [];
  const reset = { ...defaultSettings("ios26"), waqiToken: "k" };
  saveSettings(storage, reset, { saveFontScale: n => bridgeCalls.push(n) });
  assert.equal(loadSettings(storage, defaultSettings(), 118).fontScale, 100);
  assert.equal(storage.getItem(FONT_SCALE_KEY), "100");
  assert.deepEqual(bridgeCalls, [100]);
});

test("import applies everywhere: blob, mirror and bridge agree", () => {
  const storage = fakeStorage({ [FONT_SCALE_KEY]: "118" });
  const bridgeCalls = [];
  const imported = validateSettings({ fontScale: 92, ui: "paper", theme: "light" }, defaultSettings());
  saveSettings(storage, imported, { saveFontScale: n => bridgeCalls.push(n) });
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
