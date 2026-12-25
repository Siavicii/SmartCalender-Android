// SmartCal calendar core: Jalali/Gregorian conversion math.
// Extracted from app.js (Phase 3 modularization, step 1). Loaded before
// app.js; defines globals used across the app. Covered by
// tests/calendar-core.test.mjs — keep behavior identical when editing.

const div=(a,b)=>~~(a/b),mod=(a,b)=>a-~~(a/b)*b;

// Jalali & Gregorian Math
function jalCal(jy){const br=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];let gy=jy+621,leapJ=-14,jp=br[0],jm,jump,leap,n,i;for(i=1;i<br.length;i++){jm=br[i];jump=jm-jp;if(jy<jm)break;leapJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm}n=jy-jp;leapJ+=div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)leapJ++;let leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150,march=20+leapJ-leapG;if(jump-n<6)n=n-jump+div(jump+4,33)*33;leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return{leap,gy,march}}
const isLeap=y=>jalCal(y).leap===0;
const mLen=(y,m)=>m<=6?31:m<=11?30:isLeap(y)?30:29;
const isValidJalaliDate=(y,m,d)=>Number.isInteger(y)&&Number.isInteger(m)&&Number.isInteger(d)&&m>=1&&m<=12&&d>=1&&d<=mLen(y,m);
const isValidGregorianDate=(y,m,d)=>{if(!Number.isInteger(y)||!Number.isInteger(m)||!Number.isInteger(d)||m<1||m>12||d<1)return false;const leap=(y%4===0&&y%100!==0)||y%400===0;return d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1]};
const g2d=(gy,gm,gd)=>{let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752};
function d2g(jdn){let j=4*jdn+139361631;j+=div(div(4*jdn+183187720,146097)*3,4)*4-3908;let i=div(mod(j,1461),4)*5+308,gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1,gy=div(j,1461)-100100+div(8-gm,6);return{gy,gm,gd}}
function j2d(jy,jm,jd){const r=jalCal(jy);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1}
function d2j(jdn){let gy=d2g(jdn).gy,jy=gy-621,r=jalCal(jy),k=jdn-g2d(gy,3,r.march),jm,jd;if(k>=0){if(k<=185)return{jy,jm:1+div(k,31),jd:mod(k,31)+1};k-=186}else{jy--;k+=179;if(r.leap===1)k++}return{jy,jm:7+div(k,30),jd:mod(k,30)+1}}
const toG=(y,m,d)=>d2g(j2d(y,m,d)),toJ=(y,m,d)=>d2j(g2d(y,m,d));
const wDay=(y,m,d)=>{const g=toG(y,m,d);return(new Date(g.gy,g.gm-1,g.gd).getDay()+1)%7};

// --- Date-key helpers (extracted from app.js, Phase 3 step 4) ---
function normJalaliDateKey(raw) {
  const s = String(raw || "")
    .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\//g, "-")
    .trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? `${parseInt(m[1], 10)}-${parseInt(m[2], 10)}-${parseInt(m[3], 10)}` : "";
}
function normMonthDayKey(raw) {
  const s = String(raw || "")
    .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\//g, "-")
    .trim();
  const m = s.match(/^(\d{1,2})-(\d{1,2})$/);
  return m ? `${parseInt(m[1], 10)}-${parseInt(m[2], 10)}` : "";
}

