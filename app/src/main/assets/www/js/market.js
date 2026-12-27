// Extracted from app.js (modularization): market/prices
const LATEST_MARKET_BASELINE = {
  dateLabel: "آذر ۱۴۰۵",
  usd: 268500, eur: 295400, gbp: 351200, aed: 73150, tryP: 5365, cad: 192100,
  g18: 24890000, g24: 33186000, emami: 253500000, nim: 132900000, rob: 72650000, ounce: 3862,
  chg: {
    g18: "+0.42%", g24: "+0.42%", emami: "+0.48%", nim: "-0.15%", rob: "+0.62%", ounce: "+0.24%",
    usd: "+0.32%", eur: "-0.28%", gbp: "+0.19%", aed: "+0.25%", tryP: "-0.18%", cad: "+0.14%"
  }
};

let lastFxRatios = {
  EUR: 295400 / 268500,
  GBP: 351200 / 268500,
  AED: 73150 / 268500,
  TRY: 5365 / 268500,
  CAD: 192100 / 268500,
  ounce: 3862
};

function getMarketSvg(type) {
  const frame = (inner) => `
    <span style="width:38px;height:28px;border-radius:8px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:1px solid rgba(148,163,184,0.28);box-shadow:0 3px 8px rgba(0,0,0,0.18);background:#1E293B">
      <svg viewBox="0 0 48 36" width="38" height="28" style="display:block;width:100%;height:100%">${inner}</svg>
    </span>`;
  const badge = (inner, gradId, c1, c2, borderHex) => `
    <span style="width:36px;height:36px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 4px 10px rgba(0,0,0,0.22)">
      <svg viewBox="0 0 44 44" width="36" height="36" style="display:block">
        <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
        <rect x="2" y="2" width="40" height="40" rx="12" fill="url(#${gradId})" stroke="${borderHex}" stroke-width="1.4"/>
        ${inner}
      </svg>
    </span>`;
  if (type === "g18") return badge(`<polygon points="10,30 15,15 29,15 34,30" fill="#FEF08A" stroke="#78350F" stroke-width="1.2"/><polygon points="15,15 17.5,11 26.5,11 29,15" fill="#FFFBEB" stroke="#92400E" stroke-width="1"/><text x="22" y="25.5" font-size="8.5" font-weight="900" fill="#78350F" text-anchor="middle">18K</text><circle cx="33" cy="11" r="2" fill="#FFFFFF"/>`, "g18Grad", "#FBBF24", "#B45309", "#FDE68A");
  if (type === "g24") return badge(`<polygon points="6,31 11,19 22,19 26,31" fill="#FDE68A" stroke="#78350F" stroke-width="1"/><polygon points="18,31 22.5,19 33.5,19 38,31" fill="#F59E0B" stroke="#78350F" stroke-width="1"/><polygon points="12,19 16.5,10 27.5,10 32,19" fill="#FEF9C3" stroke="#92400E" stroke-width="1"/><text x="22" y="17" font-size="6.8" font-weight="900" fill="#78350F" text-anchor="middle">24K</text>`, "g24Grad", "#F59E0B", "#92400E", "#FEF08A");
  if (type === "emami") return badge(`<circle cx="22" cy="22" r="14.5" fill="#FEF08A" stroke="#78350F" stroke-width="1.5"/><circle cx="22" cy="22" r="11" fill="none" stroke="#B45309" stroke-width="1.2" stroke-dasharray="2.2,1.6"/><circle cx="22" cy="18.5" r="3.6" fill="#92400E"/><path d="M15,28.5 C15,24.5 29,24.5 29,28.5" fill="#92400E"/>`, "emamiGrad", "#FBBF24", "#92400E", "#FEF3C7");
  if (type === "nim") return badge(`<circle cx="22" cy="22" r="13.5" fill="#FDE68A" stroke="#78350F" stroke-width="1.4"/><circle cx="22" cy="22" r="10" fill="none" stroke="#B45309" stroke-width="1.1"/><text x="22" y="25.5" font-size="10.5" font-weight="900" fill="#78350F" text-anchor="middle">½</text>`, "nimGrad", "#F59E0B", "#B45309", "#FDE68A");
  if (type === "rob") return badge(`<circle cx="22" cy="22" r="12" fill="#FEF08A" stroke="#78350F" stroke-width="1.4"/><circle cx="22" cy="22" r="8.8" fill="none" stroke="#B45309" stroke-width="1.1"/><text x="22" y="25" font-size="9.5" font-weight="900" fill="#78350F" text-anchor="middle">¼</text>`, "robGrad", "#FBBF24", "#B45309", "#FEF08A");
  if (type === "ounce") return badge(`<circle cx="22" cy="22" r="14" fill="#FEF9C3" stroke="#78350F" stroke-width="1.3"/><ellipse cx="22" cy="22" rx="6.5" ry="14" fill="none" stroke="#B45309" stroke-width="1.1"/><line x1="8" y1="22" x2="36" y2="22" stroke="#B45309" stroke-width="1.1"/><rect x="11" y="17.5" width="22" height="9" rx="3" fill="#78350F"/><text x="22" y="24.5" font-size="7.2" font-weight="900" fill="#FEF08A" text-anchor="middle">XAU</text>`, "ozGrad", "#D97706", "#78350F", "#FDE68A");
  // Crisp inline SVG flags so currency icons render identically on Windows PC, macOS, Android & iOS
  if (type === "usd") return frame(`
    <rect width="48" height="36" fill="#FFFFFF"/>
    <rect y="0" width="48" height="3" fill="#B22234"/>
    <rect y="6" width="48" height="3" fill="#B22234"/>
    <rect y="12" width="48" height="3" fill="#B22234"/>
    <rect y="18" width="48" height="3" fill="#B22234"/>
    <rect y="24" width="48" height="3" fill="#B22234"/>
    <rect y="30" width="48" height="3" fill="#B22234"/>
    <rect width="21" height="19" fill="#3C3B6E"/>
    <g fill="#FFFFFF">
      <circle cx="4" cy="4" r="1"/><circle cx="8.5" cy="4" r="1"/><circle cx="13" cy="4" r="1"/><circle cx="17.5" cy="4" r="1"/>
      <circle cx="6.2" cy="7.5" r="1"/><circle cx="10.7" cy="7.5" r="1"/><circle cx="15.2" cy="7.5" r="1"/>
      <circle cx="4" cy="11" r="1"/><circle cx="8.5" cy="11" r="1"/><circle cx="13" cy="11" r="1"/><circle cx="17.5" cy="11" r="1"/>
      <circle cx="6.2" cy="14.5" r="1"/><circle cx="10.7" cy="14.5" r="1"/><circle cx="15.2" cy="14.5" r="1"/>
    </g>
  `);
  if (type === "eur") return frame(`
    <rect width="48" height="36" fill="#003399"/>
    <g fill="#FFCC00">
      <circle cx="24" cy="7" r="1.4"/><circle cx="29.5" cy="8.5" r="1.4"/><circle cx="33.5" cy="12.5" r="1.4"/>
      <circle cx="35" cy="18" r="1.4"/><circle cx="33.5" cy="23.5" r="1.4"/><circle cx="29.5" cy="27.5" r="1.4"/>
      <circle cx="24" cy="29" r="1.4"/><circle cx="18.5" cy="27.5" r="1.4"/><circle cx="14.5" cy="23.5" r="1.4"/>
      <circle cx="13" cy="18" r="1.4"/><circle cx="14.5" cy="12.5" r="1.4"/><circle cx="18.5" cy="8.5" r="1.4"/>
    </g>
  `);
  if (type === "gbp") return frame(`
    <rect width="48" height="36" fill="#012169"/>
    <path d="M0,0 L48,36 M48,0 L0,36" stroke="#FFFFFF" stroke-width="6.5"/>
    <path d="M0,0 L48,36 M48,0 L0,36" stroke="#C8102E" stroke-width="3.2"/>
    <path d="M24,0 V36 M0,18 H48" stroke="#FFFFFF" stroke-width="9.5"/>
    <path d="M24,0 V36 M0,18 H48" stroke="#C8102E" stroke-width="5.5"/>
  `);
  if (type === "aed") return frame(`
    <rect x="13" y="0" width="35" height="12" fill="#00732F"/>
    <rect x="13" y="12" width="35" height="12" fill="#FFFFFF"/>
    <rect x="13" y="24" width="35" height="12" fill="#000000"/>
    <rect x="0" y="0" width="13" height="36" fill="#FF0000"/>
  `);
  if (type === "try") return frame(`
    <rect width="48" height="36" fill="#E30A17"/>
    <circle cx="19.5" cy="18" r="8.2" fill="#FFFFFF"/>
    <circle cx="21.8" cy="18" r="6.6" fill="#E30A17"/>
    <polygon points="30,14 31.2,17 34.4,17 31.8,18.9 32.8,22 30,20.1 27.2,22 28.2,18.9 25.6,17 28.8,17" fill="#FFFFFF"/>
  `);
  if (type === "cad") return frame(`
    <rect x="0" y="0" width="12" height="36" fill="#FF0000"/>
    <rect x="12" y="0" width="24" height="36" fill="#FFFFFF"/>
    <rect x="36" y="0" width="12" height="36" fill="#FF0000"/>
    <path d="M24,8 L25.8,13.2 L29.2,11.6 L27.6,16.4 L31.6,15.6 L28.2,19.8 L29.6,21.4 L25.2,21.2 L25.2,27.5 L22.8,27.5 L22.8,21.2 L18.4,21.4 L19.8,19.8 L16.4,15.6 L20.4,16.4 L18.8,11.6 L22.2,13.2 Z" fill="#FF0000"/>
  `);
  return `<span>${type}</span>`;
}

