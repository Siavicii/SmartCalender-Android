// SmartCal optional AI smart-notes parser.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

// ====== OPTIONAL AI SMART NOTES PARSER (GEMINI API / CLOUDFLARE WORKER + OFFLINE FALLBACK) ======
function loadAiNotesCfg() {
  try {
    return JSON.parse(localStorage.getItem("smartcal_ai_notes_cfg_v1") || "{}") || {};
  } catch (e) { return {}; }
}
function saveAiNotesCfg(notify = false) {
  const ep = (document.getElementById("aiNoteEndpointInp")?.value || "").trim();
  const key = (document.getElementById("aiNoteKeyInp")?.value || "").trim();
  try {
    localStorage.setItem("smartcal_ai_notes_cfg_v1", JSON.stringify({ endpoint: ep, apiKey: key }));
    localStorage.removeItem("smartcal_ai_models_cache_v1");
  } catch (e) {}
  const st = document.getElementById("aiNotesStatusText");
  if (st) {
    st.textContent = (ep || key)
      ? tr("✅ تنظیمات دستیار هوشمند AI ذخیره شد. برای اطمینان دکمه «🧪 تست اتصال» را بزنید.", "✅ ڕێکخستنی AI پاشەکەوت کرا.", "✅ AI settings saved. Tap Test Connection to verify.")
      : tr("برای تحلیل جملات پیچیده، کلید Gemini API یا لینک Cloudflare Worker خود را وارد کنید (فقط روی گوشی شما ذخیره می‌شود):", "کلیلی Gemini API یان لینکی Cloudflare Worker بنووسە:", "Enter your Gemini API Key or Cloudflare Worker URL (stored locally on your device):");
  }
  if (notify && typeof showAppNotice === "function") {
    showAppNotice((ep || key)
      ? tr("✅ کلید/لینک دستیار AI ذخیره شد.", "✅ ڕێکخستنی AI پاشەکەوت کرا.", "✅ AI configuration saved.")
      : tr("تنظیمات دستیار AI پاک شد.", "ڕێکخستنی AI سڕایەوە.", "AI configuration cleared."), 2600);
  }
}
function syncAiNotesCfgUI() {
  const c = loadAiNotesCfg();
  const epEl = document.getElementById("aiNoteEndpointInp");
  const kEl = document.getElementById("aiNoteKeyInp");
  if (epEl) epEl.value = c.endpoint || "";
  if (kEl) kEl.value = c.apiKey || "";
  const st = document.getElementById("aiNotesStatusText");
  if (st && (c.endpoint || c.apiKey)) {
    st.textContent = tr("✅ دستیار هوشمند AI تنظیم شده است. (برای بررسی اتصال روی «🧪 تست اتصال» بزنید)", "✅ یاریدەدەری AI چالاکە.", "✅ AI Note Assistant is configured (tap Test Connection to verify).");
  }
}

async function fetchWithTimeoutAi(url, opts = {}, timeoutMs = 14000) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(tid);
  }
}

