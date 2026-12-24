"""Safari on GitHub's Mac draws no text on any page (see look.py). Tries settings that change how it draws, asks Safari itself for a
picture of the page through its WebDriver, and shows the page in a plain web view of the system.

    python packaging/mac-store/tools/safari/flags.py pictures
"""
import base64
import json
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
PICTURES = Path(sys.argv[1]).resolve()
PICTURES.mkdir(parents=True, exist_ok=True)
started, count = time.time(), 0

import objc  # noqa: E402
from AppKit import NSAppearance, NSApplication, NSBackingStoreBuffered, NSMakeRect, NSWindow  # noqa: E402
from Foundation import NSURL, NSDate, NSRunLoop  # noqa: E402

from ink import dark_pixels  # noqa: E402

LIFE, SIMPLE = ROOT / "demo" / "life.html", PICTURES.parent / "simple.html"
SIMPLE.write_text("<!doctype html><meta charset=utf-8><title>simple</title>" + "".join(f"<p>Line {n} of a very simple page</p>" for n in range(400)), encoding="utf-8")


def rest(seconds):
    NSRunLoop.currentRunLoop().runUntilDate_(NSDate.dateWithTimeIntervalSinceNow_(seconds))


def look(name, file=None):
    global count
    count += 1
    target = PICTURES / f"flags-{count:02}-{name}.png"
    if file:
        target.write_bytes(file)
    else:
        subprocess.run(["screencapture", "-x", str(target)], check=False)
    dark = dark_pixels(target)
    print(f"{time.time() - started:6.1f}s  {'text   ' if dark > 1500 else 'NO TEXT'} {dark:7,} dark pixels  {name}", flush=True)
    return dark > 1500


def leave():
    subprocess.run(["pkill", "-x", "Safari"], check=False)
    for _ in range(20):
        if subprocess.run(["pgrep", "-x", "Safari"], capture_output=True, check=False).returncode:
            return
        time.sleep(0.25)
    subprocess.run(["pkill", "-9", "-x", "Safari"], check=False)


def defaults(action, name, value=None):
    lower = name[0].lower() + name[1:]
    for domain in ("-g", "com.apple.Safari"):
        for full in (f"WebKitDebug{name}", f"WebKitExperimental{name}", f"WebKitInternalDebug{name}", f"WebKit{name}", f"WebKitPreferences.{lower}", f"WebKitPreferences.{name}"):
            done = subprocess.run(["defaults", action, domain, full, *(["-bool", value] if value else [])], capture_output=True, text=True, check=False)
            if action == "write" and done.returncode:
                print("   ", domain, full, done.stderr.strip()[:120])


# ---------- what this system's WebKit can switch ----------
objc.loadBundle("WebKit", globals(), "/System/Library/Frameworks/WebKit.framework")
WKPreferences, WKWebView = objc.lookUpClass("WKPreferences"), objc.lookUpClass("WKWebView")
features = {str(f.key()): bool(f.defaultValue()) for f in WKPreferences._features()}
print("in the system's WebKit:", {k: v for k, v in sorted(features.items()) if re.search(r"GPU|LayerTree|Tile|HDR|SiteIsolation|AcceleratedDraw|AcceleratedComp|DynamicContent|Threaded", k)})

# ---------- Safari with other settings ----------
works = []
for name, flags in {
    "as-it-is": {},
    "gpu-process-for-pages": {"UseGPUProcessForDOMRenderingEnabled": "true"},
    "no-accelerated-drawing": {"AcceleratedDrawingEnabled": "false"},
    "no-compositing": {"AcceleratedCompositingEnabled": "false"},
}.items():
    leave()
    for flag, value in flags.items():
        defaults("write", flag, value)
    subprocess.run(["open", "-F", "-a", "Safari", "--args", *(part for flag, value in flags.items() for part in (f"-WebKitDebug{flag}", "YES" if value == "true" else "NO"))], check=True)
    rest(5)  # its first, empty window
    subprocess.run(["open", "-a", "Safari", str(LIFE)], check=True)
    rest(5)
    if look(f"safari-{name}"):
        works.append(name)
    for flag in flags:
        defaults("delete", flag)
leave()
print("Safari draws with:", works or "none of these", flush=True)

# ---------- other browsers on this Mac ----------
for browser, more in (("Google Chrome", ["--no-first-run", "--no-default-browser-check"]), ("Firefox", [])):
    if not Path(f"/Applications/{browser}.app").exists():
        print("not here:", browser)
        continue
    subprocess.run(["open", "-a", browser, str(LIFE), *(["--args", *more] if more else [])], check=False)
    rest(9)
    look(browser.lower().replace(" ", "-"))
    subprocess.run(["pkill", "-f", f"/Applications/{browser}.app"], check=False)
    rest(1)

# ---------- the same engine in a plain window ----------
app = NSApplication.sharedApplication()
app.setActivationPolicy_(0)
window = NSWindow.alloc().initWithContentRect_styleMask_backing_defer_(NSMakeRect(0, 0, 1024, 700), 15, NSBackingStoreBuffered, False)
view = WKWebView.alloc().initWithFrame_(NSMakeRect(0, 0, 1024, 700))
window.setContentView_(view)
view.loadFileURL_allowingReadAccessToURL_(NSURL.fileURLWithPath_(str(LIFE)), NSURL.fileURLWithPath_(str(LIFE.parent)))
window.makeKeyAndOrderFront_(None)
app.activateIgnoringOtherApps_(True)


def pump(seconds):
    end = time.time() + seconds
    while time.time() < end:
        event = app.nextEventMatchingMask_untilDate_inMode_dequeue_(0xFFFFFFFFFFFFFFFF, NSDate.dateWithTimeIntervalSinceNow_(0.05), "kCFRunLoopDefaultMode", True)
        if event:
            app.sendEvent_(event)


def ask(script):
    said = []
    view.evaluateJavaScript_completionHandler_(script, lambda value, error: said.append(str(value) if error is None else f"error {error}"))
    pump(0.6)
    return said[0] if said else None


pump(3)
look("plain-web-view")
print("on the page:", ask("""(() => {
    const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility === 'visible' && s.opacity === '1' };
    const h = [...document.querySelectorAll('h1, h2')], a = [...document.querySelectorAll('nav a')];
    return JSON.stringify({headings: h.length, visible: h.filter(seen).length, first: h.slice(0, 4).map(e => e.innerText), links: a.length, broken: a.filter(x => !document.querySelector(x.getAttribute('href'))).length,
        opens: document.querySelectorAll('details').length, tooWide: document.documentElement.scrollWidth > innerWidth, high: document.body.scrollHeight, pictures: document.images.length, fields: document.querySelectorAll('input, textarea, button').length})})()"""))
ask("document.querySelector(\"nav a[href='#people']\").click()")
print("after its link to people, that part is", ask("document.querySelector('#people').getBoundingClientRect().top"), "from the top")
ask("document.querySelectorAll('#people details').forEach(d => d.open = true)")
look("plain-web-view-people")
window.setAppearance_(NSAppearance.appearanceNamed_("NSAppearanceNameDarkAqua"))
ask("scrollTo(0, 0)")
pump(1)
look("plain-web-view-dark")
print("dark:", ask("getComputedStyle(document.body).backgroundColor + ' with ' + getComputedStyle(document.body).color"))