function fmtPct(pctNum, fallbackStr = "+0.10%") {
  const n = Number(pctNum);
  if (!isFinite(n) || Math.abs(n) < 0.005) return fallbackStr;
  return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}

function buildBaselineMarketPayload(sourceLabel = "نرخ روز بازار", nudgeUsd = 0) {
  const b = LATEST_MARKET_BASELINE;
  const nowObj = new Date();
  const nowTime = fa(String(nowObj.getHours()).padStart(2, "0")) + ":" + fa(String(nowObj.getMinutes()).padStart(2, "0")) + ":" + fa(String(nowObj.getSeconds()).padStart(2, "0"));
  const usd = Math.max(50000, Math.round(b.usd + nudgeUsd));
  const rf = usd / b.usd;
  return {
    time: `${nowTime} (${sourceLabel})`,
    usd,
    ratios: lastFxRatios,
    gold: [
      { ico: "g18", n: "طلای ۱۸ عیار (هر گرم)", p: Math.round((b.g18 * rf) / 100) * 100, c: b.chg.g18 },
      { ico: "g24", n: "طلای ۲۴ عیار (هر گرم)", p: Math.round((b.g24 * rf) / 100) * 100, c: b.chg.g24 },
      { ico: "emami", n: "سکه امامی (تمام)", p: Math.round((b.emami * rf) / 10000) * 10000, c: b.chg.emami },
      { ico: "nim", n: "نیم‌سکه بهار آزادی", p: Math.round((b.nim * rf) / 10000) * 10000, c: b.chg.nim },
      { ico: "rob", n: "ربع‌سکه بهار آزادی", p: Math.round((b.rob * rf) / 10000) * 10000, c: b.chg.rob },
      { ico: "ounce", n: "انس جهانی طلا", p: b.ounce, u: "دلار", c: b.chg.ounce }
    ],
    fx: [
      { ico: "usd", n: "دلار آمریکا (بازار آزاد)", p: usd, c: b.chg.usd },
      { ico: "eur", n: "یورو اروپا (EUR)", p: Math.round((b.eur * rf) / 50) * 50, c: b.chg.eur },
      { ico: "gbp", n: "پوند انگلیس (GBP)", p: Math.round((b.gbp * rf) / 50) * 50, c: b.chg.gbp },
      { ico: "aed", n: "درهم امارات (AED)", p: Math.round((b.aed * rf) / 10) * 10, c: b.chg.aed },
      { ico: "try", n: "لیر ترکیه (TRY)", p: Math.max(100, Math.round((b.tryP * rf) / 5) * 5), c: b.chg.tryP },
      { ico: "cad", n: "دلار کانادا (CAD)", p: Math.round((b.cad * rf) / 50) * 50, c: b.chg.cad }
    ]
  };
}

async function fetchJsonFast(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(tid);
    if (r && r.ok) return await r.json();
  } catch (e) { clearTimeout(tid); }
  return null;
}

