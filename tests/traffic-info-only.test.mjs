// Odd-even traffic restriction is information-only: no calendar mark,
// no «غیرحضوری» label; banner/day box still announce it. Real emergency
// closures and school non-in-person marking must stay unchanged.
// Run from the repo root with: node --test tests/traffic-info-only.test.mjs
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

const elements = {};
const ctx = {
  console,
  window: {},
  cfg: { lang: "fa", countryCode: "IR", city: ",,تهران", province: "تهران" },
  remoteIrHol: { emergency: {} },
  BASE_EV: {},
  IR_OFFICIAL_YEAR_HOL: {},
  KURDISH_EV: {},
  customUserEv: {},
  CITY_TO_PROVINCE_APP: {},
  tod: { jy: 1405, jm: 10, jd: 7 },
  document: {
    getElementById: id => (elements[id] ||= { style: {}, className: "", innerHTML: "" }),
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  tr: (fa) => fa,
  fa: v => String(v),
  esc: s => String(s ?? ""),
  trCity: s => s,
  trEmergencyText: s => String(s || ""),
  trEvTitle: s => s,
  normFaCity: s => String(s || "").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/‌/g, " ").replace(/\s+/g, " ").trim(),
  normJalaliDateKey: k => {
    const p = String(k).split("-").map(Number);
    return p.length === 3 && p.every(Number.isFinite) ? `${p[0]}-${p[1]}-${p[2]}` : "";
  },
  j2d: (jy, jm, jd) => jd,
  d2j: d => ({ jy: 1405, jm: 10, jd: d }),
};
vm.createContext(ctx);
vm.runInContext(
  extract("function getEmergencyHolidaysForDay", "function trEmgExtra") +
  extract("function classifyEmergencyItem", "function renderTopEmergencyBannerApp") +
  extract("function renderTopEmergencyBannerApp", "let customUserEv") +
  extract("function hasLeadingEmoji", "function getEv(y,m,d){") +
  extract("function getEv(y,m,d){", "async function updateHolidaysOnline") +
  ";Object.assign(this,{classifyEmergencyItem,getEv,getEmergencyHolidaysForDay,renderTopEmergencyBannerApp,renderEmergencyHolidayBox});",
  ctx
);
const { classifyEmergencyItem, getEv, renderTopEmergencyBannerApp, renderEmergencyHolidayBox } = ctx;
const plain = v => JSON.parse(JSON.stringify(v));

const trafficItem = {
  title: "اجرای طرح زوج و فرد از درب منازل در تهران", reason: "آلودگی هوا",
  type: "traffic", scope: "traffic", nationwide: false, isHoliday: false,
  cities: ["تهران"], source: "کارگروه اضطرار آلودگی هوای استان تهران",
};
const closureItem = {
  title: "تعطیلی ادارات و مراکز دولتی استان تهران", reason: "برودت هوا",
  type: "holiday", scope: "offices", nationwide: false, isHoliday: true,
  cities: ["تهران"], source: "ایرنا",
};
const remoteItem = {
  title: "غیرحضوری شدن مدارس استان تهران", reason: "آلودگی هوا",
  type: "remote", scope: "schools", nationwide: false, isHoliday: false,
  cities: ["تهران"], source: "ایسنا",
};

test("classify: odd-even is traffic in every spelling, even with legacy wrong type/scope", () => {
  for (const item of [
    trafficItem,
    { ...trafficItem, type: "remote", scope: "schools" },              // legacy cache, wrong type/scope
    { ...trafficItem, title: "اجرای طرح زوج‌وفرد از درب منازل در تهران", type: "remote", scope: "schools" },
    { ...trafficItem, title: "زوج یا فرد در تهران", type: "remote", scope: "all" },
    { ...trafficItem, title: "محدودیت ترافیکی در تهران", type: "remote", scope: "all" },
  ]) {
    const meta = classifyEmergencyItem(item);
    assert.equal(meta.kind, "traffic", item.title);
    assert.equal(meta.isHoliday, false);
    assert.equal(meta.icon, "🚗");
    assert.equal(meta.badge, "محدودیت ترافیکی زوج و فرد");
    assert.ok(!meta.badge.includes("غیرحضوری"));
  }
});

test("classify: real closure and school non-in-person unchanged; combined title stays closure", () => {
  assert.equal(classifyEmergencyItem(closureItem).kind, "holiday");
  assert.equal(classifyEmergencyItem(closureItem).isHoliday, true);
  assert.equal(classifyEmergencyItem(remoteItem).kind, "remote");
  assert.equal(classifyEmergencyItem(remoteItem).badge, "مدارس / غیرحضوری");
  const combined = classifyEmergencyItem({
    ...closureItem, title: "تعطیلی مدارس تهران و اجرای طرح زوج و فرد",
  });
  assert.notEqual(combined.kind, "traffic");
  assert.equal(combined.isHoliday, true);
});

test("getEv: traffic gets no calendar mark; closure=1 and remote=2 unchanged", () => {
  ctx.remoteIrHol = { emergency: { "1405-10-7": [trafficItem] } };
  assert.deepEqual(plain(getEv(1405, 10, 7)), []);

  ctx.remoteIrHol = { emergency: { "1405-10-7": [trafficItem, closureItem, remoteItem] } };
  const evs = plain(getEv(1405, 10, 7));
  assert.ok(!evs.some(e => e[0].includes("زوج")), "no traffic entry in calendar events");
  assert.ok(evs.some(e => e[1] === 1 && e[0].includes("تعطیلی ادارات")), "closure mark kept");
  assert.ok(evs.some(e => e[1] === 2 && e[0].includes("غیرحضوری شدن مدارس")), "remote mark kept");
});

test("banner and day box announce traffic as information only, never غیرحضوری", () => {
  ctx.remoteIrHol = { emergency: { "1405-10-7": [trafficItem] } };
  renderTopEmergencyBannerApp();
  const banner = elements.topEmergencyBanner.innerHTML;
  assert.ok(banner.includes("🚗"), "traffic icon in banner");
  assert.ok(banner.includes("محدودیت ترافیکی زوج و فرد"), "traffic badge in banner");
  assert.ok(!banner.includes("غیرحضوری"), "no non-in-person label in banner");

  renderEmergencyHolidayBox(1405, 10, 7);
  const box = elements.emergencyHolBox.innerHTML;
  assert.ok(box.includes("محدودیت ترافیکی زوج و فرد"), "traffic badge in day box");
  assert.ok(box.includes("علت محدودیت:"), "traffic cause label in day box");
  assert.ok(!box.includes("غیرحضوری"), "no non-in-person label in day box");
});

test("banner companion tag: closure + traffic shows محدودیت ترافیکی, closure + remote shows غیرحضوری", () => {
  ctx.remoteIrHol = { emergency: { "1405-10-7": [closureItem, trafficItem] } };
  renderTopEmergencyBannerApp();
  let banner = elements.topEmergencyBanner.innerHTML;
  assert.ok(banner.includes("+ محدودیت ترافیکی"), "traffic companion tag");
  assert.ok(!banner.includes("+ غیرحضوری"), "traffic is not tagged non-in-person");

  ctx.remoteIrHol = { emergency: { "1405-10-7": [closureItem, remoteItem] } };
  renderTopEmergencyBannerApp();
  banner = elements.topEmergencyBanner.innerHTML;
  assert.ok(banner.includes("+ غیرحضوری"), "real remote companion tag kept");
});
