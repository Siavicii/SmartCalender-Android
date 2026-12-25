// holidays.json schema validation tests.
// Run from the repo root with: node --test tests/holidays-doc.test.mjs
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
    extract("function normJalaliDateKey", "function expandMultidayEmergencyKeys") +
    extract("// [holidays-doc-sanitize:start]", "// [holidays-doc-sanitize:end]") +
    ";Object.assign(this,{sanitizeHolidaysDoc});",
  ctx
);
const { sanitizeHolidaysDoc } = ctx;
const plain = v => JSON.parse(JSON.stringify(v));

test("legitimate holidays document survives sanitization", () => {
  const out = plain(sanitizeHolidaysDoc({
    "1405": { "1-1": [["عید نوروز", 1]] },
    emergency: { "1405-9-2": [{ title: "تعطیلی مدارس", reason: "برف", type: "closed", scope: "schools", source: "ایسنا", nationwide: false, isHoliday: true, cities: ["تهران"] }] },
    _meta: { source: "SmartCal", last_time_ir_check_ts: 123 },
  }));
  assert.deepEqual(out["1405"], { "1-1": [["عید نوروز", 1]] });
  assert.equal(out.emergency["1405-9-2"][0].title, "تعطیلی مدارس");
  assert.deepEqual(out.emergency["1405-9-2"][0].cities, ["تهران"]);
  assert.equal(out._meta.last_time_ir_check_ts, 123);
});

test("crafted entries are dropped, unknown keys never pass through", () => {
  const out = plain(sanitizeHolidaysDoc({
    "1405": { "13-40": [["bad", 1]], "1-1": [[123, 1], ["ok", 0]] },
    emergency: {
      "1405-13-1": [{ title: "bad date" }],
      "1405-1-1": [{ title: "x".repeat(1000), cities: ["a", 42], evil: "<script>" }, { noTitle: true }],
    },
    evilTop: { polluted: true },
  }));
  assert.deepEqual(out["1405"], { "1-1": [["ok", 0]] });
  assert.equal(out.emergency["1405-13-1"], undefined);
  assert.equal(out.emergency["1405-1-1"].length, 1);
  assert.equal(out.emergency["1405-1-1"][0].title.length, 300);
  assert.deepEqual(out.emergency["1405-1-1"][0].cities, ["a"]);
  assert.equal(out.emergency["1405-1-1"][0].evil, undefined);
  assert.equal(out.evilTop, undefined);
});

test("non-documents are rejected", () => {
  assert.equal(sanitizeHolidaysDoc(null), null);
  assert.equal(sanitizeHolidaysDoc([]), null);
  assert.equal(sanitizeHolidaysDoc("holidays"), null);
  assert.equal(sanitizeHolidaysDoc({ unrelated: 1 }), null);
});

test("holiday fetch path contains no public proxy fallback", () => {
  const fetchFn = extract("async function fetchHolidayDoc", "// Always load bundled");
  assert.ok(!fetchFn.includes("fetchTextViaProxy"), "fetchHolidayDoc must not use public proxies");
  const syncFn = extract("async function syncRemoteIrHolidays", "setTimeout(()=>{try{loadBundledLocalHolidays");
  assert.ok(!syncFn.includes("SmartCal-Android"), "old repo-name mirrors removed");
  assert.ok(!syncFn.includes("SmartCalender/main"), "old repo-name mirrors removed");
});
