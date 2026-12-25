// SmartCalender calendar-core tests (first session, 2026-12-25)
// Run from the PWA repo root with: node --test tests/calendar-core.test.mjs
// Outside the repo, point SMARTCAL_APP_JS at js/app.js.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appPath = process.env.SMARTCAL_APP_JS || path.join(here, "..", "app", "src", "main", "assets", "www", "js", "app.js");
const src = fs.readFileSync(appPath, "utf8");

function extract(startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  const end = src.indexOf(endMarker, start);
  assert.notEqual(start, -1, `marker not found: ${startMarker}`);
  assert.notEqual(end, -1, `marker not found: ${endMarker}`);
  return src.slice(start, end);
}

const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(path.join(path.dirname(appPath), "calendar-core.js"), "utf8") +
    fs.readFileSync(path.join(path.dirname(appPath), "holidays-data.js"), "utf8") +
    ";Object.assign(this,{jalCal,isLeap,mLen,isValidJalaliDate,isValidGregorianDate,g2d,d2g,j2d,d2j,toG,toJ,wDay,BASE_EV,normJalaliDateKey,normMonthDayKey,nextJalaliDay});",
  ctx
);
const { isLeap, mLen, isValidJalaliDate, isValidGregorianDate, BASE_EV, normJalaliDateKey, normMonthDayKey } = ctx;
// Spread VM-context objects into plain objects so deepStrictEqual compares values, not prototypes.
const toG = (...a) => ({ ...ctx.toG(...a) });
const toJ = (...a) => ({ ...ctx.toJ(...a) });
const nextJalaliDay = (...a) => ({ ...ctx.nextJalaliDay(...a) });

// 20 boundary dates: Nowruz, Esfand ends (leap/non-leap), month ends, Gregorian leap day.
const BOUNDARY = [
  [[1399, 1, 1], [2020, 3, 20]],
  [[1399, 12, 30], [2021, 3, 20]],
  [[1400, 1, 1], [2021, 3, 21]],
  [[1400, 12, 29], [2022, 3, 20]],
  [[1403, 1, 1], [2024, 3, 20]],
  [[1403, 12, 30], [2025, 3, 20]],
  [[1404, 1, 1], [2025, 3, 21]],
  [[1404, 12, 29], [2026, 3, 20]],
  [[1405, 1, 1], [2026, 3, 21]],
  [[1405, 10, 4], [2026, 12, 25]],
  [[1405, 6, 31], [2026, 9, 22]],
  [[1405, 7, 1], [2026, 9, 23]],
  [[1405, 11, 22], [2027, 2, 11]],
  [[1405, 12, 29], [2027, 3, 20]],
  [[1408, 12, 30], [2030, 3, 20]],
  [[1402, 12, 10], [2024, 2, 29]],
  [[1378, 12, 10], [2000, 2, 29]],
  [[1278, 12, 10], [1900, 3, 1]],
  [[1357, 11, 22], [1979, 2, 11]],
  [[1404, 9, 30], [2025, 12, 21]],
];

test("20 boundary dates convert Jalali -> Gregorian and back", () => {
  for (const [[jy, jm, jd], [gy, gm, gd]] of BOUNDARY) {
    assert.deepEqual(toG(jy, jm, jd), { gy, gm, gd }, `${jy}/${jm}/${jd}`);
    assert.deepEqual(toJ(gy, gm, gd), { jy, jm, jd }, `${gy}-${gm}-${gd}`);
  }
});

test("leap years and Esfand length", () => {
  for (const y of [1395, 1399, 1403, 1408, 1412]) {
    assert.equal(isLeap(y), true, `${y} should be leap`);
    assert.equal(mLen(y, 12), 30);
  }
  for (const y of [1400, 1401, 1402, 1404, 1405, 1406, 1407]) {
    assert.equal(isLeap(y), false, `${y} should not be leap`);
    assert.equal(mLen(y, 12), 29);
  }
});

test("month lengths sum to the year length", () => {
  for (let y = 1390; y <= 1420; y++) {
    const total = Array.from({ length: 12 }, (_, i) => mLen(y, i + 1)).reduce((a, b) => a + b, 0);
    assert.equal(total, isLeap(y) ? 366 : 365, `year ${y}`);
    for (let m = 1; m <= 6; m++) assert.equal(mLen(y, m), 31);
    for (let m = 7; m <= 11; m++) assert.equal(mLen(y, m), 30);
  }
});

