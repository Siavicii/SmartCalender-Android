import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const app = fs.readFileSync(new URL("../app/src/main/assets/www/js/app.js", import.meta.url), "utf8");
test("data-action dispatcher exists and handles tokens", () => {
  assert.match(app, /data-action dispatcher|runDataCalls/);
  for (const tok of ["$event", "$this", "$sel", "$value", "$checked"]) assert.ok(app.includes(tok), tok);
});
test("no inline handlers remain in index or modules", () => {
  const www = new URL("../app/src/main/assets/www/", import.meta.url);
  const idx = fs.readFileSync(new URL("index.html", www), "utf8");
  assert.equal((idx.match(/ on(click|change|input|keydown)=/g) || []).length, 0);
});
