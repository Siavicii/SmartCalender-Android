// SmartCal birthday/anniversary occasions and fireworks.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

// ====== SMART HAPPY OCCASIONS (BIRTHDAY, ANNIVERSARY, ETC.) + FIREWORKS ANIMATION ======
const HAPPY_KW_RE = /تولد|میلاد|سالگرد|ازدواج|عروسی|نامزدی|عقد|جشن|مبارک|ولنتاین|عشق|فارغ.?التحصیل|موفقیت|پیروزی|خوشبختی|به‌دنیا|به دنیا|birthday|anniversary|wedding|party|congrats|لەدایکبوون|هاوسەرگیری/i;

function getHappyUserOccasions(jy, jm, jd) {
  const found = [];
  const pushUnique = (title, kind, emoji) => {
    if (!found.some(x => x.title === title)) found.push({ title, kind, emoji });
  };
  // 1. User's own birthday from settings
  if (birthCfg && birthCfg.m === jm && birthCfg.d === jd) {
    pushUnique(tr("سالروز تولد شما", "ڕۆژی لەدایکبوونت", "Your Birthday"), "birthday", "🎂");
  }
  // 2. Custom user events (match exact year OR recurring month-day for happy events)
  if (customUserEv && typeof customUserEv === "object") {
    const exactKey = `${jy}-${jm}-${jd}`;
    const mdSuffix = `-${jm}-${jd}`;
    Object.keys(customUserEv).forEach(k => {
      if (k === exactKey || k.endsWith(mdSuffix)) {
        const arr = customUserEv[k];
        if (Array.isArray(arr)) {
          arr.forEach(ev => {
            const t = Array.isArray(ev) ? String(ev[0] || "") : String(ev || "");
            if (HAPPY_KW_RE.test(t)) {
              const isWed = /ازدواج|عروسی|نامزدی|عقد|سالگرد|wedding|anniversary|هاوسەرگیری/i.test(t);
              const isBday = /تولد|میلاد|birthday|لەدایکبوون/i.test(t);
              pushUnique(t, isWed ? "anniversary" : (isBday ? "birthday" : "happy"), isWed ? "💍" : (isBday ? "🎂" : "🎉"));
            }
          });
        }
      }
    });
  }
  // 3. Notes on that day with happy keywords
  if (typeof notes === "object" && notes) {
    const nKey = dayKey(jy, jm, jd);
    const nArr = notes[nKey];
    if (Array.isArray(nArr)) {
      nArr.forEach(n => {
        const t = (typeof n === "string") ? n : String((n && (n.t || n.text || n.title)) || "");
        if (HAPPY_KW_RE.test(t)) {
          const isWed = /ازدواج|عروسی|نامزدی|عقد|سالگرد|wedding|anniversary|هاوسەرگیری/i.test(t);
          const isBday = /تولد|میلاد|birthday|لەدایکبوون/i.test(t);
          pushUnique(t, isWed ? "anniversary" : (isBday ? "birthday" : "happy"), isWed ? "💍" : (isBday ? "🎂" : "🎉"));
        }
      });
    }
  }
  return found;
}

function getGreetingCopy(occ) {
  if (occ.kind === "birthday") {
    return {
      title: tr("🎂 تولد مبارک! 🎈", "🎂 ڕۆژی لەدایکبوون پیرۆز بێت! 🎈", "🎂 Happy Birthday! 🎈"),
      sub: tr(
        `«${occ.title}» رو از صمیم قلب تبریک میگیم! براتون سالی پر از سلامتی، لبخند و اتفاق‌های فوق‌العاده آرزومندیم. ✨`,
        `«${occ.title}» لە دڵەوە پیرۆز بێت! ساڵێکی پڕ لە تەندروستی، زەردەخەنە و خۆشیت بۆ دەخوازین. ✨`,
        `Warmest wishes for "${occ.title}"! Wishing you a year filled with health, joy, and wonderful moments. ✨`
      )
    };
  }
  if (occ.kind === "anniversary") {
    return {
      title: tr("💍 سالگردتون مبارک! 💖", "💍 ساڵیادەکەتان پیرۆز بێت! 💖", "💍 Happy Anniversary! 💖"),
      sub: tr(
        `«${occ.title}» خجسته باد! آرزوی عشق پایدار، آرامش و روزهای درخشان در کنار هم. 🌹✨`,
        `«${occ.title}» پیرۆز بێت! هیوای خۆشەویستی بەردەوام و ئارامی و ڕۆژانی گەشاوە بەیەکەوە. 🌹✨`,
        `Celebrating "${occ.title}"! Wishing you lasting love, peace, and bright days together. 🌹✨`
      )
    };
  }
  return {
    title: tr("🎉 این روز شاد مبارک! 🎆", "🎉 ئەم ڕۆژە خۆشە پیرۆز بێت! 🎆", "🎉 Happy Celebration! 🎆"),
    sub: tr(
      `«${occ.title}» مبارک باد! امیدواریم امروز یکی از بهترین و به‌یادماندنی‌ترین روزهاتون باشه. 🌟`,
      `«${occ.title}» پیرۆز بێت! هیوادارین ئەمڕۆ یەکێک لە باشترین و خۆشترین ڕۆژەکانت بێت. 🌟`,
      `Happy "${occ.title}"! Wishing you a truly wonderful and memorable day. 🌟`
    )
  };
}

function triggerNewYearCelebration(targetJy) {
  const animal = getYearAnimalInfo(targetJy);
  const dispYear = cfg.calType === "kurdish" ? (targetJy + 1321) : targetJy;
  const animName = cfg.lang === "en" ? animal.en : ((cfg.calType === "kurdish" || cfg.lang === "ku") ? animal.ku : animal.fa);
  launchCelebration(
    "🌸",
    tr(`سال نو ${fa(dispYear)} مبارک! 🎆`, `ساڵی نوێی ${fa(dispYear)} پیرۆز بێت! 🎆`, `Happy New Year ${dispYear}! 🎆`),
    tr(
      `لحظه تحویل سال ${fa(dispYear)} (${animal.ico} سال ${animName}) فرا رسید!<br>سالی سرشار از سلامتی، برکت، شادی و موفقیت‌های بزرگ براتون آرزو می‌کنیم. ✨🌷`,
      `ساتی نوێبوونەوەی ساڵی ${fa(dispYear)} (${animal.ico} ساڵی ${animName}) گەیشت!<br>ساڵێکی پڕ لە تەندروستی و بەرەکەت و خۆشی و سەرکەوتنتان بۆ دەخوازین. ✨🌷`,
      `The New Year ${dispYear} (${animal.ico} Year of the ${animName}) has arrived!<br>Wishing you a year filled with health, joy, prosperity, and great success. ✨🌷`
    )
  );
}

function triggerHappyOccasionCelebration(title, kind, emoji) {
  const copy = getGreetingCopy({ title, kind, emoji });
  launchCelebration(emoji || "🎉", copy.title, copy.sub);
}

let _fwRaf = null;
function closeCelebration() {
  const ov = document.getElementById("celebrationOverlay");
  if (ov) ov.classList.remove("open");
  if (_fwRaf) { cancelAnimationFrame(_fwRaf); _fwRaf = null; }
}