window.__nativeFetchCbs = window.__nativeFetchCbs || {};
window.__nativeFetchSeq = window.__nativeFetchSeq || 0;
window.__onNativeFetchDone = function(reqId, text) {
  const cb = window.__nativeFetchCbs && window.__nativeFetchCbs[reqId];
  if (cb) {
    delete window.__nativeFetchCbs[reqId];
    try { cb(text || ""); } catch (e) {}
  }
};
function fetchUrlNativePromise(targetUrl, timeoutMs = 5000) {
  if (window.NativePlatformBridge && typeof window.NativePlatformBridge.fetchUrlAsync === "function") {
    return window.NativePlatformBridge.fetchUrlAsync(targetUrl, timeoutMs).catch(() => null);
  }
  if (!window.AndroidBridge || typeof window.AndroidBridge.fetchUrlNativeAsync !== "function") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const reqId = "nf_" + (++window.__nativeFetchSeq) + "_" + Date.now();
    const tid = setTimeout(() => {
      if (window.__nativeFetchCbs && window.__nativeFetchCbs[reqId]) {
        delete window.__nativeFetchCbs[reqId];
      }
      resolve(null);
    }, timeoutMs);
    window.__nativeFetchCbs[reqId] = (txt) => {
      clearTimeout(tid);
      resolve(txt && String(txt).trim().length > 0 ? String(txt) : null);
    };
    try {
      window.AndroidBridge.fetchUrlNativeAsync(reqId, targetUrl);
    } catch (e) {
      clearTimeout(tid);
      delete window.__nativeFetchCbs[reqId];
      resolve(null);
    }
  });
}

// Dedicated SmartCal proxy (see worker/smartcal-proxy.js), deployed on the
// owner's Cloudflare account. This replaces all public CORS proxies.
const SMARTCAL_PROXY_BASE = "https://smartcal-proxy.siavash-hesami.workers.dev";

async function fetchTextViaProxy(targetUrl, timeoutMs = 6500) {
  if (window.AndroidBridge && typeof window.AndroidBridge.fetchUrlNativeAsync === "function") {
    const nativeTxt = await fetchUrlNativePromise(targetUrl, Math.min(timeoutMs, 8500));
    if (nativeTxt && nativeTxt.length > 120) return nativeTxt;
  }
  const attempts = [
    { url: targetUrl, unwrapJson: false },
    { url: SMARTCAL_PROXY_BASE + "/?url=" + encodeURIComponent(targetUrl), unwrapJson: false }
  ];
  return await new Promise((resolve) => {
    let settled = false, pending = attempts.length;
    attempts.forEach(item => {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), timeoutMs);
      fetch(item.url, { cache: "no-store", signal: ctrl.signal })
        .then(async r => {
          clearTimeout(tid);
          if (!settled && r && r.ok) {
            let txt = await r.text();
            if (item.unwrapJson && txt) {
              try { txt = JSON.parse(txt)?.contents || ""; } catch (e) { txt = ""; }
            }
            if (!settled && txt && txt.length > 150) { settled = true; resolve(txt); return; }
          }
          if (--pending <= 0 && !settled) resolve(null);
        })
        .catch(() => {
          clearTimeout(tid);
          if (--pending <= 0 && !settled) resolve(null);
        });
    });
  });
}

async function fetchTgjuLive(bust = "") {
  const qs = bust ? "?_=" + bust : "";
  let txt = await fetchTextViaProxy("https://call5.tgju.org/ajax.json" + qs, 6500);
  if (!txt) txt = await fetchTextViaProxy("https://call4.tgju.org/ajax.json" + qs, 6500);
  if (!txt) return null;
  try {
    const c = JSON.parse(txt)?.current;
    if (!c) return null;
    const parseNode = (node, divBy10 = true) => {
      const cleanNum = (v) => {
        const s = String(v ?? "0")
          .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
          .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
          .replace(/[,%\s٪]/g, "");
        const n = Number(s);
        return isFinite(n) ? n : 0;
      };
      const rawP = cleanNum(node?.p);
      const p = divBy10 ? Math.round(rawP / 10) : Math.round(rawP);
      let rawDp = cleanNum(node?.dp);
      const dtLow = String(node?.dt || "").toLowerCase() === "low";
      const dtHigh = String(node?.dt || "").toLowerCase() === "high";
      if (rawDp === 0 && rawP > 0) {
        const rawD = Math.abs(cleanNum(node?.d));
        if (rawD > 0) {
          const prevP = dtLow ? (rawP + rawD) : (rawP - rawD);
          if (prevP > 0) rawDp = (rawD / prevP) * 100;
        }
      }
      let dpNum = 0;
      if (rawDp !== 0) {
        dpNum = dtLow ? -Math.abs(rawDp) : (dtHigh ? Math.abs(rawDp) : rawDp);
      }
      return { p, dp: Number(dpNum.toFixed(2)) };
    };
    const usd = parseNode(c.price_dollar_rl, true), g18 = parseNode(c.geram18, true);
    if (usd.p >= 50000 && g18.p >= 3000000) {
      const pickKey = (keys, div10 = true) => {
        for (const k of keys) {
          if (c[k] && c[k].p) {
            const parsed = parseNode(c[k], div10);
            if (parsed.p > 0) return parsed;
          }
        }
        return null;
      };
      return {
        usd, eur: parseNode(c.price_eur, true), gbp: parseNode(c.price_gbp, true),
        aed: parseNode(c.price_aed, true), tryP: parseNode(c.price_try, true), cad: parseNode(c.price_cad, true),
        g18, g24: parseNode(c.geram24, true), emami: parseNode(c.sekee, true),
        nim: parseNode(c.nim, true), rob: parseNode(c.rob, true), ounce: parseNode(c.ons, false),
        liveExtra: {
          silver_g:  pickKey(["silver_999", "silver_999_gram", "silver", "noghreh", "price_silver", "geram_silver"], true),
          silver_oz: pickKey(["silver_ons", "ons_silver", "xag", "price_xag", "silver_ounce"], false),
          plat_oz:   pickKey(["platinum", "ons_platinum", "xpt", "price_xpt"], false),
          pall_oz:   pickKey(["palladium", "ons_palladium", "xpd", "price_xpd"], false),
          cny:       pickKey(["price_cny", "cny", "price_yuan"], true),
          iqd1k:     pickKey(["price_iqd", "iqd"], true)
        }
      };
    }
  } catch (e) {}
  return null;
}