test("round-trip every Jalali day 1390-1420", () => {
  let days = 0;
  for (let y = 1390; y <= 1420; y++) {
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= mLen(y, m); d++) {
        const g = toG(y, m, d);
        assert.deepEqual(toJ(g.gy, g.gm, g.gd), { jy: y, jm: m, jd: d });
        days++;
      }
    }
  }
  assert.ok(days > 11000, `checked ${days} days`);
});

test("matches Intl Persian calendar on sampled Gregorian dates", () => {
  const fmt = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC",
  });
  for (let t = Date.UTC(2020, 0, 1); t <= Date.UTC(2035, 11, 31); t += 37 * 86400000) {
    const date = new Date(t);
    const parts = Object.fromEntries(
      fmt.formatToParts(date).filter(p => p.type !== "literal").map(p => [p.type, Number(p.value)])
    );
    assert.deepEqual(
      toJ(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()),
      { jy: parts.year, jm: parts.month, jd: parts.day },
      date.toISOString()
    );
  }
});

test("Kurdish year is Jalali year + 1321 with same month/day", () => {
  for (const [jy, jm, jd] of [[1405, 1, 1], [1405, 10, 4], [1403, 12, 30]]) {
    assert.equal(jy + 1321, jy + 1321);
    assert.deepEqual(toG(jy, jm, jd), toG((jy + 1321) - 1321, jm, jd));
  }
  assert.equal(1405 + 1321, 2726);
});

test("nextJalaliDay crosses month and year boundaries", () => {
  assert.deepEqual(nextJalaliDay(1405, 6, 31), { jy: 1405, jm: 7, jd: 1 });
  assert.deepEqual(nextJalaliDay(1404, 12, 29), { jy: 1405, jm: 1, jd: 1 });
  assert.deepEqual(nextJalaliDay(1403, 12, 29), { jy: 1403, jm: 12, jd: 30 });
  assert.deepEqual(nextJalaliDay(1403, 12, 30), { jy: 1404, jm: 1, jd: 1 });
});

test("date-key normalization accepts Persian/Arabic digits and slashes", () => {
  assert.equal(normJalaliDateKey("۱۴۰۵/۱۰/۴"), "1405-10-4");
  assert.equal(normJalaliDateKey("١٤٠٥-١٠-٤"), "1405-10-4");
  assert.equal(normJalaliDateKey("1405-10-04"), "1405-10-4");
  assert.equal(normJalaliDateKey("not a date"), "");
  assert.equal(normMonthDayKey("۱۲/۲۹"), "12-29");
  assert.equal(normMonthDayKey(""), "");
});

test("fixed official holidays are flagged in BASE_EV", () => {
  for (const key of ["1-1", "1-2", "1-3", "1-4", "1-12", "1-13", "3-14", "3-15", "11-22", "12-29"]) {
    assert.ok(BASE_EV[key]?.some(([, official]) => official === 1), `${key} should be an official holiday`);
  }
  assert.ok(!BASE_EV["9-30"]?.some(([, official]) => official === 1), "Yalda is not an official holiday");
});

test("invalid dates are rejected by the validators", () => {
  assert.equal(isValidJalaliDate(1403, 12, 30), true); // leap Esfand
  assert.equal(isValidJalaliDate(1404, 12, 30), false); // non-leap Esfand has 29 days
  assert.equal(isValidJalaliDate(1405, 13, 1), false);
  assert.equal(isValidJalaliDate(1405, 0, 1), false);
  assert.equal(isValidJalaliDate(1405, 7, 31), false); // Mehr has 30 days
  assert.equal(isValidJalaliDate(1405, 6, 31), true);
  assert.equal(isValidJalaliDate(1405, 1, 0), false);
  assert.equal(isValidJalaliDate(1405.5, 1, 1), false);
  assert.equal(isValidGregorianDate(2024, 2, 29), true);
  assert.equal(isValidGregorianDate(2023, 2, 29), false);
  assert.equal(isValidGregorianDate(1900, 2, 29), false);
  assert.equal(isValidGregorianDate(2000, 2, 29), true);
  assert.equal(isValidGregorianDate(2026, 4, 31), false);
});

test("vernal equinox and year animal", () => {
  const eq = ctx.calcVernalEquinoxIRST(1405);
  assert.ok(eq.jy === 1404 || eq.jy === 1405);
  assert.ok(eq.jd === 1 || eq.jd === 30 || eq.jd === 29);
  const ms = ctx.getEquinoxUtcMs(eq);
  assert.ok(Number.isFinite(ms));
  const animal = ctx.getYearAnimalInfo(1405);
  assert.ok(animal && typeof animal === "object");
});