function expandMultidayEmergencyKeys(baseKey, title, reason) {
  const keys = [baseKey];
  const m = /^(\d+)-(\d+)-(\d+)$/.exec(String(baseKey || ""));
  if (!m) return keys;
  const y0 = Number(m[1]), m0 = Number(m[2]), d0 = Number(m[3]);
  const maxD = mLen(y0, m0);
  const pushK = k => { if (k && !keys.includes(k)) keys.push(k); };
  const addDays = (yS, mS, dS, delta) => {
    let y = yS, mo = mS, d = dS;
    for (let i = 0; i < delta; i++) {
      d++;
      if (d > mLen(y, mo)) { d = 1; mo++; if (mo > 12) { mo = 1; y++; } }
    }
    return `${y}-${mo}-${d}`;
  };
  const txt = `${title || ""} ${reason || ""}`
    .replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
    .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").replace(/\s+/g, " ");

  const jmMap = { "فروردین":1,"اردیبهشت":2,"خرداد":3,"تیر":4,"مرداد":5,"شهریور":6,"مهر":7,"آبان":8,"آذر":9,"دی":10,"بهمن":11,"اسفند":12 };
  const jmPat = Object.keys(jmMap).join("|");

  // 1) Month-crossing range: "29 آذر تا 2 دی" / "29 آذر لغایت 2 دی"
  const mc = txt.match(new RegExp(`(?:^|\\s)(\\d{1,2})\\s*(${jmPat})\\s*(?:تا|الی|لغایت)\\s*(\\d{1,2})\\s*(${jmPat})(?:\\s|،|$)`));
  if (mc) {
    const da = Number(mc[1]), ma = jmMap[mc[2]], db = Number(mc[3]), mb = jmMap[mc[4]];
    const ya = y0, yb = mb < ma ? y0 + 1 : y0;
    const endK = `${yb}-${mb}-${db}`;
    pushK(`${ya}-${ma}-${da}`);
    for (let step = 1; step <= 14; step++) {
      const nxt = addDays(ya, ma, da, step);
      pushK(nxt);
      if (nxt === endK) break;
    }
  }
  // 2) Same-month range: "14 تا 17" / "14 الی 17" / "14 لغایت 17"
  for (const rm of txt.matchAll(/\b(\d{1,2})\s*(?:تا|الی|لغایت)\s*(\d{1,2})\b/g)) {
    const a = Number(rm[1]), b = Number(rm[2]);
    if (a >= 1 && a < b && b <= maxD && (b - a) <= 10) {
      for (let dd = a; dd <= b; dd++) pushK(`${y0}-${m0}-${dd}`);
    }
  }
  // 3) Comma/conjunction day lists: "14، 15 و 16 آذر" or "17 و 18 آذر"
  for (const lm of txt.matchAll(/\b(\d{1,2})(?:\s*[،,]\s*(\d{1,2}))*\s*و\s*(\d{1,2})\b/g)) {
    const nums = (lm[0].match(/\d{1,2}/g) || []).map(Number);
    if (nums.length >= 2 && nums.every(n => n >= 1 && n <= maxD) && (Math.max(...nums) - Math.min(...nums)) <= 6) {
      nums.forEach(dd => pushK(`${y0}-${m0}-${dd}`));
    }
  }
  // 4) Weekday pairs/ranges: strip compound weekdays first so "سه شنبه" NEVER falsely matches standalone "شنبه"
  const txtNoCompoundWd = txt.replace(/(?:یک|دو|سه|چهار|پنج)\s*شنبه/g, " ");
  const wdPats = [
    [0, () => /(?:^|\s)شنبه(?:\s|،|,|$)/.test(txtNoCompoundWd)],
    [1, () => /یک\s*شنبه/.test(txt)],
    [2, () => /دو\s*شنبه/.test(txt)],
    [3, () => /سه\s*شنبه/.test(txt)],
    [4, () => /چهار\s*شنبه/.test(txt)],
    [5, () => /پنج\s*شنبه/.test(txt)]
  ];
  const foundWds = wdPats.filter(([, fn]) => fn()).map(([i]) => i);
  if (foundWds.length >= 2) {
    const span = Math.max(...foundWds) - Math.min(...foundWds);
    if (span >= 1 && span <= 5) {
      for (let step = 1; step <= span; step++) pushK(addDays(y0, m0, d0, step));
    }
  }
  // 5) Relative phrases: "امروز، فردا و پس فردا" / "امروز و فردا" / "فردا و پس فردا"
  if (/امروز\s*[،,]\s*فردا\s*و\s*پس\s*فردا/.test(txt)) {
    for (const step of [1, 2]) pushK(addDays(y0, m0, d0, step));
  } else if (/(?:امروز\s*و\s*فردا|فردا\s*و\s*پس\s*فردا)/.test(txt) && keys.length === 1) {
    pushK(addDays(y0, m0, d0, 1));
  }
  // 6) End-of-week: "تا پایان هفته" / "تا آخر هفته" / "کل هفته" (exact weekday aware)
  if (/(?:تا\s*(?:پایان|آخر|انتهای)\s*هفته|کل\s*هفته|در\s*طول\s*هفته)/.test(txt) && keys.length === 1) {
    let span = 2;
    try {
      const satIdx = wDay(y0, m0, d0); // Sat=0 .. Fri=6
      const endWd = satIdx <= 3 ? 4 : 5;
      span = Math.max(1, Math.min(5, endWd - satIdx));
    } catch (e) {}
    for (let step = 1; step <= span; step++) pushK(addDays(y0, m0, d0, step));
  }
  // 7) End-of-month: "تا پایان ماه" / "تا آخر آذر/دی/..."
  if (new RegExp(`تا\\s*(?:پایان|آخر|انتهای)\\s*(?:ماه|${jmPat})`).test(txt) && keys.length === 1) {
    const remDays = Math.min(14, Math.max(0, maxD - d0));
    for (let step = 1; step <= remDays; step++) pushK(addDays(y0, m0, d0, step));
  }
  // 8) Explicit duration: "دو روز", "سه روز", "48 ساعت", "72 ساعت", "یک هفته"
  if (keys.length === 1) {
    if (/(?:یک|1)\s*هفته|(?:هفت|7)\s*روز/.test(txt)) {
      for (let step = 1; step <= 6; step++) pushK(addDays(y0, m0, d0, step));
    } else if (/(?:^|\s)72\s*ساعت(?:\s|$)/.test(txt)) {
      for (const step of [1, 2]) pushK(addDays(y0, m0, d0, step));
    } else if (/(?:^|\s)48\s*ساعت(?:\s|$)/.test(txt)) {
      pushK(addDays(y0, m0, d0, 1));
    } else {
      const durM = txt.match(/(?:^|\s)(دو|2|سه|3|چهار|4|پنج|5)\s*روز(?:\s|$)/);
      if (durM) {
        const cnt = { "دو": 2, "2": 2, "سه": 3, "3": 3, "چهار": 4, "4": 4, "پنج": 5, "5": 5 }[durM[1]] || 1;
        for (let step = 1; step < cnt; step++) pushK(addDays(y0, m0, d0, step));
      }
    }
  }
  return keys;
}

