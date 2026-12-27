// SmartCal horoscope, birthday surprise and AI postcard.
// Extracted from app.js (Phase 3 modularization). Loaded before app.js.

// ====== HOROSCOPE, BIRTHDAY SURPRISE & AI POSTCARD GENERATOR ======
const ZODIAC_MONTHS=[
  {m:"فروردین",sign:"حمل (قوچ)",en:"Aries golden ram nebula, spring cherry blossoms",sym:"♈",elem:"آتش 🔥",stone:"الماس و عقیق",pal:["#991B1B","#DC2626","#F59E0B"],wish:"سال جدید عمرت سرشار از شجاعت، آغازهای درخشان و پیروزی‌های بزرگ باد!"},
  {m:"اردیبهشت",sign:"ثور (گاو)",en:"Taurus emerald garden, lush paradise flowers and golden light",sym:"♉",elem:"خاک 🌱",stone:"زمرد و فیروزه",pal:["#065F46","#059669","#34D399"],wish:"بهار زندگی‌ات همیشه سبز، آرام، پربرکت و سرشار از عشق و زیبایی باد!"},
  {m:"خرداد",sign:"جوزا (دوپیکر)",en:"Gemini glowing twin stars, sky lanterns and turquoise clouds",sym:"♊",elem:"هوا 💨",stone:"مروارید و عقیق",pal:["#1E40AF","#3B82F6","#38BDF8"],wish:"ذهن خلاق و روح پرنشاطت در این سال جدید به زیباترین رویاهایت پرواز کند!"},
  {m:"تیر",sign:"سرطان (خرچنگ)",en:"Cancer luminous pearl moon over calm bioluminescent ocean waves",sym:"♋",elem:"آب 💧",stone:"یاقوت و مروارید",pal:["#0F766E","#0D9488","#2DD4BF"],wish:"قلبت همیشه گرم، خانه‌ات پر از مهر و لحظه‌هایت سرشار از آرامش باد!"},
  {m:"مرداد",sign:"اسد (شیر)",en:"Leo majestic golden lion crown, radiant solar flares and warm amber",sym:"♌",elem:"آتش 🔥",stone:"یاقوت زرد و کهربا",pal:["#B45309","#D97706","#FBBF24"],wish:"همچون خورشید بدرخشی و سال جدیدت پر از افتخار، شکوه و شادمانی باشد!"},
  {m:"شهریور",sign:"سنبله (خوشه)",en:"Virgo golden wheat fields under sapphire twilight stars",sym:"♍",elem:"خاک 🌱",stone:"یاقوت کبود و یشم",pal:["#3730A3","#4F46E5","#818CF8"],wish:"تمام برنامه‌ها و آرزوهای دقیق و زیبایت در این سال به شیرینی به ثمر بنشیند!"},
  {m:"مهر",sign:"میزان (ترازو)",en:"Libra golden scales balanced in autumn violet and rose sunset",sym:"♎",elem:"هوا 💨",stone:"اوپال و لاجورد",pal:["#6D28D9","#7C3AED","#C084FC"],wish:"زندگی‌ات همیشه سرشار از تعادل، مهر، هنر و لبخندهای ماندگار باد!"},
  {m:"آبان",sign:"عقرب (کژدم)",en:"Scorpio mystical crimson ruby nebula and glowing stardust",sym:"♏",elem:"آب 💧",stone:"توپاز و عقیق سرخ",pal:["#881337","#BE123C","#FB7185"],wish:"اراده پولادین و نگاه عمیقت در سال جدید برایت شگفت‌انگیزترین موفقیت‌ها را بسازد!"},
  {m:"آذر",sign:"قوس (کماندار)",en:"Sagittarius celestial golden arrow shooting across blue galaxy",sym:"♐",elem:"آتش 🔥",stone:"فیروزه و یاقوت",pal:["#1D4ED8","#2563EB","#60A5FA"],wish:"تیر آرزوهایت به هدف بنشیند و سال جدیدت پر از سفرهای خوش و ماجراجویی‌های شیرین باشد!"},
  {m:"دی",sign:"جدی (بز)",en:"Capricorn majestic crystal mountain peak under northern lights",sym:"♑",elem:"خاک 🌱",stone:"گارنت و عقیق سیاه",pal:["#1E293B","#334155","#38BDF8"],wish:"قله‌های موفقیت یکی پس از دیگری زیر قدم‌های استوارت فتح شود؛ تولدت مبارک!"},
  {m:"بهمن",sign:"دلو (آبریز)",en:"Aquarius glowing water bearer pouring liquid starlight in cyan sky",sym:"♒",elem:"هوا 💨",stone:"آمیتیست و فیروزه",pal:["#0369A1","#0284C7","#22D3EE"],wish:"ایده‌های نو و قلب مهربانت در این سال جدید دنیایی از اتفاقات خوب برایت بسازد!"},
  {m:"اسفند",sign:"حوت (ماهی)",en:"Pisces two luminous koi fish swimming in dreamy indigo cosmos",sym:"♓",elem:"آب 💧",stone:"آکوامارین و یشم",pal:["#4338CA","#6366F1","#A5B4FC"],wish:"دریای زندگی‌ات همیشه آرام، رویاهایت شیرین و بهار پیش رویت پر از شکوفه باشد!"}
];
const CHINESE_ANIMALS=[
  {n:"موش",ico:"🐭"},{n:"گاو",ico:"🐮"},{n:"ببر",ico:"🐯"},{n:"خرگوش",ico:"🐰"},
  {n:"اژدها",ico:"🐲"},{n:"مار",ico:"🐍"},{n:"اسب",ico:"🐴"},{n:"بز",ico:"🐐"},
  {n:"میمون",ico:"🐵"},{n:"خروس",ico:"🐔"},{n:"سگ",ico:"🐶"},{n:"خوک",ico:"🐷"}
];
const FAL_GENERAL=[
  "امروز ستاره‌ها در موقعیتی قرار دارند که گشایش تازه‌ای در کارهای عقب‌افتاده شما ایجاد می‌شود. با آرامش و تمرکز قدم بردارید.",
  "انرژی امروز به شما کمک می‌کند تصمیم مهمی را که مدت‌ها به تعویق انداخته بودید با اطمینان نهایی کنید.",
  "خبری خوش یا پیامی غیرمنتظره از فردی نزدیک، حال و هوای امروز شما را دگرگون و پرانرژی خواهد کرد.",
  "امروز زمان مناسبی برای برنامه‌ریزی بلندمدت و فاصله گرفتن از حاشیه‌هاست؛ شهود درونی شما مسیر درست را نشان می‌دهد.",
  "یک فرصت تازه در مسیر شما قرار می‌گیرد؛ با هوشیاری و مشورت درست می‌توانید بهترین بهره را از آن ببرید.",
  "صبر و حوصله‌ای که در روزهای گذشته به خرج دادید امروز به ثمر می‌نشیند و گره‌ای از کارتان باز می‌شود.",
  "امروز روز درخشش ایده‌های خلاقانه شماست؛ هر قدم کوچکی که بردارید بازتاب مثبتی در آینده نزدیک خواهد داشت.",
  "تغییری مثبت در روابط و محیط اطراف شما در حال شکل‌گیری است؛ با روی گشاده از اتفاقات جدید استقبال کنید."
];
const FAL_WORK_MONEY=[
  "در مسائل مالی و کاری، یک پیشنهاد یا ایده تازه می‌تواند درآمد یا بهره‌وری شما را افزایش دهد؛ جزئیات را با دقت بررسی کنید.",
  "امروز از تصمیم‌های هیجانی در خرید یا سرمایه‌گذاری پرهیز کنید؛ حفظ تعادل مالی کلید موفقیت امروز شماست.",
  "تلاش‌های حرفه‌ای شما مورد توجه قرار می‌گیرد و مسیر برای یک پیشرفت یا همکاری سودمند هموار می‌شود.",
  "امروز برای پیگیری مطالبات مالی، قراردادها و سامان‌دهی امور کاری بسیار مساعد است.",
  "با مدیریت زمان و اولویت‌بندی کارها، نتیجه‌ای فراتر از انتظار در محیط کار به دست می‌آورید.",
  "گشایش مالی کوچکی در راه است که بخشی از دغدغه‌های اخیر شما را برطرف می‌کند."
];
const FAL_EMOTION=[
  "در روابط عاطفی و خانوادگی، گفت‌وگویی صمیمانه سوءتفاهم‌های کوچک را برطرف کرده و پیوندتان را عمیق‌تر می‌کند.",
  "امروز مهربانی و توجه شما به اطرافیان، انرژی مثبت چندبرابری به زندگی خودتان بازمی‌گرداند.",
  "لحظات آرام و دلنشینی در کنار خانواده یا دوستان در انتظار شماست؛ قدر این همدلی را بدانید.",
  "اگر منتظر نشانه یا پیامی از فردی هستید، امروز زمان مناسبی برای برداشتن قدم اول با لحنی گرم و صادقانه است.",
  "آرامش درونی و رضایت خاطر امروز شما باعث می‌شود اطرافیان نیز از هم‌صحبتی با شما لذت ببرند."
];
const HAFEZ_THEMES = [
  { key: "goshayesh", label: "گشایش و خبر خوش", intro: "در این فال، نشانه گشایش و خبر خوش دیده می‌شود؛", body: "اگر در کاری مکث یا نگرانی داشته‌اید، به‌زودی گره‌ای باز می‌شود و نتیجه زحمتتان روشن‌تر خواهد شد." },
  { key: "sabr_omid", label: "امید و صبوری", intro: "پیام این بیت، امیدواری و حفظ آرامش در مسیر پیشِ رو است؛", body: "شرایط فعلی ماندگار نیست و با حوصله و توکل، اتفاقات به نفع شما شکل می‌گیرند." },
  { key: "mohabbat", label: "مهر، صلح و همدلی", intro: "این بیت شما را به گفت‌وگوی صمیمانه و رفع دلخوری دعوت می‌کند؛", body: "در روابط عاطفی، خانوادگی یا کاری، نرمش و صداقت راه را برای تفاهم بیشتر باز می‌کند." },
  { key: "tasmim", label: "تصمیم سنجیده و شجاعت", intro: "این فال بر هوشیاری و اقدام به‌موقع تاکید دارد؛", body: "پیش از تصمیم نهایی مشورت کنید، اما وقتی مسیر روشن شد با اعتمادبه‌نفس قدم بردارید." },
  { key: "kar_mali", label: "برکت و برنامه‌ریزی", intro: "در مسائل کاری و مالی، نظم و دقت کلید پیشرفت شماست؛", body: "از تصمیم‌های عجولانه پرهیز کنید و روی کارهای عملی و قابل اتکا تمرکز نمایید." },
  { key: "daroun_ravan", label: "آرامش درون و خودشناسی", intro: "این بیت یادآور بازگشت به آرامش درونی و قدر دانستن لحظه‌هاست؛", body: "از حاشیه‌ها و مقایسه خود با دیگران فاصله بگیرید تا ذهن و دلتان سبک‌تر شود." }
];