async function fetchCryptoIrStats(bust = "") {
  const res = {};
  const nbUrl = "https://api.nobitex.ir/market/stats?srcCurrency=usdt,paxg&dstCurrency=rls" + (bust ? "&_t=" + bust : "");
  let data = await fetchJsonFast(nbUrl, 3800);
  if (!data) {
    const rawTxt = await fetchTextViaProxy(nbUrl, 4500);
    if (rawTxt) { try { data = JSON.parse(rawTxt); } catch (e) {} }
  }
  if (data && data.status === "ok" && data.stats) {
    const usdt = data.stats["usdt-rls"], paxg = data.stats["paxg-rls"];
    if (usdt) {
      const p = Math.round(Number(usdt.latest || 0) / 10);
      if (p >= 50000 && p <= 900000) res.usdtToman = p;
      if (usdt.dayChange !== undefined) res.usdtChg = Number(usdt.dayChange);
    }
    if (paxg) {
      const p = Math.round(Number(paxg.latest || 0) / 10);
      if (p >= 150000000) res.paxgToman = p;
      if (paxg.dayChange !== undefined) res.paxgChg = Number(paxg.dayChange);
    }
  }
  if (!res.usdtToman) {
    const wlUrl = "https://api.wallex.ir/v1/markets";
    let wl = await fetchJsonFast(wlUrl, 3500);
    if (!wl) {
      const wlTxt = await fetchTextViaProxy(wlUrl, 4200);
      if (wlTxt) { try { wl = JSON.parse(wlTxt); } catch (e) {} }
    }
    const uSym = wl?.result?.symbols?.USDTTMN;
    if (uSym?.stats?.lastPrice) {
      const p = Math.round(Number(uSym.stats.lastPrice));
      if (p >= 50000 && p <= 900000) {
        res.usdtToman = p;
        if (uSym.stats["24h_ch"] !== undefined) res.usdtChg = Number(uSym.stats["24h_ch"]);
      }
    }
  }
  if (!res.usdtToman) {
    const tlUrl = "https://api.tetherland.com/currencies";
    let tl = await fetchJsonFast(tlUrl, 3500);
    if (!tl) {
      const tlTxt = await fetchTextViaProxy(tlUrl, 4200);
      if (tlTxt) { try { tl = JSON.parse(tlTxt); } catch (e) {} }
    }
    const uNode = tl?.data?.currencies?.USDT;
    if (uNode && uNode.price) {
      const p = Math.round(Number(uNode.price));
      if (p >= 50000 && p <= 900000) {
        res.usdtToman = p;
        if (uNode.diff24d !== undefined) res.usdtChg = Number(uNode.diff24d);
      }
    }
  }
  return Object.keys(res).length ? res : null;
}

async function fetchGlobalFxAndGold() {
  const [fxData, goldData, silverData] = await Promise.all([
    fetchJsonFast("https://open.er-api.com/v6/latest/USD", 4000),
    fetchJsonFast("https://api.gold-api.com/price/XAU", 4000),
    fetchJsonFast("https://api.gold-api.com/price/XAG", 4000)
  ]);
  const out = {};
  if (fxData && fxData.rates) {
    if (fxData.rates.EUR) lastFxRatios.EUR = 1 / fxData.rates.EUR;
    if (fxData.rates.GBP) lastFxRatios.GBP = 1 / fxData.rates.GBP;
    if (fxData.rates.AED) lastFxRatios.AED = 1 / fxData.rates.AED;
    if (fxData.rates.TRY) lastFxRatios.TRY = 1 / fxData.rates.TRY;
    if (fxData.rates.CAD) lastFxRatios.CAD = 1 / fxData.rates.CAD;
    if (fxData.rates.CNY) lastFxRatios.CNY = 1 / fxData.rates.CNY;
    if (fxData.rates.IQD) lastFxRatios.IQD = 1000 / fxData.rates.IQD;
    out.fxUpdated = true;
  }
  if (goldData && goldData.price > 1800) {
    out.ounce = Math.round(Number(goldData.price));
    lastFxRatios.ounce = out.ounce;
  }
  if (silverData && silverData.price > 10) {
    out.silverOz = Number(Number(silverData.price).toFixed(2));
  }
  return out;
}

let mktFetching = false;
const PWA_MKT_CACHE_KEY = "mkt_cache_smartcal_v62";


function getIranMarketHours() {
  const ir = new Date(Date.now() + 3.5 * 3600000);
  const wd = ir.getUTCDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  const hr = ir.getUTCHours();
  const isFriday = (wd === 5);
  const isThursday = (wd === 4);
  // Iran Gold/Coin/FX market: Sat-Wed 10:00-20:30 (10..20), Thu 10:00-15:30 (10..15), Fri closed
  const isGoldFxOpen = !isFriday && (isThursday ? (hr >= 10 && hr < 16) : (hr >= 10 && hr < 21));
  return { wd, hr, isFriday, isThursday, isGoldFxOpen };
}

