// Extracted from app.js (modularization)
// =========================================================================
// TRILINGUAL SMART HOROSCOPE & FORTUNE ENGINE (FA / KU / EN - Zero Gibberish)
// =========================================================================
const SMART_FAL_BANK = {
  fa: {
    general: [
      "امروز زمان مناسبی برای تمرکز روی یک هدف مشخص و کنار گذاشتن دغدغه‌های پراکنده است.",
      "خبر یا پیام مثبتی که مدتی منتظرش بودید می‌تواند حال‌وهوای روزتان را عوض کند.",
      "به حس درونی خود اعتماد کنید؛ نخستین برداشتی که امروز دارید به حقیقت نزدیک‌تر است.",
      "یک تغییر کوچک در روتین روزانه، انرژی و انگیزه شما را چند برابر خواهد کرد.",
      "صبوری در برابر جزئیات باعث می‌شود نتیجه‌ای بسیار بهتر از انتظار بگیرید.",
      "امروز فرصت خوبی برای بستن پرونده کارهای نیمه‌تمام و ایجاد حس سبکی است.",
      "گفت‌وگویی کوتاه با فردی باتجربه می‌تواند دیدگاه تازه‌ای به شما بدهد.",
      "به جای عجله در پاسخ دادن، چند لحظه مکث کنید تا بهترین انتخاب را انجام دهید.",
      "انرژی امروز برای یادگیری یک مهارت تازه یا مطالعه عمیق بسیار مساعد است.",
      "آرامش ذهنی شما امروز مهم‌ترین سرمایه است؛ از بحث‌های بی‌ثمر فاصله بگیرید.",
      "قدمی که امروز با اطمینان برمی‌دارید، پایه‌گذار موفقیت هفته‌های آینده خواهد بود.",
      "امروز نظم دادن به محیط کار یا زندگی، شفافیت فکری فوق‌العاده‌ای برایتان می‌آورد.",
      "ستاره‌ها امروز از جسارت منطقی شما حمایت می‌کنند؛ کاری را که عقب انداخته‌اید شروع کنید.",
      "اتفاقی به‌ظاهر ساده در نیمه دوم روز می‌تواند مسیر برنامه‌هایتان را به شکل خوشایندی تغییر دهد.",
      "امروز بهتر است انرژی خود را صرف کارهایی کنید که نتیجه ملموس و ماندگار دارند.",
      "خلاقیت ذهنی شما در اوج است؛ ایده‌هایی که امروز به ذهنتان می‌رسد را حتماً یادداشت کنید.",
      "مرزبندی محترمانه در زمان و انرژی، باعث می‌شود روز پربازده‌تر و آرام‌تری داشته باشید.",
      "نگاه واقع‌بینانه و در عین حال امیدوارانه شما، گره‌ای قدیمی را امروز به‌سادگی باز می‌کند.",
      "یک پیاده‌روی کوتاه یا تغییر فضا در طول روز، ذهن شما را برای تصمیم مهمی شفاف می‌سازد.",
      "امروز نشانه روشنی می‌بینید که تایید می‌کند در مسیر درستی حرکت می‌کنید.",
      "پرهیز از کمال‌گرایی افراطی امروز به شما اجازه می‌دهد چند کار مهم را با سرعت تمام کنید.",
      "انعطاف‌پذیری در برابر یک تغییر برنامه غیرمنتظره، منفعت بیشتری از اصرار بر طرح قبلی دارد.",
      "امروز اعتمادبه‌نفس آرام شما بدون نیاز به توضیح اضافه، تاثیر عمیقی بر اطرافیان می‌گذارد.",
      "شروع امروز با یک تصمیم کوچک اما قاطع، ریتم کل هفته شما را متحول خواهد کرد."
    ],
    work: [
      "در مسائل کاری، اولویت‌بندی دقیق کارها باعث می‌شود بدون فشار به همه برنامه‌ها برسید.",
      "پیش از امضا یا پذیرش تعهد مالی جدید، جزئیات را با حوصله مرور کنید.",
      "ایده‌ای که در ذهن دارید ارزش مطرح کردن دارد؛ با اعتمادبه‌نفس آن را ارائه دهید.",
      "همکاری تیمی امروز نتیجه بهتری از کار فردی برایتان به همراه دارد.",
      "مدیریت هوشمندانه هزینه‌های کوچک امروز، خیال شما را در پایان ماه آسوده‌تر می‌کند.",
      "یک فرصت شغلی یا پیشنهاد همکاری تازه ممکن است از مسیر غیرمنتظره‌ای مطرح شود.",
      "تمرکز بر کیفیت به جای سرعت، اعتبار حرفه‌ای شما را امروز بالاتر می‌برد.",
      "بهتر است تصمیم‌های مالی بزرگ را پس از مشورت و بررسی کامل نهایی کنید.",
      "پیگیری محترمانه یک موضوع معوقه امروز می‌تواند نتیجه مطلوبی رقم بزند.",
      "نظم در زمان‌بندی جلسات و کارهای روزانه، بهره‌وری شما را به شکل محسوسی افزایش می‌دهد.",
      "امروز برای بازبینی بودجه ماهانه و حذف هزینه‌های غیرضروری بسیار زمان مناسبی است.",
      "توانایی حل مسئله شما در محیط کار امروز مورد توجه همکاران یا مدیران قرار می‌گیرد.",
      "از خریدهای هیجانی فاصله بگیرید؛ یک صبر ۲۴ ساعته تصمیم مالی بهتری به شما می‌دهد.",
      "تقسیم یک پروژه بزرگ به مراحل کوتاه، امروز سرعت پیشرفت شما را دوچندان می‌کند.",
      "گفت‌وگو درباره شرایط مالی یا کاری امروز با لحنی شفاف و مستند، نتیجه مثبتی دارد.",
      "تلاش‌های بی‌صدای هفته‌های اخیر شما کم‌کم ثمره عملی و قابل مشاهده‌ای نشان می‌دهد.",
      "امروز روی یک مهارت تخصصی یا ابزار کاری جدید وقت بگذارید؛ بازدهی بلندمدت عالی دارد.",
      "گشایش مالی یا تسویه یک طلب قدیمی در روزهای پیشِ رو محتمل است؛ پیگیری را فراموش نکنید."
    ],
    emotion: [
      "یک گفت‌وگوی صمیمی و بدون قضاوت، پیوند شما با عزیزانتان را عمیق‌تر می‌کند.",
      "ابراز قدردانی کوچک از اطرافیان، فضای عاطفی گرمی در طول روز می‌سازد.",
      "امروز برای خودتان هم وقت بگذارید؛ آرامش درونی شما به روابطتان نیز منتقل می‌شود.",
      "شنونده خوب بودن امروز بیش از هر حرفی به حل یک سوءتفاهم کمک می‌کند.",
      "دیدار یا تماس با یک دوست قدیمی می‌تواند لبخند و انرژی مثبتی به روزتان ببخشد.",
      "صداقت ملایم در بیان احساسات، حس اعتماد و نزدیکی بیشتری ایجاد می‌کند.",
      "از حساسیت بیش از حد روی جزئیات بگذرید و روی نکات مثبت رابطه‌تان تمرکز کنید.",
      "امروز زمان خوبی برای ساختن یک خاطره ساده و دلنشین در کنار خانواده یا شریک عاطفی است.",
      "لبخند و لحن آرام شما امروز اثرگذارترین زبان برای همراه کردن دیگران است.",
      "اگر دلتنگی یا نگرانی دارید، در میان گذاشتن آن با فردی مورد اعتماد سبکتان می‌کند.",
      "یک پیام کوتاه و بی‌بهانه برای کسی که دوستش دارید، امروز تاثیر شگفت‌انگیزی خواهد داشت.",
      "همدلی با حال‌وهوای اطرافیان، صمیمیتی ماندگار و حس امنیت عاطفی ایجاد می‌کند.",
      "امروز از پیش‌داوری سریع پرهیز کنید؛ پرسیدن یک سوال ساده سوءبرداشت را از بین می‌برد.",
      "فضای خانه و خانواده امروز با یک حرکت مهربانانه از سوی شما بسیار دلگرم‌تر می‌شود.",
      "بخشیدن یک دلخوری کوچک گذشته، باری سنگین از دوش قلب شما برمی‌دارد.",
      "تعادل میان استقلال فردی و همراهی عاطفی، کلید رضایت امروز شما در روابط است."
    ],
    colors: ["آبی فیروزه‌ای", "سبز زمردی", "سرمه‌ای آرام", "طلایی ملایم", "بنفش یاسی", "مرجانی روشن", "سفید صدفی", "خاکستری نقره‌ای", "فیروزه‌ای روشن", "کهربایی گرم", "زیتونی ملایم", "آبی آسمانی"]
  },
  ku: {
    general: [
      "ئەمڕۆ کاتێکی گونجاوە بۆ تەرکیزکردن لەسەر یەک ئامانجی دیاریکراو.",
      "هەواڵێکی دڵخۆشکەر دەتوانێت وزە و دۆخی دەروونیت باشتر بکات.",
      "متمانە بە هەستی ناوەوەت بکە؛ یەکەم تێڕوانینت ئەمڕۆ لە ڕاستییەوە نزیکترە.",
      "گۆڕانکارییەکی بچووک لە بەرنامەی ڕۆژانەتدا وزەیەکی زۆرت پێدەبەخشێت.",
      "ئارامگرتن لە وردەکارییەکاندا ئەنجامێکی زۆر باشترت بۆ دەهێنێت.",
      "ئەمڕۆ دەرفەتێکی باشە بۆ تەواوکردنی ئەو کارانەی نیوەچڵ ماونەتەوە.",
      "گفتوگۆیەکی کورت لەگەڵ کەسێکی بەئەزموون ڕوانگەیەکی نوێت پێدەدات.",
      "پێش بڕیاردانی خێرا کەمێک بوەستە تا باشترین هەڵبژاردن بکەیت.",
      "وزەی ئەمڕۆ بۆ فێربوونی کارامەییەکی نوێ یان خوێندنەوەی قووڵ زۆر گونجاوە.",
      "ئارامی مێشکت ئەمڕۆ گەورەترین سەرمایەتە؛ لە دەمەقاڵێی بێسوود دووربکەوە.",
      "ڕێکخستنی شوێنی کار یان ماڵەکەت ئەمڕۆ ڕوونی بیرکردنەوەت زیاتر دەکات.",
      "هەنگاوێکی بوێرانە و ژیرانە ئەمڕۆ بنەمای سەرکەوتنی هەفتەکانی داهاتوو دەبێت.",
      "بیرۆکە داهێنەرانەکانی ئەمڕۆت بنووسەرەوە؛ بەها و سوودی گەورەیان دەبێت.",
      "نەرمی نواندن بەرامبەر گۆڕانکارییەکی چاوەڕواننەکراو سوودی زیاترت پێدەگەیەنێت."
    ],
    work: [
      "لە کاروباردا، ڕیزبەندکردنی ئەرکەکان یارمەتیت دەدات بێ ماندووبوون سەرکەوتوو بیت.",
      "پێش هەر بڕیارێکی دارایی نوێ، هەموو وردەکارییەکان بە وردی بخوێنەوە.",
      "بیرۆکەکەت شایانی باسکردنە؛ بە متمانەوە پێشکەشی بکە.",
      "هاوکاری بەکۆمەڵ ئەمڕۆ ئەنجامێکی باشتر لە کاری تاکەکەسی دەدات.",
      "بەڕێوەبردنی ژیرانەی خەرجییە بچووکەکان ئاسوودەیی زیاترت پێدەبەخشێت.",
      "گرنگیدان بە کوالێتی زیاتر لە خێرایی، متمانەی پیشەییت بەرز دەکاتەوە.",
      "بەدواداچوونی هێمنانە بۆ کارێکی دواکەوتوو ئەمڕۆ ئەنجامی باشی دەبێت.",
      "لە کڕینی بەپەلە دووربکەوە؛ پشوو و بیرکردنەوە بڕیاری دارایی باشترت پێدەدات.",
      "دابەشکردنی پرۆژە گەورەکان بۆ هەنگاوی بچووک خێرایی کارکردنت دوو هێندە دەکات.",
      "هەوڵە بێدەنگەکانی هەفتەکانی ڕابردووت خەریکە بەرهەمی دیار دەدەن."
    ],
    emotion: [
      "گفتوگۆیەکی دڵسۆزانە و بێ حوکمدان پەیوەندیت لەگەڵ ئازیزانت پتەوتر دەکات.",
      "دەربڕینی سوپاسگوزارییەکی بچووک کەشێکی گەرم و خۆش دەخوڵقێنێت.",
      "ئەمڕۆ کاتێک بۆ خۆت تەرخان بکە؛ ئارامی خۆت بۆ دەوروبەریشت دەگوازرێتەوە.",
      "گوێگرتنی باش ئەمڕۆ لە هەر قسەیەک زیاتر کێشەکان چارەسەر دەکات.",
      "پەیوەندیکردن بە هاوڕێیەکی کۆنەوە زەردەخەنە و وزەی ئەرێنیت پێدەبەخشێت.",
      "ڕاستگۆیی نەرم لە دەربڕینی هەستەکاندا متمانە و نزیکی زیاتر دروست دەکات.",
      "نامەیەکی کورت و میهرەبانانە بۆ کەسێکی ئازیز کاریگەرییەکی گەورەی دەبێت.",
      "لێبوردن لە دڵگرانییەکی بچووکی ڕابردوو دڵت زۆر سووکتر دەکات.",
      "ئەمڕۆ کاتێکی خۆشە بۆ دروستکردنی یادگارییەکی سادە لەگەڵ خێزاندا.",
      "زەردەخەنە و دەنگی هێمنت ئەمڕۆ باشترین زمانی پەیوەندییە."
    ],
    colors: ["شینی فیروزەیی", "سەوزی زمردی", "شینی تۆخ", "زێڕینی کاڵ", "مۆری ڕووناک", "سپی مرواری", "خۆڵەمێشی زیوی", "شینی ئاسمانی", "زەیتوونی کاڵ"]
  },
  en: {
    general: [
      "Today rewards focusing on one clear priority rather than scattering your energy.",
      "A welcome message or small piece of good news can brighten the rhythm of your day.",
      "Trust your first instinct today—your quiet intuition is unusually accurate.",
      "A slight shift in your daily routine will refresh your mood and creativity.",
      "Patience with the small details will deliver a stronger outcome than rushing.",
      "It is an ideal day to wrap up an unfinished task and enjoy a lighter mind.",
      "A brief exchange with someone experienced may spark a valuable new perspective.",
      "Taking a short pause before reacting will guide you toward the wisest choice.",
      "Today's clarity is ideal for learning a new skill or diving into deep reading.",
      "Protecting your mental peace is your best investment today—skip draining debates.",
      "Tidying your workspace or schedule today will unlock surprising mental clarity.",
      "A calm, decisive step taken today sets a positive tone for the weeks ahead.",
      "Your creative instincts are sharp—capture any fresh ideas before they slip away.",
      "Adapting smoothly to an unexpected schedule shift brings better rewards than forcing Plan A."
    ],
    work: [
      "Organizing your tasks by impact will help you finish smoothly without stress.",
      "Review the fine details calmly before committing to any new financial step.",
      "An idea you have been holding back is ready to be shared with confidence.",
      "Thoughtful collaboration brings noticeably better results than working solo today.",
      "Keeping an eye on small expenses today builds comfortable peace of mind.",
      "Choosing quality over speed will strengthen your professional reputation.",
      "A polite follow-up on a pending matter today can unlock a favorable outcome.",
      "Avoid impulse spending—waiting 24 hours gives you sharper financial judgment.",
      "Breaking a big goal into small, concrete steps doubles your momentum today.",
      "Steady effort from recent weeks is beginning to show tangible results."
    ],
    emotion: [
      "An open, unhurried conversation deepens trust with someone you care about.",
      "A small gesture of appreciation creates genuine warmth in your relationships today.",
      "Save a quiet moment for yourself—your inner calm naturally uplifts those around you.",
      "Listening attentively will resolve a subtle misunderstanding better than any debate.",
      "Reaching out to an old friend can bring an unexpected smile and fresh energy.",
      "Gentle honesty about how you feel invites closeness and mutual understanding.",
      "A brief, thoughtful message to someone you appreciate will mean more than you expect.",
      "Letting go of a minor past friction brings instant emotional relief today.",
      "Make room for a simple, unhurried moment with family or a close companion.",
      "Warmth and a calm tone are your most persuasive strengths today."
    ],
    colors: ["Ocean Blue", "Emerald Green", "Midnight Navy", "Soft Gold", "Lavender", "Warm Coral", "Pearl White", "Silver Mist", "Sky Blue", "Warm Amber"]
  }
};