const HAFEZ_FALLBACK_VERSES = [
  { b: "مژده ای دل که مسیحا نفسی می‌آید / که ز انفاس خوشش بوی کسی می‌آید", th: "goshayesh" },
  { b: "یوسف گمگشته بازآید به کنعان غم مخور / کلبه احزان شود روزی گلستان غم مخور", th: "sabr_omid" },
  { b: "سحر با باد می‌گفتم حدیث آرزومندی / خطاب آمد که واثق شو به الطاف خداوندی", th: "sabr_omid" },
  { b: "درخت دوستی بنشان که کام دل به بار آرد / نهال دشمنی برکن که رنج بی‌شمار آرد", th: "mohabbat" },
  { b: "چو بشنوی سخن اهل دل مگو که خطاست / سخن‌شناس نه‌ای جان من خطا اینجاست", th: "tasmim" },
  { b: "هر که شد محرم دل در حرم یار بماند / وان که این کار ندانست در انکار بماند", th: "mohabbat" },
  { b: "بیا تا گل برافشانیم و می در ساغر اندازیم / فلک را سقف بشکافیم و طرحی نو دراندازیم", th: "tasmim" },
  { b: "الا یا ایها الساقی ادر کاسا و ناولها / که عشق آسان نمود اول ولی افتاد مشکل‌ها", th: "kar_mali" },
  { b: "دل می‌رود ز دستم صاحب دلان خدا را / دردا که راز پنهان خواهد شد آشکارا", th: "daroun_ravan" },
  { b: "صبا به لطف بگو آن غزال رعنا را / که سر به کوه و بیابان تو داده‌ای ما را", th: "sabr_omid" },
  { b: "روز وصل دوستداران یاد باد / یاد باد آن روزگاران یاد باد", th: "daroun_ravan" },
  { b: "دوش دیدم که ملایک در میخانه زدند / گل آدم بسرشتند و به پیمانه زدند", th: "goshayesh" },
  { b: "صلاح کار کجا و من خراب کجا / ببین تفاوت ره از کجاست تا به کجا", th: "tasmim" },
  { b: "رسید مژده که ایام غم نخواهد ماند / چنان نماند چنین نیز هم نخواهد ماند", th: "sabr_omid" },
  { b: "عشق و شباب و رندی مجموعه مراد است / چون جمع شد معانی گوی بیان توان زد", th: "daroun_ravan" },
  { b: "زلف آشفته و خوی کرده و خندان‌لب و مست / پیرهن چاک و غزل‌خوان و صراحی در دست", th: "goshayesh" },
  { b: "ساقیا آمدن عید مبارک بادت / وان مواعید که کردی مرواد از یادت", th: "goshayesh" },
  { b: "غلام همت آنم که زیر چرخ کبود / ز هر چه رنگ تعلق پذیرد آزاد است", th: "daroun_ravan" },
  { b: "دوش وقت سحر از غصه نجاتم دادند / وندر آن ظلمت شب آب حیاتم دادند", th: "goshayesh" },
  { b: "حافظا علم و ادب ورز که در مجلس شاه / هر که را نیست ادب لایق صحبت نشود", th: "kar_mali" }
];

let fullDivanGhazals = [];
let fullDivanLoading = false;

function buildMeaningfulHafezTabir(beyt, themeKey) {
  const thObj = HAFEZ_THEMES.find(x => x.key === themeKey) || HAFEZ_THEMES[0];
  let cleanB = String(beyt || "").trim();
  let extraHint = "";
  if (/غم|اندوه|گریه|اشک|خزان|شب|ظلمت|درد|رنج/.test(cleanB)) {
    extraHint = " این بیت نشان می‌دهد سختی و دل‌تنگیش گذراست و پس از آن آرامش از راه می‌رسد.";
  } else if (/وصل|مژده|بهار|گل|دولت|اقبال|بشارت|سحر/.test(cleanB)) {
    extraHint = " حال‌وهوای این بیت نویدبخش گشایش، تازگی و دریافت خبر خوش است.";
  } else if (/عقل|تدبیر|پند|پیمان|عهد|وفا|یار/.test(cleanB)) {
    extraHint = " پایبندی به قول، صداقت و مشورت خردمندانه در این روز برای شما راهگشاست.";
  }
  return `${thObj.intro} ${thObj.body}${extraHint}`;
}

async function loadFullHafezDivan() {
  if (fullDivanGhazals.length > 0 || fullDivanLoading) return fullDivanGhazals;
  const cached = safeStorageJson("smartcal_hafez_divan_v1", null);
  if (Array.isArray(cached) && cached.length >= 100) {
    fullDivanGhazals = cached;
    return fullDivanGhazals;
  }
  fullDivanLoading = true;
  const sources = [
    "https://cdn.jsdelivr.net/gh/amnghd/hafez@master/hafez.json",
    "https://raw.githubusercontent.com/amnghd/hafez/master/hafez.json",
    "https://cdn.jsdelivr.net/gh/mhpo/Hafez@master/hafez.json",
    "https://raw.githubusercontent.com/mhpo/Hafez/master/hafez.json"
  ];
  for (const url of sources) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 6500);
      const r = await fetch(url, { cache: "force-cache", signal: ctrl.signal });
      clearTimeout(tid);
      if (r && r.ok) {
        const raw = await r.json();
        const extracted = [];
        if (Array.isArray(raw)) {
          raw.forEach((item, idx) => {
            if (typeof item === "string" && item.trim()) {
              const lines = item.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
              if (lines.length >= 2) extracted.push({ ghazalNo: idx + 1, b: lines[0] + " / " + lines[1] });
            } else if (item && typeof item === "object") {
              const verses = item.verses || item.beyts || item.lines || item.poem;
              if (Array.isArray(verses) && verses.length >= 2) {
                const v0 = typeof verses[0] === "string" ? verses[0] : (verses[0]?.text || "");
                const v1 = typeof verses[1] === "string" ? verses[1] : (verses[1]?.text || "");
                if (v0 && v1) extracted.push({ ghazalNo: item.number || item.id || (idx + 1), b: `${v0.trim()} / ${v1.trim()}` });
              } else if (item.beyt || item.verse) {
                extracted.push({ ghazalNo: idx + 1, b: String(item.beyt || item.verse).trim() });
              }
            }
          });
        } else if (raw && typeof raw === "object") {
          Object.keys(raw).forEach((k, idx) => {
            const val = raw[k];
            if (Array.isArray(val) && val.length >= 2) {
              extracted.push({ ghazalNo: idx + 1, b: `${String(val[0]).trim()} / ${String(val[1]).trim()}` });
            }
          });
        }
        if (extracted.length >= 100) {
          fullDivanGhazals = extracted;
          try { localStorage.setItem("smartcal_hafez_divan_v1", JSON.stringify(extracted)); } catch (e) {}
          break;
        }
      }
    } catch (e) {}
  }
  fullDivanLoading = false;
  return fullDivanGhazals;
}