function launchCelebration(emoji, title, htmlSub) {
  const ov = document.getElementById("celebrationOverlay");
  const cv = document.getElementById("celebrationCanvas");
  if (!ov || !cv) return;
  document.getElementById("celEmoji").textContent = emoji || "🎆";
  document.getElementById("celTitle").textContent = title || tr("مبارک باد!", "پیرۆز بێت!", "Congratulations!");
  document.getElementById("celSub").innerHTML = htmlSub || "";
  ov.classList.add("open");

  const ctx = cv.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const colors = ["#F59E0B", "#EC4899", "#8B5CF6", "#10B981", "#3B82F6", "#EF4444", "#FBBF24", "#34D399"];
  const particles = [];
  const spawnBurst = (x, y, count = 42) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 2.2 + Math.random() * 5.2;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        size: 2.5 + Math.random() * 3.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        confetti: Math.random() > 0.55,
        rot: Math.random() * 6.28
      });
    }
  };

  // Initial bursts
  spawnBurst(window.innerWidth * 0.28, window.innerHeight * 0.28, 44);
  spawnBurst(window.innerWidth * 0.72, window.innerHeight * 0.26, 44);
  spawnBurst(window.innerWidth * 0.50, window.innerHeight * 0.20, 50);

  let frame = 0;
  const startTime = Date.now();
  if (_fwRaf) cancelAnimationFrame(_fwRaf);

  const tick = () => {
    if (!ov.classList.contains("open")) { _fwRaf = null; return; }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    frame++;
    if (frame % 36 === 0 && (Date.now() - startTime) < 12000) {
      spawnBurst(
        window.innerWidth * (0.18 + Math.random() * 0.64),
        window.innerHeight * (0.14 + Math.random() * 0.36),
        36
      );
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.075;
      p.vx *= 0.985;
      p.life -= p.decay;
      p.rot += 0.12;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.confetti) {
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (particles.length > 0 || (Date.now() - startTime) < 12000) {
      _fwRaf = requestAnimationFrame(tick);
    } else {
      _fwRaf = null;
    }
  };
  _fwRaf = requestAnimationFrame(tick);
}