function getAiFalCacheKey() {
  const lang = cfg.lang || "fa";
  const { y, m, d } = hasValidBirthCfg() ? birthCfg : { y: tod.jy, m: tod.jm, d: tod.jd };
  return `smartcal_ai_fal_v2_${lang}_${tod.jy}-${tod.jm}-${tod.jd}_${y}-${m}-${d}`;
}

function updateAiFalBtnLabel(loading = false) {
  const btn = document.getElementById("aiFalBtn");
  if (!btn) return;
  if (loading) {
    btn.disabled = true;
    btn.style.opacity = "0.7";
    btn.textContent = tr("⏳ در حال نگارش...", "⏳ چاوەڕوان بە...", "⏳ Generating...");
  } else {
    btn.disabled = false;
    btn.style.opacity = "1";
    btn.textContent = tr("✨ طالع جدید", "✨ بەختی نوێ", "✨ New Reading");
  }
}

function buildSmartTrilingualFal(nonce = 0) {
  const lang = (cfg.lang === "ku" || cfg.lang === "en") ? cfg.lang : "fa";
  const bank = SMART_FAL_BANK[lang] || SMART_FAL_BANK.fa;
  const { y, m, d } = hasValidBirthCfg() ? birthCfg : { y: tod.jy, m: tod.jm, d: tod.jd };
  const signIdx = ((m - 1) % 12 + 12) % 12;
  const rEnt = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? crypto.getRandomValues(new Uint32Array(1))[0]
    : Math.floor(Math.random() * 1000000);
  const baseSeed = Math.abs((tod.jy * 373 + tod.jm * 31 + tod.jd) + (y * 17 + m * 11 + d * 5) + nonce * 29 + (rEnt % 997));

  const pickIdx = (bucket, len, s) =>
    (typeof pickNonRepeatingIndex === "function")
      ? pickNonRepeatingIndex(bucket, len, s)
      : (Math.abs(s) % Math.max(1, len));

  let gen = bank.general[pickIdx("sg_" + lang, bank.general.length, baseSeed)];
  let wrk = bank.work[pickIdx("sw_" + lang, bank.work.length, baseSeed * 3 + signIdx + nonce)];
  let emo = bank.emotion[pickIdx("se_" + lang, bank.emotion.length, baseSeed * 5 + d + nonce * 2)];

  // Guarantee zero back-to-back repetition on ANY of the 3 fields
  if (customAiFalData && customAiFalData.lang === lang) {
    if (gen === customAiFalData.general && bank.general.length > 1) {
      gen = bank.general[(bank.general.indexOf(gen) + 1 + (rEnt % (bank.general.length - 1))) % bank.general.length];
    }
    if (wrk === customAiFalData.work && bank.work.length > 1) {
      wrk = bank.work[(bank.work.indexOf(wrk) + 1 + (rEnt % (bank.work.length - 1))) % bank.work.length];
    }
    if (emo === customAiFalData.emotion && bank.emotion.length > 1) {
      emo = bank.emotion[(bank.emotion.indexOf(emo) + 1 + (rEnt % (bank.emotion.length - 1))) % bank.emotion.length];
    }
  }

  const col = bank.colors[pickIdx("sc_" + lang, bank.colors.length, baseSeed * 7 + m + nonce)];
  const num = pickIdx("sn", 9, baseSeed + d + m + nonce) + 1;

  return {
    lang,
    general: gen,
    work: wrk,
    emotion: emo,
    lucky_num: num,
    lucky_color: col
  };
}



