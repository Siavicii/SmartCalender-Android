// Dedicated proxy worker tests (mocked upstream fetch).
// Run from the repo root with: node --test tests/proxy-worker.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/smartcal-proxy.js";

const realFetch = globalThis.fetch;
function mockUpstream(body = "x".repeat(200), status = 200) {
  globalThis.fetch = async () => new Response(body, { status, headers: { "Content-Type": "application/json" } });
}
test.after(() => { globalThis.fetch = realFetch; });

test("allowlisted https host is proxied with CORS headers", async () => {
  mockUpstream();
  const res = await worker.fetch(new Request("https://proxy.example/?url=" + encodeURIComponent("https://call5.tgju.org/ajax.json")));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "*");
});

test("non-allowlisted, http and internal targets are refused", async () => {
  mockUpstream();
  for (const target of ["https://evil.example.com/", "http://call5.tgju.org/ajax.json", "https://169.254.169.254/", "https://call5.tgju.org.evil.com/"]) {
    const res = await worker.fetch(new Request("https://proxy.example/?url=" + encodeURIComponent(target)));
    assert.equal(res.status, 403, target);
  }
});

test("only GET is accepted", async () => {
  const res = await worker.fetch(new Request("https://proxy.example/?url=https://call5.tgju.org/ajax.json", { method: "POST" }));
  assert.equal(res.status, 405);
});