async function discoverGeminiModelsClient(apiKey) {
  const fallback = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"];
  try {
    const cached = JSON.parse(localStorage.getItem("smartcal_ai_models_cache_v1") || "null");
    if (cached && Array.isArray(cached.models) && cached.models.length && (Date.now() - Number(cached.ts || 0) < 6 * 3600 * 1000)) {
      return cached.models;
    }
  } catch (e) {}

  try {
    const r = await fetchWithTimeoutAi("https://generativelanguage.googleapis.com/v1beta/models", {
      method: "GET",
      headers: { "x-goog-api-key": apiKey }
    }, 9000);
    if (!r.ok) {
      let errTxt = "";
      try { errTxt = (await r.json())?.error?.message || ""; } catch (ex) {}
      if (/location is not supported|country|region/i.test(errTxt)) throw new Error("GEO_BLOCK");
      if ((r.status === 400 || r.status === 401 || r.status === 403) && /api key|invalid|permission/i.test(errTxt)) throw new Error("BAD_KEY");
      return fallback;
    }
    const data = await r.json();
    const excluded = ["image", "audio", "tts", "embedding", "vision", "aqa", "learnlm"];
    const candidates = [];
    for (const m of (data.models || [])) {
      const name = String(m.name || "").replace(/^models\//, "");
      const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const low = name.toLowerCase();
      if (methods.includes("generateContent") && low.includes("gemini") && !excluded.some(x => low.includes(x))) {
        candidates.push(name);
      }
    }
    if (candidates.length) {
      const lite = candidates.filter(c => c.toLowerCase().includes("flash-lite"));
      const flash = candidates.filter(c => c.toLowerCase().includes("flash") && !lite.includes(c));
      const rest = candidates.filter(c => !lite.includes(c) && !flash.includes(c));
      const ordered = [...lite, ...flash, ...rest].slice(0, 6);
      try { localStorage.setItem("smartcal_ai_models_cache_v1", JSON.stringify({ ts: Date.now(), models: ordered })); } catch (e) {}
      return ordered;
    }
  } catch (e) {
    const em = String(e && e.message || "");
    if (em === "GEO_BLOCK" || em === "BAD_KEY") throw e;
    if (e && (e.name === "AbortError" || /failed to fetch|networkerror|load failed/i.test(em))) {
      throw new Error("NETWORK_ERR");
    }
  }
  return fallback;
}

function classifyAiErrorFa(e) {
  const em = String((e && e.message) || e || "");
  if (em === "GEO_BLOCK" || /location is not supported|user location|region/i.test(em)) {
    return tr(
      "دسترسی مستقیم به Gemini از IP ایران مسدود است (VPN با سرور غیرتحریمی یا لینک Cloudflare Worker لازم است)",
      "دەستگەیشتن بە Gemini لەم ناوچەیەدا سنووردارە (VPN پێویستە)",
      "Gemini API is geo-restricted in your region (enable VPN or use a Cloudflare Worker)"
    );
  }
  if (em === "BAD_KEY" || /api key not valid|api_key_invalid/i.test(em)) {
    return tr(
      "کلید Gemini API واردشده نامعتبر است (کلید را بدون فاصله اضافی بررسی کنید)",
      "کلیلی Gemini API نادروستە",
      "Invalid Gemini API key"
    );
  }
  if (em === "QUOTA_EXCEEDED" || /429|quota|resource_exhausted/i.test(em)) {
    return tr(
      "سهمیه رایگان API در این دقیقه/روز پر شده است (کمی بعد دوباره تلاش کنید)",
      "پشکی خۆڕایی API پڕ بووە",
      "Gemini API free quota exceeded (try again shortly)"
    );
  }
  if (em === "NETWORK_ERR" || (e && e.name === "AbortError") || /failed to fetch|networkerror|load failed|timeout/i.test(em)) {
    return tr(
      "پاسخی از سرور گوگل دریافت نشد (در ایران برای اتصال مستقیم به Gemini باید VPN روشن باشد یا از Cloudflare Worker استفاده کنید)",
      "پەیوەندی بە سێرڤەری گووگڵ نەکرا (تکایە VPN چالاک بکە)",
      "Could not reach Gemini server (check internet/VPN or Cloudflare Worker)"
    );
  }
  if (em.startsWith("Worker HTTP")) {
    return tr(`خطای سرور Worker (${em})`, `هەڵەی Worker (${em})`, `Cloudflare Worker error (${em})`);
  }
  return tr(`خطای اتصال به هوش مصنوعی (${em.slice(0, 65) || "نامشخص"})`, `هەڵەی AI (${em.slice(0, 50)})`, `AI error (${em.slice(0, 65) || "unknown"})`);
}

async function callConfiguredAiPrompt(aiCfg, promptText, rawUserText) {
  if (aiCfg.endpoint) {
    const r = await fetchWithTimeoutAi(aiCfg.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: promptText, text: rawUserText, apiKey: aiCfg.apiKey || "" })
    }, 15000);
    if (!r.ok) {
      let errBody = "";
      try { errBody = (await r.text()).slice(0, 70); } catch (ex) {}
      throw new Error(`Worker HTTP ${r.status}${errBody ? ": " + errBody : ""}`);
    }
    const data = await r.json();
    const text = data.result || data.text || data?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data);
    return { text, model: "Cloudflare Worker" };
  }

  const models = await discoverGeminiModelsClient(aiCfg.apiKey);
  let lastErrMsg = "";
  let sawQuota = false;
  for (const mdl of models) {
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent`;
    let r;
    try {
      r = await fetchWithTimeoutAi(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": aiCfg.apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText + "\n\nUser input: " + rawUserText }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
        })
      }, 14000);
    } catch (netErr) {
      throw new Error("NETWORK_ERR");
    }

    if (r.ok) {
      const data = await r.json();
      const respText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (respText) return { text: respText, model: mdl };
    } else {
      let errTxt = "";
      try { errTxt = (await r.json())?.error?.message || ""; } catch (ex) {}
      lastErrMsg = `HTTP ${r.status}` + (errTxt ? ` (${errTxt.slice(0, 80)})` : "");
      if (/location is not supported|user location|region/i.test(errTxt)) throw new Error("GEO_BLOCK");
      if ((r.status === 400 || r.status === 401 || r.status === 403) && /api key not valid|api_key_invalid/i.test(errTxt)) throw new Error("BAD_KEY");
      if (r.status === 429 || /quota|resource_exhausted/i.test(errTxt)) sawQuota = true;
    }
  }
  if (sawQuota) throw new Error("QUOTA_EXCEEDED");
  throw new Error(lastErrMsg || "Gemini failed");
}

async function testAiNotesConnection() {
  saveAiNotesCfg(false);
  const aiCfg = loadAiNotesCfg();
  const btn = document.getElementById("btnTestAiCfg");
  const st = document.getElementById("aiNotesStatusText");
  if (!aiCfg.endpoint && !aiCfg.apiKey) {
    if (st) st.textContent = tr("⚠️ ابتدا کلید Gemini API یا لینک Worker را وارد کنید.", "⚠️ سەرەتا کلیلی AI بنووسە.", "⚠️ Enter a Gemini API key or Worker URL first.");
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = tr("⏳ در حال تست...","⏳ لە تاقیکردنەوەدایە...","⏳ Testing..."); }
  if (st) st.textContent = tr("🔄 در حال بررسی اتصال به سرور Gemini و شناسایی مدل فعال...", "🔄 پشکنینی پەیوەندی AI...", "🔄 Testing Gemini connection...");
  try {
    const res = await callConfiguredAiPrompt(aiCfg, 'Return ONLY valid JSON: {"ok":true}', "ping");
    const msg = tr(`✅ اتصال برقرار شد! مدل فعال: ${res.model}`, `✅ پەیوەندی سەرکەوتوو بوو (${res.model})`, `✅ Connected! Active model: ${res.model}`);
    if (st) st.textContent = msg;
    if (typeof showAppNotice === "function") showAppNotice(msg, 3500);
  } catch (e) {
    const reason = classifyAiErrorFa(e);
    if (st) st.textContent = `❌ ${reason}`;
    if (typeof showAppNotice === "function") showAppNotice(`❌ ${reason}`, 5000);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = tr("🧪 تست اتصال AI", "🧪 تاقیکردنەوەی AI", "🧪 Test AI"); }
  }
}

async function addHubQuickNoteAI() {
  const inp = document.getElementById("hubQuickNoteInp");
  const btn = document.getElementById("hubAiNoteBtn");
  const rawVal = (inp?.value || "").trim();
  if (!rawVal) {
    showAppNotice(tr("لطفاً ابتدا متن یادداشت را بنویسید یا با میکروفن بگویید.", "تکایە سەرەتا دەقی تێبینییەکە بنووسە.", "Please type or dictate a note first."));
    return;
  }
  const aiCfg = loadAiNotesCfg();
  if (!aiCfg.endpoint && !aiCfg.apiKey) {
    showAppNotice(tr("برای استفاده از دکمه ✨ AI، از بخش تنظیمات (⚙️) کلید رایگان Gemini API یا لینک Cloudflare Worker را وارد کنید.\nفعلاً با موتور هوشمند آفلاین ثبت شد.", "بۆ بەکارهێنانی ✨ AI لە ڕێکخستنەکان کلیلی Gemini API بنووسە. ئێستا بە شێوەی ئۆفلاین تۆمار کرا.", "Configure a Gemini API Key or Cloudflare Worker in Settings (⚙️) to use ✨ AI. Saved using offline smart parser for now."));
    await addHubQuickNote();
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳"; }
  try {
    const gTod = toG(tod.jy, tod.jm, tod.jd);
    const wdName = WD_SAT_FA[wDay(tod.jy, tod.jm, tod.jd)];
    const sysPrompt = `You are a Persian/Kurdish/English smart calendar assistant. Today is Jalali ${tod.jy}/${tod.jm}/${tod.jd} (${wdName}), Gregorian ${gTod.gy}-${gTod.gm}-${gTod.gd}.
Parse the user's note into a JSON array of 1 or more calendar tasks.
Rules:
- Each item MUST be: {"text":"clean task text (use '- item' lines if checklist)","jy":number,"jm":number,"jd":number,"time":"HH:MM or empty string","category":"شخصی|کاری|مالی|خرید|مهم","prio":"normal|med|high"}
- Handle relative dates (e.g. دو هفته دیگه، ۳ روز دیگر، از فردا تا پنجشنبه، شنبه آینده) accurately in Jalali calendar.
- Return ONLY raw valid JSON array, no markdown fences.`;

    const aiRes = await callConfiguredAiPrompt(aiCfg, sysPrompt, rawVal);
    const cleaned = String(aiRes.text || "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    let items = JSON.parse(cleaned);
    if (!Array.isArray(items)) items = [items];
    let addedCount = 0;

    for (const it of items) {
      if (!it || !it.text) continue;
      const jy = Number(it.jy) || tod.jy;
      const jm = Math.min(12, Math.max(1, Number(it.jm) || tod.jm));
      const jd = Math.min(mLen(jy, jm), Math.max(1, Number(it.jd) || tod.jd));
      const tm = /^\d{2}:\d{2}$/.test(String(it.time || "")) ? String(it.time) : "";
      const cat = ["شخصی", "کاری", "مالی", "خرید", "مهم"].includes(it.category) ? it.category : "شخصی";
      const prio = ["normal", "med", "high"].includes(it.prio) ? it.prio : "normal";
      if (tm) await ensureAlarmPermission();
      const k = dayKey(jy, jm, jd);
      if (!notes[k]) notes[k] = [];
      const aiAlarmId = tm ? scheduleNativeAndroidAlarm(jy, jm, jd, tm, `⏰ ${tr("یادآور","بیرخەرەوە","Reminder")} ${trCat(cat)}`, String(it.text).trim()) : 0;
      notes[k].push({ t: String(it.text).trim(), tm, cat, prio, col: "", clDone: [], pin: false, done: false, fired: false, alarmId: aiAlarmId });
      addedCount++;
    }

    if (addedCount > 0) {
      localStorage.setItem("cal_notes_v4", JSON.stringify(notes));
      if (typeof updateOpenNotesBadge === "function") updateOpenNotesBadge();
      inp.value = "";
      render();
      renderAllNotes();
      showAppNotice(tr(`✨ ${fa(addedCount)} یادداشت با هوش مصنوعی در تاریخ دقیق ثبت شد.`, `✨ ${fa(addedCount)} تێبینی بە AI تۆمار کرا.`, `✨ ${addedCount} smart note(s) scheduled with AI.`));
    } else {
      await addHubQuickNote();
    }
  } catch (e) {
    const reasonFa = classifyAiErrorFa(e);
    showAppNotice(tr(`⚠️ ${reasonFa}؛ یادداشت با موتور هوشمند آفلاین ثبت شد.`, `⚠️ ${reasonFa}`, `⚠️ ${reasonFa}; saved offline.`), 5200);
    await addHubQuickNote();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✨ AI"; }
  }
}

async function addHubQuickNote() {
  const inp = document.getElementById("hubQuickNoteInp");
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) return;
  const parsed = parseSmartPersianTask(val);
  const target = parsed.date || sel;
  if (parsed.time) await ensureAlarmPermission();
  const prio = /#مهم|فوری|ضروری/.test(val) ? "high" : "normal";
  const k = dayKey(target.jy, target.jm, target.jd);
  if (!notes[k]) notes[k] = [];
  const hubAlarmId = parsed.time ? scheduleNativeAndroidAlarm(target.jy, target.jm, target.jd, parsed.time, `⏰ ${tr("یادآور","بیرخەرەوە","Reminder")} ${trCat(parsed.category)}`, val) : 0;
  notes[k].push({
    t: val,
    tm: parsed.time || "",
    cat: parsed.category,
    prio: prio,
    col: "",
    clDone: [],
    pin: prio === "high" || parsed.category === "مالی",
    done: false,
    fired: false,
    alarmId: hubAlarmId
  });
  localStorage.setItem("cal_notes_v4", JSON.stringify(notes));
  if (typeof updateOpenNotesBadge === "function") updateOpenNotesBadge();
  inp.value = "";
  render();
  renderAllNotes();
}

let _activeVoiceBtn = null;
let _activeSpeechRec = null;

function setVoiceBtnState(btn, listening) {
  if (!btn) return;
  if (listening) {
    btn.textContent = "⏹️";
    btn.classList.add("voice-listening");
  } else {
    btn.textContent = "🎙️";
    btn.classList.remove("voice-listening");
  }
}

function appendSpokenText(targetInputId, transcript) {
  const clean = String(transcript || "").trim();
  if (!clean) return;
  const el = document.getElementById(targetInputId);
  if (!el) return;
  const sep = el.tagName === "TEXTAREA" ? (el.value && !el.value.endsWith("\n") ? "\n" : "") : (el.value ? " " : "");
  el.value = (el.value || "") + sep + clean;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
}

window.onNativeVoiceResult = function(targetInputId, transcript) {
  setVoiceBtnState(_activeVoiceBtn, false);
  _activeVoiceBtn = null;
  appendSpokenText(targetInputId, transcript);
};

window.onNativeVoiceError = function(reason) {
  setVoiceBtnState(_activeVoiceBtn, false);
  _activeVoiceBtn = null;
  if (reason === "no_recognizer") {
    showAppNotice(tr(
      "سرویس تشخیص گفتار گوگل روی این دستگاه یافت نشد. از دکمه میکروفون کیبورد گوشی استفاده کنید.",
      "خزمەتگوزاری دەنگی گووگڵ لەسەر ئەم ئامێرە نەدۆزرایەوە؛ مایکرۆفۆنی کیبۆرد بەکاربهێنە.",
      "Speech recognition service was not found on this device. Use your keyboard microphone."
    ));
  }
};

async function startVoiceNote(targetInputId, evOrBtn = null) {
  const btn = (evOrBtn && evOrBtn.currentTarget) ? evOrBtn.currentTarget : (evOrBtn || document.getElementById("voiceDictBtn"));

  // 1) Native Android RecognizerIntent (reliable inside Android WebView)
  if (window.AndroidBridge && typeof window.AndroidBridge.startVoiceDictation === "function") {
    try {
      _activeVoiceBtn = btn;
      setVoiceBtnState(btn, true);
      window.AndroidBridge.startVoiceDictation(String(targetInputId || "hubQuickNoteInp"), String((cfg && cfg.lang) || "fa"));
      setTimeout(() => {
        if (_activeVoiceBtn === btn) {
          setVoiceBtnState(btn, false);
          _activeVoiceBtn = null;
        }
      }, 12000);
      return;
    } catch (e) {
      setVoiceBtnState(btn, false);
    }
  }

  // 2) Browser Web Speech API (Chrome / Edge / Safari)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showAppNotice(tr(
      "مرورگر شما از تبدیل گفتار به متن پشتیبانی نمی‌کند. از دکمه میکروفون کیبورد استفاده کنید.",
      "وێبگەڕەکەت پشتگیری گۆڕینی دەنگ بۆ دەق ناکات؛ مایکرۆفۆنی کیبۆرد بەکاربهێنە.",
      "Your browser does not support Speech-to-Text. Please use your keyboard microphone."
    ));
    return;
  }

  if (_activeSpeechRec) {
    try { _activeSpeechRec.stop(); } catch (e) {}
    _activeSpeechRec = null;
    setVoiceBtnState(btn, false);
    return;
  }

  const rec = new SR();
  _activeSpeechRec = rec;
  _activeVoiceBtn = btn;
  rec.lang = (cfg && cfg.lang === "ku") ? "ckb-IQ" : ((cfg && cfg.lang === "en") ? "en-US" : "fa-IR");
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  setVoiceBtnState(btn, true);

  rec.onresult = (e) => {
    const transcript = e.results?.[0]?.[0]?.transcript || "";
    appendSpokenText(targetInputId, transcript);
  };
  rec.onerror = (e) => {
    setVoiceBtnState(btn, false);
    _activeSpeechRec = null;
    _activeVoiceBtn = null;
    const errCode = e?.error || "";
    if (errCode === "not-allowed" || errCode === "service-not-allowed") {
      showAppNotice(tr(
        "دسترسی به میکروفون مجاز نیست. لطفاً مجوز میکروفون را در تنظیمات مرورگر یا گوشی فعال کنید.",
        "مۆڵەتی مایکرۆفۆن نەدراوە. لە ڕێکخستنی وێبگەڕ یان مۆبایل چالاکی بکە.",
        "Microphone access is blocked. Please allow microphone permission in browser/device settings."
      ));
    } else if (errCode === "language-not-supported") {
      showAppNotice(tr(
        "زبان گفتاری انتخاب‌شده در این دستگاه پشتیبانی نمی‌شود.",
        "زمانی دەنگی هەڵبژێردراو لەم ئامێرەدا پشتگیری ناکرێت.",
        "Selected speech language is not supported on this device."
      ));
    }
  };
  rec.onend = () => {
    setVoiceBtnState(btn, false);
    _activeSpeechRec = null;
    _activeVoiceBtn = null;
  };
  try {
    rec.start();
  } catch (e) {
    setVoiceBtnState(btn, false);
    _activeSpeechRec = null;
    _activeVoiceBtn = null;
  }
}

function toggleChecklistItem(k, idx, lineIdx) {
  if (!notes[k] || !notes[k][idx]) return;
  const n = normNote(notes[k][idx]);
  if (!Array.isArray(n.clDone)) n.clDone = [];
  const p = n.clDone.indexOf(lineIdx);
  if (p >= 0) n.clDone.splice(p, 1);
  else n.clDone.push(lineIdx);
  notes[k][idx] = n;
  localStorage.setItem("cal_notes_v4", JSON.stringify(notes));
  render();
  renderAllNotes();
}

function exportNotesAsText() {
  const keys = Object.keys(notes).sort();
  if (!keys.length) { showAppNotice(tr("هنوز یادداشتی برای خروجی گرفتن ثبت نشده است.","هیچ تێبینییەک بۆ دەرهێنان تۆمار نەکراوە.","No notes to export yet.")); return; }
  let out = tr("📒 خروجی دفترچه هوشمند یادداشت‌ها (Smart Cal)","📒 دەرهێنانی دەفتەری تێبینی ژیر (Smart Cal)","📒 Smart Cal Notes Export") + "\n====================================\n";
  const mNames = getJMLang();
  keys.forEach(k => {
    const [y, m, d] = k.split("-").map(Number);
    (notes[k] || []).forEach(raw => {
      const n = normNote(raw);
      out += `\n📅 ${fa(d)} ${mNames[m - 1]} ${fa(y)} [${trCat(n.cat)}] ${n.done ? "✅" : "⏳"}${n.tm ? " ⏰" + fa(n.tm) : ""}\n${n.t}\n`;
    });
  });
  if (navigator.clipboard) {
    navigator.clipboard.writeText(out).then(() => showAppNotice(tr("✅ تمام یادداشت‌ها با فرمت مرتب در حافظه (Clipboard) کپی شدند!","✅ هەموو تێبینییەکان لە کلیپ‌بۆرد کۆپی کران!","✅ All notes copied to clipboard!"))).catch(() => {});
  } else {
    showAppNotice(out);
  }
}

function toggleNotePin(k,idx){
  const n=normNote(notes[k][idx]);
  n.pin=!n.pin;
  notes[k][idx]=n;
  localStorage.setItem("cal_notes_v4",JSON.stringify(notes));
  updateOpenNotesBadge();
  render();renderAllNotes();
}

function resetNoteAlarm(k, idx) {
  if (!notes[k] || !notes[k][idx]) return;
  const n = normNote(notes[k][idx]);
  n.fired = !n.fired;
  if (n.fired) {
    cancelNoteObjAlarm(k, n);
  } else if (n.tm && !n.done) {
    const parts = String(k).split("-").map(Number);
    if (parts.length === 3) {
      n.alarmId = scheduleNativeAndroidAlarm(parts[0], parts[1], parts[2], n.tm, `⏰ ${tr("یادآور","بیرخەرەوە","Reminder")} ${trCat(n.cat || "شخصی")}`, n.t);
    }
  }
  notes[k][idx] = n;
  localStorage.setItem("cal_notes_v4", JSON.stringify(notes));
  renderAllNotes();
  render();
}

function toggleNoteDone(k,idx){
  if (!notes[k] || !notes[k][idx]) return;
  const n=normNote(notes[k][idx]);
  n.done=!n.done;
  if (n.done) {
    n.fired = true;
    cancelNoteObjAlarm(k, n);
  } else if (n.tm) {
    n.fired = false;
    const parts = String(k).split("-").map(Number);
    if (parts.length === 3) {
      n.alarmId = scheduleNativeAndroidAlarm(parts[0], parts[1], parts[2], n.tm, `⏰ ${tr("یادآور","بیرخەرەوە","Reminder")} ${trCat(n.cat || "شخصی")}`, n.t);
    }
  }
  notes[k][idx]=n;
  localStorage.setItem("cal_notes_v4",JSON.stringify(notes));
  updateOpenNotesBadge();
  render();renderAllNotes();
}

async function ensureAlarmPermission(){
  if (window.AndroidBridge && window.AndroidBridge.requestMicAndNotifPermissions) {
    try { window.AndroidBridge.requestMicAndNotifPermissions(); } catch (e) {}
  }
  if("Notification" in window && Notification.permission==="default"){
    await Notification.requestPermission().catch(()=>null);
  }
}

function playAlarmTone(){
  try{
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    [523.25,659.25,783.99,1046.5].forEach((freq,idx)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type="sine";osc.frequency.value=freq;
      gain.gain.setValueAtTime(0.18,ctx.currentTime+idx*0.16);
      gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+idx*0.16+0.35);
      osc.connect(gain);gain.connect(ctx.destination);
      osc.start(ctx.currentTime+idx*0.16);osc.stop(ctx.currentTime+idx*0.16+0.36);
    });
  }catch(e){}
}

function triggerScheduledAlarm(title,body){
  playAlarmTone();
  if("Notification" in window && Notification.permission==="granted"){
    try{new Notification(title,{body});}catch(e){}
  }
  const banner=document.createElement("div");
  banner.style.cssText="position:fixed;top:14px;left:12px;right:12px;max-width:430px;margin:0 auto;z-index:99;background:var(--pri);color:var(--onpri);padding:13px 15px;border-radius:18px;box-shadow:0 10px 28px rgba(0,0,0,0.28);display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px";
  banner.innerHTML=`<div><b>⏰ ${esc(title)}</b><div style="font-size:12px;opacity:.92;margin-top:2px">${esc(body)}</div></div><button data-actions='[["$removeParent",[]]]' style="background:rgba(255,255,255,0.22);border:none;color:inherit;padding:5px 10px;border-radius:10px;font-weight:700;cursor:pointer">${tr("باشه","باشە","OK")}</button>`;
  document.body.appendChild(banner);
}

function parseSmartPersianTask(rawText) {
  const text = String(rawText || "").trim();
  let targetDate = { ...sel };
  let timeStr = "";
  let category = "شخصی";
  if (/چک|قسط|وام|پرداخت|بانک|بدهی|حقوق|فاکتور|بیمه/.test(text)) category = "مالی";
  else if (/جلسه|قرار|کار|پروژه|گزارش|اداره|کنفرانس|meeting|work/i.test(text)) category = "کاری";
  else if (/خرید|فروشگاه|مارکت|نان|میوه|سوپرمارکت|shop|buy/i.test(text)) category = "خرید";
  else if (/دکتر|پزشک|دارو|آزمایش|ویزیت|فوری|#مهم|مهم|urgent|important/i.test(text)) category = "مهم";

  // Normalize Persian/Arabic digits & characters
  const norm = text
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const lower = norm.toLowerCase();

  const wordNumMap = {
    "یک": 1, "یه": 1, "یکی": 1, "یەک": 1, "one": 1, "a": 1,
    "دو": 2, "دوتا": 2, "دوو": 2, "two": 2,
    "سه": 3, "سێ": 3, "three": 3,
    "چهار": 4, "چار": 4, "چوار": 4, "four": 4,
    "پنج": 5, "پێنج": 5, "five": 5,
    "شش": 6, "شیش": 6, "شەش": 6, "six": 6,
    "هفت": 7, "حەوت": 7, "seven": 7,
    "هشت": 8, "هەشت": 8, "eight": 8,
    "نه": 9, "نۆ": 9, "nine": 9,
    "ده": 10, "دە": 10, "ten": 10,
    "یازده": 11, "دوازده": 12, "سیزده": 13, "چهارده": 14, "پانزده": 15, "پونزده": 15, "بیست": 20, "سی": 30
  };
  const parseQty = (tok) => {
    if (!tok) return null;
    const t = String(tok).trim().toLowerCase();
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    return wordNumMap[t] || null;
  };

  const todayJdn = j2d(tod.jy, tod.jm, tod.jd);
  const addMonthsToTod = (mAdd) => {
    const totalM = (tod.jm - 1) + mAdd;
    const ny = tod.jy + Math.floor(totalM / 12);
    const nm = (totalM % 12) + 1;
    const nd = Math.min(tod.jd, mLen(ny, nm));
    return { jy: ny, jm: nm, jd: nd };
  };

  const numTokenPat = "(\\d+|یک|یه|یکی|یەک|دو|دوتا|دوو|سه|سێ|چهار|چار|چوار|پنج|پێنج|شش|شیش|شەش|هفت|حەوت|هشت|هەشت|نه|نۆ|ده|دە|یازده|دوازده|پانزده|پونزده|بیست|سی|one|two|three|four|five|six|seven|eight|nine|ten)";

  let matchedDate = false;

  // 1) Explicit Jalali slash date: 1405/09/20
  const slashM = norm.match(/\b(1[34]\d{2})\/(\d{1,2})\/(\d{1,2})\b/);
  if (slashM) {
    const sy = parseInt(slashM[1], 10), sm = parseInt(slashM[2], 10), sd = parseInt(slashM[3], 10);
    if (sm >= 1 && sm <= 12 && sd >= 1 && sd <= mLen(sy, sm)) {
      targetDate = { jy: sy, jm: sm, jd: sd };
      matchedDate = true;
    }
  }

  // 2) Explicit Persian month day: "15 آذر" or "بیست دی"
  if (!matchedDate) {
    const monPat = new RegExp(`(?:^|\\s)${numTokenPat}\\s*(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)(?:\\s|$)`);
    const mHit = norm.match(monPat);
    if (mHit) {
      const qd = parseQty(mHit[1]);
      const qm = JM.indexOf(mHit[2]) + 1;
      if (qd && qm >= 1 && qd <= 31) {
        let qy = tod.jy;
        if (qm < tod.jm || (qm === tod.jm && qd < tod.jd)) qy += 1;
        targetDate = { jy: qy, jm: qm, jd: Math.min(qd, mLen(qy, qm)) };
        matchedDate = true;
      }
    }
  }

  // 3) Relative N days / weeks / months (Persian, Kurdish, English)
  if (!matchedDate) {
    const dayRe = new RegExp(`(?:^|\\s)${numTokenPat}\\s*(?:روز|ڕۆژی?)\\s*(?:دیگه|دیگر|بعد|آینده|تر)(?:\\s|$)`);
    const weekRe = new RegExp(`(?:^|\\s)${numTokenPat}\\s*(?:هفته|هەفتەی?)\\s*(?:دیگه|دیگر|بعد|آینده|تر)(?:\\s|$)`);
    const monRe = new RegExp(`(?:^|\\s)${numTokenPat}\\s*(?:ماه|مانگی?)\\s*(?:دیگه|دیگر|بعد|آینده|تر)(?:\\s|$)`);
    const enDayRe = new RegExp(`\\bin\\s+${numTokenPat}\\s+days?\\b`);
    const enWeekRe = new RegExp(`\\bin\\s+${numTokenPat}\\s+weeks?\\b`);
    const enMonRe = new RegExp(`\\bin\\s+${numTokenPat}\\s+months?\\b`);

    let m;
    if ((m = norm.match(dayRe)) || (m = lower.match(enDayRe))) {
      const n = parseQty(m[1]);
      if (n) { targetDate = d2j(todayJdn + n); matchedDate = true; }
    } else if ((m = norm.match(weekRe)) || (m = lower.match(enWeekRe))) {
      const n = parseQty(m[1]);
      if (n) { targetDate = d2j(todayJdn + n * 7); matchedDate = true; }
    } else if ((m = norm.match(monRe)) || (m = lower.match(enMonRe))) {
      const n = parseQty(m[1]);
      if (n) { targetDate = addMonthsToTod(n); matchedDate = true; }
    }
  }

  // 4) Single relative phrases (next week, next month, day after tomorrow, tomorrow, today)
  if (!matchedDate) {
    if (norm.includes("پس فردا") || norm.includes("دووبەیانی") || lower.includes("day after tomorrow")) {
      targetDate = d2j(todayJdn + 2);
      matchedDate = true;
    } else if (norm.includes("فردا") || norm.includes("سبەی") || lower.includes("tomorrow")) {
      targetDate = d2j(todayJdn + 1);
      matchedDate = true;
    } else if (/هفته\s*(دیگه|دیگر|بعد|آینده)|هەفتەی\s*داهاتوو|next week/i.test(norm)) {
      targetDate = d2j(todayJdn + 7);
      matchedDate = true;
    } else if (/ماه\s*(دیگه|دیگر|بعد|آینده)|مانگی\s*داهاتوو|next month/i.test(norm)) {
      targetDate = addMonthsToTod(1);
      matchedDate = true;
    } else if (norm.includes("امروز") || norm.includes("ئەمڕۆ") || /\btoday\b/.test(lower)) {
      targetDate = { ...tod };
      matchedDate = true;
    }
  }

  // 5) Weekday names (e.g. "شنبه آینده", "دوشنبه", "جمعه بعد")
  if (!matchedDate) {
    const wdMap = [
      { re: /یک\s*شنبه|sunday/i, idx: 1 },
      { re: /دو\s*شنبه|monday/i, idx: 2 },
      { re: /سه\s*شنبه|tuesday/i, idx: 3 },
      { re: /چهار\s*شنبه|wednesday/i, idx: 4 },
      { re: /پنج\s*شنبه|thursday/i, idx: 5 },
      { re: /جمعه|هەینی|friday/i, idx: 6 },
      { re: /شنبه|شەممە|saturday/i, idx: 0 }
    ];
    for (const w of wdMap) {
      if (w.re.test(norm)) {
        const curW = wDay(tod.jy, tod.jm, tod.jd);
        let diff = (w.idx - curW + 7) % 7;
        if (diff === 0) diff = 7;
        targetDate = d2j(todayJdn + diff);
        matchedDate = true;
        break;
      }
    }
  }

  // 6) Time extraction (supports "ساعت 10", "ساعت 10:30", "ساعت 5 و نیم عصر", "at 5 pm")
  const timeMatch = norm.match(/ساعت\s*(\d{1,2})(?::(\d{2}))?(?:\s*و\s*(نیم|ربع))?\s*(صبح|ظهر|بعدازظهر|بعد از ظهر|عصر|شب)?/)
    || lower.match(/\bat\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (timeMatch) {
    let hh = parseInt(timeMatch[1], 10);
    let mm = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const frac = timeMatch[3] || "";
    const period = timeMatch[4] || (timeMatch[3] === "am" || timeMatch[3] === "pm" ? timeMatch[3] : "");
    if (frac === "نیم") mm = 30;
    else if (frac === "ربع") mm = 15;
    if ((period === "عصر" || period === "شب" || period === "بعدازظهر" || period === "بعد از ظهر" || period === "pm") && hh < 12) hh += 12;
    if (period === "ظهر" && hh < 11) hh += 12;
    if (period === "am" && hh === 12) hh = 0;
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      timeStr = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    }
  }
  return { text, date: targetDate, time: timeStr, category };
}

function cancelNativeAndroidAlarm(reqCode) {
  if (!reqCode || !window.AndroidBridge || typeof window.AndroidBridge.cancelNativeAlarm !== "function") return;
  try {
    window.AndroidBridge.cancelNativeAlarm(Number(reqCode));
  } catch (e) {}
}

function computeNoteAlarmCode(jy, jm, jd, tm, seedTxt = "") {
  try {
    const g = toG(jy, jm, jd);
    const [hh, mm] = String(tm || "00:00").split(":").map(Number);
    const triggerMs = new Date(g.gy, g.gm - 1, g.gd, hh || 0, mm || 0, 0).getTime();
    const base = Math.floor(triggerMs / 1000) % 900000;
    const h = Math.abs(String(seedTxt).split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)) % 97;
    return 10000 + ((base + h) % 900000);
  } catch (e) {
    return 0;
  }
}

function scheduleNativeAndroidAlarm(jy, jm, jd, tm, title, body, explicitReqCode = 0) {
  if (!tm) return 0;
  try {
    const g = toG(jy, jm, jd);
    const [hh, mm] = tm.split(":").map(Number);
    const triggerMs = new Date(g.gy, g.gm - 1, g.gd, hh, mm, 0).getTime();
    const reqCode = explicitReqCode || computeNoteAlarmCode(jy, jm, jd, tm, body || title);
    if (triggerMs > Date.now() && window.AndroidBridge && typeof window.AndroidBridge.scheduleNativeAlarm === "function") {
      window.AndroidBridge.scheduleNativeAlarm(triggerMs, title, body, reqCode);
    }
    return reqCode;
  } catch (e) {
    return 0;
  }
}

function cancelNoteObjAlarm(k, rawNote) {
  const n = normNote(rawNote);
  if (n.alarmId) {
    cancelNativeAndroidAlarm(n.alarmId);
  } else if (n.tm && k) {
    const parts = String(k).split("-").map(Number);
    if (parts.length === 3) {
      const g = toG(parts[0], parts[1], parts[2]);
      const [hh, mm] = n.tm.split(":").map(Number);
      const triggerMs = new Date(g.gy, g.gm - 1, g.gd, hh || 0, mm || 0, 0).getTime();
      cancelNativeAndroidAlarm(Math.floor(triggerMs / 1000) % 1000000);
      cancelNativeAndroidAlarm(computeNoteAlarmCode(parts[0], parts[1], parts[2], n.tm, n.t));
    }
  }
}

function delNote(k,idx){
  if (!notes[k] || !notes[k][idx]) return;
  cancelNoteObjAlarm(k, notes[k][idx]);
  notes[k].splice(idx,1);
  if(!notes[k].length)delete notes[k];
  localStorage.setItem("cal_notes_v4",JSON.stringify(notes));
  updateOpenNotesBadge();
  render();renderAllNotes();
}

function formatNoteBodyHtml(item) {
  const lines = String(item.t || "").split("\n");
  const clDone = Array.isArray(item.clDone) ? item.clDone : [];
  let hasChecklist = lines.some(l => l.trim().startsWith("- ") || l.trim().startsWith("* "));
  if (!hasChecklist) {
    // Highlight hashtags
    const safe = esc(item.t).replace(/#([\w\u0600-\u06FF]+)/g, '<span class="note-tag">#$1</span>');
    return `<div class="ntxt" style="font-size:13px;line-height:1.7;cursor:pointer" data-action="jumpToNoteDate" data-p0="${item.y}" data-t0="n" data-p1="${item.m}" data-t1="n" data-p2="${item.d}" data-t2="n">${safe}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:3px;margin-top:2px">` + lines.map((line, lIdx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const label = esc(trimmed.slice(2));
      const checked = clDone.includes(lIdx);
      return `<label class="note-cl-item" style="${checked ? 'opacity:.6;text-decoration:line-through' : ''}">
        <input type="checkbox" ${checked ? "checked" : ""} data-change='[["toggleChecklistItem", ["${item.k}", "$n:${item.idx}", "$n:${lIdx}"]]]'>
        <span>${label}</span>
      </label>`;
    }
    return `<div style="font-size:12.5px;font-weight:700;padding-bottom:2px">${esc(trimmed)}</div>`;
  }).join("") + `</div>`;
}

