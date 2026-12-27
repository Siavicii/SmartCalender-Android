#!/usr/bin/env python3
"""Bump SmartCal version everywhere it lives, in one go.

Usage:
  python3 scripts/bump_version.py 82.2            # apply
  python3 scripts/bump_version.py 82.2 --dry-run  # show what would change

Single source of truth is version.json; this script keeps the copies in
build.gradle.kts, app.js and sw.js in sync with it and increments
versionCode. After bumping, update CHANGELOG.md and version.json notes,
then push: the sync workflow propagates to PWA/Chrome/Windows.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WWW = ROOT / "app/src/main/assets/www"

def replace(path, pattern, repl, dry, label):
    text = path.read_text(encoding="utf8")
    new, n = re.subn(pattern, repl, text, count=1)
    if n == 0:
        raise SystemExit(f"ERROR: pattern not found in {path}: {label}")
    print(f"{'[dry-run] ' if dry else ''}{label}: {path.relative_to(ROOT)}")
    if not dry:
        path.write_text(new, encoding="utf8")

def main():
    if len(sys.argv) < 2 or not re.fullmatch(r"\d+\.\d+(\.\d+)?", sys.argv[1]):
        raise SystemExit(__doc__)
    new_ver = sys.argv[1]
    dry = "--dry-run" in sys.argv

    vpath = ROOT / "version.json"
    data = json.loads(vpath.read_text(encoding="utf8"))
    old_ver = data["version"]
    print(f"Bumping {old_ver} -> {new_ver}{' (dry-run)' if dry else ''}")
    data["version"] = new_ver
    if not dry:
        vpath.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(f"{'[dry-run] ' if dry else ''}version.json")

    gradle = ROOT / "app/build.gradle.kts"
    replace(gradle, r'versionName = "[^"]+"', f'versionName = "{new_ver}"', dry, "versionName")
    text = gradle.read_text(encoding="utf8")
    code = int(re.search(r"versionCode = (\d+)", text).group(1))
    replace(gradle, r"versionCode = \d+", f"versionCode = {code + 1}", dry, f"versionCode {code}->{code+1}")

    app_js = WWW / "js/app.js"
    replace(app_js, r'const VER = "v[^"]+"', f'const VER = "v{new_ver}"', dry, "app.js VER")
    replace(WWW / "js/card-tools.js", r'const APP_CURRENT_VER = "[^"]+"', f'const APP_CURRENT_VER = "{new_ver}"', dry, "card-tools.js APP_CURRENT_VER")

    replace(WWW / "sw.js", r'const CACHE_NAME = "smartcal-pwa-v[^-"]+-r\d+"',
            f'const CACHE_NAME = "smartcal-pwa-v{new_ver}-r1"', dry, "sw.js CACHE_NAME")
    print("Done. Next: update CHANGELOG.md, version.json notes AND README.md version/features, commit, push.")

if __name__ == "__main__":
    main()
