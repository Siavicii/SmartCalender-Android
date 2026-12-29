#!/usr/bin/env python3
"""Bump SmartCal version everywhere it lives, in one go.

Usage:
  python3 scripts/bump_version.py 82.2            # apply
  python3 scripts/bump_version.py 82.2 --dry-run  # show what would change
  python3 scripts/bump_version.py --check         # fail if versions disagree

Single source of truth is version.json (repo root); this script keeps every
copy in sync with it (build.gradle.kts, app.js, card-tools.js, sw.js,
www/version.json, www/manifest.json, README.md) and increments versionCode.
After bumping, update CHANGELOG.md and version.json notes, then push: the
sync workflow propagates to PWA/Chrome/Windows (their manifest/package
versions are derived from version.json by scripts/sync_all_platforms.py).
"""
import datetime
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


def version_locations():
    """(label, path, regex with one capture group) for every version copy."""
    return [
        ("version.json", ROOT / "version.json", r'"version":\s*"([^"]+)"'),
        ("www/version.json", WWW / "version.json", r'"version":\s*"([^"]+)"'),
        ("www/manifest.json", WWW / "manifest.json", r'"version":\s*"([^"]+)"'),
        ("build.gradle.kts versionName", ROOT / "app/build.gradle.kts", r'versionName = "([^"]+)"'),
        ("app.js VER", WWW / "js/app.js", r'const VER = "v([^"]+)"'),
        ("card-tools.js APP_CURRENT_VER", WWW / "js/card-tools.js", r'const APP_CURRENT_VER = "([^"]+)"'),
        ("sw.js CACHE_NAME", WWW / "sw.js", r'const CACHE_NAME = "smartcal-pwa-v([^-"]+)-r\d+"'),
        ("README.md", ROOT / "README.md", r"\(`v([0-9.]+)`\)"),
    ]


def check_versions():
    found = {}
    for label, path, pattern in version_locations():
        m = re.search(pattern, path.read_text(encoding="utf8"))
        found[label] = m.group(1) if m else None
    for label, ver in found.items():
        print(f"{label}: {ver}")
    distinct = set(found.values())
    if len(distinct) != 1 or None in distinct:
        print("ERROR: version mismatch across locations (see above). "
              "Run scripts/bump_version.py <version> to resync.")
        return 1
    print(f"OK: all version locations agree on {distinct.pop()}")
    return 0


def main():
    if len(sys.argv) >= 2 and sys.argv[1] == "--check":
        raise SystemExit(check_versions())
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

    # www/version.json is what the deployed app fetches for update checks;
    # www/manifest.json becomes the PWA manifest after sync. Both were
    # missing here, which is how they drifted to 82.1.
    today = datetime.date.today().isoformat()
    for rel in ("version.json", "manifest.json"):
        path = WWW / rel
        data = json.loads(path.read_text(encoding="utf8"))
        data["version"] = new_ver
        if "updated_at" in data:
            data["updated_at"] = today
        if not dry:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        print(f"{'[dry-run] ' if dry else ''}www/{rel} -> {new_ver}")

    readme = ROOT / "README.md"
    text = readme.read_text(encoding="utf8")
    new_text = re.sub(r"v\d+\.\d+(?:\.\d+)?(?=`|\.apk)", f"v{new_ver}", text)
    if new_text != text:
        print(f"{'[dry-run] ' if dry else ''}README.md version -> v{new_ver}")
        if not dry:
            readme.write_text(new_text, encoding="utf8")
    print("Done. Next: update CHANGELOG.md, version.json notes AND README.md version/features, commit, push.")

if __name__ == "__main__":
    main()
