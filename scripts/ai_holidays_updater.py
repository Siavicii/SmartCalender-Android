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
    ("گوگل‌نیوز استان‌ها", "https://news.google.com/rss/search?q=" + urllib.parse.quote("تعطیلی مدارس فردا OR غیرحضوری شدن مدارس when:1d") + "&hl=fa&gl=IR&ceid=IR:fa"),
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
    "تعطیلی مدارس", "تعطیلی ادارات", "تعطیلی دانشگاه", "تعطیلی استان", "تعطیلی تهران",
    "غیرحضوری شد", "غیرحضوری شدند", "غیرحضوری است", "غیرحضوری برگزار", "غیرحضوری خواهد",
    "آموزش غیرحضوری", "غیرحضوری شدن",
    "مجازی شد", "مجازی شدند", "مجازی است", "مجازی برگزار", "آموزش مجازی",
    "در بستر شاد", "شبکه شاد", "سامانه شاد",
    "دورکاری", "کمیته اضطرار", "کارگروه اضطرار", "مدارس و ادارات", "ادارات و مدارس",
]

WEAK_CONTEXT_KW = [
    "تعطیل", "تعطیلی", "غیرحضوری", "مجازی", "آلودگی هوا",
    "برودت هوا", "مدیریت مصرف", "بارش برف", "آنفلوآنزا", "پیش دبستانی", "مهدکودک",
]