function jumpToNoteDate(jy, jm, jd) {
  sel = { jy, jm, jd };
  syncViewToCalType(cfg.calType || "jalali");
  switchTab("cal");
  render();
}

function renderAllNotes(){
  const box=document.getElementById("allNotesBox");
  const statsEl=document.getElementById("notesStatsSub");
  const progPctEl=document.getElementById("notesProgPct");
  const progBarEl=document.getElementById("notesProgBar");
  if(!box)return;
  const q=(document.getElementById("noteSearchInput")?.value||"").trim().toLowerCase();
  const keys=Object.keys(notes);
  let flat=[];
  keys.forEach(k=>{
    const [y,m,d]=k.split("-").map(Number);
    (notes[k]||[]).forEach((raw,idx)=>{
      const n=normNote(raw);
      flat.push({k,idx,y,m,d,jdn:j2d(y,m,d),...n});
    });
  });

  const trCat = c => {
    const map = {
      "شخصی": tr("شخصی","کەسی","Personal"),
      "کاری": tr("کاری","کار","Work"),
      "مالی": tr("مالی","دارایی","Finance"),
      "خرید": tr("خرید","کڕین","Shopping"),
      "مهم":  tr("مهم","گرنگ","Important")
    };
    return map[c] || c;
  };
  const totalCount=flat.length;
  const doneCount=flat.filter(x=>x.done).length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  if(statsEl) statsEl.textContent=totalCount
    ? tr(`مجموع ${fa(totalCount)} یادداشت ثبت‌شده (${fa(doneCount)} انجام‌شده)`, `کۆی ${fa(totalCount)} تێبینی تۆمارکراو (${fa(doneCount)} ئەنجامدراو)`, `Total ${totalCount} notes (${doneCount} completed)`)
    : tr("هنوز یادداشتی ثبت نکرده‌اید", "هێشتا هیچ تێبینییەکت تۆمار نەکردووە", "No notes saved yet");
  if(progPctEl) progPctEl.textContent = fa(pct) + (cfg.lang==="en" ? "%" : "٪");
  if(progBarEl) progBarEl.style.width = pct + "%";

  let filtered=flat.filter(item=>{
    if(q && !item.t.toLowerCase().includes(q) && !(item.cat||"").toLowerCase().includes(q)) return false;
    if(currentNoteFilter==="pinned" && !item.pin) return false;
    if(currentNoteFilter==="high" && item.prio!=="high") return false;
    if(currentNoteFilter==="alarm" && !item.tm) return false;
    if(currentNoteFilter==="active" && item.done) return false;
    if(currentNoteFilter==="done" && !item.done) return false;
    if(currentNoteFilter==="selday" && !(item.y===sel.jy && item.m===sel.jm && item.d===sel.jd)) return false;
    if(currentNoteFilter==="curmonth" && !(item.y===sel.jy && item.m===sel.jm)) return false;
    return true;
  });

  const prioWeight = p => p === "high" ? 3 : (p === "med" ? 2 : 1);
  filtered.sort((a,b)=>(b.pin?1:0)-(a.pin?1:0) || prioWeight(b.prio)-prioWeight(a.prio) || b.jdn-a.jdn);

  if(!filtered.length){
    box.innerHTML=`<div style="font-size:12px;color:var(--sec);text-align:center;padding:22px 10px;background:var(--sub);border-radius:14px">
      ${totalCount
        ? tr("یادداشتی با این فیلتر یا جستجو پیدا نشد.","هیچ تێبینییەک بەم فلتەرە نەدۆزرایەوە.","No notes match this filter or search.")
        : tr("هنوز یادداشتی ثبت نکرده‌اید. از نوار ثبت هوشمند بالا یا دکمه «➕ یادداشت جدید» استفاده کنید.","هێشتا هیچ تێبینییەکت تۆمار نەکردووە. لە شریتی سەرەوە تێبینی نوێ زیاد بکە.","No notes saved yet. Use the smart bar above or tap '+ New Note'.")}
    </div>`;
    return;
  }

  const isKu = (cfg.calType === "kurdish" || cfg.lang === "ku");
  box.innerHTML=filtered.map(item=>{
    const mArr = isKu ? getKM() : getJM();
    const dispYr = cfg.calType === "kurdish" ? (item.y + 1321) : item.y;
    const prioClass = item.prio === "high" ? "prio-high" : (item.prio === "med" ? "prio-med" : "prio-low");
    const prioBadge = item.prio === "high" ? `<span class="cat-pill" style="color:#EF4444;border-color:#EF4444">🔥 ${tr("فوری","خێرا","Urgent")}</span>` : "";
    const fuBadge = ((item.cat === "کاری" || item.cat === "مالی") && !item.done) ? `<span class="cat-pill" style="color:var(--sec)">📌 ${tr("در حال پیگیری","لە بەدواداچووندا","In Follow-up")}</span>` : "";
    const customBg = item.col ? `style="background:${item.col}"` : "";
    return `
    <div class="ncard ${item.pin?'pinned':''} ${item.done?'done':''} ${prioClass}" ${customBg}>
      <div class="ncard-top">
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;cursor:pointer" data-action="jumpToNoteDate" data-p0="${item.y}" data-t0="n" data-p1="${item.m}" data-t1="n" data-p2="${item.d}" data-t2="n">
          <b style="color:var(--pri);font-size:12px">📅 ${fa(item.d)} ${mArr[item.m-1]} ${fa(dispYr)}</b>
          <span class="cat-pill">${esc(trCat(item.cat||"شخصی"))}</span>
          ${prioBadge}${fuBadge}
          ${item.tm?`<span class="cat-pill" style="color:var(--hol)">⏰ ${fa(item.tm)}</span>`:""}
        </div>
        <div class="ncard-actions">
          ${item.tm ? `<button class="nact" title="${item.fired ? tr('فعال‌سازی مجدد هشدار','چالاککردنەوەی ئاگادارکردنەوە','Re-enable alarm') : tr('هشدار فعال','ئاگادارکردنەوە چالاکە','Alarm active')}" data-action="resetNoteAlarm" data-p0="${item.k}" data-t0="s" data-p1="${item.idx}" data-t1="n">${item.fired ? '🔕' : '🔔'}</button>` : ''}
          <button class="nact" title="${tr('انجام شد','ئەنجام درا','Done')}" data-action="toggleNoteDone" data-p0="${item.k}" data-t0="s" data-p1="${item.idx}" data-t1="n">${item.done?"↩️":"✅"}</button>
          <button class="nact" title="${tr('سنجاق','چەسپاندن','Pin')}" data-action="toggleNotePin" data-p0="${item.k}" data-t0="s" data-p1="${item.idx}" data-t1="n">${item.pin?"📌":"📍"}</button>
          <button class="nact" title="${tr('ویرایش','دەستکاری','Edit')}" data-action="openNoteModalAt" data-p0="${item.y}" data-t0="n" data-p1="${item.m}" data-t1="n" data-p2="${item.d}" data-t2="n" data-p3="${item.k}" data-t3="s" data-p4="${item.k}" data-t4="n">✏️</button>
          <button class="nact" style="color:var(--hol)" title="${tr('حذف','سڕینەوە','Delete')}" data-action="delNote" data-p0="${item.k}" data-t0="s" data-p1="${item.idx}" data-t1="n">🗑️</button>
        </div>
      </div>
      ${formatNoteBodyHtml(item)}
    </div>`;
  }).join("");
}