function nextJalaliDay(jy, jm, jd) {
  const len = mLen(jy, jm);
  if (jd < len) return { jy, jm, jd: jd + 1 };
  if (jm < 12) return { jy, jm: jm + 1, jd: 1 };
  return { jy: jy + 1, jm: 1, jd: 1 };
}

// --- Vernal equinox + year animal (extracted from app.js) ---
// ====== لحظه تحویل سال (اعتدال بهاری دقیق نجومی) و حیوان سال (۱۲ حیوان تقویم شرق آسیا و ایران) ======
const YEAR_ANIMALS_12 = [
  { fa: "موش (موش)", ku: "مشک", en: "Rat", ico: "🐭" },
  { fa: "گاو (بقر)", ku: "گا", en: "Ox", ico: "🐮" },
  { fa: "ببر (پلنگ)", ku: "پڵنگ", en: "Tiger", ico: "🐯" },
  { fa: "خرگوش", ku: "کەروێشک", en: "Rabbit", ico: "🐰" },
  { fa: "نهنگ (اژدها)", ku: "نەهەنگ", en: "Dragon", ico: "🐲" },
  { fa: "مار", ku: "مار", en: "Snake", ico: "🐍" },
  { fa: "اسب", ku: "ئەسپ", en: "Horse", ico: "🐴" },
  { fa: "گوسفند (بز)", ku: "مەڕ", en: "Goat", ico: "🐐" },
  { fa: "میمون (حمدونه)", ku: "مەیموون", en: "Monkey", ico: "🐵" },
  { fa: "مرغ (خروس)", ku: "کەڵەشێر", en: "Rooster", ico: "🐔" },
  { fa: "سگ", ku: "سەگ", en: "Dog", ico: "🐶" },
  { fa: "خوک", ku: "بەراز", en: "Pig", ico: "🐷" }
];

