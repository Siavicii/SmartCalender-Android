// Backup import/export sanitization tests.
// Run from the repo root with: node --test tests/backup-sanitize.test.mjs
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
    extract("const BACKUP_SECRET_KEYS", "// [backup-sanitize:end]") +
    ";Object.assign(this,{stripBackupSecrets,sanitizeBackupNotes,sanitizeBackup,sanitizeFullJsonBackup});",
  ctx
);
const { stripBackupSecrets, sanitizeBackup, sanitizeFullJsonBackup } = ctx;
const plain = v => JSON.parse(JSON.stringify(v));

test("export strips API keys and prototype-pollution keys", () => {
  const out = plain(stripBackupSecrets({
    theme: "auto", waqiToken: "x", iqairKey: "y",
    nested: { apiKey: "z", keep: 1 }, ["__proto__"]: { polluted: true },
  }));
  assert.deepEqual(out, { theme: "auto", nested: { keep: 1 } });
  assert.equal({}.polluted, undefined);
});

test("crafted note fields cannot inject markup or handlers", () => {
  const out = plain(sanitizeBackup({
    notes: {
      "1405-10-4": [{
        t: "hello", tm: "25:99", cat: "کاری", prio: "high",
        col: "red;}</style><script>alert(1)</script>",
        clDone: [0, "x", -1], pin: true, alarmId: "a1",
      }],
      "1405-13-40": [{ t: "bad date key" }],
      "';alert(1);//": [{ t: "bad key" }],
    },
  }));
  assert.deepEqual(Object.keys(out.notes), ["1405-10-4"]);
  const n = out.notes["1405-10-4"][0];
  assert.equal(n.col, "");
  assert.equal(n.tm, "");
  assert.deepEqual(n.clDone, [0]);
  assert.equal(n.t, "hello");
});

test("legitimate backup survives sanitization", () => {
  const out = plain(sanitizeBackup({
    cfg: { theme: "dark", lang: "fa", weekends: [6], waqiToken: "secret" },
    notes: { "1405-1-1": [{ t: "نوروز", tm: "09:00", cat: "شخصی", prio: "normal", col: "rgba(59,130,246,0.14)", clDone: [], pin: false, done: false, fired: false }] },
    birthCfg: { y: 1370, m: 5, d: 10, name: "سیاوش" },
  }));
  assert.equal(out.cfg.theme, "dark");
  assert.equal(out.cfg.waqiToken, undefined);
  assert.equal(out.notes["1405-1-1"][0].col, "rgba(59,130,246,0.14)");
  assert.deepEqual(out.birthCfg, { y: 1370, m: 5, d: 10, name: "سیاوش" });
});

test("invalid backups are rejected", () => {
  assert.equal(sanitizeBackup(null), null);
  assert.equal(sanitizeBackup("text"), null);
  assert.equal(sanitizeBackup({}), null);
  assert.equal(sanitizeBackup({ birthCfg: { y: 1404, m: 12, d: 30 } }), null);
});

test("full JSON backup: crafted file cannot smuggle secrets, markup or unknown keys", () => {
  const out = plain(sanitizeFullJsonBackup({
    cal_cfg_v4: { theme: "dark", waqiToken: "x", iqairKey: "y", city: "35,51,<script>alert(1)</script>".padEnd(300, "a") },
    cal_notes_v4: { "1405-10-4": [{ t: "hi", col: "red;}</style><script>alert(1)</script>", tm: "99:99" }], "bad-key": [{ t: "x" }] },
    cal_birth_v1: { y: 1404, m: 12, d: 30, name: "bad" },
    cal_cities_v9: [
      { n: '"><img src=x onerror=alert(1)>', lat: 35.7, lon: 51.4, p: "تهران" },
      { n: "nowhere", lat: 999, lon: 0 },
      { n: "مشهد", lat: "36.3", lon: "59.6" },
    ],
    cal_user_ev_v11: { "1405-1-1": [["جشن", 1, "25:00", 0], ["ok", 0, "09:30", 1]], "1405-13-1": [["bad"]] },
    cal_status_notif_v1: "yes;evil",
    smartcal_ai_notes_cfg_v1: { endpoint: "javascript:alert(1)", apiKey: "GEMINI-SECRET" },
    smartcal_portfolio_v74: [{ sym: "gold", token: "t", nested: { apiKey: "k", qty: 2 } }],
    smartcal_mkt_prefs_v72: { base: "toman", secret: "s" },
    totally_unknown_key: { evil: true },
    ["__proto__"]: { polluted: true },
  }));
  assert.equal(out.cal_cfg_v4.waqiToken, undefined);
  assert.equal(out.cal_cfg_v4.iqairKey, undefined);
  assert.equal(out.cal_cfg_v4.city, undefined);
  assert.equal(out.cal_notes_v4["1405-10-4"][0].col, "");
  assert.equal(out.cal_notes_v4["bad-key"], undefined);
  assert.equal(out.cal_birth_v1, undefined);
  assert.equal(out.cal_cities_v9.length, 2);
  assert.ok(!/[<>"']/.test(out.cal_cities_v9[0].n));
  assert.deepEqual(out.cal_user_ev_v11["1405-1-1"], [["جشن", true, "", false], ["ok", false, "09:30", true]]);
  assert.equal(out.cal_status_notif_v1, undefined);
  assert.deepEqual(out.smartcal_ai_notes_cfg_v1, {});
  assert.deepEqual(out.smartcal_portfolio_v74, [{ sym: "gold", nested: { qty: 2 } }]);
  assert.deepEqual(out.smartcal_mkt_prefs_v72, { base: "toman" });
  assert.equal(out.totally_unknown_key, undefined);
  assert.equal({}.polluted, undefined);
});

test("full JSON backup: legitimate file (incl. string-encoded values) survives", () => {
  const out = plain(sanitizeFullJsonBackup({
    cal_cfg_v4: JSON.stringify({ theme: "glass", lang: "ku", city: "35.6892,51.3890,تهران" }),
    cal_notes_v4: { "1405-1-1": [{ t: "نوروز", tm: "09:00" }] },
    cal_birth_v1: { y: 1370, m: 5, d: 10, name: "سیاوش" },
    cal_cities_v9: [{ n: "سنندج", lat: 35.31, lon: 46.99, p: "کردستان" }],
    cal_status_notif_v1: "false",
    smartcal_ai_notes_cfg_v1: { endpoint: "https://example.workers.dev/ai", apiKey: "dropped" },
    smartcal_price_alerts_v74: [{ sym: "usd", target: 90000 }],
  }));
  assert.equal(out.cal_cfg_v4.theme, "glass");
  assert.equal(out.cal_notes_v4["1405-1-1"][0].t, "نوروز");
  assert.deepEqual(out.cal_birth_v1, { y: 1370, m: 5, d: 10, name: "سیاوش" });
  assert.equal(out.cal_cities_v9[0].n, "سنندج");
  assert.equal(out.cal_status_notif_v1, "false");
  assert.deepEqual(out.smartcal_ai_notes_cfg_v1, { endpoint: "https://example.workers.dev/ai" });
  assert.equal(out.smartcal_price_alerts_v74[0].target, 90000);
  assert.equal(sanitizeFullJsonBackup(null), null);
  assert.equal(sanitizeFullJsonBackup({ unknown: 1 }), null);
  assert.equal(sanitizeFullJsonBackup({ cal_cfg_v4: "{not json" }), null);
});
