#!/usr/bin/env python3
"""
Smart Cal — Unified Cross-Platform Sync Script
Syncs the master web core from SmartCalender-Android (app/src/main/assets/www)
to SmartCalender-PWA, SmartCalender-Chrome, and SmartCalender-Windows.
"""
import argparse
import glob
import json
import os
import re
import shutil


def copy_tree(src, dst):
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)


def update_readme_version(repo_dir, ver, is_semver=False):
    rp = os.path.join(repo_dir, "README.md")
    if not os.path.exists(rp):
        return
    full_ver = (ver if ver.count(".") >= 2 else f"{ver}.0") if is_semver else ver
    txt = open(rp, encoding="utf8").read()
    # Replace vXX.Y(.Z), SmartCal-vXX.Y.apk, SmartCal-Chrome-vXX.Y.zip, SmartCal-Setup-XX.Y.Z.exe, SmartCal-Portable-XX.Y.Z.exe, Version-vXX.Y
    txt = re.sub(r"SmartCal-Setup-\d+\.\d+(?:\.\d+)?\.exe", f"SmartCal-Setup-{full_ver}.exe", txt)
    txt = re.sub(r"SmartCal-Portable-\d+\.\d+(?:\.\d+)?\.exe", f"SmartCal-Portable-{full_ver}.exe", txt)
    txt = re.sub(r"SmartCal-Chrome-v\d+\.\d+(?:\.\d+)?\.zip", f"SmartCal-Chrome-v{ver}.zip", txt)
    txt = re.sub(r"SmartCal-v\d+\.\d+(?:\.\d+)?\.apk", f"SmartCal-v{ver}.apk", txt)
    txt = re.sub(r"Version-v\d+\.\d+(?:\.\d+)?", f"Version-v{ver}", txt)
    txt = re.sub(r"`v\d+\.\d+(?:\.\d+)?`", f"`v{full_ver}`", txt)
    open(rp, "w", encoding="utf8").write(txt)



# Platform-only files that live beside the shared core downstream and must
# never be deleted by the pattern sync.
PLATFORM_ONLY = {"chrome-bridge.js", "windows-bridge.js",
                 "chrome-ext.css", "windows-desktop.css"}
MASTER_TEST_APP_PATH = '"..", "app", "src", "main", "assets", "www", "js", "app.js"'


def sync_shared_tree(src_www, dst_dir):
    """Copy every shared js/css file by pattern (not a hardcoded list, so a
    new module can never be silently left behind) and remove downstream
    shared files that no longer exist in master, except platform-only ones."""
    for sub in ("js", "css"):
        src_dir = os.path.join(src_www, sub)
        dst_sub = os.path.join(dst_dir, sub)
        os.makedirs(dst_sub, exist_ok=True)
        master_files = {os.path.basename(f) for f in glob.glob(os.path.join(src_dir, "*.*"))}
        for name in sorted(master_files):
            shutil.copy2(os.path.join(src_dir, name), os.path.join(dst_sub, name))
        for existing in os.listdir(dst_sub):
            if existing not in master_files and existing not in PLATFORM_ONLY:
                os.remove(os.path.join(dst_sub, existing))
                print(f"  removed stale shared file: {sub}/{existing}")


def sync_tests(src_root, dst_dir, app_path_parts):
    """Sync the shared Node tests so downstream CI gates on current tests,
    rewriting the default app.js path for the platform layout. The proxy-worker and dispatcher tests are Android-repo-only
    (hardcoded master layout) and stay behind."""
    src_tests = os.path.join(src_root, "tests")
    dst_tests = os.path.join(dst_dir, "tests")
    if not os.path.isdir(src_tests):
        return
    os.makedirs(dst_tests, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(src_tests, "*.test.mjs"))):
        name = os.path.basename(f)
        if name in ("proxy-worker.test.mjs", "dispatcher.test.mjs"):  # master-layout only
            continue
        text = open(f, encoding="utf8").read().replace(MASTER_TEST_APP_PATH, app_path_parts)
        open(os.path.join(dst_tests, name), "w", encoding="utf8").write(text)


def sync_pwa(src_www, src_root, pwa_dir):
    for f in ["index.html", "holidays.json", "daily_fal.json", "version.json", "manifest.json", "sw.js"]:
        shutil.copy2(os.path.join(src_www, f), os.path.join(pwa_dir, f))
    sync_shared_tree(src_www, pwa_dir)
    sync_tests(src_root, pwa_dir, '"..", "js", "app.js"')
    copy_tree(os.path.join(src_www, "fonts"), os.path.join(pwa_dir, "fonts"))
    updater = os.path.join(src_root, "scripts", "ai_holidays_updater.py")
    if os.path.exists(updater) and os.path.isdir(os.path.join(pwa_dir, "scripts")):
        shutil.copy2(updater, os.path.join(pwa_dir, "scripts", "ai_holidays_updater.py"))
    ver = json.load(open(os.path.join(src_root, "version.json"), encoding="utf8"))["version"]
    update_readme_version(pwa_dir, ver)
    print(f"[PWA] Synced v{ver} -> {pwa_dir}")