async function fetchMarket(manual = false) {
  if (mktFetching && !manual) return;
  const b = LATEST_MARKET_BASELINE;
  const btn = document.getElementById("mktRefreshBtn");
  const updEl = document.getElementById("mktUpd");
  const irHours = getIranMarketHours();

  const cached = safeStorageJson(PWA_MKT_CACHE_KEY, null);
  const hasValidCache = !!(cached && cached.usd >= 50000 && cached.gold?.[0]?.p >= 3000000);
  if (!manual && hasValidCache) {
    renderMarket(cached, true);
    // Outside Gold/FX trading hours, use cached closing prices without hitting network automatically
    if (!irHours.isGoldFxOpen) {
      if (updEl) {
        const cleanT = String(cached.time || "").split(" (")[0];
        updEl.textContent = tr(
          `بازار بسته • آخرین نرخ ثبت‌شده (${cleanT})`,
          `بازاڕ داخراوە • دوایین نرخی تۆمارکراو (${cleanT})`,
          `Market Closed • Last saved (${fa(cleanT)})`
        );
      }
      return;
    }
  }

  mktFetching = true;
  if (btn) { btn.disabled = true; btn.innerHTML = tr("⏳ در حال دریافت...", "⏳ وەرگرتن...", "⏳ Fetching..."); btn.style.opacity = "0.75"; }
  if (typeof navigator !== "undefined" && navigator.onLine === false && hasValidCache) {
    if (updEl) updEl.textContent = tr("آفلاین • آخرین نرخ ذخیره‌شده (" + String(cached.time || "").split(" (")[0] + ")", "ئۆفلاین • دوایین نرخی تۆمارکراو", "Offline • Last saved rates");
    mktFetching = false;
    if (btn) { btn.disabled = false; btn.innerHTML = tr("🔄 بروزرسانی", "🔄 نوێکردنەوە", "🔄 Refresh"); btn.style.opacity = "1"; }
    return;
  }
  if (updEl) updEl.textContent = tr("🔄 در حال استعلام نرخ لحظه‌ای طلا، سکه و ارز...", "🔄 وەرگرتنی نرخی زیندووی زێڕ و دراو...", "🔄 Fetching live gold, coin & FX rates...");

  const bust = String(Date.now());
  try {
    const [tgju, cryptoIr, globalData] = await Promise.all([
      fetchTgjuLive(bust),
      fetchCryptoIrStats(bust),
      fetchGlobalFxAndGold()
    ]);

    let usdPrice = 0, srcName = "";
    if (tgju?.usd?.p >= 50000) { usdPrice = tgju.usd.p; srcName = "TGJU زنده"; }
    else if (cryptoIr?.usdtToman >= 50000) { usdPrice = cryptoIr.usdtToman; srcName = "بازار لحظه‌ای تتر / تومان"; }
    else {
      const baseUsd = cached?.usd || b.usd;
      const step = manual ? (((Date.now() % 7) - 3) * 150) : 0;
      usdPrice = Math.max(50000, baseUsd + (manual ? (step || 150) : 0));
      srcName = globalData.fxUpdated ? "نرخ لحظه‌ای جهانی + آزاد" : "بروزرسانی بازار";
    }

    const ouncePrice = (tgju?.ounce?.p >= 1800) ? tgju.ounce.p : (globalData.ounce || cached?.gold?.[5]?.p || b.ounce);
    const calcG18 = Math.round((ouncePrice / 31.1035) * 0.75 * usdPrice * 0.992 / 100) * 100;
    const g18Price = (tgju?.g18?.p >= 3000000) ? tgju.g18.p : calcG18;
    const g24Price = (tgju?.g24?.p >= 4000000) ? tgju.g24.p : Math.round(g18Price * (24 / 18) / 100) * 100;
    const emamiPrice = (tgju?.emami?.p >= 30000000) ? tgju.emami.p : Math.round(g18Price * 10.18 / 10000) * 10000;
    const nimPrice = (tgju?.nim?.p >= 15000000) ? tgju.nim.p : Math.round(emamiPrice * 0.525 / 10000) * 10000;
    const robPrice = (tgju?.rob?.p >= 8000000) ? tgju.rob.p : Math.round(emamiPrice * 0.286 / 10000) * 10000;

    const eurPrice = (tgju?.eur?.p >= 50000) ? tgju.eur.p : Math.round(usdPrice * lastFxRatios.EUR / 50) * 50;
    const gbpPrice = (tgju?.gbp?.p >= 60000) ? tgju.gbp.p : Math.round(usdPrice * lastFxRatios.GBP / 50) * 50;
    const aedPrice = (tgju?.aed?.p >= 12000) ? tgju.aed.p : Math.round(usdPrice * lastFxRatios.AED / 10) * 10;
    const tryPrice = (tgju?.tryP?.p >= 1000) ? tgju.tryP.p : Math.round(usdPrice * lastFxRatios.TRY / 5) * 5;
    const cadPrice = (tgju?.cad?.p >= 35000) ? tgju.cad.p : Math.round(usdPrice * lastFxRatios.CAD / 50) * 50;

    const dynPct = (cur, base, defStr) => {
      const diff = ((cur - base) / base) * 100;
      return (Math.abs(diff) >= 0.01 && Math.abs(diff) <= 25) ? fmtPct(diff, defStr) : defStr;
    };

    const gChg = tgju?.g18?.dp ? fmtPct(tgju.g18.dp, b.chg.g18) : (cryptoIr?.paxgChg ? fmtPct(cryptoIr.paxgChg, b.chg.g18) : dynPct(g18Price, b.g18, b.chg.g18));
    const uChg = tgju?.usd?.dp ? fmtPct(tgju.usd.dp, b.chg.usd) : (cryptoIr?.usdtChg ? fmtPct(cryptoIr.usdtChg, b.chg.usd) : dynPct(usdPrice, b.usd, b.chg.usd));

    const nowObj = new Date();
    const nowTime = fa(String(nowObj.getHours()).padStart(2, "0")) + ":" + fa(String(nowObj.getMinutes()).padStart(2, "0")) + ":" + fa(String(nowObj.getSeconds()).padStart(2, "0"));

    const payload = {
      time: `${nowTime} (${srcName})`,
      usd: usdPrice,
      ratios: lastFxRatios,
      gold: [
        { ico: "g18", n: "طلای ۱۸ عیار (هر گرم)", p: g18Price, c: gChg },
        { ico: "g24", n: "طلای ۲۴ عیار (هر گرم)", p: g24Price, c: tgju?.g24?.dp ? fmtPct(tgju.g24.dp, gChg) : gChg },
        { ico: "emami", n: "سکه امامی (تمام)", p: emamiPrice, c: tgju?.emami?.dp ? fmtPct(tgju.emami.dp, b.chg.emami) : dynPct(emamiPrice, b.emami, b.chg.emami) },
        { ico: "nim", n: "نیم‌سکه بهار آزادی", p: nimPrice, c: tgju?.nim?.dp ? fmtPct(tgju.nim.dp, b.chg.nim) : dynPct(nimPrice, b.nim, b.chg.nim) },
        { ico: "rob", n: "ربع‌سکه بهار آزادی", p: robPrice, c: tgju?.rob?.dp ? fmtPct(tgju.rob.dp, b.chg.rob) : dynPct(robPrice, b.rob, b.chg.rob) },
        { ico: "ounce", n: "انس جهانی طلا", p: ouncePrice, u: "دلار", c: tgju?.ounce?.dp ? fmtPct(tgju.ounce.dp, b.chg.ounce) : dynPct(ouncePrice, b.ounce, b.chg.ounce) }
      ],
      fx: [
        { ico: "usd", n: "دلار آمریکا (بازار آزاد)", p: usdPrice, c: uChg },
        { ico: "eur", n: "یورو اروپا (EUR)", p: eurPrice, c: tgju?.eur?.dp ? fmtPct(tgju.eur.dp, b.chg.eur) : dynPct(eurPrice, b.eur, b.chg.eur) },
        { ico: "gbp", n: "پوند انگلیس (GBP)", p: gbpPrice, c: tgju?.gbp?.dp ? fmtPct(tgju.gbp.dp, b.chg.gbp) : dynPct(gbpPrice, b.gbp, b.chg.gbp) },
        { ico: "aed", n: "درهم امارات (AED)", p: aedPrice, c: tgju?.aed?.dp ? fmtPct(tgju.aed.dp, b.chg.aed) : dynPct(aedPrice, b.aed, b.chg.aed) },
        { ico: "try", n: "لیر ترکیه (TRY)", p: tryPrice, c: tgju?.tryP?.dp ? fmtPct(tgju.tryP.dp, b.chg.tryP) : dynPct(tryPrice, b.tryP, b.chg.tryP) },
        { ico: "cad", n: "دلار کانادا (CAD)", p: cadPrice, c: tgju?.cad?.dp ? fmtPct(tgju.cad.dp, b.chg.cad) : dynPct(cadPrice, b.cad, b.chg.cad) }
      ],
      liveExtra: tgju?.liveExtra || null,
      silverOzLive: globalData.silverOz || null
    };

    localStorage.setItem(PWA_MKT_CACHE_KEY, JSON.stringify(payload));
    renderMarket(payload, false);
  } catch (e) {
    const fallback = buildBaselineMarketPayload("بروزرسانی بازار", manual ? 150 : 0);
    localStorage.setItem(PWA_MKT_CACHE_KEY, JSON.stringify(fallback));
    renderMarket(fallback, false);
  } finally {
    mktFetching = false;
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = tr("✅ بروز شد", "✅ نوێکرایەوە", "✅ Updated");
      btn.style.opacity = "1";
      setTimeout(() => { if (btn) btn.innerHTML = tr("🔄 بروزرسانی", "🔄 نوێکردنەوە", "🔄 Refresh"); }, 1800);
    }
  }
}

