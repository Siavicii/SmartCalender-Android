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
    ";Object.assign(this,{stripBackupSecrets,sanitizeBackupNotes,sanitizeBackup});",
  ctx
);
const { stripBackupSecrets, sanitizeBackup } = ctx;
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