// Official Iranian Calendar Reference Table + Full 24-Term Meeus Astronomical Equinox Fallback (IRST UTC+03:30)
const OFFICIAL_TAHVIL_IRST = {
  1400: { jm: 12, jd: 30, jyRef: 1399, h: 13, m: 7,  s: 28 },
  1401: { jm: 12, jd: 29, jyRef: 1400, h: 19, m: 3,  s: 26 },
  1402: { jm: 1,  jd: 1,  jyRef: 1402, h: 0,  m: 54, s: 28 },
  1403: { jm: 1,  jd: 1,  jyRef: 1403, h: 6,  m: 36, s: 26 },
  1404: { jm: 12, jd: 30, jyRef: 1403, h: 12, m: 31, s: 30 },
  1405: { jm: 12, jd: 29, jyRef: 1404, h: 18, m: 15, s: 59 },
  1406: { jm: 12, jd: 29, jyRef: 1405, h: 23, m: 54, s: 43 },
  1407: { jm: 1,  jd: 1,  jyRef: 1407, h: 5,  m: 47, s: 8  },
  1408: { jm: 1,  jd: 1,  jyRef: 1408, h: 11, m: 31, s: 42 },
  1409: { jm: 12, jd: 30, jyRef: 1408, h: 17, m: 21, s: 54 },
  1410: { jm: 12, jd: 29, jyRef: 1409, h: 23, m: 11, s: 7  }
};

function getYearAnimalInfo(jy) {
  // 1405 is Year of the Horse (اسب - index 6): (1405 - 1399) % 12 = 6
  const idx = (((jy - 1399) % 12) + 12) % 12;
  return YEAR_ANIMALS_12[idx];
}

function calcVernalEquinoxIRST(jy) {
  if (OFFICIAL_TAHVIL_IRST[jy]) {
    const o = OFFICIAL_TAHVIL_IRST[jy];
    const g = toG(o.jyRef, o.jm, o.jd);
    return {
      targetJy: jy,
      jy: o.jyRef, jm: o.jm, jd: o.jd,
      gy: g.gy, gm: g.gm, gd: g.gd,
      h: o.h, m: o.m, s: o.s
    };
  }
  // Full 24-term Jean Meeus Astronomical Algorithm for March Equinox (Table 27.B & 27.C)
  const gy = jy + 621;
  const Y = (gy - 2000) / 1000;
  const Y2 = Y * Y, Y3 = Y2 * Y, Y4 = Y3 * Y;
  let JDE0 = 2451623.80984 + 365242.37404 * Y + 0.05169 * Y2 - 0.00411 * Y3 - 0.00057 * Y4;
  const T = (JDE0 - 2451545.0) / 36525;
  const W = 35999.373 * T - 2.47;
  const dL = 1 + 0.0334 * Math.cos(W * Math.PI / 180) + 0.0007 * Math.cos(2 * W * Math.PI / 180);
  const terms = [
    [485,324.96,1934.136],[203,337.23,32964.467],[199,342.08,20.186],[182,27.85,445267.112],
    [156,73.14,45036.886],[136,171.52,22518.443],[77,222.54,65928.934],[74,296.72,3034.906],
    [70,243.58,9037.513],[58,119.81,33718.147],[52,297.17,150.678],[50,21.02,2281.226],
    [45,247.54,29929.562],[44,325.15,31555.956],[29,60.93,4443.417],[18,155.12,67555.328],
    [17,288.79,4562.452],[16,198.04,62894.029],[14,199.76,31436.921],[12,95.39,14577.848],
    [12,287.11,31931.756],[12,320.81,34777.259],[9,227.73,1222.114],[8,15.45,16859.074]
  ];
  let S = 0;
  for (let i = 0; i < terms.length; i++) {
    S += terms[i][0] * Math.cos((terms[i][1] + terms[i][2] * T) * Math.PI / 180);
  }
  JDE0 += (0.00001 * S) / dL;
  // Convert TT to UT (~69.2s deltaT) then to IRST (UTC + 3.5h)
  const unixMs = (JDE0 - 2440587.5) * 86400000 - 69200 + (3.5 * 3600000);
  const dt = new Date(unixMs);
  const uGy = dt.getUTCFullYear(), uGm = dt.getUTCMonth() + 1, uGd = dt.getUTCDate();
  const jEquiv = toJ(uGy, uGm, uGd);
  return {
    targetJy: jy,
    jy: jEquiv.jy, jm: jEquiv.jm, jd: jEquiv.jd,
    gy: uGy, gm: uGm, gd: uGd,
    h: dt.getUTCHours(), m: dt.getUTCMinutes(), s: dt.getUTCSeconds()
  };
}

function getEquinoxUtcMs(eq) {
  // eq.gy/gm/gd + eq.h/m/s are in IRST (UTC+03:30)
  return Date.UTC(eq.gy, eq.gm - 1, eq.gd, eq.h, eq.m, eq.s) - (3.5 * 3600000);
}