function getDailyRandomHafezOmen(extraRoll = 0) {
  const bSeed = hasValidBirthCfg() ? (birthCfg.y * 13 + birthCfg.m * 7 + birthCfg.d * 3) : (tod.jy * 13 + tod.jm * 7 + tod.jd * 3);
  const daySeed = (tod.jy * 372 + tod.jm * 31 + tod.jd) + bSeed;
  const combinedSeed = Math.abs(daySeed + extraRoll * 7919);
  const themeObj = HAFEZ_THEMES[combinedSeed % HAFEZ_THEMES.length];

  if (Array.isArray(fullDivanGhazals) && fullDivanGhazals.length >= 100) {
    const hIdx = (typeof pickNonRepeatingIndex === "function")
      ? pickNonRepeatingIndex("h", fullDivanGhazals.length, combinedSeed)
      : (combinedSeed % fullDivanGhazals.length);
    const pick = fullDivanGhazals[hIdx];
    return {
      beyt: pick.b,
      tabir: buildMeaningfulHafezTabir(pick.b, themeObj.key),
      sourceLabel: tr(`غزل شماره ${fa(pick.ghazalNo)} از دیوان حافظ`, `غەزەلی ژمارە ${fa(pick.ghazalNo)} لە دیوانی حافز`, `Ghazal #${pick.ghazalNo} • Divan of Hafez`)
    };
  }
  const fb = HAFEZ_FALLBACK_VERSES[combinedSeed % HAFEZ_FALLBACK_VERSES.length];
  return {
    beyt: fb.b,
    tabir: buildMeaningfulHafezTabir(fb.b, fb.th || themeObj.key),
    sourceLabel: tr("دیوان حافظ (بیت برگزیده امروز)", "دیوانی حافز (دێڕی هەڵبژێردراوی ئەمڕۆ)", "Divan of Hafez (Today's Verse)")
  };
}

let dailyHafezRollCount = 0;
const TAROT_CARDS=[
  {name:"خورشید (The Sun)",sym:"☀️",kw:"روشنایی، موفقیت و انرژی مثبت",msg:"امروز وضوح، اعتمادبه‌نفس و نتیجه‌ی روشن در کارها همراه شماست. هر قدمی که با انگیزه بردارید، بازتاب مثبتی دارد."},
  {name:"ستاره (The Star)",sym:"⭐",kw:"امید، الهام و مسیر درست",msg:"پس از یک دوره‌ی شلوغ یا نامطمئن، آرامش و جهت درست به شما نشان داده می‌شود. به ایده‌های الهام‌بخش خود اعتماد کنید."},
  {name:"ارابه (The Chariot)",sym:"🏛️",kw:"پیشرفت، اراده و حرکت رو به جلو",msg:"با تمرکز و کنترل هیجانات می‌توانید مانعی را پشت سر بگذارید و در کار یا برنامه‌های شخصی جلو بیفتید."},
  {name:"جهان (The World)",sym:"🌍",kw:"تکمیل یک مرحله و رضایت درونی",msg:"یک کار یا مسیر مهم به سرانجام خوشی می‌رسد. فرصتی مناسب برای جمع‌بندی و جشن گرفتن دستاوردهای کوچک است."},
  {name:"اعتدال (Temperance)",sym:"⚖️",kw:"تعادل، میانه روی و هماهنگی",msg:"امروز بهترین نتیجه از میانه‌روی و پرهیز از افراط به‌دست می‌آید؛ زمان‌بندی آرام و سنجیده انتخاب کنید."},
  {name:"قدرت (Strength)",sym:"🦁",kw:"صبوری، شکیبایی و توان درونی",msg:"قدرت واقعی امروز در آرامش و بردباری شماست. با نرمی و درایت می‌توانید موقعیت‌های حساس را به خوبی مدیریت کنید."}
];
const ASTRAL_READINGS=[
  {title:"هم‌نشینی ماه و عطارد",msg:"ذهن شما برای تصمیم‌گیری‌های دقیق، مذاکره و مرتب کردن برنامه‌ها آماده است؛ از وضوح فکری امروز استفاده کنید."},
  {title:"انرژی سیاره‌ی زهره",msg:"توجه به زیبایی، روابط صمیمی و ایجاد فضای دلنشین در محیط کار یا خانه، حال و هوای امروز را متعادل می‌کند."},
  {title:"پرتوی مشتری و گشایش",msg:"نگاه خوش‌بینانه و آینده‌نگر به شما کمک می‌کند فرصت‌های رشد و یادگیری را ساده‌تر تشخیص دهید."},
  {title:"نظم کیهانی زحل",msg:"ساختار منظم، پایبندی به قول‌ها و پایان‌دادن به کارهای نیمه‌تمام امروز بیشترین ارزش را دارد."}
];
const LUCKY_COLORS=["آبی فیروزه‌ای","سبز زمردی","طلایی","سفید صدفی","بنفش یاسی","سرمه‌ای","نارنجی ملایم"];
const LUCKY_COLORS_I18N = {
  fa: ["آبی فیروزه‌ای", "سبز زمردی", "طلایی", "سفید صدفی", "بنفش یاسی", "سرمه‌ای", "نارنجی ملایم"],
  ku: ["شینی فیروزەیی", "سەوزی زمردی", "زێڕینی", "سپی مرواری", "مۆری ڕووناک", "شینی تۆخ", "پرتەقاڵی کاڵ"],
  en: ["Turquoise Blue", "Emerald Green", "Soft Gold", "Pearl White", "Lavender", "Midnight Navy", "Warm Coral"]
};
const TAROT_CARDS_I18N = {
  fa: [
    {name:"خورشید",sym:"☀️",msg:"امروز وضوح، اعتمادبه‌نفس و نتیجه‌ی روشن در کارها همراه شماست. هر قدمی که با انگیزه بردارید، بازتاب مثبتی دارد."},
    {name:"ستاره",sym:"⭐",msg:"پس از یک دوره‌ی شلوغ یا نامطمئن، آرامش و جهت درست به شما نشان داده می‌شود. به ایده‌های الهام‌بخش خود اعتماد کنید."},
    {name:"ارابه",sym:"🏛️",msg:"با تمرکز و کنترل هیجانات می‌توانید مانعی را پشت سر بگذارید و در کار یا برنامه‌های شخصی جلو بیفتید."},
    {name:"جهان",sym:"🌍",msg:"یک کار یا مسیر مهم به سرانجام خوشی می‌رسد. فرصتی مناسب برای جمع‌بندی و جشن گرفتن دستاوردهای کوچک است."},
    {name:"اعتدال",sym:"⚖️",msg:"امروز بهترین نتیجه از میانه‌روی و پرهیز از افراط به‌دست می‌آید؛ زمان‌بندی آرام و سنجیده انتخاب کنید."},
    {name:"قدرت",sym:"🦁",msg:"قدرت واقعی امروز در آرامش و بردباری شماست. با نرمی و درایت می‌توانید موقعیت‌های حساس را به خوبی مدیریت کنید."}
  ],
  ku: [
    {name:"خۆر",sym:"☀️",msg:"ئەمڕۆ ڕوونی، متمانەبەخۆبوون و ئەنجامی باش لە کارەکانتدا هاوڕێت دەبێت. هەر هەنگاوێک بە هاندانەوە بینێیت، دەنگدانەوەی ئەرێنی دەبێت."},
    {name:"ئەستێرە",sym:"⭐",msg:"دوای ماوەیەکی سەرقاڵ یان ناڕوون، ئارامی و ئاڕاستەی دروستت پیشان دەدرێت. متمانە بە بیرۆکە نوێیەکانت بکە."},
    {name:"گالیسکە",sym:"🏛️",msg:"بە تەرکیز و کۆنترۆڵکردنی هەستەکانت دەتوانیت بەربەستێک تێپەڕێنیت و لە کار و بەرنامە تایبەتەکانتدا پێش بکەویت."},
    {name:"جیهان",sym:"🌍",msg:"کارێک یان ڕێگایەکی گرنگ بە کۆتاییەکی خۆش دەگات. دەرفەتێکی گونجاوە بۆ کۆکردنەوە و ئاهەنگگێڕان بۆ دەستکەوتە بچووکەکان."},
    {name:"هاوسەنگی",sym:"⚖️",msg:"ئەمڕۆ باشترین ئەنجام لە مامناوەندی و دوورکەوتنەوە لە زیادەڕۆیی بەدەست دێت؛ کاتەکانت بە ئارامی ڕێک بخە."},
    {name:"هێز",sym:"🦁",msg:"هێزی ڕاستەقینە ئەمڕۆ لە ئارامی و خۆڕاگری تۆدایە. بە نەرمی و ژیری دەتوانیت دۆخە هەستیارەکان بە باشی بەڕێوە ببەیت."}
  ],
  en: [
    {name:"The Sun",sym:"☀️",msg:"Clarity, confidence, and bright outcomes accompany your efforts today. Every motivated step brings a positive reflection."},
    {name:"The Star",sym:"⭐",msg:"After a busy or uncertain stretch, calm and clear direction emerge. Trust the quiet inspiration guiding your ideas."},
    {name:"The Chariot",sym:"🏛️",msg:"With steady focus and emotional balance, you can move past an obstacle and make visible progress in your plans."},
    {name:"The World",sym:"🌍",msg:"An important task or chapter reaches a rewarding finish. Take a moment to wrap up loose ends and celebrate small wins."},
    {name:"Temperance",sym:"⚖️",msg:"Today's best results come from moderation and harmony. Choose a calm, measured pace rather than rushing."},
    {name:"Strength",sym:"🦁",msg:"True strength today lies in patience and gentle composure. Tact and warmth will help you navigate delicate moments smoothly."}
  ]
};
const ASTRAL_READINGS_I18N = {
  fa: [
    {title:"هم‌نشینی ماه و عطارد",msg:"ذهن شما برای تصمیم‌گیری‌های دقیق، مذاکره و مرتب کردن برنامه‌ها آماده است؛ از وضوح فکری امروز استفاده کنید."},
    {title:"انرژی سیاره‌ی زهره",msg:"توجه به زیبایی، روابط صمیمی و ایجاد فضای دلنشین در محیط کار یا خانه، حال و هوای امروز را متعادل می‌کند."},
    {title:"پرتوی مشتری و گشایش",msg:"نگاه خوش‌بینانه و آینده‌نگر به شما کمک می‌کند فرصت‌های رشد و یادگیری را ساده‌تر تشخیص دهید."},
    {title:"نظم کیهانی زحل",msg:"ساختار منظم، پایبندی به قول‌ها و پایان‌دادن به کارهای نیمه‌تمام امروز بیشترین ارزش را دارد."}
  ],
  ku: [
    {title:"هاوتەریبی مانگ و عەتارد",msg:"مێشکت ئامادەیە بۆ بڕیاردانی ورد، گفتوگۆ و ڕێکخستنی بەرنامەکان؛ سوود لە ڕوونی بیرکردنەوەی ئەمڕۆ وەربگرە."},
    {title:"وزەی هەسارەی زوهرە",msg:"گرنگیدان بە جوانی، پەیوەندی گەرم و دروستکردنی کەشێکی خۆش لە کار یان ماڵدا، دۆخی ئەمڕۆت هاوسەنگ دەکات."},
    {title:"تیشکی موشتەری و کرانەوە",msg:"تێڕوانینی گەشبینانە و داهاتووبین یارمەتیت دەدات دەرفەتەکانی گەشە و فێربوون بە ئاسانی ببینیت."},
    {title:"ڕێکوپێکی گەردوونی زوحەل",msg:"پێکهاتەی ڕێکوپێک، پابەندبوون بە بەڵێنەکان و تەواوکردنی کارە نیوەچڵەکان ئەمڕۆ زۆرترین بەهایان هەیە."}
  ],
  en: [
    {title:"Moon & Mercury Alignment",msg:"Your mind is sharp for clear decisions, thoughtful conversations, and organizing plans—make the most of today's mental clarity."},
    {title:"Venusian Harmony",msg:"Focusing on beauty, warm connections, and a pleasant atmosphere at work or home brings welcome balance to your day."},
    {title:"Jupiter's Expansion",msg:"An optimistic, forward-looking mindset helps you spot fresh opportunities for growth and learning more easily."},
    {title:"Saturn's Cosmic Order",msg:"Steady structure, keeping commitments, and completing unfinished tasks carry the highest reward today."}
  ]
};

