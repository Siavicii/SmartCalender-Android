#!/usr/bin/env python3
"""
SmartCal AI Calendar & Emergency Holiday Updater (v70+)
1) Automatically checks time.ir for the current Jalali year and next year (امسال و سال آینده)
   and reconciles official holidays & occasions in holidays.json.
2) Scans official Iranian news RSS feeds every 3 hours and detects confirmed emergency
   closures via Gemini API (auto-discovering available models via ListModels).
"""
import datetime
import email.utils
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

RSS_FEEDS = [
    # Fresh last-24h Persian Google News feeds (capture breaking Tehran & nationwide closures within minutes)
    ("گوگل‌نیوز تهران", "https://news.google.com/rss/search?q=" + urllib.parse.quote("مدارس تهران غیرحضوری OR مجازی OR تعطیل when:1d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    ("گوگل‌نیوز ادارات تهران", "https://news.google.com/rss/search?q=" + urllib.parse.quote("تعطیلی تهران فردا OR دورکاری تهران when:1d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    ("گوگل‌نیوز سراسری", "https://news.google.com/rss/search?q=" + urllib.parse.quote("تعطیلی سراسری OR تعطیلی کل کشور OR تعطیلی ادارات فردا when:1d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    # Official administrative & legal directives source (Shenasnameh Qanoun - shenasname.ir)
    ("شناسنامه قانون", "https://shenasname.ir/feed/"),
    ("شناسنامه قانون (گوگل‌نیوز)", "https://news.google.com/rss/search?q=" + urllib.parse.quote("site:shenasname.ir تعطیل OR تعطیلی OR دورکاری OR غیرحضوری when:2d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    ("گوگل‌نیوز استان‌ها", "https://news.google.com/rss/search?q=" + urllib.parse.quote("تعطیلی مدارس فردا OR غیرحضوری شدن مدارس when:1d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    ("گوگل‌نیوز تعطیلات چندروزه", "https://news.google.com/rss/search?q=" + urllib.parse.quote("(تعطیلی OR غیرحضوری OR مجازی) (لغایت OR تا پایان هفته OR تا آخر ماه OR دو روز OR سه روز OR تمدید) when:2d") + "&hl=fa&gl=IR&ceid=IR:fa"),
    # Dedicated Social / Domestic feeds (where closure notices are published without sports/politics clutter)
    ("ایسنا اجتماعی", "https://www.isna.ir/rss/tp/9"),
    ("مهر اجتماعی", "https://www.mehrnews.com/rss/tp/6"),
    ("ایرنا اجتماعی", "https://www.irna.ir/rss/tp/32"),
    ("تسنیم اجتماعی", "https://www.tasnimnews.com/fa/rss/feed/0/7/2/%D8%A7%D8%AC%D8%AA%D9%85%D8%A7%D8%B9%DB%8C"),
    # General major agency feeds
    ("ایرنا", "https://www.irna.ir/rss"),
    ("ایسنا", "https://www.isna.ir/rss"),
    ("خبرگزاری مهر", "https://www.mehrnews.com/rss"),
    ("خبرآنلاین", "https://www.khabaronline.ir/rss"),
    ("تابناک", "https://www.tabnak.ir/fa/rss/allnews"),
    ("فرارو", "https://fararu.com/fa/rss/allnews"),
    ("باشگاه خبرنگاران", "https://www.yjc.ir/fa/rss/allnews"),
]

STRONG_CLOSURE_KW = [
    "تعطیل شد", "تعطیل شدند", "تعطیل است", "تعطیل اعلام شد", "تعطیل گردید",
    "تعطیلی سراسری", "تعطیلی کل کشور", "سراسر کشور تعطیل", "تعطیلی عمومی",
    "تعطیلی بانک", "فردا تعطیل", "هیئت دولت", "تصویب دولت",
    "تعطیلی مدارس", "تعطیلی ادارات", "تعطیلی دانشگاه", "تعطیلی استان", "تعطیلی تهران",
    "غیرحضوری شد", "غیرحضوری شدند", "غیرحضوری است", "غیرحضوری برگزار", "غیرحضوری خواهد",
    "آموزش غیرحضوری", "غیرحضوری شدن",
    "مجازی شد", "مجازی شدند", "مجازی است", "مجازی برگزار", "آموزش مجازی",
    "در بستر شاد", "شبکه شاد", "سامانه شاد",
    "دورکاری", "کمیته اضطرار", "کارگروه اضطرار", "مدارس و ادارات", "ادارات و مدارس",
    "زوج و فرد", "زوج وفرد", "طرح ترافیک", "محدودیت ترافیکی",
]

WEAK_CONTEXT_KW = [
    "تعطیل", "تعطیلی", "غیرحضوری", "مجازی", "آلودگی هوا",
    "برودت هوا", "مدیریت مصرف", "بارش برف", "آنفلوآنزا", "پیش دبستانی", "مهدکودک",
]

CLOSURE_GATE_KW = (
    "تعطیل", "غیرحضوری", "مجازی", "دورکاری",
    "کمیته اضطرار", "کارگروه اضطرار", "شبکه شاد", "بستر شاد",
    "زوج و فرد", "زوج وفرد", "طرح ترافیک", "محدودیت ترافیکی",
)

PRIORITY_REGION_KW = ["تهران", "پایتخت", "سراسری", "کل کشور", "البرز", "کرج"]

TIME_IR_HOME = "https://www.time.ir/"
TIME_IR_YEAR_URL = "https://www.time.ir/fa/eventyear-%D8%AA%D9%82%D9%88%DB%8C%D9%85-%D8%B3%D8%A7%D9%84%DB%8C%D8%A7%D9%86%D9%87"
TIME_IR_CHECK_INTERVAL_SEC = 7 * 86400  # Re-verify weekly (only for future years not yet verified)

VERIFIED_IR_OFFICIAL_YEARS = {
    "1405": {
        "1-1": [
            [
                "عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ],
        "1-2": [
            [
                "تعطیل به مناسبت عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ],
        "1-25": [
            [
                "شهادت امام جعفر صادق (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "1-30": [
            [
                "ولادت حضرت معصومه (س) و روز دختر",
                0
            ]
        ],
        "2-9": [
            [
                "ولادت امام رضا (ع)",
                0
            ]
        ],
        "2-28": [
            [
                "سالروز ازدواج حضرت علی (ع) و حضرت فاطمه (س) و روز ازدواج",
                0
            ]
        ],
        "3-5": [
            [
                "روز عرفه (روز نیایش)",
                0
            ]
        ],
        "3-6": [
            [
                "عید سعید قربان (تعطیل رسمی)",
                1
            ]
        ],
        "3-14": [
            [
                "عید سعید غدیر خم (تعطیل رسمی)",
                1
            ]
        ],
        "4-3": [
            [
                "تاسوعای حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "4-4": [
            [
                "عاشورای حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "5-13": [
            [
                "اربعین حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "5-21": [
            [
                "رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "5-22": [
            [
                "شهادت امام رضا (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "5-30": [
            [
                "شهادت امام حسن عسکری (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "6-8": [
            [
                "ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "8-22": [
            [
                "شهادت حضرت فاطمه زهرا (س) (تعطیل رسمی)",
                1
            ]
        ],
        "9-9": [
            [
                "ولادت حضرت فاطمه زهرا (س) و روز زن و مادر",
                0
            ]
        ],
        "9-20": [
            [
                "ولادت امام محمد باقر (ع)",
                0
            ]
        ],
        "9-22": [
            [
                "شهادت امام علی النقی (ع)",
                0
            ]
        ],
        "9-29": [
            [
                "ولادت امام محمد تقی (ع)",
                0
            ]
        ],
        "10-2": [
            [
                "ولادت امام علی (ع) و روز پدر (تعطیل رسمی)",
                1
            ]
        ],
        "10-4": [
            [
                "وفات حضرت زینب (س)",
                0
            ]
        ],
        "10-16": [
            [
                "مبعث حضرت رسول اکرم (ص) (تعطیل رسمی)",
                1
            ]
        ],
        "11-4": [
            [
                "ولادت حضرت قائم (عج) / نیمه شعبان (تعطیل رسمی)",
                1
            ]
        ],
        "12-9": [
            [
                "شهادت امام علی (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "12-19": [
            [
                "عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ],
        "12-20": [
            [
                "تعطیل به مناسبت عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ]
    },
    "1406": {
        "1-14": [
            [
                "شهادت امام جعفر صادق (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "1-19": [
            [
                "ولادت حضرت معصومه (س) و روز دختر",
                0
            ]
        ],
        "1-29": [
            [
                "ولادت امام رضا (ع)",
                0
            ]
        ],
        "2-18": [
            [
                "سالروز ازدواج حضرت علی (ع) و حضرت فاطمه (س) و روز ازدواج",
                0
            ]
        ],
        "2-26": [
            [
                "روز عرفه (روز نیایش)",
                0
            ]
        ],
        "2-27": [
            [
                "عید سعید قربان (تعطیل رسمی)",
                1
            ]
        ],
        "3-4": [
            [
                "عید سعید غدیر خم (تعطیل رسمی)",
                1
            ]
        ],
        "3-24": [
            [
                "تاسوعای حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "3-25": [
            [
                "عاشورای حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "5-3": [
            [
                "اربعین حسینی (تعطیل رسمی)",
                1
            ]
        ],
        "5-11": [
            [
                "رحلت حضرت رسول اکرم (ص) و شهادت امام حسن مجتبی (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "5-12": [
            [
                "شهادت امام رضا (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "5-20": [
            [
                "شهادت امام حسن عسکری (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "5-29": [
            [
                "ولادت حضرت رسول اکرم (ص) و امام جعفر صادق (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "8-11": [
            [
                "شهادت حضرت فاطمه زهرا (س) (تعطیل رسمی)",
                1
            ]
        ],
        "8-28": [
            [
                "ولادت حضرت فاطمه زهرا (س) و روز زن و مادر",
                0
            ]
        ],
        "9-21": [
            [
                "ولادت امام علی (ع) و روز پدر (تعطیل رسمی)",
                1
            ]
        ],
        "9-23": [
            [
                "وفات حضرت زینب (س)",
                0
            ]
        ],
        "10-5": [
            [
                "مبعث حضرت رسول اکرم (ص) (تعطیل رسمی)",
                1
            ]
        ],
        "10-23": [
            [
                "ولادت حضرت قائم (عج) / نیمه شعبان (تعطیل رسمی)",
                1
            ]
        ],
        "11-28": [
            [
                "شهادت امام علی (ع) (تعطیل رسمی)",
                1
            ]
        ],
        "12-8": [
            [
                "عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ],
        "12-9": [
            [
                "تعطیل به مناسبت عید سعید فطر (تعطیل رسمی)",
                1
            ]
        ]
    }
}

NON_HOLIDAY_TITLES_RE = re.compile(r"وفات\s+حضرت\s+زینب|وفات\s+حضرت\s+معصومه|وفات\s+حضرت\s+خدیجه|ولادت\s+حضرت\s+فاطمه|ولادت\s+حضرت\s+معصومه|ولادت\s+امام\s+رضا|ولادت\s+امام\s+باقر|ولادت\s+امام\s+محمد|شهادت\s+امام\s+علی\s+النقی|شهادت\s+امام\s+هادی|شهادت\s+امام\s+جواد|شهادت\s+امام\s+سجاد|شهادت\s+امام\s+باقر|روز\s+عرفه|روز\s+ازدواج")

# Minimal Jalali conversion (Gregorian -> Jalali)
def div(a, b): return int(a / b)
def mod(a, b): return a - int(a / b) * b

def jal_cal(jy):
    br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178]
    gy = jy + 621
    leap_j = -14
    jp = br[0]
    for i in range(1, len(br)):
        jm = br[i]
        jump = jm - jp
        if jy < jm:
            break
        leap_j += div(jump, 33) * 8 + div(mod(jump, 33), 4)
        jp = jm
    n = jy - jp
    leap_j += div(n, 33) * 8 + div(mod(n, 33) + 3, 4)
    if mod(jump, 33) == 4 and jump - n == 4:
        leap_j += 1
    leap_g = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150
    march = 20 + leap_j - leap_g
    if jump - n < 6:
        n = n - jump + div(jump + 4, 33) * 33
    leap = mod(mod(n + 1, 33) - 1, 4)
    if leap == -1:
        leap = 4
    return leap, gy, march

def g2d(gy, gm, gd):
    d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752

def g2j(gy, gm, gd):
    jdn = g2d(gy, gm, gd)
    jy = gy - 621
    leap, _, march = jal_cal(jy)
    jdn1f = g2d(gy, 3, march)
    k = jdn - jdn1f
    if k >= 0:
        if k <= 185:
            return jy, 1 + div(k, 31), mod(k, 31) + 1
        k -= 186
        return jy, 7 + div(k, 30), mod(k, 30) + 1
    jy -= 1
    k += 179
    if leap == 1:
        k += 1
    return jy, 7 + div(k, 30), mod(k, 30) + 1

def discover_gemini_models(api_key):
    url = "https://generativelanguage.googleapis.com/v1beta/models"
    req = urllib.request.Request(url, headers={"x-goog-api-key": api_key}, method="GET")
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    excluded = ("image", "audio", "tts", "embedding", "vision")
    candidates = []
    for m in data.get("models", []):
        name = m.get("name", "")
        methods = m.get("supportedGenerationMethods", [])
        low = name.lower()
        if "generateContent" in methods and "gemini" in low and not any(x in low for x in excluded):
            candidates.append(name.replace("models/", ""))
    lite_models = [c for c in candidates if "flash-lite" in c.lower()]
    flash_models = [c for c in candidates if "flash" in c.lower() and c not in lite_models]
    other_models = [c for c in candidates if c not in lite_models and c not in flash_models]
    ordered = lite_models + flash_models + other_models
    print("Available Gemini models:", ", ".join(ordered[:6]))
    return ordered

def call_gemini_json(api_key, models, prompt):
    payload = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"}
    }).encode("utf-8")

    last_err = None
    for model in models[:5]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json", "x-goog-api-key": api_key}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                res = json.loads(resp.read().decode("utf-8"))
            print(f"Using Gemini model: {model}")
            raw_text = res["candidates"][0]["content"]["parts"][0]["text"].strip()
            raw_text = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_text)
            return json.loads(raw_text)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")[:200]
            last_err = f"{model} -> HTTP {e.code}: {body}"
            print(f"Model {model} failed: HTTP {e.code}, trying next...")
            continue
        except Exception as e:
            last_err = f"{model} -> {e}"
            print(f"Model {model} error: {e}, trying next...")
            continue
    raise RuntimeError(f"Failed on discovered models. Last: {last_err}")

def strip_html_to_lines(html_text):
    # Remove scripts/styles and convert tags to line breaks
    txt = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html_text, flags=re.S | re.I)
    txt = re.sub(r"</?(li|div|p|tr|br|h[1-6])[^>]*>", "\n", txt, flags=re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    lines = []
    for ln in txt.splitlines():
        clean = re.sub(r"\s+", " ", ln).strip()
        if clean:
            lines.append(clean)
    return lines

def fetch_pnldev_calendar_for_year(year_int):
    """Reliable JSON API fallback (accessible from GitHub Actions IPs, exact Jalali + Hijri holidays)."""
    months_fa = [
        "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    ]
    headers = {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "application/json",
    }
    lines = []
    for m in range(1, 13):
        url = f"https://pnldev.com/api/calender?year={year_int}&month={m}"
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=12) as resp:
                payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
            days = payload.get("result") if isinstance(payload, dict) else None
            if not isinstance(days, dict):
                continue
            for d_str, info in days.items():
                if not isinstance(info, dict):
                    continue
                is_hol = bool(info.get("holiday"))
                evs = info.get("event") or []
                if isinstance(evs, list):
                    for ev in evs:
                        title = str(ev).strip()
                        if not title:
                            continue
                        prefix = "[تعطیل رسمی] " if is_hol else ""
                        lines.append(f"{prefix}{d_str} {months_fa[m - 1]}: {title}")
        except Exception:
            continue
    return lines


def fetch_github_persian_calendar_fallback():
    """Secondary GitHub-hosted fallback (official persian-calendar events.json, zero 403 risk)."""
    months_fa = [
        "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
    ]
    url = "https://raw.githubusercontent.com/persian-calendar/persian-calendar/main/PersianCalendar/src/main/res/raw/events.json"
    lines = []
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
        for item in data.get("Persian Calendar", []):
            if item.get("type") != "Iran":
                continue
            m = int(item.get("month", 0) or 0)
            d = int(item.get("day", 0) or 0)
            title = str(item.get("title", "")).strip()
            if 1 <= m <= 12 and 1 <= d <= 31 and title:
                prefix = "[تعطیل رسمی] " if item.get("holiday") else ""
                lines.append(f"{prefix}{d} {months_fa[m - 1]}: {title}")
    except Exception as e:
        print(f"Warning: GitHub persian-calendar fallback failed: {e}")
    return lines


def fetch_time_ir_text_for_year(year_int, is_current_year=False):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "fa-IR,fa;q=0.9,en;q=0.8",
        "Referer": "https://www.time.ir/",
    }
    collected = []

    # 1) Try pnldev.com structured JSON API first (fast, accurate, GitHub Actions friendly)
    pnl_lines = fetch_pnldev_calendar_for_year(year_int)
    if pnl_lines:
        print(f"Fetched {len(pnl_lines)} official events for {year_int} from pnldev.com API.")
        collected.extend(pnl_lines)

    # 2) Also try time.ir annual page (with clean browser headers) if pnldev returned little/nothing
    if len(collected) < 20:
        try:
            form = urllib.parse.urlencode({"Year": str(year_int)}).encode("utf-8")
            req = urllib.request.Request(
                TIME_IR_YEAR_URL,
                data=form,
                headers={**headers, "Content-Type": "application/x-www-form-urlencoded"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read().decode("utf-8", errors="ignore")
            raw = re.sub(r'class="[^"]*eventHoliday[^"]*"[^>]*>', '>[تعطیل رسمی] ', raw, flags=re.I)
            lines = strip_html_to_lines(raw)
            months = ("فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "امرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند")
            event_lines = [ln for ln in lines if any(m in ln for m in months) and len(ln) < 220]
            if event_lines:
                collected.extend(event_lines[:180])
        except Exception as e:
            print(f"Warning: time.ir eventyear fetch for {year_int} failed: {e}")

    # 3) Secondary GitHub-hosted fallback if both above failed
    if len(collected) < 15:
        gh_lines = fetch_github_persian_calendar_fallback()
        if gh_lines:
            print(f"Fetched {len(gh_lines)} events from GitHub persian-calendar fallback.")
            collected.extend(gh_lines)

    # Deduplicate preserving order
    seen, unique = set(), []
    for ln in collected:
        if ln not in seen:
            seen.add(ln)
            unique.append(ln)
    return "\n".join(unique[:260])

def sync_time_ir_calendar(api_key, models, data, current_jy, today_j):
    """Ensure verified years (1405, 1406) stay 100% exact and never polluted by LLM shifts;
    only fetch future unverified years (1407+) when needed."""
    changed = False
    meta = data.setdefault("_meta", {})

    # 1. Always enforce authoritative verified tables for 1405 & 1406 (purges any prior AI shifts like 9-2 / 9-4)
    for yr_str, clean_map in VERIFIED_IR_OFFICIAL_YEARS.items():
        if data.get(yr_str) != clean_map:
            data[yr_str] = json.loads(json.dumps(clean_map, ensure_ascii=False))
            changed = True
            print(f"Restored authoritative verified official calendar for year {yr_str}.")

    target_years = [y for y in (current_jy, current_jy + 1) if str(y) not in VERIFIED_IR_OFFICIAL_YEARS]
    if not target_years:
        if changed:
            meta["source"] = "SmartCal Verified Official + AI Emergency"
            meta["checked_years"] = sorted(VERIFIED_IR_OFFICIAL_YEARS.keys())
            meta["last_time_ir_check"] = today_j
            meta["last_time_ir_check_ts"] = int(time.time())
        return changed

    last_ts = int(meta.get("last_time_ir_check_ts", 0) or 0)
    now_ts = int(time.time())
    is_manual = (os.environ.get("GITHUB_EVENT_NAME", "") == "workflow_dispatch")
    missing_year = any(str(y) not in data or not data.get(str(y)) for y in target_years)

    if not is_manual and not missing_year and (now_ts - last_ts) < TIME_IR_CHECK_INTERVAL_SEC:
        print(f"Future-year calendar check skipped (last checked on {meta.get('last_time_ir_check', 'unknown')}).")
        return changed

    checked_ok = []
    for yr in target_years:
        yr_str = str(yr)
        snippet = fetch_time_ir_text_for_year(yr, is_current_year=(yr == current_jy))
        if not snippet or len(snippet) < 80:
            continue
        prompt = f"""
متن زیر برای سال {yr_str} شمسی استخراج شده است:

{snippet[:14000]}

وظیفه تو:
فقط **تعطیلات رسمی قمری ایران** و **مناسبت‌های مهم متغیر** سال {yr_str} را استخراج کن.
خروجی را دقیقاً به صورت JSON با کلید `"ماه-روز"` (مثلاً `"10-2"`) برگردان:
{{
  "10-2": [["ولادت امام علی (ع) و روز پدر (تعطیل رسمی)", 1]]
}}
قوانین سخت‌گیرانه:
- هرگز ماه‌ها را جابه‌جا نکن! فقط اگر نام ماه و روز دقیقاً در متن بالا هست ثبت کن.
- عدد دوم فقط برای تعطیلات رسمی واقعی قانون ایران برابر `1` باشد؛ وفات حضرت زینب، ولادت حضرت فاطمه و مناسبت‌های غیرتعطیل حتماً `0` باشند.
"""
        try:
            parsed = call_gemini_json(api_key, models, prompt)
        except Exception as e:
            print(f"Future-year Gemini check error for {yr_str}: {e}")
            continue

        if isinstance(parsed, dict) and parsed:
            yr_map = data.setdefault(yr_str, {})
            for dk, ev_list in parsed.items():
                if not re.match(r"^\d{1,2}-\d{1,2}$", str(dk)) or not isinstance(ev_list, list):
                    continue
                cur = yr_map.setdefault(str(dk), [])
                for ev in ev_list:
                    if isinstance(ev, list) and len(ev) >= 2 and isinstance(ev[0], str):
                        title = ev[0].strip()
                        is_hol = 1 if int(ev[1]) == 1 else 0
                        if NON_HOLIDAY_TITLES_RE.search(title):
                            is_hol = 0
                        if title and not any(x[0] == title for x in cur):
                            cur.append([title, is_hol])
                            changed = True
            checked_ok.append(yr_str)

    if checked_ok:
        meta["source"] = "SmartCal Verified Official + AI Emergency"
        meta["checked_years"] = sorted(set(list(VERIFIED_IR_OFFICIAL_YEARS.keys()) + checked_ok))
        meta["last_time_ir_check"] = today_j
        meta["last_time_ir_check_ts"] = now_ts
        changed = True

    return changed

def norm_fa_text(s):
    txt = str(s or "").replace("ي", "ی").replace("ك", "ک").replace("\u200f", "").replace("\u200e", "")
    return re.sub(r"\s+", " ", txt).strip()

def norm_fa_match(s):
    """Canonical matching form: unifies ZWNJ/spaces around غیرحضوری, آنفلوآنزا, پیش‌دبستانی, etc."""
    txt = norm_fa_text(s).replace("\u200c", " ")
    txt = re.sub(r"\s+", " ", txt)
    txt = re.sub(r"غیر\s+حضوری", "غیرحضوری", txt)
    txt = re.sub(r"آنفلوانزا|انفلوانزا|انفلوآنزا", "آنفلوآنزا", txt)
    txt = re.sub(r"پیش\s+دبستانی", "پیش دبستانی", txt)
    txt = re.sub(r"مهد\s+کودک", "مهدکودک", txt)
    txt = re.sub(r"پس\s+فردا", "پس‌فردا", txt)
    return txt.strip()

def parse_rss_pub_age_hours(pub_str):
    if not pub_str:
        return None
    try:
        dt = email.utils.parsedate_to_datetime(pub_str.strip())
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        now_utc = datetime.datetime.now(datetime.timezone.utc)
        return (now_utc - dt.astimezone(datetime.timezone.utc)).total_seconds() / 3600.0
    except Exception:
        return None

def fetch_relevant_news(extra_day_words=None):
    scored = []
    seen_titles = set()
    day_words = [norm_fa_match(w) for w in (list(extra_day_words or []) + ["فردا", "امروز", "پس‌فردا"])]
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
    }
    for source_name, url in RSS_FEEDS:
        per_feed = 0
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=12) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)
            for item in root.findall(".//item")[:85]:
                age_h = parse_rss_pub_age_hours(item.findtext("pubDate") or "")
                # Ignore stale news older than 36 hours (prevents old Google News results from polluting today)
                if age_h is not None and (age_h > 36.0 or age_h < -6.0):
                    continue

                raw_title = norm_fa_text(item.findtext("title") or "")
                raw_desc = norm_fa_text(re.sub(r"<[^>]+>", " ", (item.findtext("description") or "")))
                if not raw_title or len(raw_title) < 8:
                    continue

                m_title = norm_fa_match(raw_title)
                m_desc = norm_fa_match(raw_desc)
                sig = m_title[:48]
                if sig in seen_titles:
                    continue

                score = 0
                if any(kw in m_title for kw in STRONG_CLOSURE_KW):
                    score += 7
                if any(kw in m_desc for kw in STRONG_CLOSURE_KW):
                    score += 3
                if any(kw in m_title for kw in WEAK_CONTEXT_KW):
                    score += 2
                elif any(kw in m_desc for kw in WEAK_CONTEXT_KW):
                    score += 1

                if score < 2:
                    continue

                m_full = f"{m_title} — {m_desc[:260]}"
                if not any(kw in m_full for kw in CLOSURE_GATE_KW):
                    continue

                if source_name.startswith("شناسنامه قانون"):
                    score += 3  # High-trust source for official government office closures & circulars
                if any(rk in m_full for rk in PRIORITY_REGION_KW):
                    score += 4
                if any(dw in m_title for dw in day_words):
                    score += 1
                if age_h is not None and age_h <= 8.0:
                    score += 2  # Strongly boost breaking announcements from the last 8 hours

                age_tag = f" ({int(round(age_h))}h ago)" if age_h is not None and age_h >= 0 else ""
                seen_titles.add(sig)
                scored.append((score, -(age_h if age_h is not None else 12.0), f"[{source_name}{age_tag}] {raw_title} — {raw_desc[:240]}"))
                per_feed += 1
                if per_feed >= 15:
                    break
        except Exception as e:
            print(f"Warning: failed to fetch {source_name}: {e}")

    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    return [line for _, _, line in scored[:65]]

def main():
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("GEMINI_API_KEY secret is not set. Skipping AI scan.")
        return

    tehran_now = datetime.datetime.utcnow() + datetime.timedelta(hours=3, minutes=30)
    jy, jm, jd = g2j(tehran_now.year, tehran_now.month, tehran_now.day)
    today_j = f"{jy}-{jm}-{jd}"
    today_g = tehran_now.strftime("%Y-%m-%d")

    fa_weekdays = ["دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه", "یک‌شنبه"]
    fa_months = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
    def is_jalali_leap(y):
        return (((((y - (474 if y > 0 else 473)) % 2820) + 474 + 38) * 682) % 2816) < 682

    def jalali_month_len(y, m):
        if m <= 6:
            return 31
        if m <= 11:
            return 30
        return 30 if is_jalali_leap(y) else 29

    rel_labels = ["امروز", "فردا", "پس‌فردا", "۳ روز دیگر", "۴ روز دیگر", "۵ روز دیگر", "۶ روز دیگر"]
    upcoming_lines = []
    upcoming_wds = []
    for off in range(7):
        dt_i = tehran_now + datetime.timedelta(days=off)
        iy, im, iday = g2j(dt_i.year, dt_i.month, dt_i.day)
        wd_fa = fa_weekdays[dt_i.weekday()]
        upcoming_wds.append(wd_fa)
        upcoming_lines.append(f"- {rel_labels[off]} ({wd_fa} {iday} {fa_months[im - 1]} {iy}): تاریخ JSON = \"{iy}-{im}-{iday}\" (میلادی: {dt_i.strftime('%Y-%m-%d')})")
    cur_m_end = jalali_month_len(jy, jm)
    upcoming_lines.append(f"- پایان ماه جاری (آخر {fa_months[jm - 1]} {jy}): تاریخ JSON = \"{jy}-{jm}-{cur_m_end}\"")
    upcoming_table = "\n".join(upcoming_lines)

    hol_path = "holidays.json"
    data = {"emergency": {}, "_meta": {}}
    for cand_path in ("holidays.json", "app/src/main/assets/www/holidays.json"):
        if os.path.exists(cand_path):
            try:
                with open(cand_path, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                if isinstance(loaded, dict):
                    for k, v in loaded.items():
                        if k == "emergency" and isinstance(v, dict):
                            for dk, arr in v.items():
                                if isinstance(arr, list):
                                    cur = data.setdefault("emergency", {}).setdefault(dk, [])
                                    for item in arr:
                                        if item not in cur:
                                            cur.append(item)
                        elif k == "_meta" and isinstance(v, dict):
                            meta = data.setdefault("_meta", {})
                            prev_rev = int(meta.get("rev", 0) or 0)
                            meta.update(v)
                            # Monotonic revision: never go backwards when
                            # merging the two copies of the document.
                            meta["rev"] = max(prev_rev, int(v.get("rev", 0) or 0))
                        elif k == "cancelled" and isinstance(v, list):
                            cur_c = data.setdefault("cancelled", [])
                            for t in v:
                                if isinstance(t, dict) and t not in cur_c:
                                    cur_c.append(t)
                        elif k not in data:
                            data[k] = v
            except Exception:
                pass

    try:
        models = discover_gemini_models(api_key)
        if not models:
            print("No available Gemini models found.")
            return
    except Exception as e:
        print(f"Gemini ListModels error: {e}")
        return

    changed = False

    def norm_j_key(raw_d):
        tr_tbl = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩/", "01234567890123456789-")
        s = str(raw_d or "").translate(tr_tbl).strip()
        m = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})$", s)
        return f"{int(m.group(1))}-{int(m.group(2))}-{int(m.group(3))}" if m else ""

    def sort_j_key(k):
        m = re.match(r"^(\d+)-(\d+)-(\d+)$", str(k))
        return (int(m.group(1)), int(m.group(2)), int(m.group(3))) if m else (9999, 99, 99)

    def j_month_len(jy_, jm_):
        if jm_ <= 6: return 31
        if jm_ <= 11: return 30
        return 30 if (((((jy_ - 474) % 2820) + 474) + 38) * 682) % 2816 < 682 else 29

    def add_j_days(jy_, jm_, jd_, delta):
        y_, m_, d_ = jy_, jm_, jd_
        for _ in range(max(0, int(delta))):
            d_ += 1
            if d_ > j_month_len(y_, m_):
                d_ = 1
                m_ += 1
                if m_ > 12:
                    m_ = 1
                    y_ += 1
        return f"{y_}-{m_}-{d_}"

    def expand_multiday_keys(base_key, title, reason=""):
        keys = [base_key]
        m = re.match(r"^(\d+)-(\d+)-(\d+)$", str(base_key))
        if not m:
            return keys
        y0, m0, d0 = int(m.group(1)), int(m.group(2)), int(m.group(3))
        max_d = j_month_len(y0, m0)
        tr_d = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩يکك", "01234567890123456789یکک")
        txt = f"{title or ''} {reason or ''}".translate(tr_d).replace("\u200c", " ")
        txt = re.sub(r"\s+", " ", txt)

        def push_k(k2):
            if k2 and k2 not in keys:
                keys.append(k2)

        jm_map = {
            "فروردین": 1, "اردیبهشت": 2, "خرداد": 3, "تیر": 4, "مرداد": 5, "شهریور": 6,
            "مهر": 7, "آبان": 8, "آذر": 9, "دی": 10, "بهمن": 11, "اسفند": 12
        }

        # 1) Month-crossing range: "29 آذر تا 2 دی" / "29 آذر لغایت 2 دی"
        mc = re.search(r"\b(\d{1,2})\s*(" + "|".join(jm_map) + r")\s*(?:تا|الی|لغایت)\s*(\d{1,2})\s*(" + "|".join(jm_map) + r")\b", txt)
        if mc:
            da, ma, db, mb = int(mc.group(1)), jm_map[mc.group(2)], int(mc.group(3)), jm_map[mc.group(4)]
            ya, yb = y0, (y0 + 1 if mb < ma else y0)
            cur = f"{ya}-{ma}-{da}"
            end_k = f"{yb}-{mb}-{db}"
            push_k(cur)
            for step in range(1, 15):
                nxt = add_j_days(ya, ma, da, step)
                push_k(nxt)
                if nxt == end_k:
                    break

        # 2) Same-month range: "14 تا 17" / "14 الی 17" / "14 لغایت 17"
        for rm in re.finditer(r"\b(\d{1,2})\s*(?:تا|الی|لغایت)\s*(\d{1,2})\b", txt):
            a, b = int(rm.group(1)), int(rm.group(2))
            if 1 <= a < b <= max_d and (b - a) <= 10:
                for dd in range(a, b + 1):
                    push_k(f"{y0}-{m0}-{dd}")

        # 3) Comma / conjunction day lists: "14، 15 و 16 آذر" or "17 و 18 آذر"
        for lm in re.finditer(r"\b(\d{1,2})(?:\s*[،,]\s*(\d{1,2}))*\s*و\s*(\d{1,2})\b", txt):
            nums = [int(x) for x in re.findall(r"\d{1,2}", lm.group(0))]
            if len(nums) >= 2 and all(1 <= n <= max_d for n in nums) and (max(nums) - min(nums)) <= 6:
                for dd in nums:
                    push_k(f"{y0}-{m0}-{dd}")

        # 4) Weekday pairs / ranges: strip compound weekdays first so "سه شنبه" never matches standalone "شنبه"
        txt_no_compound_wd = re.sub(r"(?:یک|دو|سه|چهار|پنج)\s*شنبه", " ", txt)
        wd_checks = [
            (0, bool(re.search(r"(?:^|\s)شنبه(?:\s|،|,|$)", txt_no_compound_wd))),
            (1, bool(re.search(r"یک\s*شنبه", txt))),
            (2, bool(re.search(r"دو\s*شنبه", txt))),
            (3, bool(re.search(r"سه\s*شنبه", txt))),
            (4, bool(re.search(r"چهار\s*شنبه", txt))),
            (5, bool(re.search(r"پنج\s*شنبه", txt))),
        ]
        found_wds = [idx_w for idx_w, ok in wd_checks if ok]
        if len(found_wds) >= 2:
            span = max(found_wds) - min(found_wds)
            if 1 <= span <= 5:
                for step in range(1, span + 1):
                    push_k(add_j_days(y0, m0, d0, step))

        # 5) Relative phrases: "امروز، فردا و پس فردا" / "امروز و فردا" / "فردا و پس فردا"
        if re.search(r"امروز\s*[،,]\s*فردا\s*و\s*پس\s*فردا", txt):
            for step in (1, 2): push_k(add_j_days(y0, m0, d0, step))
        elif re.search(r"(?:امروز\s*و\s*فردا|فردا\s*و\s*پس\s*فردا)", txt) and len(keys) == 1:
            push_k(add_j_days(y0, m0, d0, 1))

        # 6) End-of-week: "تا پایان هفته" / "تا آخر هفته" / "تا انتهای هفته" / "کل هفته"
        if re.search(r"(?:تا\s*(?:پایان|آخر|انتهای)\s*هفته|کل\s*هفته|در\s*طول\s*هفته)", txt) and len(keys) == 1:
            try:
                g0 = jalali_to_gregorian(y0, m0, d0)
                sat_idx = (datetime.date(g0[0], g0[1], g0[2]).weekday() + 2) % 7  # Sat=0 .. Fri=6
                end_wd = 4 if sat_idx <= 3 else 5  # Wed (4) normally, Thu (5) if already Wed
                span = max(1, min(5, end_wd - sat_idx))
            except Exception:
                span = 2
            for step in range(1, span + 1):
                push_k(add_j_days(y0, m0, d0, step))

        # 7) End-of-month: "تا پایان ماه" / "تا آخر ماه" / "تا آخر آذر/دی/..."
        if re.search(r"تا\s*(?:پایان|آخر|انتهای)\s*(?:ماه|" + "|".join(jm_map) + r")", txt) and len(keys) == 1:
            rem_days = min(14, max(0, max_d - d0))
            for step in range(1, rem_days + 1):
                push_k(add_j_days(y0, m0, d0, step))

        # 8) Explicit duration: "دو روز", "سه روز", "48 ساعت", "72 ساعت", "یک هفته"
        if len(keys) == 1:
            if re.search(r"(?:یک|1)\s*هفته|(?:هفت|7)\s*روز", txt):
                for step in range(1, 7): push_k(add_j_days(y0, m0, d0, step))
            elif re.search(r"\b72\s*ساعت\b", txt):
                for step in (1, 2): push_k(add_j_days(y0, m0, d0, step))
            elif re.search(r"\b48\s*ساعت\b", txt):
                push_k(add_j_days(y0, m0, d0, 1))
            else:
                dur_m = re.search(r"\b(دو|2|سه|3|چهار|4|پنج|5)\s*روز\b", txt)
                if dur_m:
                    dmap = {"دو": 2, "2": 2, "سه": 3, "3": 3, "چهار": 4, "4": 4, "پنج": 5, "5": 5}
                    for step in range(1, dmap.get(dur_m.group(1), 1)):
                        push_k(add_j_days(y0, m0, d0, step))

        return keys

    # Always normalize and preserve all historical emergency dates across runs (even if news is empty)
    raw_emg = data.get("emergency") if isinstance(data.get("emergency"), dict) else {}
    emg = {}
    for rk, rlist in raw_emg.items():
        nk = norm_j_key(rk)
        if not nk or not isinstance(rlist, list):
            continue
        if nk != rk:
            changed = True
        cur_bucket = emg.setdefault(nk, [])
        for ritem in rlist:
            if isinstance(ritem, dict) and ritem not in cur_bucket:
                cur_bucket.append(ritem)
    data["emergency"] = {k: emg[k] for k in sorted(emg.keys(), key=sort_j_key)}

    # Step 1: Check time.ir for current year and next year (امسال و سال آینده)
    if sync_time_ir_calendar(api_key, models, data, jy, today_j):
        changed = True

    # Step 2: Scan Iranian news RSS feeds for confirmed emergency closures
    news = fetch_relevant_news(upcoming_wds[:3])
    print(f"Fetched {len(news)} relevant headlines on {today_j}")
    if news:
        prompt = f"""
جدول دقیق تاریخ‌های امروز و روزهای آینده (برای تبدیل دقیق «امروز»، «فردا»، «چهارشنبه» و... به تاریخ JSON):
{upcoming_table}

تیتر و خلاصه خبرهای زیر از خبرگزاری‌های رسمی ایران، سایت مرجع «شناسنامه قانون» (بخشنامه‌های تعطیلی و دورکاری ادارات دولتی) و گوگل‌نیوز فارسی استخراج شده است:

{chr(10).join(news)}

وظیفه تو:
تمام اطلاعیه‌های **قطعی و رسمی تعطیلی، مجازی شدن یا غیرحضوری شدن اضطراری** (ادارات، بانک‌ها، مدارس، مدارس ابتدایی/مهدکودک‌ها، دانشگاه‌ها یا کل کشور) و نیز **محدودیت ترافیکی زوج و فرد** را که برای امروز یا روزهای آینده صادر شده‌اند با دقت کامل استخراج کن؛ به‌خصوص اطلاعیه‌های **استان و شهر تهران** و سایر استان‌ها را به هیچ وجه از قلم نینداز.
- اگر درباره شهری اصلاحیه آمده (مثلاً تعطیلی همه مقاطع لغو شد ولی **مدارس ابتدایی و پیش‌دبستانی غیرحضوری/مجازی یا تعطیل شد**)، حتماً همان مصوبه نهایی و قطعی (غیرحضوری شدن مدارس ابتدایی) را ثبت کن و آن شهر را حذف نکن!
- اگر دو خبر متضاد وجود دارد، خبر جدیدتر (ساعت کمتر ago) را ملاک قرار بده.
- شایعات و پیشنهادها و «احتمال تعطیلی» را نادیده بگیر.
- اگر خبر رسمی تعطیلی/غیرحضوریِ قبلاً اعلام‌شده‌ای را **لغو** کرده است (مثلاً «تعطیلی فردا لغو شد» یا «مدارس حضوری شدند»)، یک آبجکت با همان date و cities و titleِ تعطیلی لغوشده و فیلد `"cancelled": true` برگردان تا از تقویم حذف شود.
- اگر هیچ تعطیلی، غیرحضوری یا محدودیت ترافیکی قطعی در خبرها نیست، آرایه خالی `[]` برگردان.

خروجی را دقیقاً به صورت یک آرایه JSON معتبر (بدون هیچ متن اضافی یا Markdown) با این ساختار برگردان (دقت کن که باید بین **تعطیلی واقعی/سراسری** و **غیرحضوری شدن/دورکاری** کاملاً تفکیک قائل شوی):
[
  {{
    "date": "{today_j}",
    "title": "تعطیلی سراسری ادارات، بانک‌ها و مراکز دولتی کشور",
    "reason": "مدیریت مصرف انرژی و برودت هوا",
    "type": "holiday",
    "nationwide": true,
    "scope": "nationwide",
    "cities": ["سراسری"],
    "isHoliday": true,
    "source": "ایرنا"
  }},
  {{
    "date": "{today_j}",
    "title": "غیرحضوری شدن مدارس و دانشگاه‌های استان تهران",
    "reason": "آلودگی هوا",
    "type": "remote",
    "nationwide": false,
    "scope": "schools",
    "cities": ["تهران"],
    "isHoliday": false,
    "source": "ایسنا"
  }},
  {{
    "date": "{today_j}",
    "title": "اجرای طرح زوج و فرد از درب منازل در تهران",
    "reason": "آلودگی هوا",
    "type": "traffic",
    "nationwide": false,
    "scope": "traffic",
    "cities": ["تهران"],
    "isHoliday": false,
    "source": "ایسنا"
  }}
]
نکات بسیار مهم برای تفکیک دقیق «تعطیلی» از «غیرحضوری شدن» و «محدودیت ترافیکی»:
- فیلد `type` اجباری و دقیقاً یکی از سه مقدار زیر باشد:
  1. `"holiday"` (تعطیلی واقعی): فقط زمانی که **کل کشور، استان، ادارات، بانک‌ها یا دستگاه‌های اجرایی رسماً تعطیل شده‌اند** (در این حالت `isHoliday: true`).
  2. `"remote"` (غیرحضوری / مجازی / دورکاری): زمانی که **تعطیلی رسمی ادارات/کشور وجود ندارد** و فقط مدارس، دانشگاه‌ها یا مهدکودک‌ها غیرحضوری/مجازی شده‌اند یا فقط دورکاری بدون تعطیلی اعلام شده است (در این حالت `isHoliday: false`).
  3. `"traffic"` (محدودیت ترافیکی زوج و فرد): فقط اجرای طرح زوج و فرد / طرح ترافیک به دلیل آلودگی هوا، بدون تعطیلی و بدون غیرحضوری شدن مدارس یا ادارات (در این حالت `isHoliday: false` و `scope: "traffic"`). زوج و فرد را هرگز غیرحضوری ثبت نکن.
- فیلد `nationwide`: اگر مصوبه برای **کل کشور / سراسر کشور** است مقدار `true` و `cities: ["سراسری"]` و `scope: "nationwide"` بگذار؛ در غیر این صورت `false` و نام دقیق شهرها/استان‌ها را بنویس.
- **تفکیک هم‌زمان وضعیت‌ها:** اگر در یک روز **هم** تعطیلی سراسری/ادارات اعلام شده و **هم** غیرحضوری شدن مدارس/دانشگاه‌ها، حتماً **دو آبجکت جداگانه** برای آن روز بساز (یکی با `type: "holiday"` و دیگری با `type: "remote"`). اگر در همان خبر **زوج و فرد** هم اعلام شده، آن را هم به‌صورت **آبجکت جداگانه** با `type: "traffic"` بساز؛ عنوان ترکیبی نساز.
- **بازه‌های زمانی هوشمند (تا آخر ماه / تا پایان هفته / چندروزه):** اگر خبر می‌گوید «تا آخر آذر مجازی شد»، «تا پایان هفته غیرحضوری است» یا «از شنبه تا سه‌شنبه تعطیل است»، کافی است به‌جای `date` از دو فیلد `"startDate"` و `"endDate"` استفاده کنی (مثلاً `"startDate": "1405-9-21", "endDate": "1405-9-30"`)؛ سیستم به‌صورت خودکار تمام روزهای آن بازه را در تقویم اعمال می‌کند!
- `date` را دقیقاً مطابق جدول تاریخ بالا و بدون صفر اضافی بنویس.
- اگر خبر به «استان تهران»، «شهر تهران»، «پایتخت» یا «شهرستان‌های استان تهران» اشاره دارد، حتماً `"تهران"` را در آرایه `cities` قرار بده.
- `scope` یکی از مقادیر `"nationwide"` (سراسری کل کشور)، `"all"` (ادارات و مدارس یک استان)، `"offices"` (ادارات/دورکاری)، `"schools"` (مدارس، ابتدایی، مهدکودک‌ها یا دانشگاه‌های غیرحضوری/مجازی) یا `"traffic"` (فقط محدودیت ترافیکی زوج و فرد) باشد.
"""
        try:
            detected = call_gemini_json(api_key, models, prompt)
            if not isinstance(detected, list):
                detected = []
        except Exception as e:
            print(f"Gemini emergency scan error: {e}")
            detected = []

        print(f"AI detected {len(detected)} confirmed closures.")

        def classify_emergency_item(raw_item):
            raw_title = str(raw_item.get("title", "تعطیلی اضطراری")).strip()
            title_norm = norm_fa_match(raw_title)
            raw_scope = raw_item.get("scope", "all")
            if raw_scope not in ("nationwide", "all", "offices", "schools", "traffic"):
                raw_scope = "all"

            raw_cities = raw_item.get("cities") if isinstance(raw_item.get("cities"), list) and raw_item.get("cities") else ["سراسری"]
            clean_cities = [
                ("تهران" if norm_fa_text(c) in ("پایتخت", "استان تهران", "شهر تهران") else re.sub(r"^استان\s+", "", norm_fa_text(c)))
                for c in raw_cities
                if norm_fa_text(c)
            ] or ["سراسری"]

            # Odd-even traffic restriction is information-only, never a
            # closure or non-in-person entry. Title forms arrive normalized
            # (ZWNJ -> space), so «زوج‌وفرد» is «زوج وفرد» here. A combined
            # title with real closure words stays a closure/remote entry.
            raw_type_early = str(raw_item.get("type", "")).strip().lower()
            has_closure_word = bool(re.search(r"تعطیل|غیرحضوری|مجازی|دورکاری|مدارس|دانشگاه|مهدکودک", title_norm))
            is_traffic_title = bool(re.search(r"زوج\s*(?:و|یا)?\s*فرد|طرح ترافیک|محدودیت ترافیکی", title_norm))
            is_traffic = (raw_type_early == "traffic" or raw_scope == "traffic" or is_traffic_title) and not has_closure_word

            is_nationwide = not is_traffic and (bool(raw_item.get("nationwide", False)) or (raw_scope == "nationwide") or any(
                c in ("سراسری", "کل کشور", "سراسر کشور", "ایران", "all") for c in clean_cities
            ) or bool(re.search(r"سراسری|کل کشور|سراسر کشور", title_norm)))
            if is_nationwide:
                clean_cities = ["سراسری"]

            has_office_or_country_closure = bool(re.search(r"تعطیل", title_norm)) and bool(
                re.search(r"سراسری|کل کشور|سراسر کشور|عمومی|ادارات|بانک|دستگاه|مراکز دولتی|دولتی|استان|دادگستری|قوه قضاییه|دفاتر اسناد", title_norm)
            )
            has_remote_kw = bool(re.search(r"غیرحضوری|غیر حضوری|مجازی|دورکاری|شبکه شاد|بستر شاد", title_norm))
            is_schools_only_title = bool(re.search(r"مدارس|دانشگاه|پیش دبستانی|مهدکودک|کودکستان", title_norm)) and not bool(
                re.search(r"ادارات|بانک|دستگاه|مراکز دولتی|عمومی|سراسری|کل کشور|دادگستری|قوه قضاییه|دفاتر اسناد", title_norm)
            )

            raw_type = str(raw_item.get("type", "")).strip().lower()
            if is_traffic:
                entry_type = "traffic"
            elif has_office_or_country_closure:
                entry_type = "holiday"
            elif raw_scope == "schools" or (has_remote_kw and not has_office_or_country_closure) or (is_schools_only_title and not raw_item.get("isHoliday", False)):
                entry_type = "remote"
            elif raw_type in ("holiday", "remote"):
                entry_type = raw_type
            else:
                entry_type = "holiday" if bool(raw_item.get("isHoliday", True)) else "remote"

            if entry_type == "traffic":
                final_scope = "traffic"
            elif entry_type == "holiday" and is_nationwide:
                final_scope = "nationwide"
            elif entry_type == "remote" and raw_scope not in ("schools", "offices"):
                final_scope = "schools"
            else:
                final_scope = raw_scope

            return {
                "title": raw_title,
                "reason": str(raw_item.get("reason", "")).strip(),
                "type": entry_type,
                "nationwide": is_nationwide,
                "scope": final_scope,
                "cities": clean_cities,
                "isHoliday": (entry_type == "holiday"),
                "source": str(raw_item.get("source", "خبرگزاری رسمی")).strip(),
            }

        def expand_j_range(start_k, end_k, max_days=35):
            if not start_k:
                return []
            if not end_k or end_k == start_k:
                return [start_k]
            try:
                sy, sm, sd = [int(x) for x in start_k.split("-")]
                ey, em, ed = [int(x) for x in end_k.split("-")]
            except Exception:
                return [start_k]
            out = []
            cy, cm, cd = sy, sm, sd
            for _ in range(max_days):
                out.append(f"{cy}-{cm}-{cd}")
                if (cy, cm, cd) >= (ey, em, ed):
                    break
                cd += 1
                if cd > jalali_month_len(cy, cm):
                    cd = 1
                    cm += 1
                    if cm > 12:
                        cm = 1
                        cy += 1
            return out

        cancelled_items = [it for it in detected if isinstance(it, dict) and it.get("cancelled")]
        detected = [it for it in detected if not (isinstance(it, dict) and it.get("cancelled"))]
        for item in detected:
            start_k = norm_j_key(item.get("startDate") or item.get("date", ""))
            end_k = norm_j_key(item.get("endDate", "")) if item.get("endDate") else ""
            # Also detect "تا آخر <ماه>" in title if AI forgot endDate
            if start_k and not end_k:
                t_m = norm_fa_match(item.get("title", ""))
                if re.search(r"تا\s*(?:اخر|آخر|پایان)\s*(?:ماه|" + "|".join(fa_months) + r")", t_m):
                    sy, sm, _ = [int(x) for x in start_k.split("-")]
                    end_k = f"{sy}-{sm}-{jalali_month_len(sy, sm)}"
            date_keys = expand_j_range(start_k, end_k)
            if not date_keys:
                continue

            raw_type_in = str(item.get("type", "")).strip().lower()
            entries_to_add = []
            if raw_type_in == "both":
                h_copy = dict(item, type="holiday", isHoliday=True)
                r_copy = dict(item, type="remote", isHoliday=False, scope="schools")
                entries_to_add.append(classify_emergency_item(h_copy))
                entries_to_add.append(classify_emergency_item(r_copy))
            else:
                entries_to_add.append(classify_emergency_item(item))
                # Combined news (real closure/remote + odd-even in one
                # title): keep the closure entry and add traffic as its
                # own information-only entry.
                t_norm = norm_fa_match(item.get("title", ""))
                if (raw_type_in != "traffic"
                        and re.search(r"زوج\s*(?:و|یا)?\s*فرد|طرح ترافیک|محدودیت ترافیکی", t_norm)
                        and re.search(r"تعطیل|غیرحضوری|مجازی|دورکاری|مدارس|دانشگاه|مهدکودک", t_norm)):
                    entries_to_add.append(classify_emergency_item(dict(
                        item, type="traffic", scope="traffic", isHoliday=False,
                        title="اجرای طرح زوج و فرد از درب منازل",
                    )))

            expanded_keys = []
            for dkey in date_keys:
                for ek in expand_multiday_keys(dkey, item.get("title", ""), item.get("reason", "")):
                    if ek not in expanded_keys:
                        expanded_keys.append(ek)
            for dkey in expanded_keys:
                cur_list = data["emergency"].setdefault(dkey, [])
                for entry in entries_to_add:
                    if not any(
                        norm_fa_match(x.get("title", "")) == norm_fa_match(entry["title"])
                        and x.get("cities") == entry["cities"]
                        and x.get("type", "holiday" if x.get("isHoliday", True) else "remote") == entry["type"]
                        for x in cur_list
                    ):
                        cur_list.append(dict(entry))
                        changed = True

        # Cancellations: remove matching entries and record tombstones so
        # clients drop them too, even from old caches/archives. Tombstones
        # are preserved across runs (pruned below after ~6 months).
        tombstones = data.setdefault("cancelled", [])
        for item in cancelled_items:
            start_k = norm_j_key(item.get("startDate") or item.get("date", ""))
            if not start_k:
                continue
            end_k = norm_j_key(item.get("endDate", "")) if item.get("endDate") else ""
            entry = classify_emergency_item(item)
            for dkey in expand_j_range(start_k, end_k):
                cur_list = data["emergency"].get(dkey, [])
                kept = [x for x in cur_list if not (
                    norm_fa_match(x.get("title", "")) == norm_fa_match(entry["title"])
                    or set(x.get("cities") or []) & set(entry["cities"])
                )]
                if len(kept) != len(cur_list):
                    changed = True
                if kept:
                    data["emergency"][dkey] = kept
                elif dkey in data["emergency"]:
                    del data["emergency"][dkey]
                tomb = {"date": dkey, "title": entry["title"], "cities": entry["cities"]}
                if tomb not in tombstones:
                    tombstones.append(tomb)
                    changed = True
        # A closure re-announced after cancellation clears its tombstone.
        for dkey, cur_list in list(data["emergency"].items()):
            for x in cur_list:
                for tomb in list(tombstones):
                    if tomb.get("date") == dkey and norm_fa_match(tomb.get("title", "")) == norm_fa_match(x.get("title", "")):
                        # Only clear when this run actually re-added it.
                        if any(norm_j_key(it.get("startDate") or it.get("date", "")) == dkey for it in detected):
                            tombstones.remove(tomb)
                            changed = True
        data["emergency"] = {k: data["emergency"][k] for k in sorted(data["emergency"].keys(), key=sort_j_key)}

    # Tombstone retention: keep ~6 months past the closure date, then prune.
    def _j_ord(k):
        m = re.match(r"^(\d+)-(\d+)-(\d+)$", str(k or ""))
        return (int(m.group(1)) * 372 + int(m.group(2)) * 31 + int(m.group(3))) if m else 0
    today_ord = _j_ord(today_j)
    kept_tombs = [t for t in data.get("cancelled", [])
                   if isinstance(t, dict) and today_ord - _j_ord(t.get("date")) <= 190]
    if kept_tombs != data.get("cancelled", []):
        changed = True
    data["cancelled"] = kept_tombs

    # Monotonic document revision + timestamp. First new-format write
    # initializes rev=1 even when nothing else changed, so clients can
    # switch from union-merge to newest-document-wins.
    meta = data.setdefault("_meta", {})
    prev_rev = int(meta.get("rev", 0) or 0)
    if not prev_rev:
        changed = True  # one-time migration to the rev-versioned format
    if changed:
        meta["rev"] = prev_rev + 1
        meta["updated_at"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if changed:
        for path in ("holidays.json", "app/src/main/assets/www/holidays.json"):
            if os.path.exists(os.path.dirname(path) or "."):
                with open(path, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
        print("Updated holidays.json successfully.")
    else:
        print("No changes needed.")

if __name__ == "__main__":
    main()