CLOSURE_GATE_KW = (
    "تعطیل", "غیرحضوری", "مجازی", "دورکاری",
    "کمیته اضطرار", "کارگروه اضطرار", "شبکه شاد", "بستر شاد",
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
    rel_labels = ["امروز", "فردا", "پس‌فردا", "۳ روز دیگر"]
    upcoming_lines = []
    upcoming_wds = []
    for off in range(4):
        dt_i = tehran_now + datetime.timedelta(days=off)
        iy, im, iday = g2j(dt_i.year, dt_i.month, dt_i.day)
        wd_fa = fa_weekdays[dt_i.weekday()]
        upcoming_wds.append(wd_fa)
        upcoming_lines.append(f"- {rel_labels[off]} ({wd_fa} {iday} {fa_months[im - 1]} {iy}): تاریخ JSON = \"{iy}-{im}-{iday}\" (میلادی: {dt_i.strftime('%Y-%m-%d')})")
    upcoming_table = "\n".join(upcoming_lines)

    hol_path = "holidays.json"
    if os.path.exists(hol_path):
        with open(hol_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {"emergency": {}, "_meta": {}}

    try:
        models = discover_gemini_models(api_key)
        if not models:
            print("No available Gemini models found.")
            return
    except Exception as e:
        print(f"Gemini ListModels error: {e}")
        return

    changed = False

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

تیتر و خلاصه خبرهای زیر از خبرگزاری‌های رسمی ایران و گوگل‌نیوز فارسی استخراج شده است:

{chr(10).join(news)}

وظیفه تو:
تمام اطلاعیه‌های **قطعی و رسمی تعطیلی، مجازی شدن یا غیرحضوری شدن اضطراری** (ادارات، بانک‌ها، مدارس، مدارس ابتدایی/مهدکودک‌ها، دانشگاه‌ها یا کل کشور) را که برای امروز یا روزهای آینده صادر شده‌اند با دقت کامل استخراج کن؛ به‌خصوص اطلاعیه‌های **استان و شهر تهران** و سایر استان‌ها را به هیچ وجه از قلم نینداز.
- اگر درباره شهری اصلاحیه آمده (مثلاً تعطیلی همه مقاطع لغو شد ولی **مدارس ابتدایی و پیش‌دبستانی غیرحضوری/مجازی یا تعطیل شد**)، حتماً همان مصوبه نهایی و قطعی (غیرحضوری شدن مدارس ابتدایی) را ثبت کن و آن شهر را حذف نکن!
- اگر دو خبر متضاد وجود دارد، خبر جدیدتر (ساعت کمتر ago) را ملاک قرار بده.
- شایعات، پیشنهادها، «احتمال تعطیلی» یا خبرهایی که کل تعطیلی را تکذیب کرده‌اند نادیده بگیر.
- اگر هیچ تعطیلی یا غیرحضوری قطعی در خبرها نیست، آرایه خالی `[]` برگردان.

خروجی را دقیقاً به صورت یک آرایه JSON معتبر (بدون هیچ متن اضافی یا Markdown) با این ساختار برگردان:
[
  {{
    "date": "{today_j}",
    "title": "غیرحضوری شدن مدارس ابتدایی تهران",
    "reason": "پیشگیری از شیوع آنفلوآنزا",
    "scope": "schools",
    "cities": ["تهران"],
    "isHoliday": false,
    "source": "ایرنا"
  }}
]
نکات بسیار مهم:
- **تعطیلی چندروزه:** اگر تعطیلی یا غیرحضوری شدن برای ۲ روز یا بیشتر اعلام شده (مثلاً «شنبه و یکشنبه ۱۴ و ۱۵ آذر» یا «۲ روز مجازی شد»)، حتماً برای **هر روز یک آبجکت جداگانه** با تاریخ دقیق همان روز در آرایه JSON بساز!
- `date` را دقیقاً مطابق جدول تاریخ بالا و بدون صفر اضافی بنویس (مثلاً برای فردا دقیقاً تاریخ مقابل «فردا» در جدول بالا).
- اگر خبر به «استان تهران»، «شهر تهران»، «پایتخت»، «مدارس ابتدایی تهران» یا «شهرستان‌های استان تهران» اشاره دارد، حتماً `"تهران"` را در آرایه `cities` قرار بده.
- اگر چند استان/شهر با شرایط متفاوت (مثلاً تهران فقط مدارس ابتدایی و البرز همه مقاطع) تعطیل یا غیرحضوری شده‌اند، برای هر کدام یک آیتم جداگانه بساز.
- `scope` یکی از مقادیر `"all"` (ادارات و مدارس)، `"offices"` (ادارات/دورکاری) یا `"schools"` (مدارس، ابتدایی، مهدکودک‌ها یا دانشگاه‌های غیرحضوری/مجازی) باشد.
- `isHoliday` برای `"all"` و `"offices"` برابر `true` و برای `"schools"` برابر `false` باشد.
- اگر تعطیلی سراسری است، `cities` برابر `["سراسری"]` باشد؛ در غیر این صورت نام دقیق شهرها یا استان‌های مشمول را بنویس.
"""
        try:
            detected = call_gemini_json(api_key, models, prompt)
            if not isinstance(detected, list):
                detected = []
        except Exception as e:
            print(f"Gemini emergency scan error: {e}")
            detected = []

        print(f"AI detected {len(detected)} confirmed closures.")
        def norm_j_key(raw_d):
            tr_tbl = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩/", "01234567890123456789-")
            s = str(raw_d or "").translate(tr_tbl).strip()
            m = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})$", s)
            return f"{int(m.group(1))}-{int(m.group(2))}-{int(m.group(3))}" if m else ""

        raw_emg = data.get("emergency") if isinstance(data.get("emergency"), dict) else {}
        emg = {}
        for rk, rlist in raw_emg.items():
            nk = norm_j_key(rk)
            if not nk or not isinstance(rlist, list):
                continue
            if nk != rk:
                changed = True
            emg.setdefault(nk, []).extend(rlist)
        data["emergency"] = emg

        for item in detected:
            dkey = norm_j_key(item.get("date", ""))
            if not dkey:
                continue
            raw_title = str(item.get("title", "تعطیلی اضطراری")).strip()
            raw_scope = item.get("scope", "all") if item.get("scope") in ("all", "offices", "schools") else "all"
            title_norm = norm_fa_text(raw_title)
            is_remote_only = (raw_scope == "schools") or (
                bool(re.search(r"غیرحضوری|مجازی|دورکاری", title_norm)) and ("تعطیل" not in title_norm)
            )
            entry = {
                "title": raw_title,
                "reason": str(item.get("reason", "")).strip(),
                "scope": raw_scope,
                "cities": [
                    ("تهران" if norm_fa_text(c) in ("پایتخت", "استان تهران", "شهر تهران") else re.sub(r"^استان\s+", "", norm_fa_text(c)))
                    for c in (item.get("cities") if isinstance(item.get("cities"), list) and item.get("cities") else ["سراسری"])
                    if norm_fa_text(c)
                ] or ["سراسری"],
                "isHoliday": False if is_remote_only else bool(item.get("isHoliday", True)),
                "source": str(item.get("source", "خبرگزاری رسمی")).strip(),
            }
            cur_list = emg.setdefault(dkey, [])
            if not any(x.get("title") == entry["title"] and x.get("cities") == entry["cities"] for x in cur_list):
                cur_list.append(entry)
                changed = True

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