function renderHappyReminderAndCelebration(jy, jm, jd) {
  const box = document.getElementById("happyBannerBox");
  if (!box) return;
  const todayOccs = getHappyUserOccasions(jy, jm, jd);
  const tom = nextJalaliDay(jy, jm, jd);
  const tomOccs = getHappyUserOccasions(tom.jy, tom.jm, tom.jd);

  if (!todayOccs.length && !tomOccs.length) {
    box.style.display = "none";
    box.innerHTML = "";
    return;
  }

  const cards = [];
  todayOccs.forEach(occ => {
    const copy = getGreetingCopy(occ);
    const safeTitle = esc(occ.title).replace(/'/g, "");
    cards.push(`
      <div class="happy-card">
        <div class="happy-card-head">
          <span class="happy-card-title">${occ.emoji} ${copy.title}</span>
          <button type="button" class="happy-btn" data-action="triggerHappyOccasionCelebration" data-p0="${safeTitle}" data-t0="s" data-p1="${occ.kind}" data-t1="s" data-p2="${occ.emoji}" data-t2="s">${tr("🎆 آتش‌بازی", "🎆 یاری ئاگرین", "🎆 Fireworks")}</button>
        </div>
        <div class="happy-card-desc">${copy.sub}</div>
      </div>
    `);
  });

  tomOccs.forEach(occ => {
    cards.push(`
      <div class="happy-card reminder-tomorrow">
        <div class="happy-card-head">
          <span class="happy-card-title">🔔 ${tr("یادآوری هوشمند برای فردا","بیرخستنەوەی ژیر بۆ سبەی","Smart Reminder for Tomorrow")} (${occ.emoji})</span>
          <span class="tag" style="font-size:11.5px;font-weight:800">${tr("۱ روز مانده","١ ڕۆژ ماوە","1 day left")}</span>
        </div>
        <div class="happy-card-desc">${tr(
          `فردا <b>«${esc(occ.title)}»</b> است! یادت نره برای تبریک و سورپرایز آماده بشی. 🎁✨`,
          `سبەی <b>«${esc(occ.title)}»</b>ـە! بیرت نەچێت خۆت بۆ پیرۆزبایی ئامادە بکەیت. 🎁✨`,
          `Tomorrow is <b>"${esc(occ.title)}"</b>! Don't forget to get ready to celebrate. 🎁✨`
        )}</div>
      </div>
    `);
  });

  box.style.display = "flex";
  box.innerHTML = cards.join("");
}

// Auto-trigger celebration on exact Tahvil moment OR today's happy occasion (once per day) + tomorrow's notification
function initSmartCelebrationWatcher() {
  try {
    const nowG = new Date();
    const tj = toJ(nowG.getFullYear(), nowG.getMonth() + 1, nowG.getDate());
    const todayKey = `${tj.jy}-${tj.jm}-${tj.jd}`;

    // 1) Auto-celebrate today's happy occasion once per day
    const todayOccs = getHappyUserOccasions(tj.jy, tj.jm, tj.jd);
    if (todayOccs.length && localStorage.getItem("smartcal_cel_shown_" + todayKey) !== "1") {
      localStorage.setItem("smartcal_cel_shown_" + todayKey, "1");
      setTimeout(() => {
        triggerHappyOccasionCelebration(todayOccs[0].title, todayOccs[0].kind, todayOccs[0].emoji);
      }, 900);
    }

    // 2) Smart 1-day-before notification for tomorrow's happy occasions
    const tom = nextJalaliDay(tj.jy, tj.jm, tj.jd);
    const tomOccs = getHappyUserOccasions(tom.jy, tom.jm, tom.jd);
    if (tomOccs.length && localStorage.getItem("smartcal_rem_tom_" + todayKey) !== "1") {
      localStorage.setItem("smartcal_rem_tom_" + todayKey, "1");
      const msg = tr(`فردا «${tomOccs[0].title}» است! آماده تبریک هستید؟ 🎁`, `سبەی «${tomOccs[0].title}»ـە! ئامادەی پیرۆزباییت؟ 🎁`, `Tomorrow is "${tomOccs[0].title}"! Ready to celebrate? 🎁`);
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try { new Notification(tr("🔔 یادآوری مناسبت شاد (SmartCal)","🔔 بیرخەرەوەی بۆنەی خۆش (SmartCal)","🔔 Happy Occasion Reminder (SmartCal)"), { body: msg }); } catch (e) {}
      }
    }

    // 3) Live watcher for exact Vernal Equinox (لحظه تحویل سال)
    const checkTahvilNow = () => {
      const curNow = Date.now();
      const candYears = [tj.jy, tj.jy + 1];
      for (const y of candYears) {
        const eq = calcVernalEquinoxIRST(y);
        const eqMs = getEquinoxUtcMs(eq);
        const diff = curNow - eqMs;
        // Fire if within 0..180 seconds after exact Tahvil moment
        if (diff >= 0 && diff <= 180000 && localStorage.getItem("smartcal_tahvil_shown_" + y) !== "1") {
          localStorage.setItem("smartcal_tahvil_shown_" + y, "1");
          triggerNewYearCelebration(y);
          break;
        }
      }
    };
    checkTahvilNow();
    const nearEquinox = [tj.jy, tj.jy + 1].some(y => Math.abs(Date.now() - getEquinoxUtcMs(calcVernalEquinoxIRST(y))) < 48 * 3600000);
    if (nearEquinox) setInterval(checkTahvilNow, 5000);
  } catch (e) {}
}
setTimeout(initSmartCelebrationWatcher, 1200);

function renderSunBox(gy, gm, gd) {
  const box = document.getElementById("sunTimesBox");
  if (!box) return;
  const [latStr, lonStr, cityName] = cfg.city.split(",");
  const lat = parseFloat(latStr) || 35.6892, lon = parseFloat(lonStr) || 51.3890;
  const sun = calcSunTimes(gy, gm, gd, lat, lon);
  const cDisp = trCity(cityName);
  box.style.flexDirection = "column";
  box.style.alignItems = "stretch";
  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%">
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">
        ${getSunSvg("rise")}
        <div>
          <div style="font-size:11.5px;color:var(--sec)">${tr("طلوع آفتاب","خۆرهەڵاتن","Sunrise")} (${esc(cDisp)})</div>
          <b style="font-size:13.5px;color:#F59E0B;letter-spacing:0.3px">${fa(sun.rise)}</b>
        </div>
      </div>
      <div style="width:1px;height:28px;background:var(--brd)"></div>
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;justify-content:flex-end">
        <div style="text-align:left">
          <div style="font-size:11.5px;color:var(--sec)">${tr("غروب آفتاب","خۆرئاوابوون","Sunset")}</div>
          <b style="font-size:13.5px;color:#F43F5E;letter-spacing:0.3px">${fa(sun.set)}</b>
        </div>
        ${getSunSvg("set")}
      </div>
    </div>
  `;
}

function updateGoTodayVisibility() {
  const btn = document.getElementById("goTodayBtn");
  if (!btn) return;
  const cType = cfg.calType || "jalali";
  const gNow = new Date();
  let isViewingCurrentMonth = false;
  if (cType === "gregorian") {
    isViewingCurrentMonth = (vy === gNow.getFullYear() && vm === (gNow.getMonth() + 1));
  } else if (cType === "kurdish") {
    isViewingCurrentMonth = ((vy - 1321) === tod.jy && vm === tod.jm);
  } else {
    isViewingCurrentMonth = (vy === tod.jy && vm === tod.jm);
  }
  const isTodaySelected = (sel.jy === tod.jy && sel.jm === tod.jm && sel.jd === tod.jd);
  const showBtn = (!isViewingCurrentMonth || !isTodaySelected || calMode === "year");
  btn.style.display = showBtn ? "inline-flex" : "none";
}

let _resetConfirmArmedUntil = 0;
function resetDefaultSettings() {
  if (window.__SMARTCAL_PLATFORM__ === "chrome") {
    const btn = document.getElementById("resetDefaultsBtn");
    if (Date.now() > _resetConfirmArmedUntil) {
      _resetConfirmArmedUntil = Date.now() + 5000;
      if (btn) {
        const oldT = btn.textContent;
        btn.textContent = tr("⚠️ برای تایید بازنشانی، دوباره کلیک کنید", "⚠️ بۆ دڵنیابوون دووبارە دابگرە", "⚠️ Click again to confirm reset");
        setTimeout(() => { if (btn && Date.now() >= _resetConfirmArmedUntil) btn.textContent = oldT; }, 5100);
      }
      return;
    }
    _resetConfirmArmedUntil = 0;
  } else {
    const msg = tr(
      "آیا مطمئن هستید که می‌خواهید تنظیمات ظاهر، زبان و تقویم به حالت پیش‌فرض بازگردند؟ (یادداشت‌های شما حفظ می‌شوند)",
      "دڵنیایت دەتەوێت ڕێکخستنەکان بگەڕێنیتەوە باری بنەڕەتی؟ (تێبینییەکانت پارێزراو دەبن)",
      "Reset theme, language, and calendar settings to defaults? (Your saved notes will be kept)"
    );
    if (!confirm(msg)) return;
  }
  const preservedWaqiTok = (cfg && cfg.waqiToken) ? cfg.waqiToken : "";
  const preservedIqairKey = (cfg && cfg.iqairKey) ? cfg.iqairKey : "";
  cfg = {
    theme: "auto",
    color: 0,
    ui: "ios26",
    city: "35.6892,51.3890,تهران",
    province: "تهران",
    showW: true,
    showG: true,
    calType: "jalali",
    lang: "fa",
    font: "vazirmatn",
    fontScale: 100,
    systemSync: false,
    autoAtm: false,
    autoFestive: true,
    showPrayer: true,
    haptic: true,
    countryCode: "IR",
    showCountryHol: true,
    showWorldDays: true,
    firstDay: 0,
    weekends: [6],
    autoLoc: false,
    autoSyncCalLang: true,
    waqiToken: preservedWaqiTok,
    iqairKey: preservedIqairKey
  };
  localStorage.setItem("cal_cfg_v4", JSON.stringify(cfg));
  jumpToToday();
  applyCfg();
  render();
  fetchWeather(true);
  closeModals();
}


function copySingleDate(kind = 'j') {
  const g = toG(sel.jy, sel.jm, sel.jd);
  const jStr = `${fa(sel.jy)}/${fa(String(sel.jm).padStart(2,'0'))}/${fa(String(sel.jd).padStart(2,'0'))}`;
  const gStr = `${toLatDigits(g.gy)}-${String(g.gm).padStart(2,'0')}-${String(g.gd).padStart(2,'0')}`;
  const textToCopy = kind === 'g' ? gStr : jStr;
  const btnId = kind === 'g' ? "copyGregDateBtn" : "copyJalaliDateBtn";
  const btn = document.getElementById(btnId);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(textToCopy).catch(() => {});
  }
  if (btn) {
    const oldTxt = btn.textContent;
    btn.textContent = tr("✅ کپی شد", "✅ کۆپی کرا", "✅ Copied");
    setTimeout(() => { btn.textContent = oldTxt; }, 1500);
  }
}


function renderSelectedDayNotes(sk) {
  const box = document.getElementById("dayNotesBox");
  if (!box) return;
  const rawList = (typeof notes === "object" && notes && Array.isArray(notes[sk])) ? notes[sk] : [];
  if (!rawList.length) {
    box.style.display = "none";
    box.innerHTML = "";
    return;
  }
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
  const items = rawList.map((raw, idx) => ({ idx, ...normNote(raw) }));
  const prioW = p => p === "high" ? 3 : (p === "med" ? 2 : 1);
  items.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || prioW(b.prio) - prioW(a.prio));

  const openCnt = items.filter(x => !x.done).length;
  const titleLbl = tr("یادداشت‌های این روز", "تێبینییەکانی ئەم ڕۆژە", "Notes for This Day");
  const addLbl = tr("➕ افزودن", "➕ زیادکردن", "➕ Add");
  const safeSk = esc(sk);

  box.style.display = "flex";
  box.innerHTML = `
    <div class="dn-head">
      <div class="dn-title">
        <span>📝 ${titleLbl}</span>
        <span class="dn-cnt">${fa(items.length)}${openCnt < items.length ? ` • ${fa(openCnt)} ⏳` : ""}</span>
      </div>
      <button type="button" class="dn-add-btn" data-actions='[["openNoteModal",["$sel"]]]'>${addLbl}</button>
    </div>
    <div class="dn-list">
      ${items.map(it => {
        const prioCls = it.prio === "high" ? "prio-high" : (it.prio === "med" ? "prio-med" : "");
        const bgStyle = it.col ? `style="background:${esc(it.col)}"` : "";
        const safeBody = esc(it.t || "").replace(/#([\w\u0600-\u06FF]+)/g, '<span class="note-tag">#$1</span>');
        return `<div class="dn-item ${it.done ? "done" : ""} ${prioCls}" ${bgStyle}>
          <div class="dn-main">
            <button type="button" class="dn-chk" title="${tr("تغییر وضعیت انجام", "گۆڕینی دۆخ", "Toggle done")}" data-action="toggleNoteDone" data-p0="${safeSk}" data-t0="s" data-p1="${it.idx}" data-t1="n">${it.done ? "✅" : "⬜"}</button>
            <div class="dn-body">
              <div class="dn-txt">${safeBody}</div>
              <div class="dn-meta">
                ${it.pin ? `<span class="cat-pill">📌</span>` : ""}
                <span class="cat-pill">${esc(trCat(it.cat || "شخصی"))}</span>
                ${it.prio === "high" ? `<span class="cat-pill" style="color:#EF4444;border-color:#EF4444">🔥 ${tr("فوری","خێرا","Urgent")}</span>` : ""}
                ${it.tm ? `<span class="cat-pill" style="color:var(--hol)">⏰ ${fa(it.tm)}</span>` : ""}
              </div>
            </div>
          </div>
          <div class="dn-acts">
            <button type="button" class="dn-act" title="${tr("ویرایش", "دەستکاری", "Edit")}" data-action="openNoteModalAt" data-p0="${Number(sel.jy)}" data-t0="n" data-p1="${Number(sel.jm)}" data-t1="n" data-p2="${Number(sel.jd)}" data-t2="n" data-p3="${safeSk}" data-t3="s" data-p4="${safeSk}" data-t4="n">✏️</button>
            <button type="button" class="dn-act" style="color:var(--hol)" title="${tr("حذف", "سڕینەوە", "Delete")}" data-action="delNote" data-p0="${safeSk}" data-t0="s" data-p1="${it.idx}" data-t1="n">🗑️</button>
          </div>
        </div>`;
      }).join("")}
    </div>
  `;
}