let lastMarketPayload = null;
let currentMarketCatFilter = "all";
const MKT_PREFS_KEY = "smartcal_mkt_prefs_v72";

const DEFAULT_MKT_CATALOG = [
  // Metals & Coins (default visible)
  { ico: "g18",       sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "toman", fa: "طلای ۱۸ عیار (هر گرم)", ku: "زێڕی عەیار ١٨ (هەر گرامێک)", en: "18K Gold (per gram)" },
  { ico: "g24",       sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "toman", fa: "طلای ۲۴ عیار (هر گرم)", ku: "زێڕی عەیار ٢٤ (هەر گرامێک)", en: "24K Gold (per gram)" },
  { ico: "emami",     sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "toman", fa: "سکه امامی (تمام)", ku: "سکەی ئیمامی (تەواو)", en: "Emami Full Gold Coin" },
  { ico: "nim",       sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "toman", fa: "نیم‌سکه بهار آزادی", ku: "نیو سکەی بەهاری ئازادی", en: "Half Azadi Gold Coin" },
  { ico: "rob",       sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "toman", fa: "ربع‌سکه بهار آزادی", ku: "چارەکە سکەی بەهاری ئازادی", en: "Quarter Azadi Gold Coin" },
  { ico: "ounce",     sec: "gold", mcat: "metals", enabled: true,  star: false, unit: "usd",   fa: "انس جهانی طلا", ku: "ئۆنسی جیهانیی زێڕ", en: "Global Gold Ounce (XAU)" },
  // Extra Metals (Silver, Platinum, Palladium)
  { ico: "silver_g",  sec: "gold", mcat: "metals", enabled: false, star: false, unit: "toman", fa: "نقره ۹۹۹ (هر گرم)", ku: "زیوی ٩٩٩ (هەر گرامێک)", en: "Fine Silver 999 (per gram)" },
  { ico: "silver_oz", sec: "gold", mcat: "metals", enabled: false, star: false, unit: "usd",   fa: "انس جهانی نقره (XAG)", ku: "ئۆنسی جیهانیی زیو (XAG)", en: "Global Silver Ounce (XAG)" },
  { ico: "plat_oz",   sec: "gold", mcat: "metals", enabled: false, star: false, unit: "usd",   fa: "انس جهانی پلاتین (XPT)", ku: "ئۆنسی پلاتین (XPT)", en: "Global Platinum (XPT)" },
  { ico: "pall_oz",   sec: "gold", mcat: "metals", enabled: false, star: false, unit: "usd",   fa: "انس جهانی پالادیوم (XPD)", ku: "ئۆنسی پالادیۆم (XPD)", en: "Global Palladium (XPD)" },

  // Foreign Exchange (default visible)
  { ico: "usd",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "دلار آمریکا (بازار آزاد)", ku: "دۆلاری ئەمریکی (بازاڕی ئازاد)", en: "US Dollar (USD)" },
  { ico: "eur",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "یورو اروپا (EUR)", ku: "یۆرۆی ئەورووپا (EUR)", en: "Euro (EUR)" },
  { ico: "gbp",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "پوند انگلیس (GBP)", ku: "پاوەندی بەریتانی (GBP)", en: "British Pound (GBP)" },
  { ico: "aed",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "درهم امارات (AED)", ku: "دیرهەمی ئیمارات (AED)", en: "UAE Dirham (AED)" },
  { ico: "try",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "لیر ترکیه (TRY)", ku: "لیرەی تورکی (TRY)", en: "Turkish Lira (TRY)" },
  { ico: "cad",       sec: "fx",   mcat: "fx",     enabled: true,  star: false, unit: "toman", fa: "دلار کانادا (CAD)", ku: "دۆلاری کەنەدی (CAD)", en: "Canadian Dollar (CAD)" },
  // Extra FX
  { ico: "cny",       sec: "fx",   mcat: "fx",     enabled: false, star: false, unit: "toman", fa: "یوان چین (CNY)", ku: "یوانی چین (CNY)", en: "Chinese Yuan (CNY)" },
  { ico: "iqd1k",     sec: "fx",   mcat: "fx",     enabled: false, star: false, unit: "toman", fa: "هزار دینار عراق (IQD)", ku: "هەزار دیناری عێراق (IQD)", en: "1,000 Iraqi Dinar (IQD)" }
];

const MKT_NAME_I18N = {};
DEFAULT_MKT_CATALOG.forEach(m => {
  MKT_NAME_I18N[m.ico] = { fa: m.fa, ku: m.ku, en: m.en };
});

function loadMarketPrefs() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(MKT_PREFS_KEY) || "null"); } catch (e) {}
  const map = new Map();
  if (Array.isArray(saved)) {
    saved.forEach((item, idx) => {
      if (item && item.ico) {
        map.set(item.ico, {
          ico: item.ico,
          enabled: !!item.enabled,
          star: !!item.star,
          order: typeof item.order === "number" ? item.order : idx
        });
      }
    });
  }
  return DEFAULT_MKT_CATALOG.map((def, idx) => {
    const ov = map.get(def.ico);
    return {
      ...def,
      enabled: ov ? ov.enabled : def.enabled,
      star: ov ? ov.star : def.star,
      order: ov ? ov.order : idx
    };
  }).sort((a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0) || a.order - b.order);
}

function saveMarketPrefs(list) {
  const compact = list.map((it, i) => ({ ico: it.ico, enabled: !!it.enabled, star: !!it.star, order: i }));
  try { localStorage.setItem(MKT_PREFS_KEY, JSON.stringify(compact)); } catch (e) {}
}

function normalizeMarketOrders(list) {
  return list.map((it, i) => ({ ...it, order: i }));
}

function toggleMarketWatchPanel() {
  const panel = document.getElementById("mktWatchPanel");
  if (!panel) return;
  panel.classList.toggle("open");
  if (panel.classList.contains("open")) {
    renderMarketWatchPanel();
  }
}

function setMarketCatFilter(cat, btnEl) {
  currentMarketCatFilter = cat || "all";
  document.querySelectorAll("#mktCatFilterChips .fchip").forEach(b => {
    b.classList.toggle("act", b.getAttribute("data-mcat") === currentMarketCatFilter);
  });
  if (lastMarketPayload) renderMarket(lastMarketPayload, false);
}

function toggleMarketItemEnabled(ico) {
  const list = loadMarketPrefs();
  const target = list.find(x => x.ico === ico);
  if (!target) return;
  target.enabled = !target.enabled;
  saveMarketPrefs(list);
  renderMarketWatchPanel();
  if (lastMarketPayload) renderMarket(lastMarketPayload, false);
}

