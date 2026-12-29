// Festive occasion theme (تم مناسبتی): detection windows, boot parity and
// the rule that only a manual UI-style pick disables autoFestive.
// Regression for the v84.18 Chrome report: the theme looked absent in
// Chrome because unrelated design controls silently set autoFestive=false
// and boot.js used narrower windows than the detector.
// Run from the repo root with: node --test tests/festive-theme.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appPath = process.env.SMARTCAL_APP_JS || path.join(here, "..", "app", "src", "main", "assets", "www", "js", "app.js");
const jsDir = path.dirname(appPath);
const read = f => fs.readFileSync(path.join(jsDir, f), "utf8");

// Load calendar-core + festive-theme in one context with a settable `tod`.
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(read("calendar-core.js") + "\n" + read("festive-theme.js"), ctx);
const detect = (tod, birthCfg) => {
  ctx.tod = tod;
  ctx.birthCfg = birthCfg;
  return vm.runInContext("getAutoFestiveThemeId()", ctx);
};

test("christmas window Dec 24 - Jan 2 (incl. Dec 29 report date)", () => {
  assert.equal(detect({ jy: 1405, jm: 10, jd: 8 }), "christmas");  // 2026-12-29
  assert.equal(detect({ jy: 1405, jm: 10, jd: 3 }), "christmas");  // 2026-12-24
  assert.equal(detect({ jy: 1405, jm: 10, jd: 12 }), "christmas"); // 2027-01-02
  assert.equal(detect({ jy: 1405, jm: 10, jd: 2 }), null);         // 2026-12-23
  assert.equal(detect({ jy: 1405, jm: 10, jd: 13 }), null);        // 2027-01-03
});

test("yalda Azar 29-30 and nowruz Esfand 29 - Farvardin 13", () => {
  assert.equal(detect({ jy: 1405, jm: 9, jd: 29 }), "yalda");
  assert.equal(detect({ jy: 1405, jm: 9, jd: 30 }), "yalda");
  assert.equal(detect({ jy: 1405, jm: 9, jd: 28 }), null);
  assert.equal(detect({ jy: 1405, jm: 12, jd: 29 }), "nowruz");
  assert.equal(detect({ jy: 1406, jm: 1, jd: 1 }), "nowruz");
  assert.equal(detect({ jy: 1406, jm: 1, jd: 13 }), "nowruz");
  assert.equal(detect({ jy: 1406, jm: 1, jd: 14 }), null);
});

test("birthday wins over other occasions", () => {
  assert.equal(detect({ jy: 1405, jm: 10, jd: 8 }, { y: 1370, m: 10, d: 8 }), "birthday");
  assert.equal(detect({ jy: 1405, jm: 5, jd: 10 }, { y: 1370, m: 5, d: 10 }), "birthday");
});

test("boot.js first-paint windows match the detector", () => {
  const boot = read("boot.js");
  assert.match(boot, /gm === 12 && gd >= 24/);
  assert.match(boot, /gm === 1 && gd <= 2/);
  assert.match(boot, /gm === 4 && gd <= 2/);
  assert.doesNotMatch(boot, /gd === 24 \|\| gd === 25 \|\| gd === 31/);
});

test("only manual UI-style pick disables autoFestive", () => {
  const app = read("app.js");
  const styleCtl = app.slice(app.indexOf("function applyStyleModalControl"), app.indexOf("function refreshAllForLanguage"));
  assert.doesNotMatch(styleCtl, /autoFestive\s*=\s*false/);
  const setUi = app.slice(app.indexOf("function setUiStyle"), app.indexOf("const UI_STYLES_I18N"));
  assert.match(setUi, /autoFestive\s*=\s*false/);
  // apply path + toggle wiring stay present in the shared core (Chrome popup)
  assert.match(app, /getAutoFestiveThemeId\(\)/);
  assert.match(app, /setAutoFestive/);
  const html = fs.readFileSync(path.join(jsDir, "..", "index.html"), "utf8");
  assert.match(html, /festive-theme\.js/);
  assert.match(html, /id="setAutoFestive"/);
});