function updateOpenNotesBadge() {
  const badge = document.getElementById("notesOpenBadge");
  if (!badge) return;
  const tk = dayKey(tod.jy, tod.jm, tod.jd);
  const todayList = notes[tk] || [];
  const openCount = todayList.filter(raw => !normNote(raw).done).length;
  if (openCount > 0) {
    badge.style.display = "inline-flex";
    badge.textContent = fa(openCount);
  } else {
    badge.style.display = "none";
  }
}

function renderSelectedDayDetails() {
  const cType = cfg.calType || "jalali";
  const sw = wDay(sel.jy, sel.jm, sel.jd), sg = toG(sel.jy, sel.jm, sel.jd), sevs = getEv(sel.jy, sel.jm, sel.jd);
  const isSelBday = (birthCfg && birthCfg.m === sel.jm && birthCfg.d === sel.jd);
  const dayNameStr = getWD_SAT()[sw];
  const kYearSel = sel.jy + 1321;
  const jmArr = getJM(), kmArr = getKM();

  if (cType === "gregorian") {
    document.getElementById("selTit").innerHTML = `<span dir="ltr">${toLatDigits(sg.gd)} ${GM_EN[sg.gm - 1]} (${toLatDigits(sg.gm)}) ${toLatDigits(sg.gy)}</span> • ${dayNameStr}`;
    document.getElementById("selSub").innerHTML = `<span class="tag">☀️ ${fa(sel.jd)} ${jmArr[sel.jm - 1]} ${fa(sel.jy)}</span><span class="tag">🏔️ ${fa(sel.jd)} ${kmArr[sel.jm - 1]} ${fa(kYearSel)}</span>`;
  } else if (cType === "kurdish") {
    document.getElementById("selTit").textContent = cfg.lang==="en"
      ? `${dayNameStr}, ${sel.jd} ${kmArr[sel.jm - 1]} ${kYearSel}`
      : `${dayNameStr} ${fa(sel.jd)}ی ${kmArr[sel.jm - 1]}ی ${fa(kYearSel)} کوردی`;
    document.getElementById("selSub").innerHTML = `<span class="tag">☀️ ${fa(sel.jd)} ${jmArr[sel.jm - 1]} ${fa(sel.jy)}</span><span class="tag" dir="ltr">🌍 ${toLatDigits(sg.gd)} ${GM_EN[sg.gm - 1]} (${toLatDigits(sg.gm)}) ${toLatDigits(sg.gy)}</span>`;
  } else {
    const yrAnimObj = getYearAnimalInfo(sel.jy);
    document.getElementById("selTit").textContent = dayNameStr + " " + fa(sel.jd) + " " + jmArr[sel.jm - 1] + " " + fa(sel.jy) + " " + yrAnimObj.ico;
    document.getElementById("selSub").innerHTML = `<span class="tag">🏔️ ${fa(sel.jd)} ${kmArr[sel.jm - 1]} ${fa(kYearSel)}</span><span class="tag" dir="ltr">🌍 ${toLatDigits(sg.gd)} ${GM_EN[sg.gm - 1]} (${toLatDigits(sg.gm)}) ${toLatDigits(sg.gy)}</span>`;
  }

  renderSunBox(sg.gy, sg.gm, sg.gd);
  renderYearTahvilCard(sel.jy);
  try { if (typeof renderEmergencyHolidayBox === "function") renderEmergencyHolidayBox(sel.jy, sel.jm, sel.jd); if (typeof renderTopEmergencyBannerApp === "function") renderTopEmergencyBannerApp(); } catch (e) {}
  try { if (typeof renderHappyReminderAndCelebration === "function") renderHappyReminderAndCelebration(sel.jy, sel.jm, sel.jd); } catch (e) {}
  updateOpenNotesBadge();
  try { if (typeof renderTodayBriefingBar === "function") renderTodayBriefingBar(); } catch (e) {}
  const hasEmgBox = !!(document.getElementById("emergencyHolBox") && document.getElementById("emergencyHolBox").style.display !== "none");
  const displaySevs = hasEmgBox ? sevs.filter(e => !(e[1] === 2 || String(e[0] || "").trim().startsWith("🚨") || String(e[0] || "").trim().startsWith("💻"))) : sevs;
  let evHtml = displaySevs.map(e => `<div class="ev ${e[1] === 1 ? 'hol' : (e[1] === 2 ? 'rem' : '')}">• ${esc(e[0])}</div>`).join("");
  if (typeof getPersonalCalEventsForGDate === "function") {
    const pEvs = getPersonalCalEventsForGDate(sg.gy, sg.gm, sg.gd);
    if (pEvs.length) {
      evHtml += pEvs.map(pe => {
        const tStr = pe.time ? ` <span class="tag" style="font-size:11.5px;margin-right:4px">⏰ ${fa(pe.time)}</span>` : "";
        return `<div class="ev" style="color:var(--pri);font-weight:600">📅 ${esc(pe.title)}${tStr} <span class="cat-pill" style="font-size:11.5px;margin-right:4px">${esc(pe.source || "Google")}</span></div>`;
      }).join("");
    }
  }
  if (isSelBday) evHtml = `<div class="ev" style="color:var(--pri);font-weight:700">🎂 ${tr("سالروز تولد شما مبارک باد!","ڕۆژی لەدایکبوونت پیرۆز بێت!","Happy Birthday to You!")}</div>` + evHtml;
  const evBoxEl = document.getElementById("evBox");
  if (evBoxEl) {
    if (!evHtml && hasEmgBox) {
      evBoxEl.innerHTML = "";
      evBoxEl.style.display = "none";
    } else {
      evBoxEl.style.display = "";
      evBoxEl.innerHTML = evHtml || `<div class="ev" style="opacity:.6">${tr("مناسبتی ثبت نشده است","هیچ بۆنەیەک تۆمار نەکراوە","No events recorded for this day")}</div>`;
    }
  }

  const sk = dayKey(sel.jy, sel.jm, sel.jd);
  if (typeof renderSelectedDayNotes === "function") renderSelectedDayNotes(sk);
}

