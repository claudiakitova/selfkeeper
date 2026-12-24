"""Safari on GitHub's Mac draws no text on any page (see look.py). Tries settings that change how it draws, the other browsers on that
Mac, and a plain web view of the system, where it also checks the page's links and its dark look.

    python packaging/mac-store/tools/safari/flags.py pictures
"""
import faulthandler
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
PICTURES = Path(sys.argv[1]).resolve()
PICTURES.mkdir(parents=True, exist_ok=True)
started, count = time.time(), 0
faulthandler.dump_traceback_later(150, exit=True)  # says where it hangs, if it hangs

from AppKit import NSAppearance, NSApplication, NSBackingStoreBuffered, NSMakeRect, NSWindow  # noqa: E402
from Foundation import NSURL, NSDate, NSRunLoop  # noqa: E402
from WebKit import WKWebView  # noqa: E402

from ink import dark_pixels  # noqa: E402

LIFE = ROOT / "demo" / "life.html"


def tell(*command):
    """Runs a command, and says so when it doesn't come back."""
    print(f"{time.time() - started:6.1f}s  > {' '.join(command)[:150]}", flush=True)
    try:
        return subprocess.run(command, capture_output=True, text=True, check=False, timeout=15)
    except subprocess.TimeoutExpired:
        print("        didn't come back within 15 seconds", flush=True)
        return subprocess.CompletedProcess(command, 1, "", "too slow")


def rest(seconds):
    NSRunLoop.currentRunLoop().runUntilDate_(NSDate.dateWithTimeIntervalSinceNow_(seconds))


def look(name):
    global count
    count += 1
    target = PICTURES / f"flags-{count:02}-{name}.png"
    tell("screencapture", "-x", str(target))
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


# ---------- Safari with one setting at a time, only for Safari, not for other apps ----------
GPU, DRAWING = "UseGPUProcessForDOMRenderingEnabled", "AcceleratedDrawingEnabled"
works = []
for name, value in {
    f"WebKitDebug{GPU}": "true",
    "WebKitPreferences.u" + GPU[1:]: "true",
    f"WebKitExperimental{GPU}": "true",
    f"WebKitDebug{DRAWING}": "false",
    "none": None,
}.items():
    leave()
    if value:
        print("   ", tell("defaults", "write", "com.apple.Safari", name, "-bool", value).stderr.strip())
    tell("open", "-F", "-a", "Safari", str(LIFE))  # what Selfkeeper does: Safari isn't running yet and gets the page
    rest(9)
    if look("only-" + name.replace(".", "-")):
        works.append(name)
    if value:
        tell("defaults", "delete", "com.apple.Safari", name)
print("Safari draws with:", works or "none of these", flush=True)

# ---------- Safari in the dark ----------
leave()
tell("defaults", "write", "com.apple.Safari", f"WebKitDebug{GPU}", "-bool", "true")
dark = tell("osascript", "-e", 'tell application "System Events" to tell appearance preferences to set dark mode to true')
print("    dark mode:", dark.returncode, dark.stderr.strip()[:200])
tell("open", "-F", "-a", "Safari", str(LIFE))
rest(9)
look("safari-in-the-dark")
tell("osascript", "-e", 'tell application "System Events" to tell appearance preferences to set dark mode to false')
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