const REMOTE_FAL_CACHE_KEY = "smartcal_remote_fal_v72";
const REMOTE_FAL_TS_KEY = "smartcal_remote_fal_ts_v72";
let _remoteFalCache = (() => {
  try { return JSON.parse(localStorage.getItem(REMOTE_FAL_CACHE_KEY) || "null"); } catch (e) { return null; }
})();
let _remoteFalFetching = false;

async function syncRemoteDailyFal(force = false) {
  if (_remoteFalFetching) return _remoteFalCache;
  const lastTs = Number(localStorage.getItem(REMOTE_FAL_TS_KEY) || 0);
  if (!force && _remoteFalCache && (Date.now() - lastTs < 6 * 3600000)) {
    return _remoteFalCache;
  }
  _remoteFalFetching = true;
  const isAnd = (typeof isAndroidAppEnv === "function" && isAndroidAppEnv());
  const urls = isAnd
    ? [
        "https://cdn.jsdelivr.net/gh/Siavicii/SmartCalender-Android@main/daily_fal.json",
        "https://raw.githubusercontent.com/Siavicii/SmartCalender-Android/main/daily_fal.json",
        "./daily_fal.json"
      ]
    : [
        "./daily_fal.json",
        "https://cdn.jsdelivr.net/gh/Siavicii/SmartCalender-Android@main/daily_fal.json",
        "https://raw.githubusercontent.com/Siavicii/SmartCalender-Android/main/daily_fal.json"
      ];
  try {
    for (const u of urls) {
      try {
        const resp = await fetch(u + (u.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
        if (!resp || !resp.ok) continue;
        const data = await resp.json();
        if (data && data.langs && Object.keys(data.langs).length > 0) {
          _remoteFalCache = data;
          localStorage.setItem(REMOTE_FAL_CACHE_KEY, JSON.stringify(data));
          localStorage.setItem(REMOTE_FAL_TS_KEY, String(Date.now()));
          return data;
        }
      } catch (e) {}
    }
  } finally {
    _remoteFalFetching = false;
  }
  return _remoteFalCache;
}

// Background prefetch of Gemini daily_fal.json 4s after app boot (zero UI block)
setTimeout(() => { try { syncRemoteDailyFal(false); } catch (e) {} }, 4000);

const _usedGeminiFalKeys = new Set();
function pickGeminiDailyFal(nonce = 0) {
  const lang = (cfg.lang === "ku" || cfg.lang === "en") ? cfg.lang : "fa";
  const { m } = hasValidBirthCfg() ? birthCfg : { m: tod.jm };
  const signIdx = String(((m - 1) % 12 + 12) % 12);
  const arr = _remoteFalCache?.langs?.[lang]?.[signIdx];
  if (!Array.isArray(arr) || !arr.length) return null;
  // Pick only an UNSEEN Gemini item in this session so clicking "New Reading" never repeats the same 3 items
  const unseenIdxs = [];
  for (let i = 0; i < arr.length; i++) {
    if (!_usedGeminiFalKeys.has(lang + "_" + signIdx + "_" + i)) unseenIdxs.push(i);
  }
  if (!unseenIdxs.length) return null;
  const idx = unseenIdxs[Math.abs(nonce) % unseenIdxs.length];
  _usedGeminiFalKeys.add(lang + "_" + signIdx + "_" + idx);
  const pick = arr[idx];
  if (!pick || !pick.general || !pick.work || !pick.emotion) return null;
  return {
    lang,
    general: pick.general,
    work: pick.work,
    emotion: pick.emotion,
    lucky_num: Number(pick.lucky_num) || 7,
    lucky_color: pick.lucky_color || ""
  };
}

async function fetchAiDailyFal(forceNew = false, animate = true) {
  if (aiFalLoading) return;
  aiFalLoading = true;
  try {
    try { localStorage.removeItem(getAiFalCacheKey()); } catch (e) {}
    if (typeof rollFreshFalEntropy === "function") {
      rollFreshFalEntropy();
    }
    const nonce = Math.floor(Math.random() * 90000) + 1;

    // 1) Use an unseen Gemini-generated daily_fal.json entry if available
    let result = pickGeminiDailyFal(nonce);
    // 2) Otherwise use the expanded trilingual non-repeating pool (guaranteed fresh on every tap)
    if (!result) {
      result = buildSmartTrilingualFal(nonce);
    }
    if (customAiFalData && (customAiFalData.general === result.general || customAiFalData.work === result.work || customAiFalData.emotion === result.emotion)) {
      result = buildSmartTrilingualFal(nonce + 41);
    }

    customAiFalData = result;
    if (typeof triggerHaptic === "function") triggerHaptic("medium");
    renderFal(true, animate);

    // Silently refresh daily_fal.json in background if cache is older than 6h
    syncRemoteDailyFal(false).catch(() => {});
  } catch (e) {
    renderFal(true, animate);
  } finally {
    aiFalLoading = false;
    updateAiFalBtnLabel(false);
  }
}