let birthCfg = (function() {
  const saved = safeStorageJson("cal_birth_v1", null);
  if (saved && isFinite(Number(saved.y)) && Number(saved.m) >= 1 && Number(saved.m) <= 12 && Number(saved.d) >= 1 && Number(saved.d) <= 31) {
    return { y: Number(saved.y), m: Number(saved.m), d: Number(saved.d), name: String(saved.name || "") };
  }
  return null;
})();
function hasValidBirthCfg() {
  return !!(birthCfg && isFinite(Number(birthCfg.y)) && Number(birthCfg.m) >= 1 && Number(birthCfg.m) <= 12 && Number(birthCfg.d) >= 1 && Number(birthCfg.d) <= 31);
}
let falExtraOffset = Math.floor(Math.random() * 97) + 1;
let _falVisitCounter = 0;
function rollFreshFalEntropy() {
  _falVisitCounter += 1;
  const r1 = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? crypto.getRandomValues(new Uint32Array(1))[0]
    : Math.floor(Math.random() * 1000000);
  falExtraOffset = (falExtraOffset + 17 + (r1 % 991) + _falVisitCounter * 37) % 100003;
  dailyHafezRollCount = (dailyHafezRollCount + 1 + (r1 % 89)) % 100003;
}


function initBirthInputs(){
  const dS=document.getElementById("bDay"),mS=document.getElementById("bMon"),yS=document.getElementById("bYear");
  if(!dS||!mS||!yS)return;
  const cType = (cfg && cfg.calType) || "jalali";
  const maxGregY = new Date().getFullYear();
  const maxJalY = tod.jy;
  const refB = hasValidBirthCfg() ? birthCfg : { y: Math.max(1320, maxJalY - 25), m: tod.jm, d: tod.jd };
  dS.innerHTML=""; mS.innerHTML=""; yS.innerHTML="";
  for(let d=1;d<=31;d++) dS.innerHTML+=`<option value="${d}">${fa(d)}</option>`;

  if (cType === "gregorian") {
    const mArr = (cfg.lang === "en") ? GM_EN : GM;
    mArr.forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${m}</option>`);
    for(let y=1940;y<=maxGregY;y++) yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    const gB = toG(refB.y, refB.m, refB.d);
    dS.value = gB.gd;
    mS.value = gB.gm;
    yS.value = Math.min(maxGregY, Math.max(1940, gB.gy));
  } else if (cType === "kurdish") {
    const mArr = getKM();
    mArr.forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${m}</option>`);
    for(let y=1320+1321;y<=maxJalY+1321;y++) yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    dS.value = refB.d;
    mS.value = refB.m;
    yS.value = Math.min(maxJalY, Math.max(1320, refB.y)) + 1321;
  } else {
    const mArr = getJM();
    mArr.forEach((m,i)=>mS.innerHTML+=`<option value="${i+1}">${m}</option>`);
    for(let y=1320;y<=maxJalY;y++) yS.innerHTML+=`<option value="${y}">${fa(y)}</option>`;
    dS.value = refB.d;
    mS.value = refB.m;
    yS.value = Math.min(maxJalY, Math.max(1320, refB.y));
  }
}

