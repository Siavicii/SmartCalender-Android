// Horoscope (طالع) tab + user-birthday definition parity in shared core.
// Regression for the v84.19 Chrome report: the newtab dashboard had no
// place to define the birthday and no fal section, and a birthday saved
// on another Chrome surface never reached an already-open popup because
// __onExternalStorageSync did not reload cal_birth_v1.
// Run from the repo root with: node --test tests/fal-birthday-parity.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appPath = process.env.SMARTCAL_APP_JS || path.join(here, "..", "app", "src", "main", "assets", "www", "js", "app.js");
const jsDir = path.dirname(appPath);
const wwwDir = path.dirname(jsDir);
const readJs = f => fs.readFileSync(path.join(jsDir, f), "utf8");
const html = fs.readFileSync(path.join(wwwDir, "index.html"), "utf8");
const appJs = readJs("app.js");
const horoscopeJs = readJs("horoscope.js");

test("core fal view has birthday definition and horoscope sections", () => {
  assert.match(html, /id="view-fal"/);
  assert.match(html, /id="nav-fal"/);
  assert.match(html, /طالع و فال/);
  for (const id of ["falMainTitle", "falBirthTitle", "bDay", "bMon", "bYear", "falSaveBirthBtn", "falBdaySurprise", "falBadges", "falContent"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /horoscope\.js/);
  assert.match(html, /fal-bank\.js/);
});

test("birthday save/read round-trip uses shared cal_birth_v1 key", () => {
  assert.match(horoscopeJs, /safeStorageJson\("cal_birth_v1"/);
  assert.match(horoscopeJs, /localStorage\.setItem\("cal_birth_v1",JSON\.stringify\(birthCfg\)\)/);
  assert.match(horoscopeJs, /function saveBirthAndCalcFal\(\)/);
  assert.match(horoscopeJs, /function renderFal\(/);
  assert.match(horoscopeJs, /function checkBirthdaySurprise\(/);
});

test("external storage sync reloads birthday (Chrome newtab -> popup)", () => {
  const fn = appJs.slice(appJs.indexOf("window.__onExternalStorageSync"), appJs.indexOf("window.addEventListener(\"pageshow\""));
  assert.match(fn, /safeStorageJson\("cal_birth_v1"/);
  assert.match(fn, /birthChanged/);
  assert.match(fn, /checkBirthdaySurprise\(false\)/);
  assert.match(fn, /renderFal\(true, false\)/);
});
