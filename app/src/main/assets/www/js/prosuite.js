/* ========================================================================
   SMART CAL v74 PRO SUITE ENGINE
   (Portfolio + SVG Donut, Price Alerts, Converter, Recurring Reminders,
    Global Search, Prayer Times, Full JSON Backup, Privacy Lock, Haptics,
    Market Widget Sync)
   ======================================================================== */
(function(){
  const PF_KEY = "smartcal_portfolio_v74";
  const PA_KEY = "smartcal_price_alerts_v74";
  const REC_KEY = "smartcal_recurring_v74";
  const LOCK_KEY = "smartcal_privacy_pin_v74";
  const DONUT_COLORS = ["#2563EB","#16A34A","#F59E0B","#DC2626","#8B5CF6","#06B6D4","#EC4899","#14B8A6"];

  function safeJsonParse(key, fb){ try { return JSON.parse(localStorage.getItem(key) || "null") ?? fb; } catch(e){ return fb; } }
  function fmtToman(n){ return fa(Math.round(Number(n)||0).toLocaleString("en-US")); }

  // --- 1. HAPTIC FEEDBACK (Debounced + Delegated for Days, Tabs & Buttons) ---
  let _lastHapticMs = 0;
  window.triggerHaptic = function(kind = "light") {
    if (cfg && cfg.haptic === false) return;
    const now = Date.now();
    if (now - _lastHapticMs < 35) return;
    _lastHapticMs = now;
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.triggerHaptic === "function") {
        window.AndroidBridge.triggerHaptic(kind);
        return;
      }
      if (navigator && typeof navigator.vibrate === "function") {
        navigator.vibrate(kind === "heavy" ? 22 : (kind === "medium" ? 14 : 9));
      }
    } catch(e) {}
  };
  document.addEventListener("click", function(ev) {
    if (cfg && cfg.haptic === false) return;
    const t = ev.target && ev.target.closest
      ? ev.target.closest("#calCard .day, #calCard .d, #calCard .cell, #calCard .m-day, .nbtn, .pill, .fchip, .ibtn, .w-city-btn, .sc-switch, .sn-cal-chip")
      : null;
    if (t) window.triggerHaptic("light");
  }, true);

  // --- 2. MARKET CATALOG HELPER ---
  function getAssetDisplayName(ico, fallback) {
    const l = (typeof cfg !== "undefined" && cfg && cfg.lang) || "fa";
    return (typeof MKT_NAME_I18N !== "undefined" && MKT_NAME_I18N[ico] && MKT_NAME_I18N[ico][l]) || fallback || ico;
  }
  function getAllLiveAssets() {
    const d = (typeof lastMarketPayload !== "undefined" && lastMarketPayload) ? lastMarketPayload : null;
    const list = [];
    if (d) {
      ["gold", "fx"].forEach(sec => {
        if (Array.isArray(d[sec])) {
          d[sec].forEach(it => {
            if (it && it.ico && Number(it.p) > 0 && it.ico !== "ounce" && it.ico !== "silver_oz") {
              list.push({ ico: it.ico, n: getAssetDisplayName(it.ico, it.n), p: Number(it.p), c: it.c || "0%" });
            }
          });
        }
      });
    }
    if (!list.length) {
      list.push(
        { ico: "g18", n: getAssetDisplayName("g18", tr("طلای ۱۸ عیار (گرم)", "زێڕی ١٨ عەیار (گرام)", "18K Gold (gram)")), p: 0, c: "0%" },
        { ico: "emami", n: getAssetDisplayName("emami", tr("سکه امامی", "سکەی ئیمامی", "Imami Coin")), p: 0, c: "0%" },
        { ico: "usd", n: getAssetDisplayName("usd", tr("دلار آمریکا", "دۆلاری ئەمریکی", "US Dollar")), p: 0, c: "0%" },
        { ico: "eur", n: getAssetDisplayName("eur", tr("یورو اروپا", "یۆرۆی ئەوروپا", "Euro")), p: 0, c: "0%" }
      );
    }
    return list;
  }

  window.switchMktProTab = function(tab, btn) {
    triggerHaptic("light");
    ["pf","alert","conv"].forEach(t => {
      const el = document.getElementById("mktProTab-" + t);
      if (el) el.style.display = (t === tab) ? "flex" : "none";
    });
    document.querySelectorAll("#mktProTabs .fchip").forEach(c => c.classList.remove("act"));
    if (btn) btn.classList.add("act");
    if (tab === "conv") calcMarketConverter();
  };

  function populateAssetSelects() {
    const assets = getAllLiveAssets();
    const opts = assets.map(a => `<option value="${a.ico}">${a.n}${a.p > 0 ? " (" + fmtToman(a.p) + ")" : ""}</option>`).join("");
    ["pfAssetSel", "paAssetSel"].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        const prev = el.value;
        el.innerHTML = opts;
        if (prev && assets.some(a => a.ico === prev)) el.value = prev;
      }
    });
    const convOpts = `<option value="toman">${tr("تومان ایران", "تمەن", "Iranian Toman")}</option>` + opts;
    ["mcFromSel", "mcToSel"].forEach((id, idx) => {
      const el = document.getElementById(id);
      if (el) {
        const prev = el.value;
        el.innerHTML = convOpts;
        if (prev) el.value = prev;
        else el.value = idx === 0 ? (assets.some(a => a.ico === "usd") ? "usd" : "toman") : "toman";
      }
    });
  }

  // --- 3. PORTFOLIO TRACKER + SVG DONUT ---
  window.addPortfolioItem = function() {
    const ico = document.getElementById("pfAssetSel")?.value;
    const qty = Number(document.getElementById("pfQtyInp")?.value || 0);
    if (!ico || !isFinite(qty) || qty <= 0) {
      if (typeof showToast === "function") showToast(tr("مقدار معتبر وارد کنید", "بڕی دروست بنووسە", "Enter a valid quantity"));
      return;
    }
    const items = safeJsonParse(PF_KEY, []);
    const existing = items.find(x => x.ico === ico);
    if (existing) existing.qty = Number((Number(existing.qty) + qty).toFixed(4));
    else items.push({ ico, qty: Number(qty.toFixed(4)) });
    localStorage.setItem(PF_KEY, JSON.stringify(items));
    document.getElementById("pfQtyInp").value = "";
    triggerHaptic("medium");
    renderPortfolio();
  };

  window.removePortfolioItem = function(ico) {
    const items = safeJsonParse(PF_KEY, []).filter(x => x.ico !== ico);
    localStorage.setItem(PF_KEY, JSON.stringify(items));
    triggerHaptic("light");
    renderPortfolio();
  };

  window.renderPortfolio = function() {
    const assets = getAllLiveAssets();
    const map = Object.fromEntries(assets.map(a => [a.ico, a]));
    const items = safeJsonParse(PF_KEY, []);
    const listEl = document.getElementById("pfItemsList");
    const svgEl = document.getElementById("pfDonutSvg");
    const cntEl = document.getElementById("pfDonutCount");
    const totEl = document.getElementById("pfTotalToman");
    const usdEl = document.getElementById("pfTotalUsd");
    const chgEl = document.getElementById("pfDailyChg");
    if (!listEl || !svgEl) return;

    let totalToman = 0, weightedChg = 0;
    const rows = items.map((it, idx) => {
      const meta = map[it.ico] || { n: it.ico, p: 0, c: "0%" };
      const val = (Number(meta.p) || 0) * (Number(it.qty) || 0);
      const chgNum = Number(String(meta.c || "0").replace(/[^0-9.\-+]/g, "")) || 0;
      totalToman += val;
      weightedChg += val * chgNum;
      return { ico: it.ico, n: meta.n, qty: it.qty, val, color: DONUT_COLORS[idx % DONUT_COLORS.length], chg: meta.c || "0%" };
    }).sort((a, b) => b.val - a.val);

    const usdRate = (map.usd && map.usd.p > 0) ? map.usd.p : ((typeof lastMarketPayload !== "undefined" && lastMarketPayload && lastMarketPayload.usd) ? lastMarketPayload.usd : 0);
    if (totEl) totEl.textContent = fmtToman(totalToman) + " " + tr("تومان", "تمەن", "Toman");
    if (usdEl) {
      usdEl.innerHTML = usdRate > 0
        ? `<span dir="ltr" style="unicode-bidi:isolate">≈ $${fa((totalToman / usdRate).toFixed(1))}</span>`
        : `<span dir="ltr" style="unicode-bidi:isolate">≈ $--</span>`;
    }
    const avgChg = totalToman > 0 ? (weightedChg / totalToman) : 0;
    if (chgEl) {
      const sign = avgChg > 0 ? "+" : (avgChg < 0 ? "-" : "");
      const absChgStr = fa(Math.abs(avgChg).toFixed(2));
      const pctSym = (typeof cfg !== "undefined" && cfg && cfg.lang === "en") ? "%" : "٪";
      chgEl.innerHTML = `${tr("تغییر روزانه:", "گۆڕانی ڕۆژانە:", "Daily:")} <span dir="ltr" style="unicode-bidi:isolate;display:inline-block;font-weight:700">${sign}${absChgStr}${pctSym}</span>`;
      chgEl.style.color = avgChg >= 0 ? "var(--grn)" : "var(--hol)";
    }
    if (cntEl) cntEl.textContent = fa(rows.length) + " " + tr("دارایی", "دارایی", "assets");

    // Draw SVG Donut Chart
    if (totalToman <= 0 || !rows.length) {
      svgEl.innerHTML = `<circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--brd)" stroke-width="5"/>`;
      listEl.innerHTML = `<div style="font-size:11px;color:var(--sec);text-align:center;padding:8px">${tr("هنوز دارایی ثبت نشده است. طلا، سکه یا ارز خود را اضافه کنید.", "هیچ داراییەک تۆمار نەکراوە.", "No holdings added yet.")}</div>`;
      return;
    }
    let offset = 0;
    svgEl.innerHTML = rows.map(r => {
      const pct = (r.val / totalToman) * 100;
      const seg = `<circle cx="21" cy="21" r="15.915" fill="transparent" stroke="${r.color}" stroke-width="5.2" stroke-dasharray="${pct.toFixed(2)} ${(100 - pct).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
      offset += pct;
      return seg;
    }).join("");

    listEl.innerHTML = rows.map(r => {
      const share = totalToman > 0 ? ((r.val / totalToman) * 100).toFixed(1) : "0";
      return `<div class="pf-item">
        <div style="display:flex;align-items:center;gap:7px;min-width:0">
          <span class="pf-dot" style="background:${r.color}"></span>
          <div style="min-width:0">
            <b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.n)}</b>
            <span style="font-size:11.5px;color:var(--sec)">${fa(r.qty)} × • ${fa(share)}٪</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <b>${fmtToman(r.val)}</b>
          <button type="button" class="ibtn" data-action="removePortfolioItem" data-p0="${esc(r.ico)}" data-t0="s" style="height:24px;padding:0 6px;font-size:11px;color:var(--hol)">✕</button>
        </div>
      </div>`;
    }).join("");
  };

  // --- 4. PRICE ALERTS (with 3-Digit Formatting & Live Number-to-Words) ---
  function normalizePriceDigits(str) {
    return String(str || "")
      .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[^0-9]/g, "")
      .slice(0, 15);
  }

  function numberToWordsFa(n) {
    n = Math.floor(Number(n) || 0);
    if (n <= 0) return "";
    const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
    const teens = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
    const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
    const hundreds = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
    const scales = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];
    function chunk(num) {
      const p = [];
      const h = Math.floor(num / 100), r = num % 100;
      if (h) p.push(hundreds[h]);
      if (r >= 10 && r < 20) p.push(teens[r - 10]);
      else {
        const t = Math.floor(r / 10), o = r % 10;
        if (t) p.push(tens[t]);
        if (o) p.push(ones[o]);
      }
      return p.join(" و ");
    }
    const parts = [];
    let idx = 0;
    while (n > 0 && idx < scales.length) {
      const c = n % 1000;
      if (c > 0) {
        const w = chunk(c);
        parts.unshift(scales[idx] ? (w + " " + scales[idx]) : w);
      }
      n = Math.floor(n / 1000);
      idx++;
    }
    return parts.join(" و ");
  }

  function numberToWordsKu(n) {
    n = Math.floor(Number(n) || 0);
    if (n <= 0) return "";
    const ones = ["", "یەک", "دوو", "سێ", "چوار", "پێنج", "شەش", "حەوت", "هەشت", "نۆ"];
    const teens = ["دە", "یازدە", "دوازدە", "سێزدە", "چواردە", "پازدە", "شازدە", "حەڤدە", "هەژدە", "نۆزدە"];
    const tens = ["", "", "بیست", "سی", "چل", "پەنجا", "شەست", "حەفتا", "هەشتا", "نەوەد"];
    const hundreds = ["", "سەد", "دووسەد", "سێسەد", "چوارسەد", "پێنجسەد", "شەشسەد", "حەوتسەد", "هەشتسەد", "نۆسەد"];
    const scales = ["", "هەزار", "ملیۆن", "ملیار", "ترلیۆن"];
    function chunk(num) {
      const p = [];
      const h = Math.floor(num / 100), r = num % 100;
      if (h) p.push(hundreds[h]);
      if (r >= 10 && r < 20) p.push(teens[r - 10]);
      else {
        const t = Math.floor(r / 10), o = r % 10;
        if (t) p.push(tens[t]);
        if (o) p.push(ones[o]);
      }
      return p.join(" و ");
    }
    const parts = [];
    let idx = 0;
    while (n > 0 && idx < scales.length) {
      const c = n % 1000;
      if (c > 0) {
        const w = chunk(c);
        parts.unshift(scales[idx] ? (w + " " + scales[idx]) : w);
      }
      n = Math.floor(n / 1000);
      idx++;
    }
    return parts.join(" و ");
  }

  function numberToWordsEn(n) {
    n = Math.floor(Number(n) || 0);
    if (n <= 0) return "";
    const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    const teens = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
    const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
    const scales = ["", "thousand", "million", "billion", "trillion"];
    function chunk(num) {
      const p = [];
      const h = Math.floor(num / 100), r = num % 100;
      if (h) p.push(ones[h] + " hundred");
      if (r >= 10 && r < 20) p.push(teens[r - 10]);
      else {
        const t = Math.floor(r / 10), o = r % 10;
        if (t && o) p.push(tens[t] + "-" + ones[o]);
        else if (t) p.push(tens[t]);
        else if (o) p.push(ones[o]);
      }
      return p.join(" ");
    }
    const parts = [];
    let idx = 0;
    while (n > 0 && idx < scales.length) {
      const c = n % 1000;
      if (c > 0) {
        const w = chunk(c);
        parts.unshift(scales[idx] ? (w + " " + scales[idx]) : w);
      }
      n = Math.floor(n / 1000);
      idx++;
    }
    const out = parts.join(", ");
    return out.charAt(0).toUpperCase() + out.slice(1);
  }

  function formatNumberToWordsLocal(num) {
    const l = (cfg && cfg.lang) || "fa";
    if (l === "en") return numberToWordsEn(num) + " Toman";
    if (l === "ku") return numberToWordsKu(num) + " تمەن";
    return numberToWordsFa(num) + " تومان";
  }

  window.onPaTargetInput = function(inp) {
    if (!inp) return;
    const raw = normalizePriceDigits(inp.value);
    const wordsEl = document.getElementById("paTargetWords");
    if (!raw) {
      inp.value = "";
      if (wordsEl) { wordsEl.style.display = "none"; wordsEl.textContent = ""; }
      return;
    }
    const num = Number(raw);
    const formatted = isFinite(num) ? num.toLocaleString("en-US") : raw;
    if (inp.value !== formatted) inp.value = formatted;
    if (wordsEl) {
      if (isFinite(num) && num > 0) {
        wordsEl.textContent = "💬 " + formatNumberToWordsLocal(num);
        wordsEl.style.display = "block";
      } else {
        wordsEl.style.display = "none";
      }
    }
  };

  window.addPriceAlert = function() {
    const ico = document.getElementById("paAssetSel")?.value;
    const dir = document.getElementById("paDirSel")?.value || "above";
    const inp = document.getElementById("paTargetInp");
    const raw = normalizePriceDigits(inp?.value || "");
    const target = Number(raw || 0);
    if (!ico || !isFinite(target) || target <= 0) {
      if (typeof showToast === "function") showToast(tr("قیمت هدف معتبر وارد کنید", "نرخی دروست بنووسە", "Enter a valid target price"));
      return;
    }
    const alerts = safeJsonParse(PA_KEY, []);
    alerts.push({ id: "pa_" + Date.now(), ico, dir, target: Math.round(target), fired: false });
    localStorage.setItem(PA_KEY, JSON.stringify(alerts));
    if (inp) inp.value = "";
    const wordsEl = document.getElementById("paTargetWords");
    if (wordsEl) { wordsEl.style.display = "none"; wordsEl.textContent = ""; }
    triggerHaptic("medium");
    renderPriceAlerts();
    evaluatePriceAlerts();
  };

  window.removePriceAlert = function(id) {
    const alerts = safeJsonParse(PA_KEY, []).filter(a => a.id !== id);
    localStorage.setItem(PA_KEY, JSON.stringify(alerts));
    renderPriceAlerts();
  };

  window.renderPriceAlerts = function() {
    const el = document.getElementById("paList");
    if (!el) return;
    const assets = Object.fromEntries(getAllLiveAssets().map(a => [a.ico, a]));
    const alerts = safeJsonParse(PA_KEY, []);
    if (!alerts.length) {
      el.innerHTML = `<div style="font-size:11px;color:var(--sec);text-align:center;padding:6px">${tr("هشدار قیمتی فعالی ثبت نشده است.", "هیچ ئاگادارکەرەوەیەک نییە.", "No active price alerts.")}</div>`;
      return;
    }
    el.innerHTML = alerts.map(a => {
      const name = (assets[a.ico] && assets[a.ico].n) || a.ico;
      const cond = a.dir === "above" ? "📈 ≥" : "📉 ≤";
      const badge = a.fired ? `<span class="gs-badge" style="background:rgba(22,163,74,.15);color:var(--grn)">${tr("✅ فعال شد", "✅ چالاک بوو", "✅ Triggered")}</span>` : `<span class="gs-badge">${tr("در انتظار", "چاوەڕوانە", "Pending")}</span>`;
      return `<div class="pf-item">
        <div><b>${esc(name)}</b> <span style="color:var(--sec)">${cond} ${fmtToman(a.target)}</span></div>
        <div style="display:flex;align-items:center;gap:6px">${badge}<button type="button" class="ibtn" data-action="removePriceAlert" data-p0="${esc(a.id)}" data-t0="s" style="height:24px;padding:0 6px;color:var(--hol)">✕</button></div>
      </div>`;
    }).join("");
  };

  function evaluatePriceAlerts() {
    const assets = Object.fromEntries(getAllLiveAssets().map(a => [a.ico, a]));
    const alerts = safeJsonParse(PA_KEY, []);
    let changed = false;
    alerts.forEach(a => {
      if (a.fired) return;
      const live = assets[a.ico];
      if (!live || live.p <= 0) return;
      const hit = (a.dir === "above" && live.p >= a.target) || (a.dir === "below" && live.p <= a.target);
      if (hit) {
        a.fired = true;
        changed = true;
        const msg = tr(
          `${live.n} به ${fmtToman(live.p)} تومان رسید (هدف: ${fmtToman(a.target)})`,
          `${live.n} گەیشتە ${fmtToman(live.p)} تمەن (ئامانج: ${fmtToman(a.target)})`,
          `${live.n} reached ${fmtToman(live.p)} Toman (target: ${fmtToman(a.target)})`
        );
        const alertTit = tr("🔔 هشدار قیمت Smart Cal", "🔔 ئاگادارکردنەوەی نرخی Smart Cal", "🔔 Smart Cal Price Alert");
        if (typeof showToast === "function") showToast("🔔 " + msg);
        try {
          if (window.AndroidBridge && typeof window.AndroidBridge.showAlertNotification === "function") {
            window.AndroidBridge.showAlertNotification(alertTit, msg);
          } else if ("Notification" in window && Notification.permission === "granted") {
            new Notification(alertTit, { body: msg });
          }
        } catch(e) {}
      }
    });
    if (changed) {
      localStorage.setItem(PA_KEY, JSON.stringify(alerts));
      renderPriceAlerts();
    }
  }

  // --- 5. QUICK ASSET CONVERTER ---
  window.calcMarketConverter = function() {
    const amt = Number(document.getElementById("mcAmtInp")?.value || 0);
    const fromKey = document.getElementById("mcFromSel")?.value || "usd";
    const toKey = document.getElementById("mcToSel")?.value || "toman";
    const resEl = document.getElementById("mcResultBox");
    if (!resEl) return;
    const assets = Object.fromEntries(getAllLiveAssets().map(a => [a.ico, a]));
    const pFrom = fromKey === "toman" ? 1 : (assets[fromKey]?.p || 0);
    const pTo = toKey === "toman" ? 1 : (assets[toKey]?.p || 0);
    if (!isFinite(amt) || pFrom <= 0 || pTo <= 0) {
      resEl.textContent = tr("در انتظار نرخ لحظه‌ای...", "چاوەڕوانی نرخی ڕاستەوخۆ...", "Waiting for live rates...");
      return;
    }
    const out = (amt * pFrom) / pTo;
    const toLabel = toKey === "toman" ? tr("تومان", "تمەن", "Toman") : (assets[toKey]?.n || toKey);
    const formatted = out >= 100 ? fmtToman(out) : fa(out.toFixed(4));
    resEl.textContent = `${fa(amt)} ⟵ ${formatted} ${toLabel}`;
  };

  window.swapMarketConverter = function() {
    const f = document.getElementById("mcFromSel");
    const t = document.getElementById("mcToSel");
    if (f && t) { const tmp = f.value; f.value = t.value; t.value = tmp; triggerHaptic("light"); calcMarketConverter(); }
  };

  // --- 6. RECURRING REMINDERS & INSTALLMENTS ---
  window.toggleRecurringForm = function() {
    const f = document.getElementById("recFormBox");
    if (f) f.style.display = (f.style.display === "none" || !f.style.display) ? "flex" : "none";
  };

  window.saveRecurringItem = function() {
    const title = (document.getElementById("recTitleInp")?.value || "").trim();
    const freq = document.getElementById("recFreqSel")?.value || "monthly";
    const day = Math.max(1, Math.min(31, Number(document.getElementById("recDayInp")?.value || 1)));
    const time = document.getElementById("recTimeInp")?.value || "09:00";
    const prevDay = !!document.getElementById("recNotifyPrev")?.checked;
    const sameDay = !!document.getElementById("recNotifySame")?.checked;
    if (!title) {
      if (typeof showToast === "function") showToast(tr("عنوان را وارد کنید", "ناونیشان بنووسە", "Enter a title"));
      return;
    }
    const list = safeJsonParse(REC_KEY, []);
    const item = { id: "rec_" + Date.now(), title, freq, day, month: (typeof tod !== "undefined" ? tod.jm : 1), time, prevDay, sameDay };
    list.push(item);
    localStorage.setItem(REC_KEY, JSON.stringify(list));
    document.getElementById("recTitleInp").value = "";
    toggleRecurringForm();
    triggerHaptic("medium");
    scheduleRecurringNativeAlarm(item);
    renderRecurringList();
    syncMarketAndTasksWidget();
  };

  window.deleteRecurringItem = function(id) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.cancelNativeAlarm === "function") {
        const baseCode = Math.abs(String(id).split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)) % 40000 + 5000;
        window.AndroidBridge.cancelNativeAlarm(baseCode);
        window.AndroidBridge.cancelNativeAlarm(baseCode + 1);
      }
    } catch (e) {}
    const list = safeJsonParse(REC_KEY, []).filter(x => x.id !== id);
    localStorage.setItem(REC_KEY, JSON.stringify(list));
    triggerHaptic("light");
    renderRecurringList();
    syncMarketAndTasksWidget();
  };

  function getNextOccurrenceDate(item) {
    const now = new Date();
    const [hh, mm] = String(item.time || "09:00").split(":").map(Number);
    if (item.freq === "weekly") {
      const targetDow = (item.day % 7);
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh || 9, mm || 0, 0);
      while (d.getTime() <= now.getTime() || ((d.getDay() + 1) % 7) !== targetDow) d.setDate(d.getDate() + 1);
      return d;
    }
    if (typeof tod !== "undefined" && typeof toG === "function") {
      let jy = tod.jy, jm = item.freq === "yearly" ? (item.month || tod.jm) : tod.jm;
      for (let i = 0; i < 14; i++) {
        const maxD = typeof mLen === "function" ? mLen(jy, jm) : 30;
        const g = toG(jy, jm, Math.min(item.day, maxD));
        const cand = new Date(g.gy, g.gm - 1, g.gd, hh || 9, mm || 0, 0);
        if (cand.getTime() > now.getTime()) return cand;
        if (item.freq === "yearly") jy++;
        else { jm++; if (jm > 12) { jm = 1; jy++; } }
      }
    }
    return new Date(now.getTime() + 86400000);
  }

  function scheduleRecurringNativeAlarm(item) {
    if (!window.AndroidBridge || typeof window.AndroidBridge.scheduleNativeAlarm !== "function") return;
    try {
      const nextDt = getNextOccurrenceDate(item);
      const baseCode = Math.abs(String(item.id).split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)) % 40000 + 5000;
      if (item.sameDay) {
        window.AndroidBridge.scheduleNativeAlarm(nextDt.getTime(), "🔁 " + item.title, tr("موعد یادآور تکرارشونده امروز", "کاتی یادخەرەوەی ئەمڕۆ", "Recurring reminder due today"), baseCode);
      }
      if (item.prevDay && nextDt.getTime() - 86400000 > Date.now()) {
        window.AndroidBridge.scheduleNativeAlarm(nextDt.getTime() - 86400000, "⏰ فردا: " + item.title, tr("یادآور فردا (۱ روز مانده)", "یادخەرەوەی سبەینێ", "Due tomorrow"), baseCode + 1);
      }
    } catch(e) {}
  }

  window.renderRecurringList = function() {
    const el = document.getElementById("recurringList");
    if (!el) return;
    const list = safeJsonParse(REC_KEY, []);
    if (!list.length) {
      el.innerHTML = `<div style="font-size:11px;color:var(--sec);text-align:center;padding:6px">${tr("هنوز قسط یا یادآور تکرارشونده‌ای ثبت نشده است.", "هیچ یادخەرەوەیەکی دووبارەبووەوە نییە.", "No recurring reminders yet.")}</div>`;
      return;
    }
    const freqLbl = { monthly: tr("ماهانه", "مانگانە", "Monthly"), weekly: tr("هفتگی", "هەفتانە", "Weekly"), yearly: tr("سالانه", "ساڵانە", "Yearly") };
    el.innerHTML = list.map(it => {
      const nextDt = getNextOccurrenceDate(it);
      const diffDays = Math.max(0, Math.ceil((nextDt.getTime() - Date.now()) / 86400000));
      return `<div class="rec-item">
        <div>
          <b>${esc(it.title)}</b>
          <div style="font-size:11.5px;color:var(--sec)">${esc(freqLbl[it.freq] || it.freq)} • ${tr("روز", "ڕۆژی", "Day")} ${fa(it.day)} • ${fa(it.time)} • <span style="color:var(--pri)">${fa(diffDays)} ${tr("روز مانده", "ڕۆژ ماوە", "days left")}</span></div>
        </div>
        <button type="button" class="ibtn" data-action="deleteRecurringItem" data-p0="${esc(it.id)}" data-t0="s" style="height:26px;padding:0 7px;color:var(--hol)">✕</button>
      </div>`;
    }).join("");
  };

  // --- 7. GLOBAL SEARCH ---
  window.openGlobalSearchModal = function() {
    triggerHaptic("light");
    const m = document.getElementById("globalSearchModal");
    if (m) {
      m.classList.add("open");
      const inp = document.getElementById("globalSearchInp");
      if (inp) { inp.value = ""; setTimeout(() => inp.focus(), 80); }
      runGlobalSearch("");
    }
  };

  window.jumpFromGlobalSearch = function(jy, jm, jd) {
    if (typeof closeModals === "function") closeModals();
    if (typeof sel !== "undefined") { sel = { jy, jm, jd }; }
    if (typeof syncViewToCalType === "function") syncViewToCalType(cfg.calType || "jalali");
    else if (typeof vy !== "undefined" && typeof vm !== "undefined") { vy = jy; vm = jm; }
    if (typeof switchTab === "function") switchTab("cal");
    if (typeof render === "function") render();
    triggerHaptic("medium");
  };

  window.runGlobalSearch = function(q) {
    const box = document.getElementById("globalSearchResults");
    if (!box) return;
    const term = String(q || "").trim().toLowerCase();
    if (!term) {
      box.innerHTML = `<div style="text-align:center;color:var(--sec);font-size:12px;padding:18px 8px">${tr("عبارتی مثل «نوروز»، «قسط» یا متن یادداشت خود را وارد کنید...", "وشەیەک بنووسە بۆ گەڕان...", "Type a keyword to search notes, reminders, and holidays...")}</div>`;
      return;
    }
    const hits = [];
    // 1. User Notes
    if (typeof notes === "object" && notes) {
      Object.keys(notes).forEach(k => {
        const arr = Array.isArray(notes[k]) ? notes[k] : [];
        const [jy, jm, jd] = k.split("-").map(Number);
        arr.forEach(n => {
          const norm = (typeof normNote === "function") ? normNote(n) : n;
          const txt = String((norm && (norm.t || norm.text || norm.title)) || (typeof n === "string" ? n : "") || "").trim();
          if (txt && txt.toLowerCase().includes(term)) {
            hits.push({ type: tr("یادداشت", "تێبینی", "Note"), title: txt, sub: `${fa(jy)}/${fa(jm)}/${fa(jd)}`, jy, jm, jd });
          }
        });
      });
    }
    // 2. Recurring reminders
    safeJsonParse(REC_KEY, []).forEach(r => {
      if (String(r.title || "").toLowerCase().includes(term)) {
        const nd = getNextOccurrenceDate(r);
        const nj = typeof toJ === "function" ? toJ(nd.getFullYear(), nd.getMonth() + 1, nd.getDate()) : tod;
        hits.push({ type: tr("تکرارشونده", "دووبارە", "Recurring"), title: r.title, sub: `${fa(nj.jy)}/${fa(nj.jm)}/${fa(nj.jd)}`, jy: nj.jy, jm: nj.jm, jd: nj.jd });
      }
    });
    // 3. Official & Emergency Holidays (current, viewed, and next year)
    const curY = (typeof tod !== "undefined" && tod.jy) ? tod.jy : 1405;
    const viewedY = (typeof sel !== "undefined" && sel.jy) ? sel.jy : curY;
    const yearsToScan = [...new Set([curY, viewedY, curY + 1])];
    if (typeof getEv === "function" && typeof mLen === "function") {
      for (const scanY of yearsToScan) {
        for (let m = 1; m <= 12; m++) {
          const ml = mLen(scanY, m);
          for (let d = 1; d <= ml; d++) {
            const evs = getEv(scanY, m, d);
            for (const ev of evs) {
              const t = String(ev?.[0] || "");
              if (t.toLowerCase().includes(term)) {
                hits.push({ type: ev[1] === 1 ? tr("تعطیل رسمی", "پشوو", "Holiday") : (ev[1] === 2 ? tr("غیرحضوری", "ئۆنلاین", "Remote") : tr("مناسبت", "بۆنە", "Event")), title: t, sub: `${fa(scanY)}/${fa(m)}/${fa(d)}`, jy: scanY, jm: m, jd: d });
                if (hits.length >= 45) break;
              }
            }
            if (hits.length >= 45) break;
          }
          if (hits.length >= 45) break;
        }
        if (hits.length >= 45) break;
      }
    }
    if (!hits.length) {
      box.innerHTML = `<div style="text-align:center;color:var(--sec);font-size:12px;padding:18px 8px">${tr("موردی یافت نشد.", "هیچ ئەنجامێک نەدۆزرایەوە.", "No results found.")}</div>`;
      return;
    }
    box.innerHTML = hits.slice(0, 35).map(h => `
      <div class="gs-item" data-action="jumpFromGlobalSearch" data-p0="${Number(h.jy)}" data-t0="n" data-p1="${Number(h.jm)}" data-t1="n" data-p2="${Number(h.jd)}" data-t2="n">
        <div style="min-width:0">
          <b style="font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(h.title)}</b>
          <span style="font-size:11.5px;color:var(--sec)">📅 ${esc(h.sub)}</span>
        </div>
        <span class="gs-badge">${esc(h.type)}</span>
      </div>`).join("");
  };

  // --- 8. OPTIONAL PRAYER TIMES (Iran Institute of Geophysics Method) ---
  function computePrayerTimes(lat, lon, dateObj) {
    const D2R = Math.PI / 180, R2D = 180 / Math.PI;
    const devTz = -dateObj.getTimezoneOffset() / 60;
    const isIranCoord = (lat >= 24 && lat <= 40 && lon >= 44 && lon <= 64);
    const isIraqCoord = (!isIranCoord && lat >= 29 && lat <= 38 && lon >= 38 && lon <= 49);
    const approxSolarTz = Math.round(lon / 15);
    const tz = isIranCoord ? 3.5 : (isIraqCoord ? 3 : (Math.abs(devTz - approxSolarTz) > 1.5 ? approxSolarTz : devTz));
    const jd = Math.floor((Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()) / 86400000) + 2440587.5);
    const d = jd - 2451545.0;
    const g = (357.529 + 0.98560028 * d) % 360;
    const q = (280.459 + 0.98564736 * d) % 360;
    const L = (q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R)) % 360;
    const e = 23.439 - 0.00000036 * d;
    const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
    const RA = Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D / 15;
    let eqT = q / 15 - ((RA % 24 + 24) % 24);
    if (eqT > 12) eqT -= 24; if (eqT < -12) eqT += 24;
    const dhuhr = 12 + tz - lon / 15 - eqT;
    function hourAngle(angle) {
      const cosH = (-Math.sin(angle * D2R) - Math.sin(lat * D2R) * Math.sin(decl * D2R)) / (Math.cos(lat * D2R) * Math.cos(decl * D2R));
      if (cosH > 1 || cosH < -1) return 0;
      return Math.acos(cosH) * R2D / 15;
    }
    const fajr = dhuhr - hourAngle(17.7);
    const sunrise = dhuhr - hourAngle(0.833);
    const sunset = dhuhr + hourAngle(0.833);
    const maghrib = dhuhr + hourAngle(4.5);
    let midnight = (sunset + (fajr + 24)) / 2;
    if (midnight >= 24) midnight -= 24;
    return { fajr, sunrise, dhuhr, sunset, maghrib, midnight };
  }

  function fmtPrayerHr(h) {
    const norm = ((h % 24) + 24) % 24;
    const hh = Math.floor(norm);
    const mm = Math.round((norm - hh) * 60);
    const fh = (hh + (mm === 60 ? 1 : 0)) % 24;
    const fm = mm === 60 ? 0 : mm;
    return fa(String(fh).padStart(2, "0") + ":" + String(fm).padStart(2, "0"));
  }

  window.renderPrayerTimes = function() {
    const card = document.getElementById("prayerTimesCard");
    const grid = document.getElementById("prayerTimesGrid");
    const btn = document.getElementById("prayerCityBtn");
    if (!card || !grid) return;
    if (!cfg || !cfg.showPrayer) { card.style.display = "none"; return; }
    card.style.display = "flex";
    const srcCity = cfg.prayerCity || cfg.city || "35.6892,51.3890,تهران";
    const parts = String(srcCity).split(",");
    const lat = Number(parts[0]) || 35.6892, lon = Number(parts[1]) || 51.3890, cname = parts[2] || "تهران";
    const dispName = (typeof trCity === "function") ? trCity(cname) : cname;
    if (btn) btn.textContent = "📍 " + dispName + " ▾";
    const now = new Date();
    const nowHr = now.getHours() + now.getMinutes() / 60;
    const pt = computePrayerTimes(lat, lon, now);
    const items = [
      { k: "fajr", n: tr("اذان صبح", "بانگی بەیانی", "Fajr"), v: pt.fajr },
      { k: "sunrise", n: tr("طلوع آفتاب", "هەڵهاتنی خۆر", "Sunrise"), v: pt.sunrise },
      { k: "dhuhr", n: tr("اذان ظهر", "بانگی نیوەڕۆ", "Dhuhr"), v: pt.dhuhr },
      { k: "sunset", n: tr("غروب آفتاب", "خۆرئاوابوون", "Sunset"), v: pt.sunset },
      { k: "maghrib", n: tr("اذان مغرب", "بانگی مەغریب", "Maghrib"), v: pt.maghrib },
      { k: "midnight", n: tr("نیمه‌شب شرعی", "نیوەشەو", "Midnight"), v: pt.midnight }
    ];
    let nextKey = items.find(x => x.v > nowHr)?.k || "fajr";
    grid.innerHTML = items.map(x => `<div class="prayer-pill ${x.k === nextKey ? "next" : ""}"><span class="pn">${x.n}</span><span class="pt">${fmtPrayerHr(x.v)}</span></div>`).join("");
  };

  // --- 9. FULL JSON BACKUP & RESTORE (Native Android SAF + PWA Browser) ---
  function applyFullJsonBackupText(rawText) {
    try {
      const parsed = JSON.parse(String(rawText || "{}"));
      const d = parsed.data || parsed;
      const clean = (typeof sanitizeFullJsonBackup === "function") ? sanitizeFullJsonBackup(d) : null;
      if (!clean) throw new Error("invalid");
      // Keep this device's API keys; backups no longer carry them.
      if (clean.cal_cfg_v4) {
        if (typeof cfg !== "undefined" && cfg.waqiToken) clean.cal_cfg_v4.waqiToken = cfg.waqiToken;
        if (typeof cfg !== "undefined" && cfg.iqairKey) clean.cal_cfg_v4.iqairKey = cfg.iqairKey;
      }
      if (clean.smartcal_ai_notes_cfg_v1) {
        const deviceAi = safeJsonParse("smartcal_ai_notes_cfg_v1", null);
        if (deviceAi && deviceAi.apiKey) clean.smartcal_ai_notes_cfg_v1.apiKey = deviceAi.apiKey;
        if (!clean.smartcal_ai_notes_cfg_v1.endpoint && deviceAi && deviceAi.endpoint) {
          clean.smartcal_ai_notes_cfg_v1.endpoint = deviceAi.endpoint;
        }
      }
      try {
        localStorage.setItem("cal_safety_snapshot_v26", JSON.stringify({
          cfg: typeof cfg !== "undefined" ? cfg : null,
          notes: typeof notes !== "undefined" ? notes : null,
          birthCfg: typeof birthCfg !== "undefined" ? birthCfg : null, ts: Date.now()
        }));
      } catch(e) {}
      Object.entries(clean).forEach(([key, value]) => {
        localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
      });
      // Settings single-owner: imported cfg goes through the store so the
      // font-scale mirror + Android bridge match before the reload.
      if (clean.cal_cfg_v4 && typeof saveSettingsToStore === "function") {
        saveSettingsToStore(localStorage, clean.cal_cfg_v4);
      }
      triggerHaptic("medium");
      if (typeof showToast === "function") showToast(tr("بازیابی کامل انجام شد! در حال بارگذاری مجدد...", "گەڕاندنەوە سەرکەوتوو بوو!", "Restore complete! Reloading..."));
      setTimeout(() => { if (window.NativePlatformBridge && typeof window.NativePlatformBridge.reloadHostFrame === "function") window.NativePlatformBridge.reloadHostFrame(); else location.reload(); }, 700);
    } catch(e) {
      triggerHaptic("heavy");
      if (typeof showToast === "function") showToast(tr("فایل بکاپ معتبر نیست ❌", "فایلەکە دروست نییە ❌", "Invalid backup file ❌"));
    }
  }

  window.onNativeFileSaved = function(ok) {
    if (ok) {
      triggerHaptic("medium");
      if (typeof showToast === "function") showToast(tr("فایل بکاپ کامل با موفقیت ذخیره شد ✅", "فایلی پاڵپشت بە سەرکەوتوویی پاشەکەوت کرا ✅", "Full JSON backup saved ✅"));
    } else {
      if (typeof showToast === "function") showToast(tr("ذخیره فایل بکاپ لغو شد", "پاشەکەوتکردن هەڵوەشایەوە", "Backup save cancelled"));
    }
  };

  window.onNativeJsonBackupPicked = function(rawText) {
    if (rawText && String(rawText).trim().length > 2) {
      applyFullJsonBackupText(rawText);
    }
  };

  window.downloadFullJsonBackup = function() {
    const payload = {
      app: "SmartCal",
      version: (typeof APP_CURRENT_VER !== "undefined" ? APP_CURRENT_VER : "84.15"),
      exportedAt: new Date().toISOString(),
      data: {
        cal_cfg_v4: safeJsonParse("cal_cfg_v4", cfg),
        cal_notes_v4: safeJsonParse("cal_notes_v4", typeof notes !== "undefined" ? notes : {}),
        cal_birth_v1: safeJsonParse("cal_birth_v1", typeof birthCfg !== "undefined" ? birthCfg : null),
        cal_cities_v9: safeJsonParse("cal_cities_v9", typeof customCities !== "undefined" ? customCities : []),
        cal_user_ev_v11: safeJsonParse("cal_user_ev_v11", typeof customUserEv !== "undefined" ? customUserEv : {}),
        cal_status_notif_v1: localStorage.getItem("cal_status_notif_v1"),
        smartcal_ai_notes_cfg_v1: safeJsonParse("smartcal_ai_notes_cfg_v1", null),
        smartcal_portfolio_v74: safeJsonParse(PF_KEY, []),
        smartcal_price_alerts_v74: safeJsonParse(PA_KEY, []),
        smartcal_recurring_v74: safeJsonParse(REC_KEY, []),
        smartcal_mkt_prefs_v72: safeJsonParse("smartcal_mkt_prefs_v72", null)
      }
    };
    payload.data = stripBackupSecrets(payload.data);
    const jsonStr = JSON.stringify(payload, null, 2);
    const filename = "SmartCal-Backup-" + new Date().toISOString().slice(0, 10) + ".json";
    triggerHaptic("medium");
    if (window.NativePlatformBridge && typeof window.NativePlatformBridge.saveTextFile === "function") {
      try {
        if (window.__suppressAutoRelock) window.__suppressAutoRelock(60000);
        if (window.NativePlatformBridge.saveTextFile(filename, "application/json", jsonStr)) return;
      } catch(e) {}
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.saveTextFileNative === "function") {
      try {
        if (window.__suppressAutoRelock) window.__suppressAutoRelock(60000);
        window.AndroidBridge.saveTextFileNative(filename, "application/json", jsonStr);
        return;
      } catch(e) {}
    }
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 300);
    if (typeof showToast === "function") showToast(tr("فایل بکاپ کامل ذخیره شد ✅", "فایلی پاڵپشت پاشەکەوت کرا ✅", "Full JSON backup downloaded ✅"));
  };

  window.triggerFullJsonRestore = function() {
    triggerHaptic("light");
    if (window.NativePlatformBridge && typeof window.NativePlatformBridge.pickTextFile === "function") {
      try {
        if (window.__suppressAutoRelock) window.__suppressAutoRelock(60000);
        window.NativePlatformBridge.pickTextFile("application/json");
        return;
      } catch(e) {}
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.pickTextFileNative === "function") {
      try {
        if (window.__suppressAutoRelock) window.__suppressAutoRelock(60000);
        window.AndroidBridge.pickTextFileNative("application/json");
        return;
      } catch(e) {}
    }
    const inp = document.getElementById("fullJsonRestoreInp");
    if (inp) inp.click();
  };

  window.restoreFullJsonBackup = function(input) {
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function() { applyFullJsonBackupText(reader.result); };
    reader.readAsText(file);
    input.value = "";
  };

  // --- 10. PRIVACY LOCK (Themed 4-Digit PIN + Native Android BiometricPrompt) ---
  let pinBuf = "";
  let pinMode = "unlock"; // "unlock" | "set" | "disable"
  function hashPin(p) {
    let h = 2166136261;
    const s = "SC74_" + String(p);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  }
  function hasNativeBiometric() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.requestDeviceAuth === "function");
  }
  function updateLockSettingsUI() {
    const hasPin = !!localStorage.getItem(LOCK_KEY);
    const st = document.getElementById("privacyLockStatusTxt");
    const btn = document.getElementById("privacyLockToggleBtn");
    if (st) st.textContent = hasPin ? tr("فعال • قفل هنگام ورود به برنامه", "چالاکە • قوفڵی چوونەژوورەوە", "Enabled • Locked on launch") : tr("غیرفعال • محافظت از یادداشت‌ها و سبد دارایی", "ناچالاکە", "Disabled");
    if (btn) btn.textContent = hasPin ? tr("حذف قفل", "لابردنی قوفڵ", "Disable") : tr("تنظیم قفل", "دانانی قوفڵ", "Set PIN");
  }
  function openPinOverlay(mode) {
    pinMode = mode;
    pinBuf = "";
    updatePinDots();
    const ov = document.getElementById("privacyLockOverlay");
    const tit = document.getElementById("lockOverlayTitle");
    const sub = document.getElementById("lockOverlaySub");
    const cancelBtn = document.getElementById("pinCancelBtn");
    const bioBtn = document.getElementById("pinBioBtn");
    if (sub) sub.style.color = "var(--sec)";
    if (mode === "set") {
      if (tit) tit.textContent = tr("تنظیم رمز ۴ رقمی", "دانانی پینی ٤ ژمارەیی", "Set 4-Digit PIN");
      if (sub) sub.textContent = tr("یک رمز ۴ رقمی برای قفل برنامه انتخاب کنید", "پینێکی ٤ ژمارەیی هەڵبژێرە", "Choose a 4-digit PIN to lock Smart Cal");
      if (cancelBtn) { cancelBtn.style.display = "inline-block"; cancelBtn.textContent = tr("انصراف", "پاشگەزبوونەوە", "Cancel"); }
      if (bioBtn) bioBtn.style.visibility = "hidden";
    } else if (mode === "disable") {
      if (tit) tit.textContent = tr("حذف قفل حریم خصوصی", "لابردنی قوفڵی تایبەتمەندی", "Disable Privacy Lock");
      if (sub) sub.textContent = tr("رمز ۴ رقمی فعلی یا اثر انگشت را وارد کنید", "پینی ئێستا یان پەنجەمۆر بەکاربهێنە", "Enter current PIN or use fingerprint");
      if (cancelBtn) { cancelBtn.style.display = "inline-block"; cancelBtn.textContent = tr("انصراف", "پاشگەزبوونەوە", "Cancel"); }
      if (bioBtn) { bioBtn.style.visibility = "visible"; bioBtn.style.opacity = hasNativeBiometric() ? "1" : "0.3"; }
    } else {
      if (tit) tit.textContent = tr("Smart Cal قفل است", "Smart Cal قوفڵ کراوە", "Smart Cal is Locked");
      if (sub) sub.textContent = tr("رمز ۴ رقمی یا اثر انگشت خود را وارد کنید", "پین یان پەنجەمۆرەکەت بەکاربهێنە", "Enter your 4-digit PIN or use fingerprint");
      if (cancelBtn) cancelBtn.style.display = "none";
      if (bioBtn) { bioBtn.style.visibility = "visible"; bioBtn.style.opacity = hasNativeBiometric() ? "1" : "0.3"; }
    }
    if (ov) ov.classList.add("show");
  }
  window.closePinOverlay = function() {
    if (pinMode === "unlock") return;
    pinBuf = "";
    updatePinDots();
    document.getElementById("privacyLockOverlay")?.classList.remove("show");
  };
  window.configurePrivacyLock = function() {
    const existing = localStorage.getItem(LOCK_KEY);
    openPinOverlay(existing ? "disable" : "set");
  };

  function syncNativeSecureFlag() {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setPrivacyLockActive === "function") {
        window.AndroidBridge.setPrivacyLockActive(!!localStorage.getItem(LOCK_KEY));
      }
    } catch (e) {}
  }
  function updatePinDots() {
    document.querySelectorAll("#lockPinDots .pin-dot").forEach((d, i) => d.classList.toggle("filled", i < pinBuf.length));
  }
  function completePinActionSuccess() {
    pinBuf = "";
    updatePinDots();
    document.getElementById("privacyLockOverlay")?.classList.remove("show");
    triggerHaptic("medium");
    if (pinMode === "disable") {
      localStorage.removeItem(LOCK_KEY);
      syncNativeSecureFlag();
      updateLockSettingsUI();
      if (typeof showToast === "function") showToast(tr("قفل حریم خصوصی غیرفعال شد 🔓", "قوفڵ ناچالاک کرا 🔓", "Privacy lock disabled 🔓"));
    }
  }
  window.pinPadPress = function(digit) {
    triggerHaptic("light");
    if (pinBuf.length >= 4) return;
    pinBuf += String(digit);
    updatePinDots();
    if (pinBuf.length === 4) {
      if (pinMode === "set") {
        localStorage.setItem(LOCK_KEY, hashPin(pinBuf));
        syncNativeSecureFlag();
        pinBuf = "";
        updatePinDots();
        document.getElementById("privacyLockOverlay")?.classList.remove("show");
        updateLockSettingsUI();
        triggerHaptic("medium");
        if (typeof showToast === "function") showToast(tr("قفل ۴ رقمی و اثر انگشت فعال شد 🔐", "قوفڵ چالاک کرا 🔐", "Privacy lock enabled 🔐"));
        return;
      }
      const saved = localStorage.getItem(LOCK_KEY);
      if (hashPin(pinBuf) === saved) {
        completePinActionSuccess();
      } else {
        pinBuf = "";
        updatePinDots();
        triggerHaptic("heavy");
        const sub = document.getElementById("lockOverlaySub");
        if (sub) { sub.textContent = tr("رمز اشتباه است! دوباره تلاش کنید", "پین هەڵەیە!", "Wrong PIN! Try again"); sub.style.color = "var(--hol)"; }
      }
    }
  };
  window.pinPadBackspace = function() { pinBuf = pinBuf.slice(0, -1); updatePinDots(); triggerHaptic("light"); };
  let _bgHiddenAt = 0;
  let _suppressRelockUntil = 0;
  window.__suppressAutoRelock = function(ms = 15000) {
    _suppressRelockUntil = Date.now() + ms;
  };
  document.addEventListener("visibilitychange", function() {
    if (document.visibilityState === "hidden") {
      _bgHiddenAt = Date.now();
    } else if (document.visibilityState === "visible") {
      if (!localStorage.getItem(LOCK_KEY)) return;
      if (Date.now() < _suppressRelockUntil) return;
      if (_bgHiddenAt && (Date.now() - _bgHiddenAt >= 30000)) {
        const ov = document.getElementById("privacyLockOverlay");
        if (ov && !ov.classList.contains("show")) {
          openPinOverlay("unlock");
          if (hasNativeBiometric()) {
            setTimeout(() => { try { window.__suppressAutoRelock(8000); window.AndroidBridge.requestDeviceAuth(); } catch(e) {} }, 300);
          }
        }
      }
    }
  });

  window.triggerNativeBiometricUnlock = function() {
    if (hasNativeBiometric()) {
      window.__suppressAutoRelock(15000);
      try { window.AndroidBridge.requestDeviceAuth(); } catch(e) {}
    } else {
      if (typeof showToast === "function") showToast(tr("ورود با اثر انگشت مخصوص نسخه اندروید است", "تایبەتە بە ئەندرۆید", "Biometric unlock is available in Android app"));
    }
  };
  window.onNativeDeviceAuthResult = function(success) {
    if (success) {
      completePinActionSuccess();
    }
  };

  // --- 11. MARKET & TODAY TASKS WIDGET SYNC (Android) ---
  function syncMarketAndTasksWidget() {
    const hasAnd = !!(window.AndroidBridge && typeof window.AndroidBridge.updateMarketWidgetData === "function");
    const hasDesk = !!(window.NativePlatformBridge && typeof window.NativePlatformBridge.syncWidgetData === "function");
    if (!hasAnd && !hasDesk) return;
    try {
      const assets = getAllLiveAssets();
      const map = Object.fromEntries(assets.map(a => [a.ico, a]));
      const pick = ["g18", "emami", "usd", "eur"].map(k => map[k]).filter(Boolean).slice(0, 4);
      const rates = pick.map(x => ({ n: x.n.replace(/\(.*?\)/g, "").trim(), p: fmtToman(x.p), c: x.c || "0%" }));
      const todKey = (typeof tod !== "undefined") ? `${tod.jy}-${tod.jm}-${tod.jd}` : "";
      const rawTodayNotes = (typeof notes === "object" && notes && Array.isArray(notes[todKey])) ? notes[todKey] : [];
      const openTodayNotes = rawTodayNotes
        .map(raw => (typeof normNote === "function") ? normNote(raw) : raw)
        .filter(n => n && !n.done && String(n.t || n.text || n.title || "").trim());
      const recDue = safeJsonParse(REC_KEY, []).filter(r => Math.ceil((getNextOccurrenceDate(r).getTime() - Date.now()) / 86400000) <= 1);
      const taskCount = openTodayNotes.length + recDue.length;
      const firstNoteTxt = openTodayNotes[0] ? String(openTodayNotes[0].t || openTodayNotes[0].text || openTodayNotes[0].title || "").trim() : "";
      const firstTask = firstNoteTxt || String(recDue[0]?.title || "").trim();
      const payloadObj = { rates, taskCount, firstTask, calType: (typeof cfg !== "undefined" && cfg && cfg.calType) || "jalali", lang: (typeof cfg !== "undefined" && cfg && cfg.lang) || "fa", theme: (typeof cfg !== "undefined" && cfg && cfg.theme) || "auto", color: (typeof cfg !== "undefined" && cfg && cfg.color) || 0 };
      if (hasAnd) window.AndroidBridge.updateMarketWidgetData(JSON.stringify(payloadObj));
      if (hasDesk) window.NativePlatformBridge.syncWidgetData(payloadObj);
    } catch(e) {}
  }

  // --- HOOK INTO EXISTING RENDER LIFECYCLE ---
  const _origRenderMarket = window.renderMarket;
  if (typeof _origRenderMarket === "function") {
    window.renderMarket = function(d, isCached) {
      const out = _origRenderMarket.apply(this, arguments);
      try {
        populateAssetSelects();
        renderPortfolio();
        renderPriceAlerts();
        evaluatePriceAlerts();
        calcMarketConverter();
        syncMarketAndTasksWidget();
      } catch(e) {}
      return out;
    };
  }


  // --- 12. FULL TRILINGUAL LOCALIZATION FOR v74 PRO SUITE (FA / KU / EN) ---
  window.applyProSuiteLanguageUI = function() {
    const s = (id, faTxt, kuTxt, enTxt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = tr(faTxt, kuTxt, enTxt);
    };
    const p = (id, faTxt, kuTxt, enTxt) => {
      const el = document.getElementById(id);
      if (el) el.placeholder = tr(faTxt, kuTxt, enTxt);
    };
    // Top bar Search
    s("openGlobalSearchTxt", "جستجو", "گەڕان", "Search");
    const gsBtn = document.getElementById("openGlobalSearch");
    if (gsBtn) gsBtn.title = tr("جستجوی سراسری در یادداشت‌ها، اقساط و تعطیلات", "گەڕانی گشتی لە تێبینی، قست و پشووەکاندا", "Global search across notes, reminders & holidays");

    // Prayer Times card
    s("prayerCardTitle", "🕌 اوقات شرعی امروز", "🕌 کاتەکانی بانگی ئەمڕۆ", "🕌 Today's Prayer Times");

    // Market ProSuite
    s("mktProSuiteTitle", "💼 ابزارهای حرفه‌ای دارایی", "💼 ئامرازە پرۆفیشناڵەکانی دارایی", "💼 Pro Asset Tools");
    const tabs = document.querySelectorAll("#mktProTabs .fchip");
    if (tabs.length >= 3) {
      tabs[0].textContent = tr("💼 سبد دارایی", "💼 سەبەتەی دارایی", "💼 Portfolio");
      tabs[1].textContent = tr("🔔 هشدار قیمت", "🔔 ئاگادارکردنەوەی نرخ", "🔔 Alerts");
      tabs[2].textContent = tr("⇄ مبدل نرخ", "⇄ گۆڕینەوەی نرخ", "⇄ Converter");
    }
    s("pfTotalLbl", "ارزش کل سبد دارایی شما:", "کۆی گشتی سەبەتەی داراییت:", "Total Portfolio Value:");
    p("pfQtyInp", "مقدار / تعداد", "بڕ / ژمارە", "Qty / Amount");
    s("pfAddBtn", "➕ افزودن", "➕ زیادکردن", "➕ Add");
    s("paHelpTxt", "برای هر دارایی سقف یا کف قیمتی (تومان) تعیین کنید تا هنگام عبور نرخ، اعلان دریافت کنید.", "بۆ هەر داراییەک بەرزترین یان نزمترین نرخ (تمەن) دیاری بکە بۆ وەرگرتنی ئاگادارکردنەوە.", "Set an upper or lower target (Toman) to get alerted when the live rate crosses it.");
    s("paOptAbove", "📈 بالای", "📈 سەروو", "📈 Above");
    s("paOptBelow", "📉 زیر", "📉 خواروو", "📉 Below");
    p("paTargetInp", "قیمت هدف (تومان)", "نرخی ئامانج (تمەن)", "Target price (Toman)");
    s("paAddBtn", "🔔 ثبت", "🔔 تۆمار", "🔔 Set");

    // Recurring Reminders
    s("recBlockTitle", "🔁 اقساط، چک‌ها و یادآورهای تکرارشونده", "🔁 قست، چەک و یادخەرەوە دووبارەبووەکان", "🔁 Recurring Reminders & Bills");
    s("recBlockSub", "تکرار ماهانه، هفتگی یا سالانه با هشدار روز قبل و همان روز", "دووبارەبوونەوەی مانگانە، هەفتانە یان ساڵانە بە ئاگادارکردنەوە", "Monthly, weekly or yearly schedule with 1-day-before & same-day alerts");
    s("recAddToggleBtn", "➕ افزودن قسط/تکرار", "➕ زیادکردن", "➕ Add Bill/Repeat");
    p("recTitleInp", "عنوان (مثلاً: قسط وام مسکن، اجاره، تمدید بیمه...)", "ناونیشان (بۆ نموونە: قست، کرێ، بیمە...)", "Title (e.g. Rent, Loan installment, Insurance...)");
    s("recOptMonthly", "ماهانه", "مانگانە", "Monthly");
    s("recOptWeekly", "هفتگی", "هەفتانە", "Weekly");
    s("recOptYearly", "سالانه", "ساڵانە", "Yearly");
    p("recDayInp", "روز ماه (۱ تا ۳۱)", "ڕۆژی مانگ (١ تا ٣١)", "Day (1-31)");
    s("recNotifyPrevLbl", "هشدار ۱ روز قبل", "ئاگاداری ١ ڕۆژ پێشتر", "Alert 1 day before");
    s("recNotifySameLbl", "هشدار همان روز", "ئاگاداری هەمان ڕۆژ", "Alert same day");
    s("recSaveBtn", "💾 ذخیره", "💾 پاشەکەوت", "💾 Save");

    // Settings Backup & Extra Toggles
    s("btnFullJsonBackup", "💾 دانلود بکاپ کامل (.json)", "💾 داگرتنی پاڵپشتی تەواو (.json)", "💾 Full JSON Backup");
    s("btnFullJsonRestore", "📂 بازیابی فایل (.json)", "📂 گەڕاندنەوەی فایل (.json)", "📂 Restore (.json)");
    s("lblShowPrayerTitle", "🕌 نمایش اوقات شرعی در صفحه تقویم", "🕌 پیشاندانی کاتەکانی بانگ لە ڕۆژژمێردا", "🕌 Show Prayer Times on Calendar");
    s("lblShowPrayerSub", "محاسبه دقیق آفلاین بر اساس شهر انتخابی شما", "هەژمارکردنی وردی ئۆفلاین بەپێی شارەکەت", "Offline astronomical calculation for your selected city");
    s("lblHapticTitle", "📳 بازخورد لمسی ملایم (Haptic)", "📳 لەرزینی نەرمی دەستلێدان (Haptic)", "📳 Subtle Haptic Feedback");
    s("lblHapticSub", "ویبره بسیار ظریف هنگام تغییر تب و انتخاب روزها", "لەرزینی زۆر نەرم لە کاتی گۆڕینی تاب و هەڵبژاردنی ڕۆژەکان", "Crisp light vibration on tab switches & day selection");
    s("lblPrivacyLockTitle", "🔐 قفل حریم خصوصی (پین / اثر انگشت)", "🔐 قوفڵی تایبەتمەندی (پین / پەنجەمۆر)", "🔐 Privacy Lock (PIN / Biometric)");

    // Global Search & Lock Overlay
    s("gsModalTit", "🔍 جستجوی سراسری هوشمند", "🔍 گەڕانی گشتی زیرەک", "🔍 Smart Global Search");
    p("globalSearchInp", "جستجو در یادداشت‌ها، اقساط، تعطیلات و مناسبت‌ها...", "گەڕان لە تێبینی، قست، پشوو و بۆنەکاندا...", "Search notes, bills, holidays & events...");
    s("lockOverlayTitle", "Smart Cal قفل است", "Smart Cal قوفڵ کراوە", "Smart Cal is Locked");
    s("lockOverlaySub", "رمز ۴ رقمی خود را وارد کنید", "پینە ٤ ژمارەییەکەت بنووسە", "Enter your 4-digit PIN");

    updateLockSettingsUI();
    populateAssetSelects();
    renderPortfolio();
    renderPriceAlerts();
    const paInp = document.getElementById("paTargetInp");
    if (paInp && paInp.value) onPaTargetInput(paInp);
    renderRecurringList();
    renderPrayerTimes();
    calcMarketConverter();
  };

  const _origApplyCfg = window.applyCfg;
  if (typeof _origApplyCfg === "function") {
    window.applyCfg = function() {
      const out = _origApplyCfg.apply(this, arguments);
      try {
        const sp = document.getElementById("setShowPrayer");
        if (sp) sp.checked = !!cfg.showPrayer;
        const sh = document.getElementById("setHaptic");
        if (sh) sh.checked = cfg.haptic !== false;
        applyProSuiteLanguageUI();
      } catch(e) {}
      return out;
    };
  }

  // Initial bootstrap
  setTimeout(function() {
    try {
      populateAssetSelects();
      renderPortfolio();
      renderPriceAlerts();
      renderRecurringList();
      applyProSuiteLanguageUI();
      const sp = document.getElementById("setShowPrayer"); if (sp) sp.checked = !!cfg.showPrayer;
      const sh = document.getElementById("setHaptic"); if (sh) sh.checked = cfg.haptic !== false;
      if (localStorage.getItem(LOCK_KEY)) {
        syncNativeSecureFlag();
        openPinOverlay("unlock");
        if (hasNativeBiometric()) {
          setTimeout(() => { try { window.AndroidBridge.requestDeviceAuth(); } catch(e) {} }, 450);
        }
      }
      safeJsonParse(REC_KEY, []).forEach(scheduleRecurringNativeAlarm);
      syncMarketAndTasksWidget();
    } catch(e) {}
  }, 350);
})();

/* ===== SmartCal v81.9 — Extra trilingual DOM localization (fa / ku / en) =====
   Maps static Persian UI strings (text nodes + title/placeholder/aria-label) to ku/en.
   Works in every direction (fa<->ku<->en) and auto-applies to dynamically inserted nodes. */
(function(){
  const D = [
    ["📲 نصب نسخه وب‌اپلیکیشن تمام‌صفحه (Edge-to-Edge)","📲 دامەزراندنی وێب‌ئەپی پڕ‌شاشە (Edge-to-Edge)","📲 Install fullscreen web app (Edge-to-Edge)"],
    ["نصب مستقیم روی صفحه اصلی گوشی بدون نوار مرورگر","دامەزراندنی ڕاستەوخۆ لەسەر شاشەی سەرەکی بێ هێڵی وێبگەڕ","Install directly on your home screen without the browser bar"],
    ["نصب اپ","دامەزراندنی ئەپ","Install app"],
    ["نصب","دامەزراندن","Install"],
    ["تهران","تاران","Tehran"],
    ["حالت آفلاین • در انتظار اتصال اینترنت","دۆخی ئۆفلاین • چاوەڕێی ئینتەرنێت","Offline • waiting for internet"],
    ["در حال دریافت وضعیت هوا...","وەرگرتنی دۆخی کەشوهەوا...","Fetching weather..."],
    ["نامشخص","نادیار","Unknown"],
    ["در حال بررسی...","لە پشکنیندایە...","Checking..."],
    ["کش آفلاین","کاشی ئۆفلاین","Offline cache"],
    ["🌤️ کارت آب‌وهوا","🌤️ کارتی کەشوهەوا","🌤️ Weather card"],
    ["📅 کارت تقویم","📅 کارتی ڕۆژژمێر","📅 Calendar card"],
    ["📝 جزئیات روز و یادداشت","📝 وردەکاری ڕۆژ و تێبینی","📝 Day details & notes"],
    ["📌 مناسبت‌های ماه","📌 بۆنەکانی مانگ","📌 Month events"],
    ["مناسبت‌ها و تعطیلات این ماه","بۆنە و پشووەکانی ئەم مانگە","This month's events & holidays"],
    ["✍️ ثبت سریع یادداشت","✍️ تۆمارکردنی خێرای تێبینی","✍️ Quick note"],
    ["🔍 جستجو و فیلترها","🔍 گەڕان و فلتەرەکان","🔍 Search & filters"],
    ["🗂️ لیست یادداشت‌ها","🗂️ لیستی تێبینیەکان","🗂️ Notes list"],
    ["🪙 بازار طلا و سکه","🪙 بازاڕی زێڕ و سکە","🪙 Gold & coin market"],
    ["💵 نرخ ارزهای خارجی","💵 نرخی دراوە بیانییەکان","💵 Foreign exchange rates"],
    ["طلای ۱۸ عیار (گرم)","زێڕی ١٨ عەیار (گرام)","18K Gold (gram)"],
    ["سکه امامی","سکەی ئیمامی","Imami coin"],
    ["دلار آمریکا","دۆلاری ئەمریکی","US Dollar"],
    ["یورو اروپا","یۆرۆی ئەوروپا","Euro"],
    ["تومان ایران","تمەنی ئێران","Iranian Toman"],
    ["در حال اتصال به پایگاه داده نرخ لحظه‌ای...","پەیوەندی بە بنکەی نرخی ڕاستەوخۆ...","Connecting to live rates database..."],
    ["شاخص کیفیت هوا","ئیندێکسی کوالیتی هەوا","Air Quality Index"],
    ["اولویت ویژه","ئەولەویەتی تایبەت","Top priority"],
    ["بالاتر","بەرزتر","Move up"],
    ["پایین‌تر","نزمتر","Move down"],
    ["--٪","--٪","--%"],
    ["همه","هەموو","All"],
    ["طلا و فلزات","زێڕ و کانزاکان","Gold & metals"],
    ["ارزها","دراوەکان","Currencies"],
    ["⚙️ اولویت","⚙️ ئەولەویەت","⚙️ Priority"],
    ["مدیریت پیشرفته یادداشت‌ها، چک‌لیست‌ها و یادآورهای صوتی","بەڕێوەبردنی پێشکەوتووی تێبینی، چێک‌لیست و بیرخەرەوەی دەنگی","Advanced management of notes, checklists and voice reminders"],
    ["📊 پیشرفت انجام کارها و یادآورها","📊 پێشکەوتنی ئەنجامدانی کار و بیرخەرەوەکان","📊 Task & reminder progress"],
    ["بر اساس تاریخ تولد و انرژی امروز","بەپێی ڕێکەوتی لەدایکبوون و وزەی ئەمڕۆ","Based on your birth date and today's energy"],
    ["🎂 برای نمایش روزشمار تولد، سن دقیق و طالع شخصی، تاریخ تولد خود را بالا انتخاب و ثبت کنید.","🎂 بۆ پیشاندانی ڕۆژژمێری لەدایکبوون، تەمەنی ورد و ئاڵعی تایبەت، ڕێکەوتی لەدایکبوونت لە سەرەوە هەڵبژێرە و تۆمار بکە.","🎂 To see your birthday countdown, exact age and personal horoscope, pick and save your birth date above."],
    ["🌦️ تطبیق خودکار با آب‌وهوا و فصل","🌦️ گونجاندنی خۆکار لەگەڵ کەشوهەوا و وەرز","🌦️ Auto-adapt to weather & season"],
    ["🔀 چیدمان و جابه‌جایی کارت‌ها","🔀 ڕێکخستن و گواستنەوەی کارتەکان","🔀 Card layout & reordering"],
    ["تغییر ترتیب دلخواه کارت‌ها در تمام بخش‌ها","گۆڕینی ڕیزبەندی کارتەکان لە هەموو بەشەکان","Reorder cards in all sections"],
    ["ویرایش","دەستکاری","Edit"],
    ["🇮🇷 فارسی","🇮🇷 فارسی","🇮🇷 Persian"],
    ["☀️ کوردی","☀️ کوردی","☀️ Kurdish"],
    ["☀️ شمسی","☀️ هەتاوی","☀️ Solar Hijri"],
    ["☀️ هجری شمسی","☀️ کۆچی هەتاوی","☀️ Solar Hijri"],
    ["🌍 میلادی","🌍 زایینی","🌍 Gregorian"],
    ["📋 شمسی","📋 هەتاوی","📋 Jalali"],
    ["📋 میلادی","📋 زایینی","📋 Gregorian"],
    ["➕ ایجاد یادداشت هوشمند","➕ دروستکردنی تێبینی ژیر","➕ Create smart note"],
    ["✏️ ویرایش یادداشت هوشمند","✏️ دەستکاری تێبینی ژیر","✏️ Edit smart note"],
    ["تاریخ یادداشت (شمسی):","ڕێکەوتی تێبینی (هەتاوی):","Note date (Jalali):"],
    ["دسته‌بندی:","پۆلێن:","Category:"],
    ["👤 شخصی","👤 کەسی","👤 Personal"],
    ["💼 کاری و جلسه","💼 کار و کۆبوونەوە","💼 Work & meeting"],
    ["💰 مالی و چک","💰 دارایی و چێک","💰 Finance & cheque"],
    ["🛒 خرید","🛒 کڕین","🛒 Shopping"],
    ["⭐ مهم و فوری","⭐ گرنگ و بەپەلە","⭐ Important & urgent"],
    ["اولویت:","ئەولەویەت:","Priority:"],
    ["🟢 عادی","🟢 ئاسایی","🟢 Normal"],
    ["🟡 متوسط","🟡 ناوەند","🟡 Medium"],
    ["🔴 فوری / بالا","🔴 بەپەلە / بەرز","🔴 Urgent / High"],
    ["ساعت هشدار:","کاتی ئاگادارکردنەوە:","Alarm time:"],
    ["متن یادداشت یا چک‌لیست (هر خط با - یک آیتم تیک‌دار می‌شود):","دەقی تێبینی یان چێک‌لیست (هەر دێڕێک بە - دەبێتە خاڵێکی نیشانەکراو):","Note text or checklist (each line starting with - becomes a checkbox):"],
    ["🎙️ تایپ صوتی","🎙️ نووسینی دەنگی","🎙️ Voice typing"],
    ["متن یادداشت را بنویسید... برای ساخت چک‌لیست، اول خط علامت - بگذارید: - آیتم اول - آیتم دوم","دەقی تێبینی بنووسە... بۆ دروستکردنی چێک‌لیست، لە سەرەتای دێڕ نیشانەی - دابنێ: - خاڵی یەکەم - خاڵی دووەم","Write your note... For a checklist, start lines with -: - First item - Second item"],
    ["رنگ کارت یادداشت:","ڕەنگی کارتی تێبینی:","Note card color:"],
    ["🔔 یادآوری یک روز زودتر (برای جلسات و موعدهای مهم)","🔔 بیرخستنەوە یەک ڕۆژ پێشتر (بۆ کۆبوونەوە و کاتی گرنگ)","🔔 Remind one day earlier (for meetings & key deadlines)"],
    ["📌 سنجاق کردن به بالای لیست یادداشت‌ها","📌 چەسپاندن لە سەرەوەی لیستی تێبینیەکان","📌 Pin to top of notes list"],
    ["📅 ثبت همزمان در تقویم گوگل / گوشی","📅 تۆمارکردنی هاوکات لە ڕۆژژمێری گووگڵ / مۆبایل","📅 Also add to Google / phone calendar"],
    ["💾 ذخیره یادداشت","💾 پاشەکەوتکردنی تێبینی","💾 Save note"],
    ["افزودن سریع به Google Calendar","زیادکردنی خێرا بۆ Google Calendar","Quick add to Google Calendar"],
    ["🎯 مکان من","🎯 شوێنی من","🎯 My location"],
    ["🔍 جستجوی آنلاین شهر","🔍 گەڕانی ئۆنلاینی شار","🔍 Search city online"],
    ["مرورگر فعلی از اعلان سیستم پشتیبانی نمی‌کند","وێبگەڕی ئێستا پشتگیری ئاگادارکردنەوەی سیستەم ناکات","This browser does not support system notifications"],
    ["نمایش عدد روز در نوار بالای گوشی","پیشاندانی ژمارەی ڕۆژ لە هێڵی سەرەوەی مۆبایل","Show the day number in the phone status bar"],
    ["🌿 ایستگاه زمینی کیفیت هوا (WAQI + EPA NowCast)","🌿 وێستگەی زەوینی کوالیتی هەوا (WAQI + EPA NowCast)","🌿 Ground air-quality station (WAQI + EPA NowCast)"],
    ["با وارد کردن توکن رایگان","بە داخڵکردنی تۆکنی خۆڕایی","By entering a free token,"],
    ["اولویت با ایستگاه‌های زمینی فعال شهر است و در صورت آفلاین یا قدیمی بودن ایستگاه‌ها، به‌طور خودکار از موتور لحظه‌ای","ئەولەویەت بە وێستگە زەوینییە چالاکەکانی شارە و ئەگەر ئۆفلاین یان کۆن بن، بە شێوەی خۆکار لە مۆتۆڕی ڕاستەوخۆ","priority goes to active ground stations in your city; if they are offline or outdated, the live engine"],
    ["استفاده می‌شود:","بەکاردێت:","is used automatically:"],
    ["ذخیره و تست","پاشەکەوت و تاقیکردنەوە","Save & test"],
    ["اختیاری — WAQI API Token","ئارەزوومەندانە — WAQI API Token","Optional — WAQI API Token"],
    ["✨ دستیار هوش مصنوعی یادداشت‌ها (AI)","✨ یاریدەدەری زیرەکی دەستکرد بۆ تێبینی (AI)","✨ AI notes assistant (AI)"],
    ["اختیاری • محلی","ئارەزوومەندانە • ناوخۆیی","Optional • Local"],
    ["برای تحلیل جملات پیچیده و چندمرحله‌ای، کلید Gemini API یا لینک Cloudflare Worker خود را وارد کنید (فقط روی گوشی شما ذخیره می‌شود):","بۆ شیکردنەوەی ڕستەی ئاڵۆز و فرە‌قۆناغ، کلیلی Gemini API یان بەستەری Cloudflare Worker داخڵ بکە (تەنیا لەسەر مۆبایلەکەت پاشەکەوت دەکرێت):","To analyze complex multi-step sentences, enter your Gemini API key or Cloudflare Worker link (stored only on your phone):"],
    ["لینک Cloudflare Worker (اختیاری - مثلاً https://...workers.dev)","بەستەری Cloudflare Worker (ئارەزوومەندانە - بۆ نموونە https://...workers.dev)","Cloudflare Worker link (optional - e.g. https://...workers.dev)"],
    ["یا کلید Gemini API (مثلاً AIzaSy...)","یان کلیلی Gemini API (بۆ نموونە AIzaSy...)","or Gemini API key (e.g. AIzaSy...)"],
    ["Google OAuth Client ID (برای نسخه وب/PWA)...","Google OAuth Client ID (بۆ وەشانی وێب/PWA)...","Google OAuth Client ID (for web/PWA version)..."],
    ["💾 ذخیره تنظیمات AI","💾 پاشەکەوتکردنی ڕێکخستنی AI","💾 Save AI settings"],
    ["🧪 تست اتصال AI","🧪 تاقیکردنەوەی پەیوەندی AI","🧪 Test AI connection"],
    ["انتخاب گزینه","هەڵبژاردنی بژاردە","Select option"],
    ["جستجو...","گەڕان...","Search..."],
    ["بستن","داخستن","Close"],
    ["🔎 رفتن به تاریخ دلخواه","🔎 چوون بۆ ڕێکەوتی دڵخواز","🔎 Go to a custom date"],
    ["سال، ماه و روز مورد نظر را انتخاب کنید تا تقویم مستقیم به آن تاریخ برود:","ساڵ، مانگ و ڕۆژی ویستراو هەڵبژێرە تا ڕۆژژمێر ڕاستەوخۆ بچێت بۆ ئەو ڕێکەوتە:","Choose the year, month and day to jump straight to that date:"],
    ["نمایش تاریخ در تقویم","پیشاندانی ڕێکەوت لە ڕۆژژمێر","Show date in calendar"],
    ["امروز","ئەمڕۆ","Today"],
    ["🔀 جابه‌جایی کارت‌ها فعال است","🔀 گواستنەوەی کارتەکان چالاکە","🔀 Card reordering is on"],
    ["♻️ پیش‌فرض","♻️ بنەڕەتی","♻️ Default"],
    ["✅ ذخیره","✅ پاشەکەوت","✅ Save"],
    ["مبارک باد!","پیرۆز بێت!","Congratulations!"],
    ["✨ ممنونم!","✨ سوپاس!","✨ Thank you!"],
    ["✨ نسخه جدید در دسترس است","✨ وەشانی نوێ بەردەستە","✨ A new version is available"],
    ["✨ فعال‌سازی امکانات هوشمند تقویم","✨ چالاککردنی تایبەتمەندییە ژیرەکانی ڕۆژژمێر","✨ Enable smart calendar features"],
    ["برای تجربه کامل‌تر SmartCal، اجازه دسترسی به موارد زیر را پیشنهاد می‌کنیم:","بۆ ئەزموونێکی تەواوتری SmartCal، پێشنیار دەکەین ڕێگەی ئەمانەی خوارەوە بدەیت:","For the full SmartCal experience, we suggest allowing access to:"],
    ["دسترسی اعلان‌ها (Notifications)","دەستپێگەیشتن بە ئاگادارکردنەوەکان (Notifications)","Notifications access"],
    ["برای یادآوری به‌موقع یادداشت‌ها، هشدارهای زمانی، تولدها و مناسبت‌های شاد شما.","بۆ بیرخستنەوەی بەکاتی تێبینی، ئاگادارکردنەوەی کاتی، لەدایکبوون و بۆنە خۆشەکانت.","For timely reminders of notes, time alerts, birthdays and happy occasions."],
    ["دسترسی موقعیت مکانی (Location)","دەستپێگەیشتن بە شوێن (Location)","Location access"],
    ["برای نمایش دقیق آب‌وهوای شهر شما، ساعت طلوع/غروب و تشخیص خودکار تعطیلات اضطراری استانی.","بۆ پیشاندانی وردی کەشوهەوای شارەکەت، کاتی هەڵهاتن/ئاوابوون و دۆزینەوەی خۆکاری پشووی نائاسایی پارێزگا.","To show accurate weather for your city, sunrise/sunset times and auto-detect provincial emergency closures."],
    ["✅ تأیید و فعال‌سازی","✅ پەسەندکردن و چالاککردن","✅ Confirm & enable"],
    ["فعلاً نه","ئێستا نا","Not now"],
    ["عبارتی مثل «نوروز»، «قسط» یا متن یادداشت خود را وارد کنید...","وشەیەک وەک «نەورۆز»، «قیست» یان دەقی تێبینییەکەت بنووسە...","Type a phrase like “Nowruz”, “installment” or your note text..."],
    ["جستجو در یادداشت‌ها، اقساط، تعطیلات و مناسبت‌ها...","گەڕان لە تێبینی، قیست، پشوو و بۆنەکان...","Search notes, installments, holidays and events..."],
    ["انصراف","هەڵوەشاندنەوە","Cancel"],
    ["بازگشت به تاریخ امروز","گەڕانەوە بۆ ڕێکەوتی ئەمڕۆ","Back to today"],
    ["جستجوی سراسری در یادداشت‌ها، اقساط و تعطیلات","گەڕانی گشتی لە تێبینی، قیست و پشووەکان","Global search in notes, installments and holidays"],
    ["ابزارهای تاریخ (پرش به تاریخ، مبدل و فاصله)","ئامرازەکانی ڕێکەوت (باز بۆ ڕێکەوت، گۆڕەر و ماوە)","Date tools (jump, converter & difference)"],
    ["پرش به تاریخ دلخواه","باز بۆ ڕێکەوتی دڵخواز","Jump to a custom date"],
    ["مبدل تاریخ و محاسبه فاصله دو تاریخ","گۆڕەری ڕێکەوت و هەژمارکردنی ماوەی نێوان دوو ڕێکەوت","Date converter & date difference"],
    ["انتخاب سبک طراحی","هەڵبژاردنی شێوازی دیزاین","Choose design style"],
    ["نصب وب‌اپلیکیشن روی گوشی","دامەزراندنی وێب‌ئەپ لەسەر مۆبایل","Install web app on your phone"],
    ["تنظیمات، زبان و اعلان","ڕێکخستن، زمان و ئاگادارکردنەوە","Settings, language & notifications"],
    ["انتقال به بالا","گواستنەوە بۆ سەرەوە","Move up"],
    ["انتقال به پایین","گواستنەوە بۆ خوارەوە","Move down"],
    ["تشخیص موقعیت دقیق محله با GPS","دۆزینەوەی شوێنی وردی گەڕەک بە GPS","Detect exact neighborhood via GPS"],
    ["اعلان تغییر وضعیت جوی","ئاگادارکردنەوەی گۆڕانی کەشوهەوا","Weather change alert"],
    ["ماه/سال قبل","مانگ/ساڵی پێشوو","Previous month/year"],
    ["ماه/سال بعد","مانگ/ساڵی دواتر","Next month/year"],
    ["ماه قبل","مانگی پێشوو","Previous month"],
    ["ماه بعد","مانگی دواتر","Next month"],
    ["کلیک برای تمام‌صفحه و جابجایی ماهانه/سالانه","کلیک بۆ پڕ‌شاشە و گۆڕینی مانگانە/ساڵانە","Tap for fullscreen & monthly/yearly toggle"],
    ["تشخیص خودکار کشور محل حضور","دۆزینەوەی خۆکاری وڵاتی شوێنی ئێستا","Auto-detect your current country"],
    ["جابجایی","ئالوگۆڕ","Swap"],
    ["خروجی متنی از یادداشت‌ها","دەرهێنانی دەقی تێبینیەکان","Export notes as text"],
    ["تایپ صوتی هوشمند (فارسی/کوردی/انگلیسی)","نووسینی دەنگی ژیر (فارسی/کوردی/ئینگلیزی)","Smart voice typing (Persian/Kurdish/English)"],
    ["تحلیل هوشمند جمله پیچیده با هوش مصنوعی (AI)","شیکردنەوەی ژیرانەی ڕستەی ئاڵۆز بە زیرەکی دەستکرد (AI)","Smart analysis of complex sentences with AI"],
    ["هماهنگی با رنگ و تم گوشی","گونجاندن لەگەڵ ڕەنگ و تیمی مۆبایل","Match phone color & theme"],
    ["تطبیق خودکار با آب‌وهوا و فصل","گونجاندنی خۆکار لەگەڵ کەشوهەوا و وەرز","Auto-adapt to weather & season"],
    ["تم و آیکون‌های مناسبتی خودکار","تیم و ئایکۆنی بۆنەیی خۆکار","Automatic festive themes & icons"],
    ["اعلان تاریخ در نوار وضعیت","ئاگادارکردنەوەی ڕێکەوت لە هێڵی دۆخ","Date notification in status bar"],
    ["اثر انگشت / قفل گوشی","پەنجەمۆر / قفڵی مۆبایل","Fingerprint / phone lock"],
    ["🔄 مبدل تاریخ و فاصله دو تاریخ","🔄 گۆڕەری ڕێکەوت و ماوەی نێوان دوو ڕێکەوت","🔄 Date converter & difference"],
    ["⇄ مبدل نرخ","⇄ گۆڕەری نرخ","⇄ Rate converter"],
    ["🔄 بررسی بروزرسانی برنامه","🔄 پشکنینی نوێکردنەوەی ئەپ","🔄 Check for app update"],
    ["📤 خروجی","📤 دەرهێنان","📤 Export"],
    ["➕ یادداشت جدید","➕ تێبینی نوێ","➕ New note"],
    ["➕ یادداشت","➕ تێبینی","➕ Note"]
  ];
  const norm = s => String(s).replace(/\s+/g," ").trim();
  const REV = new Map();
  D.forEach(e => e.forEach(v => { const k = norm(v); if (!REV.has(k)) REV.set(k, e); }));
  const ATTRS = ["title","placeholder","aria-label"];
  const IDX = {fa:0, ku:1, en:2};
  function pick(e){ const l = (typeof cfg !== "undefined" && cfg && cfg.lang) || "fa"; return e[IDX[l] ?? 0]; }
  function fixNode(n){
    const raw = n.nodeValue; if (!raw || !raw.trim()) return;
    const e = REV.get(norm(raw)); if (!e) return;
    const out = pick(e); if (norm(out) === norm(raw)) return;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    n.nodeValue = lead + out + trail;
  }
  function fixEl(el){
    for (const a of ATTRS){
      const v = el.getAttribute && el.getAttribute(a); if (!v) continue;
      const e = REV.get(norm(v)); if (!e) continue;
      const out = pick(e); if (norm(out) !== norm(v)) el.setAttribute(a, out);
    }
  }
  function sweep(root){
    root = root || document.body; if (!root) return;
    if (root.nodeType === 3){ fixNode(root); return; }
    if (root.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE)$/.test(root.tagName)) return;
    fixEl(root);
    root.querySelectorAll && root.querySelectorAll("[title],[placeholder],[aria-label]").forEach(fixEl);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) continue; fixNode(n); }
  }
  let busy = false, t = null;
  window.applyExtraI18n = function(){
    if (busy) return;
    const l = (typeof cfg !== "undefined" && cfg && cfg.lang) || "fa";
    if (l === "fa" && !window.__extraI18nEverTranslated) return;
    if (l !== "fa") window.__extraI18nEverTranslated = true;
    busy = true;
    try { sweep(document.body); } finally { busy = false; }
  };
  function schedule(){
    const l = (typeof cfg !== "undefined" && cfg && cfg.lang) || "fa";
    if (l === "fa") return;
    clearTimeout(t);
    t = setTimeout(window.applyExtraI18n, 220);
  }
  function boot(){
    window.applyExtraI18n();
    try {
      new MutationObserver(() => { if (!busy) schedule(); }).observe(document.body, {childList:true, subtree:true});
    } catch(e){}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 400));
  else setTimeout(boot, 400);
})();

/* =========================================================================
   SmartCal v82.1 — Practical Daily Companion Suite (FA / KU / EN)
   1) Smart Event Countdowns (Auto Milestones + Custom User Countdowns)
   2) Share / Copy Selected Day Full Briefing Card
   3) Focus Pomodoro Timer + 100% Offline WebAudio Ambient Soundscape
   4) Daily Habit Tracker with 7-Day Visual Streak Strip
   5) Exact Age & Life Stats Calculator (3rd tab in Converter Modal)
   ========================================================================= */
(function(){
  const CD_KEY = "smartcal_countdowns_v1";
  const HABIT_KEY = "smartcal_habits_v1";
  const POMO_KEY = "smartcal_pomo_stats_v1";

  const safeLoad = (k, fb) => {
    try { const r = localStorage.getItem(k); return r ? (JSON.parse(r) ?? fb) : fb; } catch { return fb; }
  };
  const safeSave = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  };
  const getTodayJ = () => {
    if (typeof tod !== "undefined" && tod && tod.jy) return tod;
    const d = new Date();
    return typeof toJ === "function" ? toJ(d.getFullYear(), d.getMonth() + 1, d.getDate()) : { jy: 1405, jm: 10, jd: 2 };
  };
  const fmtD = n => (typeof fa === "function") ? fa(n) : String(n);
  const getMonthList = () => {
    if (typeof cfg !== "undefined" && cfg?.lang === "ku" && typeof KM !== "undefined") return KM;
    if (typeof getJM === "function") return getJM();
    return ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
  };

  // --- 1. SMART EVENT COUNTDOWNS ---
  function initCountdownSelects() {
    const dS = document.getElementById("cdDaySel");
    const mS = document.getElementById("cdMonSel");
    const yS = document.getElementById("cdYearSel");
    if (!dS || !mS || !yS) return;
    const tj = getTodayJ();
    const keepD = dS.value || String(tj.jd);
    const keepM = mS.value || String(tj.jm);
    const keepY = yS.value || String(tj.jy);
    dS.innerHTML = ""; mS.innerHTML = ""; yS.innerHTML = "";
    for (let d = 1; d <= 31; d++) dS.innerHTML += `<option value="${d}">${fmtD(d)}</option>`;
    getMonthList().forEach((m, i) => { mS.innerHTML += `<option value="${i + 1}">${fmtD(i + 1)} - ${m}</option>`; });
    for (let y = tj.jy; y <= tj.jy + 6; y++) yS.innerHTML += `<option value="${y}">${fmtD(y)}</option>`;
    dS.value = keepD; mS.value = keepM; yS.value = keepY;
  }

  window.toggleCountdownForm = function(forceState) {
    const box = document.getElementById("cdFormBox");
    if (!box) return;
    const open = (typeof forceState === "boolean") ? forceState : (box.style.display === "none");
    if (open) initCountdownSelects();
    box.style.display = open ? "flex" : "none";
    if (typeof triggerHaptic === "function") triggerHaptic("light");
  };

  window.saveCustomCountdown = function() {
    const tit = (document.getElementById("cdTitleInp")?.value || "").trim();
    if (!tit) {
      if (typeof showAppNotice === "function") showAppNotice(tr("لطفاً عنوان رویداد را بنویسید.", "تکایە ناونیشانی بۆنەکە بنووسە.", "Please enter an event title."));
      return;
    }
    const ico = document.getElementById("cdEmojiSel")?.value || "🎯";
    const jy = Number(document.getElementById("cdYearSel")?.value);
    const jm = Number(document.getElementById("cdMonSel")?.value);
    const maxD = typeof mLen === "function" ? mLen(jy, jm) : 30;
    const jd = Math.min(Number(document.getElementById("cdDaySel")?.value) || 1, maxD);
    const list = safeLoad(CD_KEY, []);
    list.push({ id: "cd_" + Date.now(), ico, title: tit, jy, jm, jd, createdJdn: typeof j2d === "function" ? j2d(getTodayJ().jy, getTodayJ().jm, getTodayJ().jd) : 0 });
    safeSave(CD_KEY, list);
    document.getElementById("cdTitleInp").value = "";
    toggleCountdownForm(false);
    renderCountdowns();
  };

  window.removeCustomCountdown = function(id, ev) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    const list = safeLoad(CD_KEY, []).filter(x => x && x.id !== id);
    safeSave(CD_KEY, list);
    if (typeof triggerHaptic === "function") triggerHaptic("light");
    renderCountdowns();
  };

  window.jumpToCountdownDate = function(jy, jm, jd) {
    if (typeof selectCalendarDay === "function" && typeof syncViewToCalType === "function") {
      sel = { jy, jm, jd };
      syncViewToCalType((cfg && cfg.calType) || "jalali");
      render();
      if (typeof triggerHaptic === "function") triggerHaptic("light");
    }
  };

  function findNextOfficialHoliday(tj, todayJdn) {
    if (typeof getEv !== "function" || typeof d2j !== "function") return null;
    for (let step = 1; step <= 75; step++) {
      const dt = d2j(todayJdn + step);
      const evs = getEv(dt.jy, dt.jm, dt.jd) || [];
      const hol = evs.find(e => e && e[1] === 1);
      if (hol) {
        const rawT = typeof trEvTitle === "function" ? trEvTitle(hol[0]) : String(hol[0]);
        const cleanT = rawT.replace(/\s*\((?:تعطیل رسمی|Official Holiday|پشووی فەرمی)\)/g, "").trim();
        return { ico: "🏖️", title: cleanT, jy: dt.jy, jm: dt.jm, jd: dt.jd, daysLeft: step, totalSpan: 30, builtin: true };
      }
    }
    return null;
  }

  window.renderCountdowns = function() {
    const box = document.getElementById("countdownListBox");
    if (!box || typeof j2d !== "function") return;
    const tj = getTodayJ();
    const todayJdn = j2d(tj.jy, tj.jm, tj.jd);
    const items = [];

    // Built-in 1: Next Official Holiday
    const nextHol = findNextOfficialHoliday(tj, todayJdn);
    if (nextHol) items.push(nextHol);

    // Built-in 2: Upcoming Nowruz (or Yalda in autumn)
    if (tj.jm >= 7 && tj.jm <= 9) {
      const yaldaJdn = j2d(tj.jy, 9, 30);
      if (yaldaJdn >= todayJdn) {
        items.push({ ico: "🍉", title: tr("شب یلدا", "شەوی یەڵدا", "Yalda Night"), jy: tj.jy, jm: 9, jd: 30, daysLeft: yaldaJdn - todayJdn, totalSpan: 90, builtin: true });
      }
    }
    const nextNowruzYr = (tj.jm === 1 && tj.jd === 1) ? tj.jy : tj.jy + 1;
    const nowruzJdn = j2d(nextNowruzYr, 1, 1);
    items.push({
      ico: "🌸",
      title: tr(`نوروز ${fmtD(nextNowruzYr)}`, `نەورۆزی ${fmtD(nextNowruzYr + 1321)}`, `Nowruz ${nextNowruzYr}`),
      jy: nextNowruzYr, jm: 1, jd: 1,
      daysLeft: Math.max(0, nowruzJdn - todayJdn),
      totalSpan: 365,
      builtin: true
    });

    // Built-in 3: User's Birthday if configured
    if (typeof birthCfg !== "undefined" && birthCfg && birthCfg.m && birthCfg.d) {
      let by = tj.jy;
      let bJdn = j2d(by, birthCfg.m, Math.min(birthCfg.d, mLen(by, birthCfg.m)));
      if (bJdn < todayJdn) { by++; bJdn = j2d(by, birthCfg.m, Math.min(birthCfg.d, mLen(by, birthCfg.m))); }
      items.push({
        ico: "🎂",
        title: tr("جشن تولد شما", "ڕۆژی لەدایکبوونت", "Your Birthday"),
        jy: by, jm: birthCfg.m, jd: Math.min(birthCfg.d, mLen(by, birthCfg.m)),
        daysLeft: bJdn - todayJdn,
        totalSpan: 365,
        builtin: true
      });
    }

    // Custom User Countdowns
    const custom = safeLoad(CD_KEY, []);
    custom.forEach(c => {
      if (!c || !c.jy) return;
      const tJdn = j2d(c.jy, c.jm, c.jd);
      const dl = tJdn - todayJdn;
      if (dl < -7) return; // hide expired >7 days ago
      const span = Math.max(7, tJdn - (c.createdJdn || (todayJdn - 14)));
      items.push({ ...c, daysLeft: dl, totalSpan: span, builtin: false });
    });

    items.sort((a, b) => a.daysLeft - b.daysLeft);
    const mArr = getMonthList();
    const isKuCal = (typeof cfg !== "undefined" && (cfg.calType === "kurdish" || cfg.lang === "ku"));

    box.innerHTML = items.slice(0, 6).map(it => {
      const dl = it.daysLeft;
      const badgeTxt = dl === 0
        ? tr("🎉 امروز!", "🎉 ئەمڕۆ!", "🎉 Today!")
        : (dl > 0
          ? `${fmtD(dl)} ${tr("روز مانده", "ڕۆژ ماوە", "days left")}`
          : `${fmtD(Math.abs(dl))} ${tr("روز پیش", "ڕۆژ پێش", "days ago")}`);
      const pct = dl <= 0 ? 100 : Math.max(6, Math.min(96, Math.round((1 - dl / Math.max(1, it.totalSpan)) * 100)));
      const dispY = isKuCal ? (it.jy + 1321) : it.jy;
      const dateStr = `${fmtD(it.jd)} ${mArr[it.jm - 1]} ${fmtD(dispY)}`;
      const safeEsc = typeof esc === "function" ? esc(it.title) : it.title;
      return `<div class="cd-item" data-action="jumpToCountdownDate" data-p0="${it.jy}" data-t0="n" data-p1="${it.jm}" data-t1="n" data-p2="${it.jd}" data-t2="n">
        <div class="cd-top">
          <span class="cd-tit">${it.ico || "⏳"} ${safeEsc}</span>
          <span class="cd-badge ${dl === 0 ? 'today' : ''}">${badgeTxt}</span>
        </div>
        <div class="cd-bar"><i style="width:${pct}%"></i></div>
        <div class="cd-sub">
          <span>📅 ${dateStr}</span>
          ${!it.builtin ? `<button type="button" class="cd-del" data-action="removeCustomCountdown" data-p0="${it.id}" data-t0="s" data-p1="" data-t1="e" title="${tr('حذف','سڕینەوە','Remove')}">✕</button>` : ""}
        </div>
      </div>`;
    }).join("");
  };

  // --- 2. SHARE / COPY SELECTED DAY BRIEFING ---
  window.shareSelectedDayBriefing = async function() {
    const dt = (typeof sel !== "undefined" && sel) ? sel : getTodayJ();
    const g = typeof toG === "function" ? toG(dt.jy, dt.jm, dt.jd) : { gy: 2026, gm: 12, gd: 23 };
    const mFa = getMonthList()[dt.jm - 1];
    const mKu = (typeof getKM === "function" ? getKM() : mFa)[dt.jm - 1];
    const mEn = (typeof GM_EN !== "undefined" ? GM_EN : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"])[g.gm - 1];
    const wdIdx = typeof wDay === "function" ? wDay(dt.jy, dt.jm, dt.jd) : 0;
    const wdName = typeof getWD_SAT === "function" ? getWD_SAT()[wdIdx] : "";

    const lines = [
      `📅 ${wdName} ${fmtD(dt.jd)} ${mFa} ${fmtD(dt.jy)}`,
      `🏔️ ${fmtD(dt.jd)} ${mKu} ${fmtD(dt.jy + 1321)}  |  🌍 ${g.gd} ${mEn} ${g.gy}`
    ];
    if (typeof getEv === "function") {
      const evs = getEv(dt.jy, dt.jm, dt.jd) || [];
      if (evs.length) {
        lines.push("📌 " + evs.map(e => (typeof trEvTitle === "function" ? trEvTitle(e[0]) : e[0])).join(" • "));
      }
    }
    const wTempTxt = document.getElementById("wTemp")?.textContent?.trim();
    const wCityTxt = document.getElementById("wCity")?.textContent?.trim();
    if (wTempTxt && wTempTxt !== "--°" && wCityTxt) {
      lines.push(`🌤️ ${wCityTxt}: ${wTempTxt}`);
    }
    lines.push("✨ Smart Cal");
    const fullText = lines.join("\n");

    if (navigator.share && !window.AndroidBridge) {
      try { await navigator.share({ title: "Smart Cal", text: fullText }); return; } catch {}
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(fullText);
    } catch {}
    if (typeof showAppNotice === "function") {
      showAppNotice(tr("✅ خلاصه کامل روز در حافظه (Clipboard) کپی شد!", "✅ کورتەی تەواوی ڕۆژ لە کلیپ‌بۆرد کۆپی کرا!", "✅ Day briefing copied to clipboard!"));
    }
  };

  // --- 3. FOCUS POMODORO + 100% OFFLINE WEBAUDIO SOUNDSCAPE ---
  let pomoTotalSec = 25 * 60;
  let pomoRemSec = 25 * 60;
  let pomoMode = "focus";
  let pomoRunning = false;
  let pomoEndTs = 0;
  let pomoTickId = null;

  let ambCtx = null, ambNodes = [], ambMode = "off";

  function stopAmbientNodes() {
    ambNodes.forEach(n => { try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch {} });
    ambNodes = [];
  }

  window.setAmbientSound = function(mode, btn) {
    ambMode = mode || "off";
    document.querySelectorAll("[data-amb]").forEach(b => b.classList.toggle("act", b.getAttribute("data-amb") === ambMode));
    stopAmbientNodes();
    if (ambMode === "off") return;
    try {
      if (!ambCtx) ambCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (ambCtx.state === "suspended") ambCtx.resume();
      const sr = ambCtx.sampleRate;
      const len = sr * 3;
      const buf = ambCtx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (ambMode === "rain") {
          data[i] = white * 0.35;
        } else {
          lastOut = (lastOut + (0.02 * white)) / 1.02;
          data[i] = lastOut * 2.8;
        }
      }
      const src = ambCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ambCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = ambMode === "rain" ? 1350 : (ambMode === "waves" ? 480 : 320);

      const gain = ambCtx.createGain();
      gain.gain.value = ambMode === "rain" ? 0.14 : 0.22;

      if (ambMode === "waves") {
        const lfo = ambCtx.createOscillator();
        const lfoGain = ambCtx.createGain();
        lfo.frequency.value = 0.14; // gentle 7-second ocean wave swell
        lfoGain.gain.value = 0.13;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        lfo.start();
        ambNodes.push(lfo, lfoGain);
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ambCtx.destination);
      src.start();
      ambNodes.push(src, filter, gain);
    } catch {}
  };

  function getTodayStatsKey() {
    const tj = getTodayJ();
    return `${tj.jy}-${tj.jm}-${tj.jd}`;
  }

  function renderPomoUI() {
    const tEl = document.getElementById("pomoTimeTxt");
    const mEl = document.getElementById("pomoModeLbl");
    const bEl = document.getElementById("pomoToggleBtn");
    const rEl = document.getElementById("pomoRingProg");
    const sEl = document.getElementById("pomoStatsLine");
    if (!tEl) return;
    const mm = String(Math.floor(pomoRemSec / 60)).padStart(2, "0");
    const ss = String(pomoRemSec % 60).padStart(2, "0");
    tEl.textContent = fmtD(`${mm}:${ss}`);
    if (mEl) {
      mEl.textContent = pomoMode === "focus"
        ? tr("تمرکز عمیق", "تەرکیزی قووڵ", "Deep Focus")
        : (pomoMode === "short" ? tr("استراحت کوتاه", "پشووی کورت", "Short Break") : tr("استراحت بلند", "پشووی درێژ", "Long Break"));
    }
    if (bEl) {
      bEl.textContent = pomoRunning
        ? tr("⏸ توقف موقت", "⏸ وەستان", "⏸ Pause")
        : tr("▶ شروع تمرکز", "▶ دەستپێکی تەرکیز", "▶ Start Focus");
    }
    if (rEl) {
      const circ = 326.73;
      const frac = Math.max(0, Math.min(1, pomoRemSec / Math.max(1, pomoTotalSec)));
      rEl.style.strokeDashoffset = String((circ * (1 - frac)).toFixed(2));
    }
    if (sEl) {
      const st = safeLoad(POMO_KEY, {});
      const cur = st[getTodayStatsKey()] || { sessions: 0, mins: 0 };
      sEl.textContent = tr(
        `امروز: ${fmtD(cur.sessions)} جلسه تکمیل‌شده (${fmtD(cur.mins)} دقیقه تمرکز)`,
        `ئەمڕۆ: ${fmtD(cur.sessions)} دانیشتن (${fmtD(cur.mins)} خولەک تەرکیز)`,
        `Today: ${cur.sessions} session(s) (${cur.mins} min focused)`
      );
    }
  }

  window.setPomoPreset = function(mins, mode, btn) {
    clearInterval(pomoTickId);
    pomoRunning = false;
    pomoMode = mode || "focus";
    pomoTotalSec = mins * 60;
    pomoRemSec = pomoTotalSec;
    ["pomoPre25","pomoPre5","pomoPre15"].forEach(id => document.getElementById(id)?.classList.remove("act"));
    if (btn) btn.classList.add("act");
    if (typeof triggerHaptic === "function") triggerHaptic("light");
    renderPomoUI();
  };

  window.togglePomoTimer = function() {
    if (typeof triggerHaptic === "function") triggerHaptic("medium");
    if (pomoRunning) {
      pomoRemSec = Math.max(0, Math.ceil((pomoEndTs - Date.now()) / 1000));
      pomoRunning = false;
      clearInterval(pomoTickId);
      renderPomoUI();
      return;
    }
    if (pomoRemSec <= 0) pomoRemSec = pomoTotalSec;
    pomoRunning = true;
    pomoEndTs = Date.now() + pomoRemSec * 1000;
    clearInterval(pomoTickId);
    pomoTickId = setInterval(() => {
      const left = Math.max(0, Math.ceil((pomoEndTs - Date.now()) / 1000));
      pomoRemSec = left;
      renderPomoUI();
      if (left <= 0) {
        clearInterval(pomoTickId);
        pomoRunning = false;
        if (pomoMode === "focus") {
          const st = safeLoad(POMO_KEY, {});
          const k = getTodayStatsKey();
          const cur = st[k] || { sessions: 0, mins: 0 };
          cur.sessions += 1;
          cur.mins += Math.round(pomoTotalSec / 60);
          st[k] = cur;
          safeSave(POMO_KEY, st);
        }
        pomoRemSec = pomoTotalSec;
        renderPomoUI();
        if (typeof playAlarmTone === "function") playAlarmTone();
        const doneTit = tr("⏱️ پایان جلسه تمرکز!", "⏱️ کۆتایی کاتی تەرکیز!", "⏱️ Focus Session Complete!");
        const doneMsg = tr("خسته نباشید! زمان یک استراحت کوتاه است.", "دەستخۆش! کاتی پشوویەکی کورتە.", "Great job! Time for a short break.");
        if (typeof showAppNotice === "function") showAppNotice(doneTit + " " + doneMsg);
        try {
          if (window.AndroidBridge && typeof window.AndroidBridge.showAlertNotification === "function") {
            window.AndroidBridge.showAlertNotification(doneTit, doneMsg);
          } else if ("Notification" in window && Notification.permission === "granted") {
            new Notification(doneTit, { body: doneMsg });
          }
        } catch {}
      }
    }, 500);
    renderPomoUI();
  };

  window.resetPomoTimer = function() {
    clearInterval(pomoTickId);
    pomoRunning = false;
    pomoRemSec = pomoTotalSec;
    if (typeof triggerHaptic === "function") triggerHaptic("light");
    renderPomoUI();
  };

  window.switchFocusHabitTab = function(tab) {
    const isF = tab !== "habits";
    document.getElementById("fhTabFocus")?.classList.toggle("act", isF);
    document.getElementById("fhTabHabits")?.classList.toggle("act", !isF);
    const pF = document.getElementById("fhPaneFocus");
    const pH = document.getElementById("fhPaneHabits");
    if (pF) pF.style.display = isF ? "grid" : "none";
    if (pH) pH.style.display = isF ? "none" : "flex";
    if (!isF) renderHabits();
    if (typeof triggerHaptic === "function") triggerHaptic("light");
  };

  window.openFocusStudioFromMenu = function() {
    if (typeof switchTab === "function") switchTab("notes");
    setTimeout(() => {
      const el = document.getElementById("focusHabitStudio");
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 240);
  };

  // --- 4. DAILY HABIT TRACKER & 7-DAY STREAK ---
  function getDefaultHabits() {
    return [
      { id: "hb_water", ico: "💧", fa: "نوشیدن ۸ لیوان آب", ku: "خواردنەوەی ٨ پەرداخ ئاو", en: "Drink 8 glasses of water", log: {} },
      { id: "hb_read",  ico: "📖", fa: "۲۰ دقیقه مطالعه مفید", ku: "٢٠ خولەک خوێندنەوە", en: "20 min daily reading", log: {} },
      { id: "hb_walk",  ico: "🏃", fa: "پیاده‌روی و تحرک روزانه", ku: "پیاسە و وەرزشی ڕۆژانە", en: "Daily walk & exercise", log: {} }
    ];
  }

  function loadHabits() {
    const saved = safeLoad(HABIT_KEY, null);
    if (Array.isArray(saved)) return saved;
    const defs = getDefaultHabits();
    safeSave(HABIT_KEY, defs);
    return defs;
  }

  window.addDailyHabit = function() {
    const inp = document.getElementById("habitTitleInp");
    const tit = (inp?.value || "").trim();
    if (!tit) return;
    const ico = document.getElementById("habitEmojiSel")?.value || "✨";
    const list = loadHabits();
    list.push({ id: "hb_" + Date.now(), ico, title: tit, log: {} });
    safeSave(HABIT_KEY, list);
    if (inp) inp.value = "";
    if (typeof triggerHaptic === "function") triggerHaptic("light");
    renderHabits();
  };

  window.toggleHabitToday = function(id) {
    if (typeof j2d !== "function") return;
    const tj = getTodayJ();
    const tJdn = String(j2d(tj.jy, tj.jm, tj.jd));
    const list = loadHabits();
    const item = list.find(x => x && x.id === id);
    if (!item) return;
    if (!item.log || typeof item.log !== "object") item.log = {};
    if (item.log[tJdn]) delete item.log[tJdn];
    else item.log[tJdn] = 1;
    safeSave(HABIT_KEY, list);
    if (typeof triggerHaptic === "function") triggerHaptic("medium");
    renderHabits();
  };

  window.deleteDailyHabit = function(id, ev) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    const list = loadHabits().filter(x => x && x.id !== id);
    safeSave(HABIT_KEY, list);
    renderHabits();
  };

  window.renderHabits = function() {
    const box = document.getElementById("habitListBox");
    if (!box || typeof j2d !== "function") return;
    const tj = getTodayJ();
    const todayJdn = j2d(tj.jy, tj.jm, tj.jd);
    const l = (typeof cfg !== "undefined" && cfg?.lang) || "fa";
    const list = loadHabits();

    if (!list.length) {
      box.innerHTML = `<div style="font-size:11.5px;color:var(--sec);text-align:center;padding:8px">${tr("اولین عادت روزانه خود را از کادر بالا اضافه کنید.", "یەکەم خووی ڕۆژانەت لە سەرەوە زیاد بکە.", "Add your first daily habit above.")}</div>`;
      return;
    }

    box.innerHTML = list.map(h => {
      const log = h.log || {};
      const doneToday = !!log[String(todayJdn)];
      let streak = 0;
      let cursor = doneToday ? todayJdn : (todayJdn - 1);
      while (log[String(cursor)]) { streak++; cursor--; }

      let dotsHtml = "";
      for (let d = 6; d >= 0; d--) {
        const on = !!log[String(todayJdn - d)];
        dotsHtml += `<span class="habit-dot ${on ? 'on' : ''}"></span>`;
      }
      const dispTitle = h.title || h[l] || h.fa || "";
      const safeEsc = typeof esc === "function" ? esc(dispTitle) : dispTitle;
      return `<div class="habit-row ${doneToday ? 'done-today' : ''}">
        <div class="habit-main" data-action="toggleHabitToday" data-p0="${h.id}" data-t0="s">
          <span class="habit-chk">${doneToday ? "✓" : ""}</span>
          <span class="habit-tit">${h.ico || "✨"} ${safeEsc}</span>
        </div>
        <div class="habit-meta">
          <div class="habit-dots" title="${tr('۷ روز اخیر','٧ ڕۆژی ڕابردوو','Last 7 days')}">${dotsHtml}</div>
          <span class="habit-streak">🔥 ${fmtD(streak)}</span>
          <button type="button" class="cd-del" data-action="deleteDailyHabit" data-p0="${h.id}" data-t0="s" data-p1="" data-t1="e" title="${tr('حذف','سڕینەوە','Delete')}">✕</button>
        </div>
      </div>`;
    }).join("");
  };

  // --- 5. EXACT AGE & LIFE STATS CALCULATOR ---
  window.initAgeCalcInputs = function() {
    const dS = document.getElementById("ageDaySel");
    const mS = document.getElementById("ageMonSel");
    const yS = document.getElementById("ageYearSel");
    if (!dS || !mS || !yS) return;
    const tj = getTodayJ();
    const defY = (typeof birthCfg !== "undefined" && birthCfg?.y) ? birthCfg.y : 1378;
    const defM = (typeof birthCfg !== "undefined" && birthCfg?.m) ? birthCfg.m : 1;
    const defD = (typeof birthCfg !== "undefined" && birthCfg?.d) ? birthCfg.d : 1;
    const keepD = dS.value || String(defD);
    const keepM = mS.value || String(defM);
    const keepY = yS.value || String(defY);
    dS.innerHTML = ""; mS.innerHTML = ""; yS.innerHTML = "";
    for (let d = 1; d <= 31; d++) dS.innerHTML += `<option value="${d}">${fmtD(d)}</option>`;
    getMonthList().forEach((m, i) => { mS.innerHTML += `<option value="${i + 1}">${fmtD(i + 1)} - ${m}</option>`; });
    for (let y = tj.jy; y >= 1300; y--) yS.innerHTML += `<option value="${y}">${fmtD(y)}</option>`;
    dS.value = keepD; mS.value = keepM; yS.value = keepY;
  };

  window.openAgeCalculatorModal = function() {
    if (typeof initConvInputs === "function") initConvInputs();
    if (typeof switchConvSubTab === "function") switchConvSubTab("age");
    initAgeCalcInputs();
    calcExactAgeStats();
    if (typeof pushModalState === "function") pushModalState();
    document.getElementById("convModal")?.classList.add("open");
  };

  window.calcExactAgeStats = function() {
    const resEl = document.getElementById("ageStatsRes");
    if (!resEl || typeof j2d !== "function" || typeof toG !== "function") return;
    const by = Number(document.getElementById("ageYearSel")?.value) || 1378;
    const bm = Number(document.getElementById("ageMonSel")?.value) || 1;
    const bd = Math.min(Number(document.getElementById("ageDaySel")?.value) || 1, mLen(by, bm));
    const tj = getTodayJ();
    const bJdn = j2d(by, bm, bd);
    const tJdn = j2d(tj.jy, tj.jm, tj.jd);
    if (bJdn > tJdn) {
      resEl.textContent = tr("تاریخ تولد نمی‌تواند در آینده باشد!", "ڕێکەوتی لەدایکبوون نابێت لە داهاتوودا بێت!", "Birth date cannot be in the future!");
      return;
    }
    let yrs = tj.jy - by, mos = tj.jm - bm, days = tj.jd - bd;
    if (days < 0) {
      const prevM = tj.jm === 1 ? 12 : tj.jm - 1;
      const prevY = tj.jm === 1 ? tj.jy - 1 : tj.jy;
      days += mLen(prevY, prevM);
      mos--;
    }
    if (mos < 0) { mos += 12; yrs--; }

    const totalDays = tJdn - bJdn;
    const totalHours = totalDays * 24;
    const birthWd = typeof getWD_SAT === "function" ? getWD_SAT()[wDay(by, bm, bd)] : "";
    const bg = toG(by, bm, bd);
    const gMonths = typeof GM_EN !== "undefined" ? GM_EN : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    let nextBy = tj.jy;
    let nextJdn = j2d(nextBy, bm, Math.min(bd, mLen(nextBy, bm)));
    if (nextJdn < tJdn) { nextBy++; nextJdn = j2d(nextBy, bm, Math.min(bd, mLen(nextBy, bm))); }
    const nextBdayLeft = nextJdn - tJdn;

    const fmtN = n => typeof fmtNum === "function" ? fmtNum(n) : fmtD(n);
    resEl.innerHTML = `
      <div style="font-size:13.5px;font-weight:800;color:var(--pri)">
        🎂 ${fmtD(yrs)} ${tr("سال و","ساڵ و","yr,")} ${fmtD(mos)} ${tr("ماه و","مانگ و","mo,")} ${fmtD(days)} ${tr("روز","ڕۆژ","days")}
      </div>
      <div style="font-size:11.5px;color:var(--sec);margin-top:3px">
        🌍 ${bg.gd} ${gMonths[bg.gm - 1]} ${bg.gy}  •  🏔️ ${fmtD(bd)} ${(typeof getKM === "function" ? getKM() : getMonthList())[bm - 1]} ${fmtD(by + 1321)}
      </div>
      <div class="age-stat-grid">
        <div class="age-stat-box"><b>${birthWd}</b><span>${tr("روز تولد در هفته","ڕۆژی لەدایکبوون","Born on")}</span></div>
        <div class="age-stat-box"><b>${nextBdayLeft === 0 ? "🎉" : fmtD(nextBdayLeft) + " " + tr("روز","ڕۆژ","days")}</b><span>${tr("تا تولد بعدی","تا لەدایکبوونی داهاتوو","To next birthday")}</span></div>
        <div class="age-stat-box"><b>${fmtN(totalDays)}</b><span>${tr("کل روزهای زندگی","کۆی ڕۆژانی تەمەن","Total days lived")}</span></div>
        <div class="age-stat-box"><b>${fmtN(totalHours)}</b><span>${tr("کل ساعات زندگی","کۆی کاتژمێرەکان","Total hours lived")}</span></div>
      </div>
    `;
  };

  // --- 6. HOOK TRILINGUAL LOCALIZATION & RENDER UPDATES ---
  function localizeCompanionFeatures() {
    const s = (id, faT, kuT, enT) => { const el = document.getElementById(id); if (el) el.textContent = tr(faT, kuT, enT); };
    const p = (id, faT, kuT, enT) => { const el = document.getElementById(id); if (el) el.placeholder = tr(faT, kuT, enT); };
    const ti = (id, faT, kuT, enT) => { const el = document.getElementById(id); if (el) el.title = tr(faT, kuT, enT); };

    s("topToolAgeTxt", "محاسبه سن دقیق", "هەژماری تەمەنی ورد", "Exact Age Calc");
    ti("openAgeCalcTool", "محاسبه دقیق سن، روز تولد و آمار زندگی", "هەژمارکردنی وردی تەمەن و ڕۆژی لەدایکبوون", "Exact age, birth weekday & life stats");
    s("topToolFocusTxt", "تمرکز و عادت‌ها", "تەرکیز و خووەکان", "Focus & Habits");
    ti("openFocusTool", "تایمر تمرکز پومودورو، صدای محیطی و عادت‌های روزانه", "تایمەری تەرکیز، دەنگی ئارام و خووەکانی ڕۆژانە", "Pomodoro focus timer, ambient sound & daily habits");

    s("shareDayBriefBtn", "📤 اشتراک", "📤 هاوبەشی", "📤 Share");
    ti("shareDayBriefBtn", "اشتراک‌گذاری یا کپی خلاصه کامل این روز", "هاوبەشکردن یان کۆپیی کورتەی ئەم ڕۆژە", "Share or copy full summary of this day");

    s("cdCardTitle", "⏳ روزشمار رویدادها و مناسبت‌های پیش‌رو", "⏳ ڕۆژژمێری بۆنە و ئامانجەکانی داهاتوو", "⏳ Upcoming Events & Milestones");
    s("cdCardSub", "شمارش معکوس هوشمند تا تعطیلات، نوروز و هدف‌های شخصی شما", "ژماردنەوەی پێچەوانە تا پشوو، نەورۆز و ئامانجەکانت", "Live countdowns to holidays, Nowruz & your personal goals");
    s("cdToggleAddBtn", "➕ روزشمار", "➕ ڕۆژژمێر", "➕ Add");
    p("cdTitleInp", "عنوان رویداد (مثلاً: سفر، آزمون، تحویل پروژه...)", "ناونیشانی بۆنە (گەشت، تاقیکردنەوە، پڕۆژە...)", "Event title (e.g. Trip, Exam, Project deadline...)");
    s("cdCancelBtn", "انصراف", "هەڵوەشاندنەوە", "Cancel");
    s("cdSaveBtn", "💾 ثبت روزشمار", "💾 تۆمارکردن", "💾 Save Countdown");

    s("fhStudioTitle", "⏱️ استودیو تمرکز پومودورو و عادت‌های روزانه", "⏱️ ستۆدیۆی تەرکیز و خووەکانی ڕۆژانە", "⏱️ Focus Pomodoro & Daily Habits");
    s("fhStudioSub", "تایمر تمرکز با صدای محیطی آفلاین + زنجیره پیوستگی عادت‌ها", "تایمەری تەرکیز بە دەنگی ئارامی ئۆفلاین + زنجیرەی خووەکان", "Focus timer with offline ambient sound + daily habit streaks");
    s("fhTabFocus", "⏱️ تمرکز", "⏱️ تەرکیز", "⏱️ Focus");
    s("fhTabHabits", "🔥 عادت‌ها", "🔥 خووەکان", "🔥 Habits");
    s("pomoPre25", "🎯 ۲۵ دقیقه", "🎯 ٢٥ خولەک", "🎯 25m");
    s("pomoPre5", "☕ ۵ دقیقه", "☕ ٥ خولەک", "☕ 5m");
    s("pomoPre15", "🌿 ۱۵ دقیقه", "🌿 ١٥ خولەک", "🌿 15m");
    s("pomoSoundLbl", "🎧 صدای محیطی:", "🎧 دەنگی ژینگەیی:", "🎧 Ambient:");
    s("ambBtnOff", "🔇 خاموش", "🔇 بێدەنگ", "🔇 Off");
    s("ambBtnRain", "🌧️ باران", "🌧️ باران", "🌧️ Rain");
    s("ambBtnWaves", "🌊 موج دریا", "🌊 شەپۆل", "🌊 Waves");
    s("ambBtnFocus", "🧘 نویز عمیق", "🧘 نۆیزی قووڵ", "🧘 Deep");
    p("habitTitleInp", "عادت روزانه جدید (مثلاً: ۲۰ دقیقه مطالعه)...", "خووی ڕۆژانەی نوێ (بۆ نموونە: ٢٠ خولەک خوێندنەوە)...", "New daily habit (e.g. 20 min reading)...");

    s("convTabAge", "🎂 سن دقیق", "🎂 تەمەنی ورد", "🎂 Exact Age");
    s("ageBirthLbl", "تاریخ تولد (شمسی):", "ڕێکەوتی لەدایکبوون (هەتاوی):", "Birth Date (Jalali):");
    s("calcAgeBtn", "🎂 محاسبه دقیق سن و آمار زندگی", "🎂 هەژمارکردنی وردی تەمەن", "🎂 Calculate Exact Age & Stats");
    const ageRes = document.getElementById("ageStatsRes");
    if (ageRes && !ageRes.querySelector(".age-stat-grid")) {
      ageRes.textContent = tr("تاریخ تولد را انتخاب کنید", "ڕێکەوتی لەدایکبوون هەڵبژێرە", "Select your birth date");
    }

    initCountdownSelects();
    initAgeCalcInputs();
    if (ageRes && ageRes.querySelector(".age-stat-grid")) calcExactAgeStats();
    renderCountdowns();
    renderPomoUI();
    renderHabits();
  }

  const _prevProLang = window.applyProSuiteLanguageUI;
  window.applyProSuiteLanguageUI = function() {
    if (typeof _prevProLang === "function") _prevProLang.apply(this, arguments);
    try { localizeCompanionFeatures(); } catch {}
  };

  setTimeout(() => {
    try { localizeCompanionFeatures(); } catch {}
  }, 180);
})();