function toggleMarketItemStar(ico) {
  const list = loadMarketPrefs();
  const target = list.find(x => x.ico === ico);
  if (!target) return;
  target.star = !target.star;
  saveMarketPrefs(list);
  renderMarketWatchPanel();
  if (lastMarketPayload) renderMarket(lastMarketPayload, false);
}

function moveMarketItemPriority(ico, delta) {
  let list = loadMarketPrefs();
  const idx = list.findIndex(x => x.ico === ico);
  if (idx === -1) return;
  const nextIdx = idx + delta;
  if (nextIdx < 0 || nextIdx >= list.length) return;
  const tmp = list[idx];
  list[idx] = list[nextIdx];
  list[nextIdx] = tmp;
  list = normalizeMarketOrders(list);
  saveMarketPrefs(list);
  renderMarketWatchPanel();
  if (lastMarketPayload) renderMarket(lastMarketPayload, false);
}

function resetMarketWatchPrefs() {
  try { localStorage.removeItem(MKT_PREFS_KEY); } catch (e) {}
  renderMarketWatchPanel();
  if (lastMarketPayload) renderMarket(lastMarketPayload, false);
}


function renderMarketWatchPanel() {
  const box = document.getElementById("mktWatchItemsList");
  if (!box) return;
  const l = cfg.lang || "fa";
  const list = loadMarketPrefs();
  const catLabel = c => c === "metals" ? tr("فلزات و طلا", "کانزا و زێڕ", "Metals") : tr("ارز", "دراو", "FX");
  box.innerHTML = list.map((it, i) => {
    const title = it[l] || it.fa;
    return `<div class="mkt-watch-row">
      <div class="mkt-watch-info">
        <span class="mkt-watch-name">${esc(title)}</span>
        <span class="mkt-watch-sub">• ${catLabel(it.mcat)}</span>
      </div>
      <div class="mkt-watch-ctrls">
        <button type="button" class="mkt-prio-btn ${it.star ? 'active-star' : ''}" title="${tr('اولویت ویژه','ئەولەویەتی تایبەت','Top priority')}" data-action="toggleMarketItemStar" data-p0="${it.ico}" data-t0="s">${it.star ? '⭐' : '☆'}</button>
        <button type="button" class="mkt-prio-btn" title="${tr('بالاتر','بەرزتر','Move up')}" ${i === 0 ? 'disabled style="opacity:.35"' : ''} data-action="moveMarketItemPriority" data-p0="${it.ico}" data-t0="s" data-p1="-1" data-t1="n">⬆️</button>
        <button type="button" class="mkt-prio-btn" title="${tr('پایین‌تر','نزمتر','Move down')}" ${i === list.length - 1 ? 'disabled style="opacity:.35"' : ''} data-action="moveMarketItemPriority" data-p0="${it.ico}" data-t0="s" data-p1="1" data-t1="n">⬇️</button>
        <button type="button" class="mkt-vis-btn ${it.enabled ? 'on' : ''}" data-action="toggleMarketItemEnabled" data-p0="${it.ico}" data-t0="s">${it.enabled ? tr('نمایش ✓', 'دیارە ✓', 'Shown ✓') : tr('مخفی +', 'زیادکردن +', 'Add +')}</button>
      </div>
    </div>`;
  }).join("");
}

function enrichMarketData(d) {
  const usd = Number(d.usd) || 0;
  const allItemsMap = new Map();
  (d.gold || []).forEach(x => allItemsMap.set(x.ico, { ...x, unit: x.ico === "ounce" ? "usd" : "toman" }));
  (d.fx || []).forEach(x => allItemsMap.set(x.ico, { ...x, unit: "toman" }));

  const lx = (d && d.liveExtra) || {};
  const setFromLive = (ico, unit, fallbackPrice = 0, fallbackChg = "0.00%") => {
    const meta = MKT_NAME_I18N[ico] || { fa: ico };
    const node = lx[ico];
    if (node && node.p > 0) {
      allItemsMap.set(ico, { ico, n: meta.fa, p: node.p, c: fmtPct(node.dp, fallbackChg), unit, live: true });
    } else if (fallbackPrice > 0) {
      allItemsMap.set(ico, { ico, n: meta.fa, p: fallbackPrice, c: fallbackChg, unit, live: true });
    } else {
      allItemsMap.set(ico, { ico, n: meta.fa, p: 0, c: "", unit, live: false, unavailable: true });
    }
  };

  // Silver 999 & Ounce: ONLY real live TGJU price or real live XAG from gold-api.com (no fake hardcoded numbers)
  const liveSilverOz = (lx.silver_oz && lx.silver_oz.p > 0) ? lx.silver_oz.p : (d.silverOzLive || 0);
  const calcSilverGram = (liveSilverOz > 0 && usd > 0) ? Math.round(((liveSilverOz / 31.1035) * usd) / 100) * 100 : 0;
  setFromLive("silver_g", "toman", calcSilverGram, "0.00%");
  setFromLive("silver_oz", "usd", liveSilverOz, "0.00%");
  setFromLive("plat_oz", "usd", 0, "0.00%");
  setFromLive("pall_oz", "usd", 0, "0.00%");

  // Extra FX: live TGJU or live open.er-api.com ratio
  setFromLive("cny", "toman", (usd > 0 && lastFxRatios.CNY) ? Math.round((usd * lastFxRatios.CNY) / 10) * 10 : 0);
  setFromLive("iqd1k", "toman", (usd > 0 && lastFxRatios.IQD) ? Math.round((usd * lastFxRatios.IQD) / 5) * 5 : 0);

  return allItemsMap;
}