function checkBirthdaySurprise(justSaved=false){
  const calBanner=document.getElementById("calBdayBanner");
  const falBanner=document.getElementById("falBdaySurprise");
  if (!hasValidBirthCfg()) {
    if (calBanner) calBanner.style.display = "none";
    if (falBanner) {
      falBanner.style.display = "block";
      falBanner.innerHTML = `<div style="background:var(--sub);color:var(--sec);padding:9px 12px;border-radius:13px;font-size:11.5px;margin-bottom:10px;border:1px dashed var(--brd)">🎂 ${tr("برای نمایش روزشمار تولد، سن دقیق و طالع شخصی، تاریخ تولد خود را بالا انتخاب و ثبت کنید.", "بۆ پیشاندانی ڕۆژژمێری لەدایکبوون و بەختی تایبەت، ڕێکەوتی لەدایکبوونت لە سەرەوە تۆمار بکە.", "Select and save your birth date above to unlock your personalized horoscope and birthday countdown.")}</div>`;
    }
    return;
  }
  const isTodayBday=(tod.jm===birthCfg.m && tod.jd===birthCfg.d);
  const userName=birthCfg.name ? tr(` ${birthCfg.name} عزیز`, ` ${birthCfg.name}ی ئازیز`, `, ${birthCfg.name}`) : tr(" عزیز", " ئازیز", "");
  const ageYears=Math.max(1,tod.jy-birthCfg.y);
  const bdayMonthLbl = (cfg.lang==="ku"||cfg.calType==="kurdish") ? getKM()[tod.jm-1] : getJM()[tod.jm-1];

  const surpriseHtml=`
    <div class="bday-banner">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <b style="font-size:15px">${tr(`🎉 تولدت مبارک${esc(userName)}! 🎂`, `🎉 ڕۆژی لەدایکبوونت پیرۆز بێت${esc(userName)}! 🎂`, `🎉 Happy Birthday${esc(userName)}! 🎂`)}</b>
        <span style="background:rgba(255,255,255,0.22);padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700">${fa(tod.jd)} ${bdayMonthLbl}</span>
      </div>
      <div style="font-size:12px;line-height:1.7;margin-top:6px;opacity:.96">
        ${tr(
          `آغاز <b>${fa(ageYears)} سالگی</b> زندگی‌ات سرشار از سلامتی، عشق و موفقیت‌های درخشان باد! طالع و پیام ویژه روز تولدت در بخش طالع و فال آماده است.`,
          `دەستپێکی <b>${fa(ageYears)} ساڵەی</b> تەمەنت پڕ بێت لە تەندروستی، خۆشەویستی و سەرکەوتنی گەشاوە! پەیام و ئاڵعی تایبەتی ڕۆژی لەدایکبوونت ئامادەیە.`,
          `Wishing your <b>${ageYears}th year</b> to be filled with health, love, and bright success! Your special birthday horoscope is ready.`
        )}
      </div>
      <button data-action="switchTab" data-p0="fal" data-t0="s" style="margin-top:8px;background:#FFFFFF;color:#BE185D;border:none;padding:6px 12px;border-radius:10px;font-size:11.5px;font-weight:700;cursor:pointer">${tr("🎁 مشاهده طالع ویژه تولد من","🎁 بینینی ئاڵعی تایبەتی لەدایکبوونم","🎁 View My Birthday Horoscope")}</button>
    </div>
  `;

  if(isTodayBday){
    if(calBanner){calBanner.style.display="block";calBanner.innerHTML=surpriseHtml;}
    if(falBanner){falBanner.style.display="block";falBanner.innerHTML=surpriseHtml;}
    if(justSaved) playAlarmTone();
  }else{
    if(calBanner) calBanner.style.display="none";
    if(falBanner){
      let nextBdayJdn=j2d(tod.jy,birthCfg.m,Math.min(birthCfg.d,mLen(tod.jy,birthCfg.m)));
      const todayJdn=j2d(tod.jy,tod.jm,tod.jd);
      if(nextBdayJdn<todayJdn) nextBdayJdn=j2d(tod.jy+1,birthCfg.m,Math.min(birthCfg.d,mLen(tod.jy+1,birthCfg.m)));
      const daysLeft=nextBdayJdn-todayJdn;
      const mNameB = (cfg.lang==="ku"||cfg.calType==="kurdish") ? getKM()[birthCfg.m-1] : getJM()[birthCfg.m-1];
      falBanner.style.display="block";
      falBanner.innerHTML=`<div style="background:var(--pri-bg);color:var(--pri);padding:9px 12px;border-radius:13px;font-size:11.5px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
        <span>🎈 ${tr("روزشمار تا جشن تولد بعدی شما","ڕۆژژمێر تا ڕۆژی لەدایکبوونی داهاتووت","Countdown to your next Birthday")} (${fa(birthCfg.d)} ${mNameB}):</span>
        <b>${fa(daysLeft)} ${tr("روز مانده","ڕۆژ ماوە","days left")}</b>
      </div>`;
    }
  }
}

function saveBirthAndCalcFal(){
  const d=Number(document.getElementById("bDay").value);
  const m=Number(document.getElementById("bMon").value);
  const y=Number(document.getElementById("bYear").value);
  const name=(birthCfg && birthCfg.name)||"";
  const cType = (cfg && cfg.calType) || "jalali";
  let jy, jm, jd;
  if (cType === "gregorian") {
    const gMax = new Date(y, m, 0).getDate();
    const validGd = Math.min(d, gMax);
    document.getElementById("bDay").value = validGd;
    const jConv = toJ(y, m, validGd);
    jy = jConv.jy; jm = jConv.jm; jd = jConv.jd;
  } else if (cType === "kurdish") {
    jy = y - 1321;
    jm = m;
    jd = Math.min(d, mLen(jy, jm));
    document.getElementById("bDay").value = jd;
  } else {
    jy = y; jm = m;
    jd = Math.min(d, mLen(jy, jm));
    document.getElementById("bDay").value = jd;
  }
  birthCfg={y:jy,m:jm,d:jd,name};
  localStorage.setItem("cal_birth_v1",JSON.stringify(birthCfg));
  falExtraOffset=0;
  render();
  if (typeof fetchAiDailyFal === "function") fetchAiDailyFal(true);
  else renderFal(false, true);
  checkBirthdaySurprise(true);
}

let aiFalLoading = false;
let customAiFalData = null;

async function refreshFalSeed(){
  const prevOffset = falExtraOffset;
  rollFreshFalEntropy();
  if (falExtraOffset === prevOffset) {
    falExtraOffset = (prevOffset + 43) % 100003;
  }
  if (!fullDivanGhazals.length) {
    await loadFullHafezDivan();
  }
  renderFal(true, true);
}


const _FAL_SEEN_KEY = "smartcal_fal_seen_v72_2";
const _falSeenHistory = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(_FAL_SEEN_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        g: Array.isArray(raw.g) ? raw.g : [],
        w: Array.isArray(raw.w) ? raw.w : [],
        e: Array.isArray(raw.e) ? raw.e : [],
        h: Array.isArray(raw.h) ? raw.h : [],
        t: Array.isArray(raw.t) ? raw.t : [],
        a: Array.isArray(raw.a) ? raw.a : []
      };
    }
  } catch (e) {}
  return { g: [], w: [], e: [], h: [], t: [], a: [] };
})();

function _saveFalSeenHistory() {
  try { localStorage.setItem(_FAL_SEEN_KEY, JSON.stringify(_falSeenHistory)); } catch (e) {}
}

function pickNonRepeatingIndex(bucketKey, poolLen, baseSeed) {
  if (!poolLen || poolLen <= 1) return 0;
  const hist = _falSeenHistory[bucketKey] || (_falSeenHistory[bucketKey] = []);
  const maxKeep = Math.max(1, Math.min(poolLen - 1, Math.floor(poolLen * 0.75)));
  const candidates = [];
  for (let i = 0; i < poolLen; i++) {
    if (!hist.includes(i)) candidates.push(i);
  }
  let chosen;
  if (candidates.length > 0) {
    const pickPos = Math.abs(baseSeed) % candidates.length;
    chosen = candidates[pickPos];
  } else {
    // Reset oldest entries keeping only the immediately previous item so back-to-back is never identical
    const lastOne = hist.length ? hist[hist.length - 1] : -1;
    hist.length = 0;
    if (lastOne >= 0) hist.push(lastOne);
    chosen = (Math.abs(baseSeed) % (poolLen - 1));
    if (chosen === lastOne) chosen = (chosen + 1) % poolLen;
  }
  hist.push(chosen);
  if (hist.length > maxKeep) hist.splice(0, hist.length - maxKeep);
  _saveFalSeenHistory();
  return chosen;
}