function checkDailyNoteAlarms() {
  if (document.hidden) return;
  const dNow = new Date(), jNow = toJ(dNow.getFullYear(), dNow.getMonth() + 1, dNow.getDate());
  const hhmm = String(dNow.getHours()).padStart(2, "0") + ":" + String(dNow.getMinutes()).padStart(2, "0");
  const tk = dayKey(jNow.jy, jNow.jm, jNow.jd);
  let changedNotes = false;
  if (notes[tk]) {
    notes[tk] = notes[tk].map(raw => {
      const n = normNote(raw);
      if (n.tm === hhmm && !n.fired && !n.done) {
        triggerScheduledAlarm(tr("یادآور یادداشت روزانه","بیرخەرەوەی تێبینیی ڕۆژانە","Daily Note Reminder") + " (" + fa(hhmm) + ")", n.t);
        n.fired = true;
        changedNotes = true;
      }
      return n;
    });
    if (changedNotes) {
      localStorage.setItem("cal_notes_v4", JSON.stringify(notes));
      updateOpenNotesBadge();
    }
  }
  let changedEv = false;
  if (customUserEv[tk]) {
    customUserEv[tk].forEach(ev => {
      if (ev[2] === hhmm && !ev[3]) {
        triggerScheduledAlarm(tr("هشدار رویداد روزانه","ئاگاداری بۆنەی ڕۆژانە","Daily Event Alert") + " (" + fa(hhmm) + ")", ev[0]);
        ev[3] = true;
        changedEv = true;
      }
    });
    if (changedEv) localStorage.setItem("cal_user_ev_v11", JSON.stringify(customUserEv));
  }
}
(function scheduleNextMinuteNoteCheck() {
  const msToNextMin = 60250 - (Date.now() % 60000);
  setTimeout(() => {
    try { checkDailyNoteAlarms(); } catch (e) {}
    scheduleNextMinuteNoteCheck();
  }, Math.max(1000, msToNextMin));
})();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    try { checkDailyNoteAlarms(); } catch (e) {}
  }
});

