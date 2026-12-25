// SmartCal name tables: months, weekdays, cities (fa/ku/en) + tiny getters.
// Extracted from app.js (Phase 3 modularization, step 3). Loaded before app.js.

const JM=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const KM=["خاکەلێوە","گوڵان","جۆزەردان","پووشپەڕ","گەلاوێژ","خەرمانان","ڕەزبەر","گەڵاڕێزان","سەرماوەز","بەفرانبار","ڕێبەندان","ڕەشەمە"];
const GM=["ژانویه (۱)","فوریه (۲)","مارس (۳)","آوریل (۴)","می (۵)","ژوئن (۶)","ژوئیه (۷)","اوت (۸)","سپتامبر (۹)","اکتبر (۱۰)","نوامبر (۱۱)","دسامبر (۱۲)"];
const GM_EN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const WD=["یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه","شنبه"];
const WD_SAT_FA=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه"];
const WD_SAT_KU=["شەممە","یەکشەممە","دووشەممە","سێشەممە","چوارشەممە","پێنجشەممە","هەینی"];
const WD_SAT_EN=["Saturday","Sunday","Monday","Tuesday","Wednesday","Thursday","Friday"];
const WD_SUN_EN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const WD_SHORT_FA=["ش","ی","د","س","چ","پ","ج"];
const WD_SHORT_KU=["ش","ی","د","س","چ","پ","هـ"];
const WD_SHORT_EN=["Sat","Sun","Mon","Tue","Wed","Thu","Fri"];
const JM_EN=["Farvardin","Ordibehesht","Khordad","Tir","Mordad","Shahrivar","Mehr","Aban","Azar","Dey","Bahman","Esfand"];
const KM_EN=["Xakelêwe","Gullan","Cozerdan","Pûşper","Gelawêj","Xermanan","Rezber","Gelarêzan","Sermawez","Befranbar","Rêbendan","Reşeme"];
const CITY_EN_MAP={"تهران":"Tehran","سنندج (سنە)":"Sanandaj","سنندج":"Sanandaj","مهاباد":"Mahabad","کرمانشاه (کرماشان)":"Kermanshah","کرمانشاه":"Kermanshah","ایلام":"Ilam","سقز":"Saqqez","بوکان":"Bukan","مریوان":"Marivan","بانه":"Baneh","ارومیه (ورمێ)":"Urmia","ارومیه":"Urmia","مشهد":"Mashhad","اصفهان":"Isfahan","شیراز":"Shiraz","تبریز":"Tabriz","کرج":"Karaj","اهواز":"Ahvaz","رشت":"Rasht","قم":"Qom","یزد":"Yazd","کرمان":"Kerman","ساری":"Sari","همدان":"Hamadan","قزوین":"Qazvin","اراک":"Arak","زنجان":"Zanjan","اردبیل":"Ardabil","بندرعباس":"Bandar Abbas","بوشهر":"Bushehr","زاهدان":"Zahedan","گرگان":"Gorgan","خرم‌آباد":"Khorramabad","سمنان":"Semnan","بیرجند":"Birjand","بجنورد":"Bojnord","شهرکرد":"Shahrekord","یاسوج":"Yasuj","کاشان":"Kashan","دزفول":"Dezful","آبادان":"Abadan","اربیل (هەولێر)":"Erbil","سلیمانیه (سلێمانی)":"Sulaymaniyah","مکان فعلی":"Current Location"};
const trCity=c=>{
  const l=(typeof cfg!=="undefined"&&cfg?.lang)||"fa";
  if(l==="en") return CITY_EN_MAP[c]||c;
  return c;
};
const getJM=()=>((typeof cfg!=="undefined"&&cfg?.lang==="en")?JM_EN:JM);
const getJMLang=()=>((typeof cfg!=="undefined"&&cfg?.lang==="ku")?KM:getJM());
const getKM=()=>((typeof cfg!=="undefined"&&cfg?.lang==="en")?KM_EN:KM);
const getWD_SAT=()=>{
  const l=(typeof cfg!=="undefined"&&cfg?.lang)||"fa";
  return l==="en"?WD_SAT_EN:(l==="ku"?WD_SAT_KU:WD_SAT_FA);
};