function renderFal(skipPostcard = false, animate = true){
  initBirthInputs();
  checkBirthdaySurprise(false);
  const hasUserBirth = hasValidBirthCfg();
  const {y,m,d} = hasUserBirth ? birthCfg : { y: tod.jy, m: tod.jm, d: tod.jd };
  const z=ZODIAC_MONTHS[m-1];
  const animalIdx=(((y-1399)%12)+12)%12;
  const animal=CHINESE_ANIMALS[animalIdx];

  let ageY=tod.jy-y,ageM=tod.jm-m,ageD=tod.jd-d;
  if(ageD<0){ageM--;ageD+=mLen(tod.jy,tod.jm===1?12:tod.jm-1);}
  if(ageM<0){ageY--;ageM+=12;}

  const nonce = (typeof crypto !== "undefined" && crypto.getRandomValues)
    ? crypto.getRandomValues(new Uint32Array(1))[0]
    : Math.floor(Math.random() * 1000000);
  const seed = Math.abs((tod.jy*366 + tod.jm*31 + tod.jd) + (y*13 + m*7 + d*3) + falExtraOffset * 19 + (nonce % 997));
  const idxGen = pickNonRepeatingIndex("g", FAL_GENERAL.length, seed + falExtraOffset * 7);
  const idxWork = pickNonRepeatingIndex("w", FAL_WORK_MONEY.length, seed * 3 + d * 11 + falExtraOffset * 13 + (nonce % 97));
  const idxEmo = pickNonRepeatingIndex("e", FAL_EMOTION.length, seed * 5 + m * 17 + falExtraOffset * 23 + (nonce % 89));
  const gTxt = customAiFalData?.general || FAL_GENERAL[idxGen];
  const wTxt = customAiFalData?.work || FAL_WORK_MONEY[idxWork];
  const eTxt = customAiFalData?.emotion || FAL_EMOTION[idxEmo];
  if (!fullDivanGhazals.length && !fullDivanLoading) {
    loadFullHafezDivan().then(() => { if (fullDivanGhazals.length) renderFal(true, false); });
  }
  const hafezObj = getDailyRandomHafezOmen(dailyHafezRollCount);
  const hafezBeyt = hafezObj.beyt;
  const hafezTabir = hafezObj.tabir;
  const luckyNum = customAiFalData?.lucky_num || (((idxGen + idxWork + d) % 9) + 1);
  const _falLang = (cfg.lang === "ku" || cfg.lang === "en") ? cfg.lang : "fa";
  const _lcArr = LUCKY_COLORS_I18N[_falLang] || LUCKY_COLORS;
  const luckyCol = customAiFalData?.lucky_color || _lcArr[(seed + m + falExtraOffset) % _lcArr.length];
  const energyPct = 72 + ((idxEmo * 7 + (nonce % 27)) % 27);
  const aiBadge = customAiFalData ? `<span class="cat-pill" style="background:var(--pri);color:var(--onpri);border:none">${tr("✨ تحلیل هوشمند روزانه","✨ شیکاری زیرەکی ڕۆژانە","✨ Smart Daily Insight")}</span>` : `<span class="cat-pill">${tr("✨ طالع روزانه","✨ بەختی ڕۆژانە","✨ Daily Horoscope")}</span>`;

  const ZODIAC_EN_SIGN=["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
  const ZODIAC_KU_SIGN=["کاوڕ (حەمەڵ)","گا (سەور)","دووانە (جەوزا)","قرژاڵ (سەرەتان)","شێر (ئەسەد)","فریشتە (سونبولە)","تەرازوو (میزان)","دووپشک (عەقرەب)","کەوان (قەوس)","گیسک (جەدی)","سەتڵ (دەلوو)","نەهەنگ (حووت)"];
  const ZODIAC_EN_ELEM=["Fire 🔥","Earth 🌱","Air 💨","Water 💧","Fire 🔥","Earth 🌱","Air 💨","Water 💧","Fire 🔥","Earth 🌱","Air 💨","Water 💧"];
  const ZODIAC_KU_ELEM=["ئاگر 🔥","خاک 🌱","با 💨","ئاو 💧","ئاگر 🔥","خاک 🌱","با 💨","ئاو 💧","ئاگر 🔥","خاک 🌱","با 💨","ئاو 💧"];
  const ZODIAC_EN_STONE=["Diamond & Agate","Emerald & Turquoise","Pearl & Agate","Ruby & Pearl","Yellow Sapphire & Amber","Sapphire & Jade","Opal & Lapis","Topaz & Carnelian","Turquoise & Ruby","Garnet & Onyx","Amethyst & Turquoise","Aquamarine & Jade"];
  const ZODIAC_KU_STONE=["ئەڵماس و عەقیق","زومڕود و فیرووزە","مرواری و عەقیق","یاقووت و مرواری","یاقووتی زەرد و کهرەبا","یاقووتی شین و یەشم","ئۆپاڵ و لاجەوەرد","تۆپاز و عەقیقی سوور","فیرووزە و یاقووت","گارنێت و عەقیقی ڕەش","ئەمەتیست و فیرووزە","ئاکوامارین و یەشم"];
  const ANIMAL_EN=["Rat","Ox","Tiger","Rabbit","Dragon","Snake","Horse","Goat","Monkey","Rooster","Dog","Pig"];
  const ANIMAL_KU=["مشک","گا","پڵنگ","کەروێشک","نەهەنگ","مار","ئەسپ","مەڕ","مەیموون","کەڵەشێر","سەگ","بەراز"];
  const FAL_GEN_EN=[
    "Today the stars align to bring fresh breakthroughs in your pending plans. Move forward with calm confidence.",
    "Today's energy empowers you to finalize an important decision with clarity and poise.",
    "Uplifting news or an unexpected message from someone close will energize your day.",
    "A great day for long-term planning and tuning out distractions; trust your inner intuition.",
    "A new opportunity is opening up on your path—wise consultation will help you make the most of it."
  ];
  const FAL_GEN_KU=[
    "ئەمڕۆ ئەستێرەکان لە دۆخێکدان کە کرانەوەی نوێ لە کارەکانت دروست دەکەن؛ بە ئارامی و سەرنج هەنگاو بنێ.",
    "وزەی ئەمڕۆ یارمەتیت دەدات بڕیارێکی گرنگ بە دڵنیایی و ڕوونییەوە یەکلایی بکەیتەوە.",
    "هەواڵێکی خۆش یان پەیامێکی چاوەڕواننەکراو لە کەسێکی نزیکەوە وزەیەکی نوێ بە ڕۆژەکەت دەبەخشێت.",
    "ڕۆژێکی گونجاوە بۆ پلاندانانی درێژخایەن و دوورکەوتنەوە لە پەراوێز؛ پشت بە هەستی ناوەکی خۆت ببەستە.",
    "دەرفەتێکی نوێ لەسەر ڕێگاتە؛ بە ڕاوێژی دروست دەتوانیت باشترین سوودی لێ وەربگریت."
  ];
  const FAL_WORK_EN=[
    "In career and finances, a fresh proposal or idea can boost your productivity and income; review details carefully.",
    "Avoid impulsive spending or risky investments today; financial balance is your key to success.",
    "Your professional efforts are being noticed, paving the way for a rewarding collaboration."
  ];
  const FAL_WORK_KU=[
    "لە کار و داراییدا بیرۆکە یان پێشنیارێکی نوێ دەتوانێت داهات و بەرهەمداریت زیاد بکات؛ وردەکارییەکان بە دیقەت بپشکنە.",
    "لە بڕیاری خێرا و هەڵچووانە لە کڕین یان وەبەرهێنان خۆت بپارێزە؛ هاوسەنگی دارایی کلیلی سەرکەوتنە.",
    "هەوڵەکانی کارت جێگەی سەرنجن و ڕێگە بۆ هاوکارییەکی بەسوود خۆش دەکەن."
  ];
  const FAL_EMO_EN=[
    "In relationships and family life, a warm conversation clears up small misunderstandings and deepens your bond.",
    "Your kindness and attention to loved ones today will return multiplied positive energy to your life.",
    "Peaceful and joyful moments await you alongside family or friends; cherish the harmony."
  ];
  const FAL_EMO_KU=[
    "لە پەیوەندییە سۆزداری و خێزانییەکاندا گفتوگۆیەکی دڵسۆزانە هەڵەتێگەیشتنە بچووکەکان چارەسەر دەکات.",
    "میهرەبانی و گرنگیدانت بە دەوروبەر وزەی ئەرێنی چەندقات بۆ ژیانت دەگەڕێنێتەوە.",
    "ساتەکانی ئارامی و خۆشی لەگەڵ خێزان و هاوڕێیان چاوەڕوانت دەکەن؛ قەدری ئەم هاودڵییە بزانە."
  ];
  const HAFEZ_EN=[
    {b:"Glad tidings, O heart, a Messiah-breathed breeze arrives / Carrying the sweet fragrance of the beloved.",t:"A long-awaited breakthrough and joyful news are very close at hand."},
    {b:"Lost Joseph shall return to Canaan, grieve not / The hut of sorrows shall bloom into a rose garden, grieve not.",t:"Current worries are temporary; circumstances will soon arrange themselves for the best."},
    {b:"Plant the tree of friendship that fulfills the heart's desire / Uproot the sapling of enmity that brings endless sorrow.",t:"Empathy and harmony with those around you are the best keys to resolving today's matters."}
  ];
  const HAFEZ_KU=[
    {b:"مژدە بێت ئەی دڵ کە هەناسەی مەسیحایی دێت / لە هەناسە خۆشەکەی بۆنی کەسێک دێت",t:"نیشانەی کرانەوە و هەواڵێکی خۆش لە ڕێگایە؛ بە ئومێدەوە بەردەوام بە."},
    {b:"یووسفی ونبوو دەگەڕێتەوە بۆ کەنعان خەم مەخۆ / کۆشکی خەم ڕۆژێک دەبێتە گوڵستان خەم مەخۆ",t:"نیگەرانییەکانی ئێستا کاتین و دۆخەکە بەم زووانە بەرەو باشتر دەڕوات."},
    {b:"درەختی دۆستایەتی بڕوێنە کە ئاواتی دڵ بێنێتە بەرهەم / نەمامی دوژمنایەتی هەڵکەنە کە ڕەنجی بێشومار دەهێنێت",t:"نەرمی، ڕاستگۆیی و هاودڵی لەگەڵ دەوروبەر باشترین ڕێگای چارەسەری کارەکانی ئەمڕۆیە."}
  ];

  const isEn = cfg.lang === "en";
  const isKuLang = cfg.lang === "ku";
  const hasLangAiFal = !!(customAiFalData && (!customAiFalData.lang || customAiFalData.lang === _falLang));
  const gDisp = hasLangAiFal ? customAiFalData.general : (isEn ? FAL_GEN_EN[pickNonRepeatingIndex("g_en", FAL_GEN_EN.length, seed)] : (isKuLang ? FAL_GEN_KU[pickNonRepeatingIndex("g_ku", FAL_GEN_KU.length, seed)] : gTxt));
  const wDisp = hasLangAiFal ? customAiFalData.work : (isEn ? FAL_WORK_EN[pickNonRepeatingIndex("w_en", FAL_WORK_EN.length, seed*3 + d + falExtraOffset)] : (isKuLang ? FAL_WORK_KU[pickNonRepeatingIndex("w_ku", FAL_WORK_KU.length, seed*3 + d + falExtraOffset)] : wTxt));
  const eDisp = hasLangAiFal ? customAiFalData.emotion : (isEn ? FAL_EMO_EN[pickNonRepeatingIndex("e_en", FAL_EMO_EN.length, seed*5 + m + falExtraOffset*2)] : (isKuLang ? FAL_EMO_KU[pickNonRepeatingIndex("e_ku", FAL_EMO_KU.length, seed*5 + m + falExtraOffset*2)] : eTxt));
  const hEnObj = HAFEZ_EN[(seed*7 + y + d + falExtraOffset*3) % HAFEZ_EN.length];
  const hKuObj = HAFEZ_KU[(seed*7 + y + d + falExtraOffset*3) % HAFEZ_KU.length];
  const beytDisp = isEn ? hEnObj.b : (isKuLang ? hKuObj.b : hafezBeyt);
  const tabirDisp = isEn ? hEnObj.t : (isKuLang ? hKuObj.t : hafezTabir);
  const signDisp = isEn ? ZODIAC_EN_SIGN[m-1] : (isKuLang ? ZODIAC_KU_SIGN[m-1] : z.sign);
  const elemDisp = isEn ? ZODIAC_EN_ELEM[m-1] : (isKuLang ? ZODIAC_KU_ELEM[m-1] : z.elem);
  const stoneDisp = isEn ? ZODIAC_EN_STONE[m-1] : (isKuLang ? ZODIAC_KU_STONE[m-1] : z.stone);
  const animDisp = isEn ? ANIMAL_EN[animalIdx] : (isKuLang ? ANIMAL_KU[animalIdx] : animal.n);

  document.getElementById("falDateSub").textContent = hasUserBirth
    ? tr(
        `ویژه ${fa(tod.jd)} ${JM[tod.jm-1]} ${fa(tod.jy)} • سن دقیق: ${fa(Math.max(0,ageY))} سال و ${fa(ageM)} ماه`,
        `تایبەت بە ${fa(tod.jd)}ی ${KM[tod.jm-1]} ${fa(tod.jy+1321)} • تەمەن: ${fa(Math.max(0,ageY))} ساڵ و ${fa(ageM)} مانگ`,
        `For ${tod.jd} ${JM_EN[tod.jm-1]} ${tod.jy} • Exact Age: ${Math.max(0,ageY)} yrs, ${ageM} mos`
      )
    : tr(
        `ویژه امروز: ${fa(tod.jd)} ${JM[tod.jm-1]} ${fa(tod.jy)}`,
        `تایبەت بە ئەمڕۆ: ${fa(tod.jd)}ی ${KM[tod.jm-1]} ${fa(tod.jy+1321)}`,
        `For Today: ${tod.jd} ${JM_EN[tod.jm-1]} ${tod.jy}`
      );

  document.getElementById("falBadges").innerHTML=`
    <div style="background:var(--sub);padding:10px;border-radius:14px;border:1px solid var(--brd)">
      <div style="font-size:11.5px;color:var(--sec)">${tr("برج فلکی ماه تولد","بورجی مانگی لەدایکبوون","Birth Month Zodiac")}</div>
      <b style="font-size:13px;color:var(--pri);display:block;margin-top:2px">${z.sym} ${signDisp}</b>
      <div style="font-size:11.5px;color:var(--sec);margin-top:3px">${tr("عنصر:","توخم:","Element:")} ${elemDisp} • ${tr("سنگ:","بەرد:","Gem:")} ${stoneDisp}</div>
    </div>
    <div style="background:var(--sub);padding:10px;border-radius:14px;border:1px solid var(--brd)">
      <div style="font-size:11.5px;color:var(--sec)">${tr("طالع سال تولد","بورجی ساڵی لەدایکبوون","Birth Year Sign")} (${fa(y)})</div>
      <b style="font-size:13px;color:var(--pri);display:block;margin-top:2px">${animal.ico} ${tr("سال","ساڵی","Year of")} ${animDisp}</b>
      <div style="font-size:11.5px;color:var(--sec);margin-top:3px">${tr("انرژی:","وزە:","Energy:")} ${fa(energyPct)}% • ${tr("عدد:","ژمارە:","Lucky #:")} ${fa(luckyNum)}</div>
    </div>
  `;

  const _tArr = TAROT_CARDS_I18N[_falLang] || TAROT_CARDS;
  const _aArr = ASTRAL_READINGS_I18N[_falLang] || ASTRAL_READINGS;
  const tCard = _tArr[pickNonRepeatingIndex("t", _tArr.length, seed * 4 + d + falExtraOffset)];
  const aRead = _aArr[pickNonRepeatingIndex("a", _aArr.length, seed * 2 + m + falExtraOffset)];
  const tarotTitleDisp = customAiFalData?.tarot_card ? `${tCard.sym} ${esc(customAiFalData.tarot_card)}` : `${tCard.sym} ${esc(tCard.name)}`;
  const tarotMsgDisp = customAiFalData?.tarot_msg || tCard.msg;
  const astralMsgDisp = customAiFalData?.astral_msg || `${aRead.msg} (${tr("عنصر برج شما:","توخمی بورجەکەت:","Zodiac element:")} ${elemDisp})`;

  document.getElementById("falContent").innerHTML=`
    <div data-reorder-group="fal" data-reorder-item="falDaily" style="background:var(--sub);padding:12px;border-radius:15px;line-height:1.85;font-size:12.5px;border:1px solid var(--brd)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b style="color:var(--pri)">🌟 ${tr("طالع روزانه شما","طالع و بەختی ئەمڕۆت","Your Daily Horoscope")}</b>
        ${aiBadge}
      </div>
      <div style="margin-bottom:8px"><b>${tr("• کلی:","• گشتی:","• Overview:")}</b> ${esc(gDisp)}</div>
      <div style="margin-bottom:8px"><b>${tr("• کار و مالی:","• کار و دارایی:","• Work & Money:")}</b> ${esc(wDisp)}</div>
      <div><b>${tr("• روابط و احساسات:","• پەیوەندی و هەست:","• Relationships:")}</b> ${esc(eDisp)}</div>
    </div>

    <div data-reorder-group="fal" data-reorder-item="falAstral" style="background:var(--sub);padding:12px;border-radius:15px;line-height:1.85;font-size:12.5px;border:1px solid var(--brd)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <b style="color:var(--pri)">🌌 ${tr("پیام صور فلکی و برج شما","پەیامی ئەستێرە و بورجەکەت","Celestial & Zodiac Reading")}</b>
        <span class="cat-pill">${z.sym} ${esc(signDisp)}</span>
      </div>
      <div style="font-size:11.5px;color:var(--sec);margin-bottom:4px">${esc(aRead.title)} • ${tr("رنگ مناسب:","ڕەنگی گونجاو:","Lucky Color:")} <b>${esc(luckyCol)}</b></div>
      <span>${esc(astralMsgDisp)}</span>
    </div>

    <div data-reorder-group="fal" data-reorder-item="falTarot" style="background:var(--sub);padding:12px;border-radius:15px;line-height:1.85;font-size:12.5px;border:1px solid var(--brd)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <b style="color:var(--grn)">🃏 ${tr("فال کارت تاروت امروز","فاڵی کارتی تارۆتی ئەمڕۆ","Today's Tarot Card")}</b>
        <span class="cat-pill">${tarotTitleDisp}</span>
      </div>
      <span>${esc(tarotMsgDisp)}</span>
    </div>

    <div data-reorder-group="fal" data-reorder-item="falHafez" style="background:var(--pri-bg);border:1px solid var(--pri);padding:12px;border-radius:15px;line-height:1.9;font-size:12.5px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b style="color:var(--pri)">📜 ${tr("فال حافظ • " + hafezObj.sourceLabel,"فاڵی حافز • " + hafezObj.sourceLabel,"Hafez Omen • " + hafezObj.sourceLabel)}</b>
        <button class="ibtn" style="height:24px;padding:0 8px;font-size:11.5px;border-radius:8px" data-action="refreshFalSeed">🔄 ${tr("نیت مجدد","نیەتی نوێ","New Omen")}</button>
      </div>
      <div style="font-weight:700;text-align:center;padding:5px 6px;color:var(--txt);background:var(--card);border-radius:10px;border:1px solid var(--brd)">«${esc(beytDisp)}»</div>
      <div style="font-size:12px;color:var(--txt);margin-top:8px;line-height:1.85"><b>${tr("تعبیر ساده و قابل فهم:","تێگەیشتنی سادە:","Plain Meaning:")}</b> ${esc(tabirDisp)}</div>
    </div>
  `;
  if (typeof applySavedCardOrders === "function") applySavedCardOrders();
  if (animate) {
    try {
      const fc = document.getElementById("falContent");
      const fb = document.getElementById("falBadges");
      clearTimeout(window.__falMagicCleanup);
      [fc, fb].forEach(box => {
        if (!box) return;
        box.classList.remove("fal-magic-enter", "fal-magic-glow");
        void box.offsetWidth;
        box.classList.add("fal-magic-enter", "fal-magic-glow");
      });
      window.__falMagicCleanup = setTimeout(() => {
        [fc, fb].forEach(box => {
          if (box) box.classList.remove("fal-magic-enter", "fal-magic-glow");
        });
      }, 720);
    } catch (e) {}
  }
}

// Deferred: initPwaInstallAndSw is defined in app.js, which loads after this module
window.addEventListener("DOMContentLoaded",function(){if(typeof initPwaInstallAndSw==="function")initPwaInstallAndSw()});
// Splash screen title & subtitle are pre-hydrated synchronously in index.html for zero-flicker boot

// Automatic GitHub Pages / Web Update Checker (detects new commits/updates without manual cache clear)
(function(){
  if (window.AndroidBridge || location.hostname === "appassets.androidplatform.net" || location.protocol === "file:" || window.__SMARTCAL_PLATFORM__ === "chrome" || window.__SMARTCAL_PLATFORM__ === "windows" || !("serviceWorker" in navigator) || !navigator.serviceWorker) return;
  let reloading = false;
  const triggerSeamlessReload = () => {
    if (reloading) return;
    reloading = true;
    try { sessionStorage.setItem("smartcal_just_updated", "1"); } catch(e){}
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    triggerSeamlessReload();
  });

  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data && e.data.type === "SW_UPDATED") {
      triggerSeamlessReload();
    }
  });

  let knownStamp = localStorage.getItem("smartcal_remote_stamp") || "";
  let lastRuCheckMs = 0;
  const checkRemoteUpdate = async () => {
    if (document.hidden || window.__SMARTCAL_PLATFORM__ === "chrome" || window.__SMARTCAL_PLATFORM__ === "windows") return;
    if ((typeof isAndroidAppEnv === "function" && isAndroidAppEnv()) || location.hostname === "appassets.androidplatform.net" || (location.protocol !== "https:" && location.protocol !== "http:")) return;
    if (Date.now() - lastRuCheckMs < 60000) return;
    lastRuCheckMs = Date.now();
    try {
      const vResp = await fetch("./version.json?_v=" + Date.now(), { cache: "no-store" }).catch(() => null);
      let stamp = "";
      if (vResp && vResp.ok) {
        const vText = await vResp.text();
        stamp = "ver:" + vText.trim();
      } else {
        const resp = await fetch("./index.html?_chk=" + Date.now(), { cache: "no-store" });
        if (!resp || !resp.ok) return;
        const etag = resp.headers.get("etag") || "";
        const lastMod = resp.headers.get("last-modified") || "";
        const text = await resp.text();
        let h = 0;
        for (let i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
        stamp = `${etag}|${lastMod}|${text.length}:${h}`;
      }
      if (knownStamp && stamp !== knownStamp) {
        knownStamp = stamp;
        localStorage.setItem("smartcal_remote_stamp", stamp);
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) {
          if (r.waiting) r.waiting.postMessage({ type: "SKIP_WAITING" });
          await r.update().catch(() => {});
        }
        triggerSeamlessReload();
      } else {
        knownStamp = stamp;
        localStorage.setItem("smartcal_remote_stamp", stamp);
      }
    } catch(e){}
  };

  let _justUpd = null; try { _justUpd = sessionStorage.getItem("smartcal_just_updated"); } catch(e){} if (_justUpd === "1") {
    sessionStorage.removeItem("smartcal_just_updated");
    window.addEventListener("DOMContentLoaded", () => {
      const toast = document.createElement("div");
      toast.style.cssText = "position:fixed;bottom:78px;left:50%;transform:translateX(-50%);z-index:120;background:var(--pri);color:var(--onpri);padding:8px 14px;border-radius:999px;font-size:11.5px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,0.22);white-space:nowrap";
      toast.textContent = tr("✅ نسخه جدید برنامه از گیت‌هاب اعمال شد","✅ وەشانی نوێی ئەپ لە گیت‌هاب جێبەجێ کرا","✅ New app update applied from GitHub");
      document.body.appendChild(toast);
      setTimeout(() => toast.remove(), 2600);
    }, { once: true });
  }
  setTimeout(checkRemoteUpdate, 1000);
  setInterval(checkRemoteUpdate, 300000);
  let _lastRuChkMs = 0;
  const _debouncedRuChk = () => {
    if (Date.now() - _lastRuChkMs < 30000) return;
    _lastRuChkMs = Date.now();
    checkRemoteUpdate();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") _debouncedRuChk();
  });
  window.addEventListener("focus", _debouncedRuChk);
})();