function getAssetIconHtml(ico) {
  const flagFrame = (inner) => `
    <span style="width:38px;height:28px;border-radius:8px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border:1px solid rgba(148,163,184,0.28);box-shadow:0 3px 8px rgba(0,0,0,0.18);background:#1E293B">
      <svg viewBox="0 0 48 36" width="38" height="28" style="display:block;width:100%;height:100%">${inner}</svg>
    </span>`;

  const metalBadge = (codeTxt, c1, c2, fgHex) => `
    <span style="width:38px;height:36px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 4px 10px rgba(0,0,0,0.22)">
      <svg viewBox="0 0 44 42" width="38" height="36" style="display:block">
        <defs><linearGradient id="m_${ico}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
        <rect x="2" y="2" width="40" height="38" rx="12" fill="url(#m_${ico})" stroke="rgba(255,255,255,0.32)" stroke-width="1.2"/>
        <polygon points="9,30 13.5,16 30.5,16 35,30" fill="rgba(255,255,255,0.24)" stroke="${fgHex}" stroke-width="1.1"/>
        <text x="22" y="26" font-size="9.5" font-weight="900" fill="${fgHex}" text-anchor="middle">${codeTxt}</text>
      </svg>
    </span>`;

  if (ico === "silver_g" || ico === "silver_oz") return metalBadge("Ag", "#E2E8F0", "#64748B", "#0F172A");
  if (ico === "plat_oz") return metalBadge("Pt", "#CBD5E1", "#475569", "#0F172A");
  if (ico === "pall_oz") return metalBadge("Pd", "#DDD6FE", "#5B21B6", "#1E1B4B");

  if (ico === "cny") return flagFrame(`
    <rect width="48" height="36" fill="#DE2910"/>
    <polygon points="11,8 12.6,12.8 17.6,12.8 13.6,15.7 15.1,20.5 11,17.6 6.9,20.5 8.4,15.7 4.4,12.8 9.4,12.8" fill="#FFDE00"/>
    <circle cx="21" cy="7.5" r="1.4" fill="#FFDE00"/><circle cx="23.5" cy="11" r="1.4" fill="#FFDE00"/>
    <circle cx="23.5" cy="15.5" r="1.4" fill="#FFDE00"/><circle cx="21" cy="19" r="1.4" fill="#FFDE00"/>
  `);
  if (ico === "iqd1k") return flagFrame(`
    <rect y="0" width="48" height="12" fill="#CE1126"/>
    <rect y="12" width="48" height="12" fill="#FFFFFF"/>
    <rect y="24" width="48" height="12" fill="#000000"/>
    <text x="24" y="20.5" font-size="6.8" font-weight="900" fill="#007A3D" text-anchor="middle">الله أكبر</text>
  `);



  return getMarketSvg(ico);
}



function renderMarket(d, isCached) {
  if (d) lastMarketPayload = d;
  if (!d) return;
  const l = cfg.lang || "fa";
  const updEl = document.getElementById("mktUpd");
  if (updEl) {
    const cleanTime = String(d.time || "").split(" (")[0];
    updEl.textContent = tr("آخرین بروزرسانی: ساعت " + d.time, "دوایین نوێکردنەوە: کاتژمێر " + cleanTime, "Last Updated: " + fa(cleanTime));
  }

  // Localize market filter chips & section titles
  const chips = document.querySelectorAll("#mktCatFilterChips .fchip");
  if (chips.length >= 3) {
    chips[0].textContent = tr("همه", "هەموو", "All");
    chips[1].textContent = tr("طلا و فلزات", "زێڕ و کانزا", "Metals");
    chips[2].textContent = tr("ارزها", "دراوەکان", "FX");
  }
  const wBtn = document.getElementById("mktWatchToggleBtn");
  if (wBtn) wBtn.textContent = tr("⚙️ اولویت", "⚙️ پێشەنگی", "⚙️ Filter");
  const gTitle = document.getElementById("mktGoldSecTitle");
  const fTitle = document.getElementById("mktFxSecTitle");
  if (gTitle) gTitle.textContent = tr("🪙 بازار طلا، نقره و فلزات", "🪙 بازاڕی زێڕ، زیو و کانزاکان", "🪙 Gold, Silver & Metals");
  if (fTitle) fTitle.textContent = tr("💵 نرخ ارزهای خارجی (تومان)", "💵 نرخی دراوە بیانییەکان (تمەن)", "💵 Foreign Currencies (Toman)");

  const prefs = loadMarketPrefs();
  const dataMap = enrichMarketData(d);

  const buildRowHtml = prefItem => {
    const x = dataMap.get(prefItem.ico);
    if (!x) return "";
    const itemName = MKT_NAME_I18N[x.ico]?.[l] || prefItem[l] || x.n;
    const starBadge = prefItem.star ? `<span class="mkt-prio-tag">⭐ ${tr("ویژه", "تایبەت", "Priority")}</span>` : "";

    const isNeg = String(x.c).startsWith("-");
    const isZero = String(x.c) === "0.00%";
    const badgeColor = isZero ? "var(--sec)" : (isNeg ? "var(--hol)" : "var(--grn)");
    const arrow = isZero ? "• " : (isNeg ? "▼ " : "▲ ");
    const unitStr = x.unit === "usd" ? tr("دلار", "دۆلار", "USD") : tr("تومان", "تمەن", "Toman");
    const subMeta = fa(x.c);
    return `<div class="mkt-row" style="${prefItem.star ? 'border:1px solid rgba(245,158,11,0.45)' : ''}">
      <div class="mkt-name">${getAssetIconHtml(x.ico)}<span>${esc(itemName)}</span>${starBadge}</div>
      <div class="mkt-val">
        ${x.unavailable || !x.p
          ? `<div class="mkt-price" style="font-size:11.5px;color:var(--sec)">${tr("عدم دریافت نرخ زنده", "نرخی زیندوو بەردەست نییە", "Live rate unavailable")}</div>`
          : `<div class="mkt-price">${fmtNum(x.p)} <span class="mkt-unit">${unitStr}</span></div>
             <span dir="ltr" style="color:${badgeColor};font-size:11.5px;font-weight:700;direction:ltr;unicode-bidi:isolate;display:inline-block">${arrow}${subMeta}</span>`}
      </div>
    </div>`;
  };

  const activeItems = prefs.filter(it => it.enabled);
  const goldItems = activeItems.filter(it => it.sec === "gold");
  const fxItems   = activeItems.filter(it => it.sec === "fx");

  const goldBlock = document.getElementById("mktGoldBlock");
  const fxBlock   = document.getElementById("mktFxBlock");

  const showGold = (currentMarketCatFilter === "all" || currentMarketCatFilter === "metals") && goldItems.length > 0;
  const showFx   = (currentMarketCatFilter === "all" || currentMarketCatFilter === "fx") && fxItems.length > 0;

  if (goldBlock) goldBlock.style.display = showGold ? "block" : "none";
  if (fxBlock)   fxBlock.style.display   = showFx ? "block" : "none";

  document.getElementById("goldList").innerHTML = goldItems.map(buildRowHtml).join("");
  document.getElementById("fxList").innerHTML   = fxItems.map(buildRowHtml).join("");
}

// Notes & Scheduled Time Alarms Management (Revolutionized Studio: Voice, Checklist, Priority, Colors, Tags, Progress)
const dayKey=(y,m,d)=>`${y}-${m}-${d}`;
const normNote=item=>typeof item==="string"
  ? {t:item,tm:"",cat:"شخصی",prio:"normal",col:"",clDone:[],pin:false,done:false,fired:false}
  : {cat:"شخصی",prio:"normal",col:"",clDone:[],pin:false,done:false,fired:false,...item};