// Calendar Render (Supports Jalali, Kurdish, Gregorian, and Hijri + Custom First Day of Week & Custom Weekend Holidays)
function getGregMonthLen(gy, gm) {
  return new Date(gy, gm, 0).getDate();
}

function isCustomWeekend(satBasedWd) {
  const wk = Array.isArray(cfg.weekends) ? cfg.weekends : [6];
  return wk.includes(satBasedWd);
}

function renderWeekdayHeader() {
  const wdBox = document.getElementById("wdHeader");
  if (!wdBox) return;
  const fDay = Number(cfg.firstDay || 0);
  const l = cfg.lang || "fa";
  const isKu = (cfg.calType === "kurdish" || l === "ku");
  const shorts = l === "en" ? WD_SHORT_EN : (isKu ? WD_SHORT_KU : WD_SHORT_FA);
  let htmlOut = "";
  for (let i = 0; i < 7; i++) {
    const wdIdx = (fDay + i) % 7;
    const isHol = isCustomWeekend(wdIdx);
    htmlOut += `<div class="wd${isHol ? ' f' : ''}">${shorts[wdIdx]}</div>`;
  }
  wdBox.innerHTML = htmlOut;
}

function renderYearGrid(){
  const yBox=document.getElementById("yearWrap");
  yBox.innerHTML="";
  const cType = cfg.calType || "jalali";
  const fDay = Number(cfg.firstDay || 0);
  const gNow = new Date();
  const isKu = (cType === "kurdish" || cfg.lang === "ku");

  for(let m=1;m<=12;m++){
    let len, rawFw, tit;
    if (cType === "gregorian") {
      len = getGregMonthLen(vy, m);
      rawFw = (new Date(vy, m - 1, 1).getDay() + 1) % 7;
      tit = GM_EN[m - 1];
    } else if (cType === "kurdish") {
      const jyEquiv = vy - 1321;
      len = mLen(jyEquiv, m);
      rawFw = wDay(jyEquiv, m, 1);
      tit = getKM()[m - 1];
    } else {
      len = mLen(vy, m);
      rawFw = wDay(vy, m, 1);
      tit = isKu ? getKM()[m - 1] : getJM()[m - 1];
    }
    const offset = (rawFw - fDay + 7) % 7;
    let cells="";
    for(let i=0;i<offset;i++)cells+='<div></div>';
    for(let d=1;d<=len;d++){
      const w=(rawFw+d-1)%7;
      let jDate, isTod;
      if (cType === "gregorian") {
        jDate = toJ(vy, m, d);
        isTod = (vy === gNow.getFullYear() && m === (gNow.getMonth() + 1) && d === gNow.getDate());
      } else if (cType === "kurdish") {
        const jyEquiv = vy - 1321;
        jDate = { jy: jyEquiv, jm: m, jd: d };
        isTod = (jyEquiv === tod.jy && m === tod.jm && d === tod.jd);
      } else {
        jDate = { jy: vy, jm: m, jd: d };
        isTod = (vy === tod.jy && m === tod.jm && d === tod.jd);
      }
      const evs = getEv(jDate.jy, jDate.jm, jDate.jd);
      const hol = isCustomWeekend(w) || evs.some(e => e[1] === 1);
      const rem = !hol && evs.some(e => e[1] === 2);
      cells+=`<div class="yr-d${hol?' hol':(rem?' rem':'')}${isTod?' tod':''}">${cType === "gregorian" ? d : fa(d)}</div>`;
    }
    const card=document.createElement("div");
    card.className="yr-m"+(m===vm?" cur":"");
    card.innerHTML=`<div class="yr-m-tit">${tit}</div><div class="yr-mini">${cells}</div>`;
    card.onclick=()=>{vm=m;setCalMode("month");};
    yBox.appendChild(card);
  }
}

