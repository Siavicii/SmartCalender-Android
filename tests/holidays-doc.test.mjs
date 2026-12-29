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
const src = fs.readFileSync(path.join(path.dirname(appPath), "sanitize.js"), "utf8") + "\n" + fs.readFileSync(appPath, "utf8");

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

// --- rev / tombstone resolution (newest valid document wins) ---
const ctx2 = {};
vm.createContext(ctx2);
vm.runInContext(
  fs.readFileSync(path.join(path.dirname(appPath), "calendar-core.js"), "utf8") +
    extract("// [holidays-doc-sanitize:start]", "// [holidays-resolve:end]") +
    ";Object.assign(this,{sanitizeHolidaysDoc,resolveHolidaysDocs,holidaysDocRev});",
  ctx2
);
const { resolveHolidaysDocs } = ctx2;
const emgItem = (title, cities) => ({ title, reason: "", type: "remote", scope: "schools", source: "ایسنا", nationwide: false, isHoliday: false, cities });
const doc = (rev, emergency, cancelled = []) => ctx2.sanitizeHolidaysDoc({
  emergency, cancelled,
  _meta: { source: "SmartCal", rev, last_time_ir_check_ts: rev * 1000 },
});

test("newest rev wins wholesale; cancelled closure disappears from cache", () => {
  const cache = doc(3, { "1405-9-10": [emgItem("غیرحضوری مدارس تهران", ["تهران"])] });
  const newer = doc(4, {}, [{ date: "1405-9-10", title: "غیرحضوری مدارس تهران", cities: ["تهران"] }]);
  const out = plain(resolveHolidaysDocs([newer], cache, cache.emergency));
  assert.equal(out.emergency["1405-9-10"], undefined);
  assert.equal(out._meta.rev, 4);
  assert.equal(out.cancelled.length, 1);
});

test("older rev and legacy docs are rejected against a newer cache", () => {
  const cache = doc(5, { "1405-9-11": [emgItem("تعطیلی ادارات", ["سراسری"])] });
  const stale = doc(4, { "1405-9-10": [emgItem("غیرحضوری مدارس تهران", ["تهران"])] });
  assert.equal(resolveHolidaysDocs([stale], cache, null), null);
  const legacy = ctx2.sanitizeHolidaysDoc({ emergency: { "1405-9-10": [emgItem("x", ["تهران"])] } });
  assert.equal(resolveHolidaysDocs([legacy], cache, null), null);
});

test("stale mirror cannot resurrect a tombstoned entry; highest rev picked", () => {
  const fresh = doc(7, {}, [{ date: "1405-9-10", title: "غیرحضوری مدارس تهران", cities: ["تهران"] }]);
  const staleMirror = doc(6, { "1405-9-10": [emgItem("غیرحضوری مدارس تهران", ["تهران"])] });
  const out = plain(resolveHolidaysDocs([staleMirror, fresh], null, null));
  assert.equal(out.emergency["1405-9-10"], undefined);
  assert.equal(out._meta.rev, 7);
});

test("tombstone without title cancels the whole date; other cities survive", () => {
  const d = doc(2, {
    "1405-9-12": [emgItem("غیرحضوری مدارس تهران", ["تهران"]), emgItem("غیرحضوری مدارس قم", ["قم"])],
  }, [{ date: "1405-9-12", title: "", cities: ["تهران"] }]);
  const out = plain(resolveHolidaysDocs([d], null, null));
  assert.deepEqual(out.emergency["1405-9-12"].map(x => x.cities[0]), ["قم"]);
});

test("legacy union still works during rollout, honouring tombstones", () => {
  const a = ctx2.sanitizeHolidaysDoc({ emergency: { "1405-9-10": [emgItem("غیرحضوری مدارس تهران", ["تهران"])] } });
  const b = ctx2.sanitizeHolidaysDoc({
    emergency: { "1405-9-11": [emgItem("تعطیلی ادارات قم", ["قم"])] },
    cancelled: [{ date: "1405-9-10", title: "غیرحضوری مدارس تهران", cities: ["تهران"] }],
  });
  const out = plain(resolveHolidaysDocs([a, b], null, { "1405-9-10": [emgItem("غیرحضوری مدارس تهران", ["تهران"])] }));
  assert.equal(out.emergency["1405-9-10"], undefined);
  assert.equal(out.emergency["1405-9-11"].length, 1);
});

test("malformed rev/cancelled fields are sanitized away", () => {
  const out = plain(ctx2.sanitizeHolidaysDoc({
    emergency: {},
    cancelled: [{ date: "1405-13-40", title: "bad" }, { date: "1405-9-10", title: "ok", cities: ["تهران", 7] }, "junk"],
    _meta: { rev: -3, last_time_ir_check_ts: "x" },
  }));
  assert.equal(out._meta.rev, 0);
  assert.deepEqual(out.cancelled, [{ date: "1405-9-10", title: "ok", cities: ["تهران"] }]);
});

test("multi-day closure still expands under newest-wins", () => {
  const d = doc(2, { "1405-9-10": [{ ...emgItem("تعطیلی سه روزه ادارات", ["سراسری"]), reason: "سه روز" }] });
  const out = plain(resolveHolidaysDocs([d], null, null));
  const days = Object.keys(out.emergency).filter(k => out.emergency[k].length);
  assert.ok(days.length >= 2, `expected expansion, got ${days}`);
});