function selectCalendarDay(jy, jm, jd) {
  if (sel.jy === jy && sel.jm === jm && sel.jd === jd) return;
  sel = { jy, jm, jd };
  const box = document.getElementById("days");
  const targetCell = box ? box.querySelector(`.day[data-jkey="${jy}-${jm}-${jd}"]`) : null;
  if (box && targetCell && calMode !== "year") {
    box.querySelectorAll(".day.sel").forEach(n => n.classList.remove("sel"));
    targetCell.classList.add("sel");
    updateGoTodayVisibility();
    renderSelectedDayDetails();
  } else {
    render();
  }
}

function render(){
  updateGoTodayVisibility();
  renderWeekdayHeader();
  const cType = cfg.calType || "jalali";
  const isKu = (cType === "kurdish" || cfg.lang === "ku");
  const fDay = Number(cfg.firstDay || 0);
  const gNow = new Date();
  const gToday = { gy: gNow.getFullYear(), gm: gNow.getMonth() + 1, gd: gNow.getDate() };

  const tSpan = document.getElementById("todBtnTxt") || document.getElementById("todBtn");
  const todLbl = tr("امروز: ", "ئەمڕۆ: ", "Today: ");
  if (tSpan) {
    if (cType === "gregorian") {
      tSpan.innerHTML = todLbl + `<span dir="ltr" style="unicode-bidi:isolate">${toLatDigits(gToday.gd)} ${GM_EN[gToday.gm - 1]}</span>`;
    } else if (cType === "kurdish") {
      tSpan.textContent = todLbl + fa(tod.jd) + (cfg.lang==="en"?" ":"ی ") + getKM()[tod.jm - 1];
    } else {
      tSpan.textContent = todLbl + fa(tod.jd) + " " + (isKu ? getKM()[tod.jm - 1] : getJM()[tod.jm - 1]);
    }
  }
  updatePersistentStatusDate(false);

  const mList = [];
  const box = document.getElementById("days");
  box.innerHTML = "";
  const frag = document.createDocumentFragment();

  if (cType === "gregorian") {
    const len = getGregMonthLen(vy, vm);
    const rawFw = (new Date(vy, vm - 1, 1).getDay() + 1) % 7;
    const offset = (rawFw - fDay + 7) % 7;
    const jStart = toJ(vy, vm, 1);
    const jEnd = toJ(vy, vm, len);

    if (calMode === "year") {
      document.getElementById("jTit").textContent = tr("سال " + vy + " میلادی (Gregorian)", "ساڵی " + vy + "ی زایینی (Gregorian)", "Gregorian Year " + vy);
      document.getElementById("gTit").textContent = fa(jStart.jy) + " - " + fa(jEnd.jy) + tr(" هجری شمسی", " کۆچی هەتاوی", " Solar Hijri");
      renderYearGrid();
    } else {
      document.getElementById("jTit").textContent = GM_EN[vm - 1] + " " + vy;
      const mArr = isKu ? getKM() : getJM();
      const jSub = (jStart.jm === jEnd.jm)
        ? (mArr[jStart.jm - 1] + " " + fa(jStart.jy))
        : (mArr[jStart.jm - 1] + " - " + mArr[jEnd.jm - 1] + " " + fa(jEnd.jy));
      document.getElementById("gTit").textContent = jSub;
    }

    const gSel = toG(sel.jy, sel.jm, sel.jd);
    for (let i = 0; i < offset; i++) frag.appendChild(document.createElement("div"));
    for (let d = 1; d <= len; d++) {
      const w = (rawFw + d - 1) % 7;
      const jDate = toJ(vy, vm, d);
      const evs = getEv(jDate.jy, jDate.jm, jDate.jd);
      const hasHolEv = evs.some(e => e[1] === 1);
      const hasRemEv = evs.some(e => e[1] === 2);
      const hol = isCustomWeekend(w) || hasHolEv;
      const rem = !hol && hasRemEv;
      const hasNote = !!(notes[dayKey(jDate.jy, jDate.jm, jDate.jd)] && notes[dayKey(jDate.jy, jDate.jm, jDate.jd)].length);
      const isBday = (birthCfg && birthCfg.m === jDate.jm && birthCfg.d === jDate.jd);
      const isTod = (vy === gToday.gy && vm === gToday.gm && d === gToday.gd);
      const isSel = (vy === gSel.gy && vm === gSel.gm && d === gSel.gd);

      evs.forEach(e => mList.push({ label: String(d), j: jDate, t: e[0], h: e[1] === 1, r: e[1] === 2 }));
      if (isBday) mList.push({ label: String(d), j: jDate, t: tr("🎂 سالروز تولد شما","🎂 ساڵڕۆژی لەدایکبوونی تۆ","🎂 Your Birthday"), h: false, r: false });

      const el = document.createElement("div");
      el.className = "day" + (hol ? " hol" : (rem ? " rem" : "")) + (isTod ? " tod" : "") + (isSel ? " sel" : "");
      el.setAttribute("data-jkey", `${jDate.jy}-${jDate.jm}-${jDate.jd}`);
      el.innerHTML = `<span class="jn">${isBday ? "🎂" : d}</span>${cfg.showG ? `<span class="gn">${fa(jDate.jd)}</span>` : ""}<div class="dots">${hasHolEv ? '<span class="dot hol-ev"></span>' : ''}${hasRemEv ? '<span class="dot rem-ev"></span>' : ''}${(!hasHolEv && !hasRemEv && evs.length) ? '<span class="dot"></span>' : ''}${hasNote ? '<span class="dot note"></span>' : ""}</div>`;
      el.onclick = () => selectCalendarDay(jDate.jy, jDate.jm, jDate.jd);
      frag.appendChild(el);
    }
  } else {
    // Jalali OR Kurdish Solar Calendar (Kurdish year = Jalali year + 1321; months 1..12 share exact solar equinox alignment)
    const isKurdishCal = (cType === "kurdish");
    const jyActive = isKurdishCal ? (vy - 1321) : vy;
    const len = mLen(jyActive, vm), rawFw = wDay(jyActive, vm, 1);
    const offset = (rawFw - fDay + 7) % 7;
    const g1 = toG(jyActive, vm, 1), g2 = toG(jyActive, vm, len);

    const mNamesDisp = (isKurdishCal || isKu) ? getKM() : getJM();
    if (calMode === "year") {
      const gy1 = toG(jyActive, 1, 1).gy, gy2 = toG(jyActive, 12, 29).gy;
      document.getElementById("jTit").textContent = isKurdishCal
        ? tr("ساڵی " + fa(vy) + "ی کوردی", "ساڵی " + fa(vy) + "ی کوردی (کۆچی هەتاوی)", "Kurdish Year " + vy)
        : tr("سال " + fa(vy) + " هجری شمسی", "ساڵی " + fa(vy) + "ی کۆچی هەتاوی", "Solar Hijri Year " + vy);
      document.getElementById("gTit").innerHTML = isKurdishCal
        ? `${fa(jyActive)} ${tr("شمسی","هەتاوی","Solar")} • ${fa(gy1)} - ${fa(gy2)}`
        : `<span dir="ltr">${toLatDigits(gy1)} - ${toLatDigits(gy2)}</span> ${tr("میلادی","زایینی","Gregorian")}`;
      renderYearGrid();
    } else {
      const calTag = isKurdishCal ? tr(" [کوردی]", " [کوردی]", " [Kurdish]") : tr(" [شمسی]", " [هەتاوی]", " [Jalali]");
      const showCalTag = (isKurdishCal && cfg.lang !== "ku") || (!isKurdishCal && cfg.lang !== "fa");
      document.getElementById("jTit").textContent = mNamesDisp[vm - 1] + " " + fa(vy) + (showCalTag ? calTag : "");
      document.getElementById("gTit").innerHTML = isKurdishCal
        ? (`${getJM()[vm - 1]} ${fa(jyActive)} • ${GM_EN[g1.gm - 1]} (${fa(g1.gm)}) - ${GM_EN[g2.gm - 1]} (${fa(g2.gm)}) ${fa(g2.gy)}`)
        : (`<span dir="ltr">${GM_EN[g1.gm - 1]} (${toLatDigits(g1.gm)}) - ${GM_EN[g2.gm - 1]} (${toLatDigits(g2.gm)}) ${toLatDigits(g2.gy)}</span> • ${getKM()[vm - 1]} ${fa(jyActive + 1321)}`);
    }

    for (let i = 0; i < offset; i++) frag.appendChild(document.createElement("div"));
    for (let d = 1; d <= len; d++) {
      const w = (rawFw + d - 1) % 7;
      const evs = getEv(jyActive, vm, d);
      const hasHolEv = evs.some(e => e[1] === 1);
      const hasRemEv = evs.some(e => e[1] === 2);
      const hol = isCustomWeekend(w) || hasHolEv;
      const rem = !hol && hasRemEv;
      const g = toG(jyActive, vm, d);
      const hasNote = !!(notes[dayKey(jyActive, vm, d)] && notes[dayKey(jyActive, vm, d)].length);
      const isBday = (birthCfg && birthCfg.m === vm && birthCfg.d === d);
      const jDate = { jy: jyActive, jm: vm, jd: d };
      evs.forEach(e => mList.push({ label: fa(d), j: jDate, t: e[0], h: e[1] === 1, r: e[1] === 2 }));
      if (isBday) mList.push({ label: fa(d), j: jDate, t: tr("🎂 سالروز تولد شما","🎂 ساڵڕۆژی لەدایکبوونی تۆ","🎂 Your Birthday"), h: false, r: false });
      const isTod = (jyActive === tod.jy && vm === tod.jm && d === tod.jd);
      const isSel = (jyActive === sel.jy && vm === sel.jm && d === sel.jd);

      const el = document.createElement("div");
      el.className = "day" + (hol ? " hol" : (rem ? " rem" : "")) + (isTod ? " tod" : "") + (isSel ? " sel" : "");
      el.setAttribute("data-jkey", `${jyActive}-${vm}-${d}`);
      el.innerHTML = `<span class="jn">${isBday ? "🎂" : fa(d)}</span>${cfg.showG ? `<span class="gn" dir="ltr">${toLatDigits(g.gd)}</span>` : ""}<div class="dots">${hasHolEv ? '<span class="dot hol-ev"></span>' : ''}${hasRemEv ? '<span class="dot rem-ev"></span>' : ''}${(!hasHolEv && !hasRemEv && evs.length) ? '<span class="dot"></span>' : ''}${hasNote ? '<span class="dot note"></span>' : ""}</div>`;
      el.onclick = () => selectCalendarDay(jyActive, vm, d);
      frag.appendChild(el);
    }
  }
  box.appendChild(frag);

  renderSelectedDayDetails();

  const mBox = document.getElementById("monthEvBox");
  const groupedMList = [];
  const grpMap = new Map();
  mList.forEach(x => {
    const gk = `${x.j.jy}-${x.j.jm}-${x.j.jd}`;
    if (!grpMap.has(gk)) {
      const obj = { label: x.label, j: x.j, titles: [x.t], h: !!x.h, r: !!x.r };
      grpMap.set(gk, obj);
      groupedMList.push(obj);
    } else {
      const obj = grpMap.get(gk);
      if (!isDupEvTitle(obj.titles, x.t)) obj.titles.push(x.t);
      if (x.h) obj.h = true;
      if (x.r) obj.r = true;
    }
  });
  mBox.innerHTML = groupedMList.length
    ? groupedMList.map(x => `<div class="m-ev ${x.h ? 'hol' : (x.r ? 'rem' : '')}" data-action="selectCalendarDay" data-p0="${x.j.jy}" data-t0="n" data-p1="${x.j.jm}" data-t1="n" data-p2="${x.j.jd}" data-t2="n"><span class="badge">${x.label}</span><span style="line-height:1.65">${x.titles.map(t => esc(t)).join(' <span style="opacity:.45">•</span> ')}</span></div>`).join("")
    : `<div style="font-size:12px;opacity:.6;padding-top:4px">${tr("مناسبتی ثبت نشده است","بۆنەیەک تۆمار نەکراوە","No events this month")}</div>`;
}