// Accurate Astronomical Sunrise & Sunset Calculator (NOAA Algorithm) + Custom SVG Icons
function calcSunTimes(gy, gm, gd, lat, lon) {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const start = Date.UTC(gy, 0, 0);
  const diff = Date.UTC(gy, gm - 1, gd) - start;
  const doy = Math.floor(diff / 86400000);
  const tz = Math.round(lon / 15) || 3.5;
  // Use exact Iran Standard Time (+3.5) for Iranian coordinates
  const offset = (lat >= 24 && lat <= 40 && lon >= 44 && lon <= 64) ? 3.5 : (-new Date().getTimezoneOffset() / 60);

  function calcEvent(isSunrise) {
    const lngHour = lon / 15;
    const t = doy + ((isSunrise ? 6 : 18) - lngHour) / 24;
    const M = (0.9856 * t) - 3.289;
    let L = M + (1.916 * Math.sin(M * rad)) + (0.020 * Math.sin(2 * M * rad)) + 282.634;
    L = (L + 360) % 360;
    let RA = deg * Math.atan(0.91764 * Math.tan(L * rad));
    RA = (RA + 360) % 360;
    const Lquad = Math.floor(L / 90) * 90;
    const RAquad = Math.floor(RA / 90) * 90;
    RA = (RA + (Lquad - RAquad)) / 15;
    const sinDec = 0.39782 * Math.sin(L * rad);
    const cosDec = Math.cos(Math.asin(sinDec));
    const cosH = (Math.cos(90.833 * rad) - (sinDec * Math.sin(lat * rad))) / (cosDec * Math.cos(lat * rad));
    if (cosH > 1 || cosH < -1) return "--:--";
    let H = isSunrise ? (360 - deg * Math.acos(cosH)) : (deg * Math.acos(cosH));
    H = H / 15;
    const T = H + RA - (0.06571 * t) - 6.622;
    let UT = (T - lngHour + 24) % 24;
    let localT = (UT + offset + 24) % 24;
    let hh = Math.floor(localT);
    let mm = Math.round((localT - hh) * 60);
    if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
    return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  }
  const rise = calcEvent(true), set = calcEvent(false);
  let lenStr = "";
  if (rise.includes(":") && set.includes(":")) {
    const [rh, rm] = rise.split(":").map(Number), [sh, sm] = set.split(":").map(Number);
    const mins = (sh * 60 + sm) - (rh * 60 + rm);
    if (mins > 0) lenStr = tr(`${fa(Math.floor(mins / 60))} ساعت و ${fa(mins % 60)} دقیقه`, `${fa(Math.floor(mins / 60))} کاتژمێر و ${fa(mins % 60)} خولەک`, `${Math.floor(mins / 60)}h ${mins % 60}m`);
  }
  return { rise, set, lenStr };
}

