"""Does Safari draw the page? Opens demo/life.html and a few simpler pages in Safari on GitHub's Mac, takes pictures and
counts the dark pixels where the text should be.

    python packaging/mac-store/tools/safari/look.py pictures    # needs pillow, pyobjc-framework-Quartz, pyobjc-framework-ApplicationServices

FOUND: the page is fine, GitHub's Mac isn't. On macos-26, Safari 27.2 draws no text on any page, not even on plain lines without a style:
its page process may not make its drawing surfaces there ("IOSurface creation failed, likely sandbox violation"; draw.py says why). The same Safari on
macos-15 draws the page, and so does the system's own web view on macos-26 (runs 51670558039, 51670986426, 51671490038, 51673318104).

TO GET A DRAWN PAGE ON macos-26, before Safari starts (it changes only Safari, not the web view in Selfkeeper's window):
    defaults write com.apple.Safari WebKitExperimentalUseGPUProcessForDOMRenderingEnabled -bool true
Safari's very first start there can take more than 10 seconds: start it once before the test, or wait until the page's title is in its
window instead of counting seconds. The same setting with WebKitDebug instead of WebKitExperimental does nothing.
"""
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "packaging" / "mac-store"))

from AppKit import NSRunningApplication, NSWorkspace  # noqa: E402
from Foundation import NSDate, NSRunLoop  # noqa: E402
from hands import AX, Quartz, attribute, key  # noqa: E402
from ink import dark_pixels  # noqa: E402

PICTURES, PAGES = Path(sys.argv[1]).resolve(), Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "pages"
SAFARI, TEXTEDIT = "com.apple.Safari", "com.apple.TextEdit"
PAGE_DOWN, UP, HOME = 121, 126, 115
started, seen = time.time(), {}


def rest(seconds):
    """Waits, and lets macOS tell this program which apps came and went."""
    NSRunLoop.currentRunLoop().runUntilDate_(NSDate.dateWithTimeIntervalSinceNow_(seconds))


def running(bundle):
    return next((app for app in NSRunningApplication.runningApplicationsWithBundleIdentifier_(bundle) if not app.isTerminated()), None)


def leave(bundle):
    app = running(bundle)
    if app:
        app.forceTerminate()
    for _ in range(40):
        if not running(bundle):
            return
        rest(0.25)


def bring(bundle):
    running(bundle).activateWithOptions_(3)
    rest(0.3)


def look(name):
    file = PICTURES / f"{len(seen) + 1:02}-{name}.png"
    subprocess.run(["screencapture", "-x", str(file)], check=False)
    seen[name] = dark_pixels(file)
    front = NSWorkspace.sharedWorkspace().frontmostApplication()
    print(f"{time.time() - started:6.1f}s  {'text   ' if seen[name] > 1500 else 'NO TEXT'} {seen[name]:7,} dark pixels  {name}   (in front: {front.localizedName() if front else None})", flush=True)


def show(page, fresh=False):
    subprocess.run(["open", *(["-F"] if fresh else []), "-a", "Safari", str(page)], check=True)


def pages():
    PAGES.mkdir(parents=True, exist_ok=True)
    life = (ROOT / "demo" / "life.html").read_text(encoding="utf-8")
    style = re.search(r"(?s)<style>.*?</style>", life).group(0)
    made = {
        "life": life,
        "very-simple": "<!doctype html><meta charset=utf-8><title>simple</title>" + "".join(f"<p>Line {n} of a very simple page</p>" for n in range(400)),
        "life-without-style": life.replace(style, ""),
        "life-without-shadow": re.sub(r"box-shadow:[^;}]*;?", "", life),
        "life-without-its-font": life.replace("font: 16px/1.5 system-ui, -apple-system,", "font: 16px/1.5 Helvetica, "),
        "life-without-details": re.sub(r"</?(details|summary)>", "", life),
    }
    for name, text in made.items():
        (PAGES / f"{name}.html").write_text(text, encoding="utf-8")
    return list(made)


PICTURES.mkdir(parents=True, exist_ok=True)
names = pages()

print("--- opened directly, in front, Safari's first start")
show(PAGES / "life.html", fresh=True)
rest(4)  # its first start takes a while on this Mac
for wait, name in ((2, "2-seconds"), (4, "6-seconds"), (9, "15-seconds")):
    rest(wait)
    look(f"life-{name}")
bring(SAFARI)
key(PAGE_DOWN)
rest(1)
look("life-one-page-down")
running(SAFARI).hide()
rest(1.5)
running(SAFARI).unhide()
bring(SAFARI)
rest(1.5)
look("life-hidden-and-shown")

print("--- each page for 3 seconds, Safari already open")
for name in names:
    show(PAGES / f"{name}.html")
    rest(3)
    look(name)

print("--- like in the trial: another app in front opens it, and covers Safari 4 seconds later")
leave(SAFARI)
(PAGES / "note.txt").write_text("A window in front of Safari", encoding="utf-8")
subprocess.run(["open", "-F", "-a", "TextEdit", str(PAGES / "note.txt")], check=True)
rest(3)
window = (attribute(AX.AXUIElementCreateApplication(running(TEXTEDIT).processIdentifier()), "AXWindows") or [None])[0]
if window:
    AX.AXUIElementSetAttributeValue(window, "AXPosition", AX.AXValueCreate(AX.kAXValueCGPointType, Quartz.CGPointMake(162, 30)))
    AX.AXUIElementSetAttributeValue(window, "AXSize", AX.AXValueCreate(AX.kAXValueCGSizeType, Quartz.CGSizeMake(700, 675)))
show(PAGES / "life.html", fresh=True)
rest(4)
look("covered-0-before")
bring(TEXTEDIT)
rest(12)
look("covered-1-while")
leave(TEXTEDIT)
rest(1)
look("covered-2-just-after")
rest(6)
look("covered-3-six-seconds-later")
bring(SAFARI)
rest(1.5)
look("covered-4-brought-to-the-front")
key(PAGE_DOWN)
rest(1)
look("covered-5-one-page-down")
key(HOME)
rest(1)
look("covered-6-back-at-the-top")
print("without text:", [name for name, dark in seen.items() if dark <= 1500])