// Quadruple Converter (Jalali / Kurdish / Gregorian / Hijri)
function initConvInputs(){
  const mode=document.getElementById("convMode").value;
  const dS=document.getElementById("cDay"),mS=document.getElementById("cMon"),yS=document.getElementById("cYear");
  dS.innerHTML="";mS.innerHTML="";yS.innerHTML="";
  for(let d=1;d<=31;d++)dS.innerHTML+=`<option value="${d}">${fa(d)}</option>`;
  if(mode==="j2g"){
    getJMLang().forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${fa(i+1)} - ${m}</option>`);
    for(let y=1340;y<=1435;y++)yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    dS.value=sel.jd;mS.value=sel.jm;yS.value=sel.jy;
  }else if(mode==="k2g"){
    getKM().forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${fa(i+1)} - ${m}</option>`);
    for(let y=2660;y<=2760;y++)yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    dS.value=sel.jd;mS.value=sel.jm;yS.value=sel.jy+1321;
  }else{
    GM_EN.forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${toLatDigits(i+1)} - ${m}</option>`);
    const g=toG(sel.jy,sel.jm,sel.jd);
    for(let y=1960;y<=2060;y++)yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    dS.value=g.gd;mS.value=g.gm;yS.value=g.gy;
  }
}

function switchConvSubTab(mode) {
  const isConv = (mode !== "diff" && mode !== "age");
  const isDiff = (mode === "diff");
  const isAge  = (mode === "age");
  document.getElementById("convTabConvert")?.classList.toggle("act", isConv);
  document.getElementById("convTabDiff")?.classList.toggle("act", isDiff);
  document.getElementById("convTabAge")?.classList.toggle("act", isAge);
  if (document.getElementById("convSubConvert")) document.getElementById("convSubConvert").style.display = isConv ? "flex" : "none";
  if (document.getElementById("convSubDiff")) document.getElementById("convSubDiff").style.display = isDiff ? "flex" : "none";
  if (document.getElementById("convSubAge")) document.getElementById("convSubAge").style.display = isAge ? "flex" : "none";
  if (isDiff) initDiffInputs();
  if (isAge && typeof window.initAgeCalcInputs === "function") window.initAgeCalcInputs();
}

function initDiffInputs() {
  const ids = [["d1Day","d1Mon","d1Year"], ["d2Day","d2Mon","d2Year"]];
  ids.forEach(([dId, mId, yId], idx) => {
    const dS = document.getElementById(dId), mS = document.getElementById(mId), yS = document.getElementById(yId);
    if (!dS || !mS || !yS) return;
    if (!dS.options.length) {
      for (let d = 1; d <= 31; d++) dS.innerHTML += `<option value="${d}">${fa(d)}</option>`;
      for (let y = 1320; y <= 1450; y++) yS.innerHTML += `<option value="${y}">${fa(y)}</option>`;
    }
    const keepM = mS.value;
    mS.innerHTML = "";
    getJMLang().forEach((m, i) => mS.innerHTML += `<option value="${i + 1}">${fa(i + 1)} - ${m}</option>`);
    const base = idx === 0 ? tod : sel;
    dS.value = base.jd;
    mS.value = base.jm;
    yS.value = base.jy;
  });
}

function calcDateDiff() {
  const y1 = Number(document.getElementById("d1Year").value);
  const m1 = Number(document.getElementById("d1Mon").value);
  const d1 = Number(document.getElementById("d1Day").value);

  const y2 = Number(document.getElementById("d2Year").value);
  const m2 = Number(document.getElementById("d2Mon").value);
  const d2 = Number(document.getElementById("d2Day").value);

  if (!isValidJalaliDate(y1, m1, d1) || !isValidJalaliDate(y2, m2, d2)) {
    const resEl = document.getElementById("diffRes");
    if (resEl) resEl.innerHTML = `⚠️ <b>${tr("تاریخ نامعتبر است؛ لطفاً روز و ماه را بررسی کنید.", "ڕێکەوتەکە دروست نییە؛ تکایە ڕۆژ و مانگەکە بپشکنە.", "Invalid date; please check the day and month.")}</b>`;
    return;
  }

  const jdn1 = j2d(y1, m1, d1);
  const jdn2 = j2d(y2, m2, d2);
  const totalDays = Math.abs(jdn2 - jdn1);
  const weeks = Math.floor(totalDays / 7);
  const remAfterWeeks = totalDays % 7;

  const yrs = Math.floor(totalDays / 365);
  const mos = Math.floor((totalDays % 365) / 30);
  const days = (totalDays % 365) % 30;

  const direction = jdn2 >= jdn1
    ? tr("تاریخ دوم جلوتر از تاریخ اول است", "ڕێکەوتی دووەم لەپێشەوەیە", "End date is after start date")
    : tr("تاریخ دوم عقب‌تر از تاریخ اول است", "ڕێکەوتی دووەم لەدواوەیە", "End date is before start date");

  let workDays = 0, offDays = 0, workCapped = false;
  const startJ = Math.min(jdn1, jdn2), endJ = Math.max(jdn1, jdn2);
  if (totalDays <= 3660) {
    const wknds = Array.isArray(cfg.weekends) ? cfg.weekends : [6];
    for (let j = startJ; j < endJ; j++) {
      const jdObj = d2j(j);
      const wd = wDay(jdObj.jy, jdObj.jm, jdObj.jd);
      const evs = (typeof getEv === "function") ? getEv(jdObj.jy, jdObj.jm, jdObj.jd) : [];
      const isOff = wknds.includes(wd) || evs.some(e => e && e[1] === 1);
      if (isOff) offDays++; else workDays++;
    }
  } else {
    workCapped = true;
  }

  const resEl = document.getElementById("diffRes");
  if (resEl) {
    const workLine = !workCapped
      ? `<br>💼 <b>${tr("روزهای کاری واقعی:", "ڕۆژانی کارکردن:", "Working Days:")}</b> <span style="color:var(--grn);font-weight:800">${fa(workDays)} ${tr("روز کاری", "ڕۆژی کار", "workdays")}</span> (${fa(offDays)} ${tr("تعطیل/آخرهفته", "پشوو", "off")})`
      : "";
    resEl.innerHTML = `
      📏 <b>${tr("فاصله کل:", "ماوەی گشتی:", "Total Difference:")}</b> <span style="color:var(--pri);font-weight:800">${fa(totalDays)} ${tr("روز", "ڕۆژ", "days")}</span>${workLine}<br>
      🗓️ <b>${tr("تقسیم‌بندی تقریبی:", "دابەشکردن:", "Breakdown:")}</b> ${fa(yrs)} ${tr("سال", "ساڵ", "yrs")}، ${fa(mos)} ${tr("ماه", "مانگ", "mos")} و ${fa(days)} ${tr("روز", "ڕۆژ", "days")}<br>
      📆 <b>${tr("بر حسب هفته:", "بە هەفتە:", "In Weeks:")}</b> ${fa(weeks)} ${tr("هفته و", "هەفتە و", "weeks &")} ${fa(remAfterWeeks)} ${tr("روز", "ڕۆژ", "days")}<br>
      <span style="font-size:11px;color:var(--sec)">${direction}</span>
    `;
  }
}

function runConvert(){
  const mode=document.getElementById("convMode").value;
  const d=+document.getElementById("cDay").value,m=+document.getElementById("cMon").value,y=+document.getElementById("cYear").value;
  let j,g;
  const valid = mode==="j2g" ? isValidJalaliDate(y,m,d)
    : mode==="k2g" ? isValidJalaliDate(y-1321,m,d)
    : isValidGregorianDate(y,m,d);
  if(!valid){
    document.getElementById("convRes").innerHTML=`⚠️ <b>${tr("تاریخ نامعتبر است؛ لطفاً روز و ماه را بررسی کنید.", "ڕێکەوتەکە دروست نییە؛ تکایە ڕۆژ و مانگەکە بپشکنە.", "Invalid date; please check the day and month.")}</b>`;
    return;
  }
  if(mode==="j2g"){
    j={jy:y,jm:m,jd:d};g=toG(y,m,d);
  }else if(mode==="k2g"){
    const jy=y-1321;j={jy,jm:m,jd:d};g=toG(jy,m,d);
  }else{
    g={gy:y,gm:m,gd:d};j=toJ(y,m,d);
  }
  const ky=j.jy+1321;
  document.getElementById("convRes").innerHTML=`
    ☀️ ${tr("هجری شمسی:","کۆچی هەتاوی:","Solar Hijri (Jalali):")} <b style="color:var(--pri)">${fa(j.jd)} ${getJM()[j.jm-1]} ${fa(j.jy)}</b><br>
    🏔️ ${tr("تقویم کوردی:","ڕۆژژمێری کوردی:","Kurdish Calendar:")} <b style="color:var(--grn)">${fa(j.jd)} ${getKM()[j.jm-1]} ${fa(ky)}</b><br>
    🌍 ${tr("میلادی (حروفی):","زایینی:","Gregorian:")} <b dir="ltr" style="display:inline-block">${toLatDigits(g.gd)} ${GM_EN[g.gm-1]} (${toLatDigits(g.gm)}) ${toLatDigits(g.gy)}</b><br>
    🌍 ${tr("میلادی (عددی):","زایینی (ژمارە):","Gregorian (Numeric):")} <b style="direction:ltr;display:inline-block">${String(g.gd).padStart(2,'0')}/${String(g.gm).padStart(2,'0')}/${toLatDigits(g.gy)}</b>
  `;
  sel={...j};
  syncViewToCalType(cfg.calType||"jalali");
  render();
}

// Backup sanitizers live in js/sanitize.js (loaded before this file).
function exportBackup(){
  const data=JSON.stringify({cfg:stripBackupSecrets(cfg),notes,birthCfg});
  const ta=document.getElementById("backupText");
  ta.value=data;ta.select();
  navigator.clipboard&&navigator.clipboard.writeText(data);
  showAppNotice(tr("کد پشتیبان در کادر پایین قرار گرفت و در حافظه موقت (Clipboard) کپی شد.","کۆدی پاڵپشتی لە خانەی خوارەوە دانرا و لە کلیپ‌بۆرد کۆپی کرا.","Backup code generated and copied to clipboard."));
}
function importBackup(){
  try{
    localStorage.setItem("cal_safety_snapshot_v26", JSON.stringify({cfg,notes,birthCfg,ts:Date.now()}));
    const obj=sanitizeBackup(JSON.parse(document.getElementById("backupText").value.trim()));
    if(!obj) throw new Error("invalid backup");
    if(obj.cfg){
      // Keep this device's API keys; backups no longer carry them.
      if(cfg.waqiToken) obj.cfg.waqiToken=cfg.waqiToken;
      if(cfg.iqairKey) obj.cfg.iqairKey=cfg.iqairKey;
      cfg=obj.cfg;localStorage.setItem("cal_cfg_v4",JSON.stringify(cfg));
    }
    if(obj.notes){notes=obj.notes;localStorage.setItem("cal_notes_v4",JSON.stringify(notes));
  updateOpenNotesBadge();}
    if(obj.birthCfg){birthCfg=obj.birthCfg;localStorage.setItem("cal_birth_v1",JSON.stringify(birthCfg));}
    applyCfg();render();checkBirthdaySurprise();showAppNotice(tr("اطلاعات و یادداشت‌ها با موفقیت بازیابی شدند!","زانیاری و تێبینییەکان بە سەرکەوتوویی گەڕێندرانەوە!","Notes and settings restored successfully!"));
  }catch(e){showAppNotice(tr("کد پشتیبان نامعتبر است.","کۆدی پاڵپشتی نادروستە.","Invalid backup code."));}
}


// Android 17 & iOS 26 Predictive Back Gesture Support for Modals & Fullscreen
window.addEventListener("popstate", () => {
  const toolsMenuEl = document.getElementById("topToolsMenu");
  if (toolsMenuEl && toolsMenuEl.classList.contains("open")) {
    closeTopToolsMenu(true);
    return;
  }
  const openModalEl = document.querySelector(".modal.open");
  if (openModalEl) {
    closeModals(true);
    return;
  }
  const calCardEl = document.getElementById("calCard");
  if (calCardEl && calCardEl.classList.contains("fullscreen")) {
    toggleCalFullscreen(false);
  }
});

function pushModalState() {
  try { history.pushState({ modal: true }, ""); } catch (e) {}
}

function closeModals(fromPopState = false){
  if (document.getElementById('smartSelectPicker')?.classList.contains('open')) { if (typeof closeSmartSelectPicker==='function') closeSmartSelectPicker(); return; }
  const hadOpen = !!document.querySelector(".modal.open");
  document.querySelectorAll(".modal").forEach(m=>m.classList.remove("open"));
  if (hadOpen && !fromPopState && history.state && history.state.modal) {
    try { history.back(); } catch (e) {}
  }
}
window.openStyleStudioModal = () => openStyleFn();
const openStyleFn = () => {
  try { renderStyleCards(); } catch (e) {}
  try { if (typeof syncQuickDayNightUI === "function") syncQuickDayNightUI(); } catch (e) {}
  try { if (typeof updateSystemSyncLabels === "function") updateSystemSyncLabels(); } catch (e) {}
  try { if (typeof applyAtmosphereSync === "function") applyAtmosphereSync(); } catch (e) {}
  pushModalState();
  const sm = document.getElementById("styleModal");
  if (sm) sm.classList.add("open");
};
document.querySelectorAll("#topStyleBtn").forEach(btn => { if (btn) btn.onclick = openStyleFn; });
document.getElementById("openConv").onclick=()=>{if(typeof closeTopToolsMenu==="function")closeTopToolsMenu(true);initConvInputs();pushModalState();document.getElementById("convModal").classList.add("open")};
document.getElementById("openSet").onclick=()=>{pushModalState();document.getElementById("setModal").classList.add("open")};
function animateCalSurface(kind) {
  const target = document.getElementById(calMode === "year" ? "yearWrap" : "monthWrap");
  const tit = document.getElementById("calHeaderTap");
  [target, tit].forEach(el => {
    if (!el) return;
    el.classList.remove("cal-anim-next", "cal-anim-prev", "cal-anim-zoom");
    void el.offsetWidth;
    el.classList.add(kind);
  });
}
document.getElementById("prev").onclick=()=>{if(calMode==="year"){vy--;}else{vm--;if(vm<1){vm=12;vy--}}render();animateCalSurface("cal-anim-prev");};
document.getElementById("next").onclick=()=>{if(calMode==="year"){vy++;}else{vm++;if(vm>12){vm=1;vy++}}render();animateCalSurface("cal-anim-next");};
const jumpToToday=()=>{
  const gNow = new Date();
  const jNow = toJ(gNow.getFullYear(), gNow.getMonth() + 1, gNow.getDate());
  sel = { ...jNow };
  const ct = cfg.calType || "jalali";
  if (ct === "gregorian") {
    vy = gNow.getFullYear();
    vm = gNow.getMonth() + 1;
  } else if (ct === "kurdish") {
    vy = jNow.jy + 1321;
    vm = jNow.jm;
  } else {
    vy = jNow.jy;
    vm = jNow.jm;
  }
  if (calMode === "year") setCalMode("month");
  else render();
};
document.getElementById("todBtn").onclick=jumpToToday;
document.getElementById("goTodayBtn").onclick=jumpToToday;

// Touch Swipe & Horizontal Scroll Navigation for Calendar
(function(){
  const area=document.getElementById("calScrollArea");
  let startX=0,startY=0,wheelLock=0;
  area.addEventListener("touchstart",e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY;},{passive:true});
  area.addEventListener("touchend",e=>{
    const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.3){
      if(dx>0) document.getElementById("next").click();
      else document.getElementById("prev").click();
    }
  },{passive:true});
  area.addEventListener("wheel",e=>{
    if(Math.abs(e.deltaX)>25 && Date.now()-wheelLock>350){
      wheelLock=Date.now();
      if(e.deltaX>0) document.getElementById("prev").click();
      else document.getElementById("next").click();
    }
  },{passive:true});
})();
matchMedia("(prefers-color-scheme:dark)").addEventListener("change",function(){if(typeof applyCfg==="function")applyCfg()});

// Horoscope/postcard code lives in js/horoscope.js (loaded before this file).