function getSunSvg(type) {
  if (type === "rise") {
    return `<svg viewBox="0 0 36 36" width="28" height="28" style="flex-shrink:0">
      <defs>
        <linearGradient id="sunRiseG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#F97316"/>
        </linearGradient>
      </defs>
      <path d="M18 4V8M8.5 8.5L11.3 11.3M27.5 8.5L24.7 11.3M4 19H8M28 19H32" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M10 22A8 8 0 0 1 26 22Z" fill="url(#sunRiseG)"/>
      <line x1="3" y1="22.5" x2="33" y2="22.5" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
      <path d="M18 31V25M15 28L18 25L21 28" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 36 36" width="28" height="28" style="flex-shrink:0">
    <defs>
      <linearGradient id="sunSetG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#E11D48"/>
      </linearGradient>
    </defs>
    <path d="M9.5 11.5L11.8 13.8M26.5 11.5L24.2 13.8M5 20H8.5M27.5 20H31" stroke="#F97316" stroke-width="2" stroke-linecap="round"/>
    <path d="M10.5 22A7.5 7.5 0 0 1 25.5 22Z" fill="url(#sunSetG)"/>
    <line x1="3" y1="22.5" x2="33" y2="22.5" stroke="#FB7185" stroke-width="2" stroke-linecap="round"/>
    <path d="M18 25V31M15 28L18 31L21 28" stroke="#F43F5E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </svg>`;
}

// Equinox + year-animal math lives in js/calendar-core.js.
let _tahvilCountdownTimer = null;

function renderYearTahvilCard(activeJy) {
  const box = document.getElementById("yearTahvilBox");
  if (!box) return;
  if (_tahvilCountdownTimer) { clearInterval(_tahvilCountdownTimer); _tahvilCountdownTimer = null; }

  const isLastDayOfYear = (sel.jm === 12 && sel.jd === mLen(sel.jy, 12));
  const isFirstDayOfYear = (sel.jm === 1 && sel.jd === 1);
  if (!isLastDayOfYear && !isFirstDayOfYear) {
    box.style.display = "none";
    box.innerHTML = "";
    return;
  }

  box.style.display = "block";
  const isKu = (cfg.calType === "kurdish" || cfg.lang === "ku");
  const isEn = (cfg.lang === "en");

  // On 1 Farvardin: show a clean New Year Greeting + Animal Sign (without duplicating Tahvil time)
  if (isFirstDayOfYear) {
    const animal = getYearAnimalInfo(activeJy);
    const animName = isEn ? animal.en : (isKu ? animal.ku : animal.fa);
    const dispYear = cfg.calType === "kurdish" ? (activeJy + 1321) : activeJy;
    const leapStatus = isLeap(activeJy)
      ? tr("کبیسه (۳۶۶ روز)", "ساڵی پڕ (٣٦٦ ڕۆژ)", "Leap Year (366 days)")
      : tr("عادی (۳۶۵ روز)", "ساڵی ئاسایی (٣٦٥ ڕۆژ)", "Common Year (365 days)");
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:7px">
          <span style="font-size:22px;line-height:1">${animal.ico}</span>
          <div>
            <div style="font-size:11.5px;color:var(--sec)">🌸 ${tr("نوروز و آغاز سال نو", "نەورۆز و سەرەتای ساڵی نوێ", "Happy New Year")} ${fa(dispYear)}</div>
            <b style="font-size:13px;color:var(--pri)">${tr("سال", "ساڵی", "Year of the")} ${esc(animName)}</b>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="tag" style="font-size:11.5px;font-weight:700">${leapStatus}</span>
          <button type="button" class="happy-btn" data-action="triggerNewYearCelebration" data-p0="${activeJy}" data-t0="n">🎆 ${tr("جشن سال نو", "جەژن", "Celebrate")}</button>
        </div>
      </div>
    `;
    return;
  }

  // On Last Day of Current Year (۲۹ یا ۳۰ اسفند): show the Upcoming New Year's Tahvil Moment + Live Countdown
  const targetJy = activeJy + 1;
  const animal = getYearAnimalInfo(targetJy);
  const eq = calcVernalEquinoxIRST(targetJy);
  const animName = isEn ? animal.en : (isKu ? animal.ku : animal.fa);
  const dispYear = cfg.calType === "kurdish" ? (targetJy + 1321) : targetJy;
  const eqMonthName = isKu ? getKM()[eq.jm - 1] : getJM()[eq.jm - 1];
  const eqJyDisp = cfg.calType === "kurdish" ? (eq.jy + 1321) : eq.jy;
  const wdName = getWD_SAT()[wDay(eq.jy, eq.jm, eq.jd)];

  const hh = String(eq.h).padStart(2, "0");
  const mm = String(eq.m).padStart(2, "0");
  const ss = String(eq.s).padStart(2, "0");
  const timeFormatted = isEn ? `${hh}:${mm}:${ss}` : `${fa(hh)}:${fa(mm)}:${fa(ss)}`;
  const gregStr = `${toLatDigits(eq.gd)} ${GM_EN[eq.gm - 1]} (${toLatDigits(eq.gm)}) ${toLatDigits(eq.gy)}`;
  const leapStatus = isLeap(targetJy)
    ? tr("کبیسه (۳۶۶ روز)", "ساڵی پڕ (٣٦٦ ڕۆژ)", "Leap Year (366 days)")
    : tr("عادی (۳۶۵ روز)", "ساڵی ئاسایی (٣٦٥ ڕۆژ)", "Common Year (365 days)");

  const targetMs = getEquinoxUtcMs(eq);
  const showCountdown = (targetMs > Date.now() && (targetMs - Date.now()) < 48 * 3600000);

  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:7px">
        <span style="font-size:22px;line-height:1">${animal.ico}</span>
        <div>
          <div style="font-size:11.5px;color:var(--sec)">${tr("تحویل سال پیش‌رو", "گۆڕینی ساڵی نوێ", "Upcoming Year")} (${fa(dispYear)})</div>
          <b style="font-size:13px;color:var(--pri)">${tr("سال", "ساڵی", "Year of the")} ${esc(animName)}</b>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <span class="tag" style="font-size:11.5px;font-weight:700">${leapStatus}</span>
        <button type="button" class="happy-btn" data-action="triggerNewYearCelebration" data-p0="${targetJy}" data-t0="n">🎆 ${tr("پیش‌نمایش جشن", "پێشبینین", "Preview")}</button>
      </div>
    </div>
    <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--brd);display:flex;flex-direction:column;gap:4px;font-size:11.5px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <span style="color:var(--sec)">🌸 ${tr("لحظه تحویل سال", "کاتی گۆڕینی ساڵ", "Vernal Equinox")} ${fa(dispYear)}:</span>
        <b style="color:var(--grn);direction:ltr;display:inline-block">⏰ ${timeFormatted}</b>
      </div>
      <div style="font-size:11px;color:var(--txt);display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <span>📅 ${wdName} ${fa(eq.jd)} ${eqMonthName} ${fa(eqJyDisp)}</span>
        <span dir="ltr" style="color:var(--sec);font-weight:700">${gregStr}</span>
      </div>
      ${showCountdown ? `<div id="tahvilCountdownLine" style="margin-top:4px;padding:6px 10px;border-radius:10px;background:rgba(16,185,129,0.12);color:var(--grn);font-size:11.5px;font-weight:800;text-align:center"></div>` : ""}
    </div>
  `;

  if (showCountdown) {
    const updateCd = () => {
      const el = document.getElementById("tahvilCountdownLine");
      if (!el) return;
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        el.textContent = tr("🌸 لحظه تحویل سال فرا رسید! سال نو مبارک! 🌸", "🌸 ساتی نوێبوونەوەی ساڵ گەیشت! ساڵی نوێ پیرۆز بێت! 🌸", "🌸 Happy New Year! The Vernal Equinox has arrived! 🌸");
        clearInterval(_tahvilCountdownTimer);
        _tahvilCountdownTimer = null;
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const fmt = `${fa(String(h).padStart(2,"0"))}:${fa(String(m).padStart(2,"0"))}:${fa(String(s).padStart(2,"0"))}`;
      el.textContent = tr(`⏳ شمارش معکوس تا تحویل سال ${fa(dispYear)}: ${fmt}`, `⏳ ژماردنەوەی پێچەوانە تا نوێبوونەوەی ساڵی ${fa(dispYear)}: ${fmt}`, `⏳ Countdown to New Year ${dispYear}: ${fmt}`);
    };
    updateCd();
    _tahvilCountdownTimer = setInterval(updateCd, 1000);
  }
}
