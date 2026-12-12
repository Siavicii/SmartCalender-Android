import os, re, urllib.request
from PIL import Image, ImageDraw, ImageFont

manifest_path = "app/src/main/AndroidManifest.xml"
with open(manifest_path, "r", encoding="utf-8") as f:
    manifest_xml = f.read()

mipmap_refs = sorted(set(re.findall(r"@mipmap/([a-zA-Z0-9_]+)", manifest_xml)))
res_light_dir = "app/src/main/res/mipmap-xxhdpi"
res_night_dir = "app/src/main/res/mipmap-night-xxhdpi"
os.makedirs(res_light_dir, exist_ok=True)
os.makedirs(res_night_dir, exist_ok=True)

# Clean up any legacy month-day icons if present from older builds
valid_files = {f"{ref}.webp" for ref in mipmap_refs}
for d_path in (res_light_dir, res_night_dir):
    for fn in os.listdir(d_path):
        if fn.endswith(".webp") and fn not in valid_files:
            try:
                os.remove(os.path.join(d_path, fn))
            except OSError:
                pass

def to_fa_digits(n):
    return str(n).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))

def _download_bytes(url, timeout=15):
    req = urllib.request.Request(url, headers={"User-Agent": "SmartCal-IconGen/81.8"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()

def _test_pillow_font(path):
    try:
        ImageFont.truetype(path, 48)
        return True
    except Exception:
        return False

def ensure_iransans_regular_font():
    local_ttf = "IRANSans-Regular-Icon.ttf"
    if os.path.exists(local_ttf) and os.path.getsize(local_ttf) > 10000 and _test_pillow_font(local_ttf):
        return local_ttf

    iransans_urls = [
        "https://raw.githubusercontent.com/mhmmdq/IRANSans-Font/master/IRANSansWeb(FaNum).ttf",
        "https://raw.githubusercontent.com/mhmmdq/IRANSans-Font/master/IRANSansWeb.ttf",
        "https://raw.githubusercontent.com/Aryan1379/IranSans-Font/master/IRANSans(FaNum).ttf",
        "https://raw.githubusercontent.com/Aryan1379/IranSans-Font/master/IRANSans.ttf",
        "https://raw.githubusercontent.com/mortezamasoumi/iran-sans-font/master/IRANSansMobile.ttf",
        "https://raw.githubusercontent.com/saeed-b/iran-sans/master/fonts/ttf/IRANSansWeb.ttf",
        "https://raw.githubusercontent.com/rastikerdar/vazirmatn/master/fonts/ttf/Vazirmatn-Regular.ttf",
    ]

    for url in iransans_urls:
        try:
            data = _download_bytes(url)
            if len(data) > 10000:
                with open(local_ttf, "wb") as out_f:
                    out_f.write(data)
                if _test_pillow_font(local_ttf):
                    print("Loaded IRANSans Regular font from:", url)
                    return local_ttf
        except Exception:
            continue

    return None

regular_font_path = ensure_iransans_regular_font()

font_regular_candidates = [
    regular_font_path,
    "IRANSans-Regular.ttf",
    "IRANSansWeb.ttf",
    "Vazirmatn-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
]

f_reg = next((p for p in font_regular_candidates if p and os.path.exists(p)), None)
print(f"Using clean non-bold icon font: {f_reg}")

# Supersampled 2x canvas (384 -> 144) for razor-sharp typography
SCALE = 2
font_num_1d = ImageFont.truetype(f_reg, 118 * SCALE)
font_num_2d = ImageFont.truetype(f_reg, 102 * SCALE)

def make_day_icon(day_str, out_path, dark_mode=False, is_rtl=True):
    S = 192 * SCALE
    bg_col = (15, 23, 42, 255) if dark_mode else (255, 255, 255, 255)
    header_col = (59, 130, 246, 255) if dark_mode else (27, 110, 243, 255)
    ring_col = (248, 250, 252, 220) if dark_mode else (255, 255, 255, 235)
    num_col = (248, 250, 252, 255) if dark_mode else (15, 23, 42, 255)

    img = Image.new("RGBA", (S, S), bg_col)
    draw = ImageDraw.Draw(img)

    # Subtle top calendar accent bar + binder pins
    bar_h = 40 * SCALE
    draw.rectangle([0, 0, S, bar_h], fill=header_col)
    pin_w = 10 * SCALE
    pin_r = 4 * SCALE
    draw.rounded_rectangle([54 * SCALE, 12 * SCALE, (54 * SCALE) + pin_w, 28 * SCALE], radius=pin_r, fill=ring_col)
    draw.rounded_rectangle([128 * SCALE, 12 * SCALE, (128 * SCALE) + pin_w, 28 * SCALE], radius=pin_r, fill=ring_col)

    kw = {"direction": "rtl", "language": "fa"} if is_rtl else {}
    f_num = font_num_2d if len(day_str) >= 2 else font_num_1d
    try:
        nb = draw.textbbox((0, 0), day_str, font=f_num, **kw)
    except Exception:
        kw = {}
        nb = draw.textbbox((0, 0), day_str, font=f_num)
    nx = (S - (nb[2] - nb[0])) / 2 - nb[0]
    ny = (114 * SCALE) - (nb[3] - nb[1]) / 2 - nb[1]
    draw.text((nx, ny), day_str, font=f_num, fill=num_col, **kw)

    final_img = img.resize((144, 144), Image.Resampling.LANCZOS)
    final_img.save(out_path, format="WEBP", quality=88, method=6)

def make_timeless_launcher_icon(out_path, dark_mode=False):
    S = 192
    bg_col = (31, 43, 59, 255)
    img = Image.new("RGBA", (S, S), bg_col)
    draw = ImageDraw.Draw(img)

    white = (255, 255, 255, 255)
    coral = (248, 113, 113, 255)
    blue = (96, 165, 250, 255)

    draw.rounded_rectangle([34, 46, 158, 158], radius=16, outline=white, width=9)
    draw.line([(34, 74), (158, 74)], fill=white, width=8)
    draw.rounded_rectangle([60, 28, 70, 56], radius=5, fill=white)
    draw.rounded_rectangle([122, 28, 132, 56], radius=5, fill=white)

    draw.rounded_rectangle([62, 92, 102, 132], radius=7, outline=coral, width=9)
    draw.rounded_rectangle([90, 104, 130, 144], radius=7, outline=blue, width=9)
    draw.line([(90, 92), (102, 92)], fill=coral, width=9)
    draw.line([(102, 92), (102, 118)], fill=coral, width=9)

    img.resize((144, 144), Image.Resampling.LANCZOS).save(out_path, format="WEBP", quality=90, method=6)

for ref in mipmap_refs:
    light_p = os.path.join(res_light_dir, f"{ref}.webp")
    night_p = os.path.join(res_night_dir, f"{ref}.webp")

    m_fa_day = re.match(r"^ic_d(\d\d)$", ref)
    m_en_day = re.match(r"^ic_gd(\d\d)$", ref)

    if m_fa_day:
        d_idx = int(m_fa_day.group(1))
        make_day_icon(to_fa_digits(d_idx), light_p, dark_mode=False, is_rtl=True)
        make_day_icon(to_fa_digits(d_idx), night_p, dark_mode=True, is_rtl=True)
    elif m_en_day:
        d_idx = int(m_en_day.group(1))
        make_day_icon(str(d_idx), light_p, dark_mode=False, is_rtl=False)
        make_day_icon(str(d_idx), night_p, dark_mode=True, is_rtl=False)
    else:
        make_timeless_launcher_icon(light_p, dark_mode=False)
        make_timeless_launcher_icon(night_p, dark_mode=True)

print(f"Generated {len(mipmap_refs) * 2} slim WebP launcher icons ({len(mipmap_refs)} refs).")


# ====== BUNDLE COMPACT WOFF2 FONTS MATCHING app.css INTO assets/www/fonts/ ======
def bundle_local_web_fonts():
    fonts_dir = "app/src/main/assets/www/fonts"
    os.makedirs(fonts_dir, exist_ok=True)
    font_specs = {
        "Vazirmatn-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5/files/vazirmatn-arabic-400-normal.woff2",
            "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2",
        ],
        "Vazirmatn-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5/files/vazirmatn-arabic-700-normal.woff2",
            "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2",
        ],
        "Shabnam-Regular.woff2": [
            "https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/Shabnam.woff2",
        ],
        "Shabnam-Bold.woff2": [
            "https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/Shabnam-Bold.woff2",
        ],
        "IBMPlexSansArabic-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic@5/files/ibm-plex-sans-arabic-arabic-400-normal.woff2",
        ],
        "IBMPlexSansArabic-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-arabic@5/files/ibm-plex-sans-arabic-arabic-700-normal.woff2",
        ],
        "Sahel-Regular.woff2": [
            "https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/Sahel.woff2",
        ],
        "Sahel-Bold.woff2": [
            "https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/Sahel-Bold.woff2",
        ],
        "Inter-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-400-normal.woff2",
        ],
        "Inter-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/inter@5/files/inter-latin-700-normal.woff2",
        ],
        "NotoSansArabic-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-arabic@5/files/noto-sans-arabic-arabic-400-normal.woff2",
        ],
        "NotoSansArabic-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-arabic@5/files/noto-sans-arabic-arabic-700-normal.woff2",
        ],
        "NotoNaskhArabic-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/noto-naskh-arabic@5/files/noto-naskh-arabic-arabic-400-normal.woff2",
        ],
        "NotoNaskhArabic-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/noto-naskh-arabic@5/files/noto-naskh-arabic-arabic-700-normal.woff2",
        ],
        "Cairo-Regular.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/cairo@5/files/cairo-arabic-400-normal.woff2",
        ],
        "Cairo-Bold.woff2": [
            "https://cdn.jsdelivr.net/npm/@fontsource/cairo@5/files/cairo-arabic-700-normal.woff2",
        ],
    }

    # Remove any legacy unused .ttf or deprecated font files
    expected = set(font_specs.keys())
    for existing in os.listdir(fonts_dir):
        if existing not in expected:
            try:
                os.remove(os.path.join(fonts_dir, existing))
            except OSError:
                pass

    ok_count = 0
    for fname, urls in font_specs.items():
        out_p = os.path.join(fonts_dir, fname)
        if os.path.exists(out_p) and os.path.getsize(out_p) > 4000:
            ok_count += 1
            continue
        for u in urls:
            try:
                data = _download_bytes(u, timeout=20)
                if len(data) > 4000:
                    with open(out_p, "wb") as f:
                        f.write(data)
                    ok_count += 1
                    print(f"Bundled local WOFF2 font: {fname} ({len(data)} bytes)")
                    break
            except Exception:
                continue
    print(f"Local offline WOFF2 web fonts bundled: {ok_count}/{len(font_specs)}")

bundle_local_web_fonts()
