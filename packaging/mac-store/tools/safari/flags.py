"""Safari on GitHub's Mac draws no text on any page (see look.py). Tries settings that change how it draws, asks Safari itself for a
picture of the page through its WebDriver, and shows the page in a plain web view of the system.

    python packaging/mac-store/tools/safari/flags.py pictures
"""
import base64
import collections
import http.server
import json
import re
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
PICTURES = Path(sys.argv[1]).resolve()
PICTURES.mkdir(parents=True, exist_ok=True)
started, count = time.time(), 0

import objc  # noqa: E402
from AppKit import NSApplication, NSBackingStoreBuffered, NSMakeRect, NSWindow  # noqa: E402
from Foundation import NSURL, NSDate, NSRunLoop  # noqa: E402
from PIL import Image  # noqa: E402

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
    image = Image.open(target).convert("L")
    wide, high = image.size
    dark = sum(image.crop((int(wide * .06), int(high * .12), int(wide * .94), int(high * .88))).histogram()[:110])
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
    for domain in ("-g", "com.apple.Safari"):
        for prefix in ("WebKitDebug", "WebKitExperimental", "WebKitInternalDebug", "WebKit", "WebKitPreferences."):
            subprocess.run(["defaults", action, domain, prefix + name, *(["-bool", value] if value else [])], capture_output=True, check=False)


# ---------- what this system's WebKit can switch ----------
objc.loadBundle("WebKit", globals(), "/System/Library/Frameworks/WebKit.framework")
WKPreferences, WKWebView = objc.lookUpClass("WKPreferences"), objc.lookUpClass("WKWebView")
features = {str(f.key()): bool(f.defaultValue()) for f in WKPreferences._features()}
print("in the system's WebKit:", {k: v for k, v in sorted(features.items()) if re.search(r"GPU|LayerTree|Tile|HDR|SiteIsolation|AcceleratedDraw|AcceleratedComp|DynamicContent|Threaded", k)})

# ---------- Safari with other settings ----------
works = []
for name, flags in {
    "as-it-is": {},
    "no-gpu-process-for-pages": {"UseGPUProcessForDOMRenderingEnabled": "false"},
    "no-accelerated-drawing": {"AcceleratedDrawingEnabled": "false"},
    "no-site-isolation": {"SiteIsolationEnabled": "false"},
    "no-hdr": {"SupportHDRDisplayEnabled": "false", "SupportHDRCompositorTonemappingEnabled": "false"},
    "no-compositing": {"AcceleratedCompositingEnabled": "false"},
}.items():
    leave()
    for flag, value in flags.items():
        defaults("write", flag, value)
    subprocess.run(["open", "-F", "-a", "Safari", str(LIFE)], check=True)
    rest(5)
    if look(f"safari-{name}"):
        works.append(name)
    for flag in flags:
        defaults("delete", flag)
print("Safari draws with:", works or "none of these", flush=True)

# ---------- what WebKit writes about it ----------
said = subprocess.run(["log", "show", "--last", "40s", "--style", "compact", "--predicate",
                       'process BEGINSWITH "com.apple.WebKit" OR process == "Safari"'], capture_output=True, text=True, check=False, timeout=60).stdout
lines = collections.Counter(re.sub(r"0x[0-9a-f]+|\d+", "#", line[24:])[:230] for line in said.splitlines() if re.search(r"(?i)error|fail|unable|denied|IOSurface|metal", line))
for line, times in lines.most_common(25):
    print(f"  {times:4} x {line}")

# ---------- Safari's own picture of the page ----------
leave()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(LIFE.parent))

    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
subprocess.run(["sudo", "safaridriver", "--enable"], check=False, timeout=30)
driver = subprocess.Popen(["safaridriver", "--port", "4477"])
time.sleep(1.5)


def ask(method, path, body=None):
    request = urllib.request.Request(f"http://127.0.0.1:4477{path}", method=method, data=json.dumps(body).encode() if body is not None else None, headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(request, timeout=40).read())["value"]


try:
    session = "/session/" + ask("POST", "/session", {"capabilities": {"alwaysMatch": {"browserName": "safari"}}})["sessionId"]
    ask("POST", session + "/url", {"url": f"http://127.0.0.1:{server.server_port}/life.html"})
    rest(2)
    look("webdriver-window-on-the-screen")
    look("webdriver-own-picture", base64.b64decode(ask("GET", session + "/screenshot")))

    def run(script):
        return ask("POST", session + "/execute/sync", {"script": script, "args": []})
    print("Safari says:", run("return navigator.userAgent"))
    print("on the page:", run("""
        const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility === 'visible' && s.opacity === '1' };
        const h = [...document.querySelectorAll('h1, h2')];
        const bad = [...document.querySelectorAll('nav a')].filter(a => !document.querySelector(a.getAttribute('href')));
        return {headings: h.length, visible: h.filter(seen).length, first: h.slice(0, 4).map(e => e.innerText), color: getComputedStyle(h[0]).color, links: document.querySelectorAll('nav a').length, brokenLinks: bad.length,
                details: document.querySelectorAll('details').length, wide: document.documentElement.scrollWidth, window: innerWidth, high: document.body.scrollHeight}"""))
    run("document.querySelector(\"nav a[href='#people']\").click()")
    rest(0.7)
    print("after the link to people:", run("return {y: scrollY, top: document.querySelector('#people').getBoundingClientRect().top}"))
    run("document.querySelectorAll('#people details, #y2021 details').forEach(d => d.open = true)")
    rest(0.4)
    look("webdriver-people", base64.b64decode(ask("GET", session + "/screenshot")))
    ask("DELETE", session)
except Exception as error:
    print("WebDriver:", type(error).__name__, error, getattr(error, "read", lambda: b"")()[:300])
driver.terminate()
leave()

# ---------- the same engine in a plain window ----------
app = NSApplication.sharedApplication()
app.setActivationPolicy_(0)
window = NSWindow.alloc().initWithContentRect_styleMask_backing_defer_(NSMakeRect(0, 0, 1024, 700), 15, NSBackingStoreBuffered, False)
view = WKWebView.alloc().initWithFrame_(NSMakeRect(0, 0, 1024, 700))
window.setContentView_(view)
view.loadFileURL_allowingReadAccessToURL_(NSURL.fileURLWithPath_(str(LIFE)), NSURL.fileURLWithPath_(str(LIFE.parent)))
window.makeKeyAndOrderFront_(None)
app.activateIgnoringOtherApps_(True)
end = time.time() + 4
while time.time() < end:
    event = app.nextEventMatchingMask_untilDate_inMode_dequeue_(0xFFFFFFFFFFFFFFFF, NSDate.dateWithTimeIntervalSinceNow_(0.1), "kCFRunLoopDefaultMode", True)
    if event:
        app.sendEvent_(event)
look("plain-web-view")