def sync_chrome(src_www, src_root, chrome_dir, ver):
    app_dir = os.path.join(chrome_dir, "app")
    for f in ["holidays.json", "daily_fal.json", "version.json"]:
        shutil.copy2(os.path.join(src_www, f), os.path.join(app_dir, f))
    sync_shared_tree(src_www, app_dir)
    sync_tests(src_root, chrome_dir, '"..", "app", "js", "app.js"')
    copy_tree(os.path.join(src_www, "fonts"), os.path.join(app_dir, "fonts"))

    # Inject Chrome sandbox bridge & CSS into app/index.html
    html = open(os.path.join(src_www, "index.html"), encoding="utf8").read()
    # Sandboxed extension pages have an opaque origin: meta CSP script-src 'self'
    # would block the app's own scripts. Chrome's sandbox CSP applies instead.
    html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', '', html, count=1)
    html = html.replace('<link rel="stylesheet" href="./css/app.css">', '<script src="./js/chrome-bridge.js"></script>\n<link rel="stylesheet" href="./css/app.css">\n<link rel="stylesheet" href="./css/chrome-ext.css">', 1)
    open(os.path.join(app_dir, "index.html"), "w", encoding="utf8").write(html)

    # Bump version in manifest.json, host.html, newtab.html
    m_path = os.path.join(chrome_dir, "manifest.json")
    m = json.load(open(m_path, encoding="utf8"))
    m["version"] = ver
    open(m_path, "w", encoding="utf8").write(json.dumps(m, ensure_ascii=False, indent=2) + "\n")

    for hf in ["host.html", "newtab.html"]:
        hp = os.path.join(chrome_dir, hf)
        if os.path.exists(hp):
            t = open(hp, encoding="utf8").read()
            t = re.sub(r"v\d+\.\d+", f"v{ver}", t)
            open(hp, "w", encoding="utf8").write(t)
    update_readme_version(chrome_dir, ver)
    print(f"[Chrome] Synced v{ver} -> {chrome_dir}")


def sync_windows(src_www, src_root, win_dir, ver):
    www_dir = os.path.join(win_dir, "www")
    for f in ["holidays.json", "daily_fal.json", "version.json"]:
        shutil.copy2(os.path.join(src_www, f), os.path.join(www_dir, f))
    sync_shared_tree(src_www, www_dir)
    sync_tests(src_root, win_dir, '"..", "www", "js", "app.js"')
    copy_tree(os.path.join(src_www, "fonts"), os.path.join(www_dir, "fonts"))

    # Inject Windows Electron bridge & CSS into www/index.html
    html = open(os.path.join(src_www, "index.html"), encoding="utf8").read()
    hook = '<script src="./js/windows-bridge.js"></script>\n<link rel="stylesheet" href="./css/windows-desktop.css">\n'
    html = html.replace('<link rel="stylesheet" href="./css/app.css">', hook + '<link rel="stylesheet" href="./css/app.css">', 1)
    open(os.path.join(www_dir, "index.html"), "w", encoding="utf8").write(html)

    # Bump package.json version (semver x.y.0)
    pkg_path = os.path.join(win_dir, "package.json")
    pkg = json.load(open(pkg_path, encoding="utf8"))
    pkg["version"] = ver if ver.count(".") >= 2 else f"{ver}.0"
    open(pkg_path, "w", encoding="utf8").write(json.dumps(pkg, ensure_ascii=False, indent=2) + "\n")
    update_readme_version(win_dir, ver, is_semver=True)
    print(f"[Windows] Synced v{pkg['version']} -> {win_dir}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=".", help="Path to SmartCalender-Android root")
    ap.add_argument("--pwa", default="", help="Path to SmartCalender-PWA")
    ap.add_argument("--chrome", default="", help="Path to SmartCalender-Chrome")
    ap.add_argument("--windows", default="", help="Path to SmartCalender-Windows")
    args = ap.parse_args()

    src_root = os.path.abspath(args.src)
    src_www = os.path.join(src_root, "app", "src", "main", "assets", "www")
    ver = json.load(open(os.path.join(src_root, "version.json"), encoding="utf8"))["version"]

    update_readme_version(src_root, ver)
    if args.pwa and os.path.isdir(args.pwa):
        sync_pwa(src_www, src_root, args.pwa)
    if args.chrome and os.path.isdir(args.chrome):
        sync_chrome(src_www, src_root, args.chrome, ver)
    if args.windows and os.path.isdir(args.windows):
        sync_windows(src_www, src_root, args.windows, ver)


if __name__ == "__main__":
    main()
