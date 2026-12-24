"""Takes the Mac App Store pictures: the real app and the page it makes, with Irene's made-up life, 2880 x 1800 pixels.
It clicks through the app the way a person does (hands.py). The mac-pictures workflow runs it on GitHub's Mac:

    clang -fobjc-arc -framework Foundation -framework CoreGraphics packaging/mac-store/tools/retina.m -o retina && ./retina &
    python packaging/mac-store/pictures.py dist/Selfkeeper.app out

It changes the desktop, the menu bar and the Dock of the Mac it runs on, so it runs only on GitHub.
"""
import base64
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

if not os.environ.get("GITHUB_ACTIONS"):
    sys.exit("This changes the desktop and the Dock, so it runs only on GitHub's Macs.")

import hands  # noqa: E402
from AppKit import NSRunningApplication, NSScreen, NSWorkspace  # noqa: E402
from Foundation import NSURL  # noqa: E402
from hands import AX, CMD, RETURN, App, Quartz, attribute, choose, click, everything, key, wait, words, write  # noqa: E402
from PIL import Image  # noqa: E402

ROOT, TOOLS = Path(__file__).resolve().parents[2], Path(__file__).resolve().parent / "tools"
APP, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
IRENE = Path("/Users/irene")  # her made-up home: the page's address is in the pictures
SIZE, WIDE, HIGH = (2880, 1800), 1440, 900
BAR = 52  # how high Safari's own bar is
clean = {}  # the empty desktop in the corner where macOS shows that the screen is recorded
SRGB = "/System/Library/ColorSync/Profiles/sRGB Profile.icc"
started = time.time()


def say(text):
    print(f"{time.time() - started:5.1f}s  {text}", flush=True)


def run(*command):
    return subprocess.run(command, check=False, capture_output=True, text=True)


# ---------- a calm Mac ----------

def tidy():
    """No Dock and no menu bar, scroll bars only while scrolling, our own background."""
    for domain, name, kind, value in (("com.apple.dock", "autohide", "-bool", "true"), ("NSGlobalDomain", "_HIHideMenuBar", "-bool", "true"),
                                      ("NSGlobalDomain", "AppleShowScrollBars", "-string", "WhenScrolling")):
        run("defaults", "write", domain, name, kind, value)
    run("killall", "Dock", "ControlCenter", "SystemUIServer")
    background = OUT / "background.png"
    subprocess.run([sys.executable, str(TOOLS / "backdrop.py"), str(background), *map(str, SIZE)], check=True)
    for screen in NSScreen.screens():
        done, error = NSWorkspace.sharedWorkspace().setDesktopImageURL_forScreen_options_error_(NSURL.fileURLWithPath_(str(background)), screen, {}, None)
        say(f"background on {screen.localizedName()}: {done} {error or ''}")
    run("sudo", "mkdir", "-p", str(IRENE / "Documents"))
    run("sudo", "chown", "-R", str(os.getuid()), str(IRENE))
    shutil.copytree(ROOT / "demo" / "exports", IRENE / "My exports")
    time.sleep(3)


# ---------- windows ----------

class Safari(App):
    def __init__(self):
        self.running = wait(lambda: next(iter(NSRunningApplication.runningApplicationsWithBundleIdentifier_("com.apple.Safari")), None), "Safari")
        self.element = AX.AXUIElementCreateApplication(self.running.processIdentifier())


def window(app):
    return wait(lambda: next(iter(attribute(app.element, "AXWindows") or []), None), "a window")


def put(app, wide, high):
    """This big, in the middle of the screen."""
    left, top = (WIDE - wide) / 2, (HIGH - high) / 2
    for name, kind, value in (("AXPosition", AX.kAXValueCGPointType, Quartz.CGPointMake(left, top)), ("AXSize", AX.kAXValueCGSizeType, Quartz.CGSizeMake(wide, high)),
                              ("AXPosition", AX.kAXValueCGPointType, Quartz.CGPointMake(left, top))):
        AX.AXUIElementSetAttributeValue(window(app), name, AX.AXValueCreate(kind, value))
        time.sleep(0.3)
    return left, top


def alone(app, *others):
    for other in others:
        other.running.hide()
    app.running.unhide()
    app.front()
    time.sleep(0.8)


def mouse(x, y):
    Quartz.CGEventPost(Quartz.kCGHIDEventTap, Quartz.CGEventCreateMouseEvent(None, Quartz.kCGEventMouseMoved, (x, y), Quartz.kCGMouseButtonLeft))
    time.sleep(0.1)


def scroll(points):
    """Moves the page up (positive) or down in the window in the middle of the screen."""
    mouse(WIDE / 2, HIGH / 2)
    while abs(points) >= 1:
        part = max(-400, min(400, round(points)))
        Quartz.CGEventPost(Quartz.kCGHIDEventTap, Quartz.CGEventCreateScrollWheelEvent(None, Quartz.kCGScrollEventUnitPixel, 1, -part))
        points -= part
        time.sleep(0.08)
    time.sleep(0.5)


def top_of(element):
    _, point = AX.AXValueGetValue(attribute(element, "AXPosition"), AX.kAXValueCGPointType, None)
    return point.y


def to(element, y):
    """Scrolls until this element is y points from the top of the screen."""
    for _ in range(4):
        away = top_of(element) - y
        if abs(away) < 1:
            break
        scroll(away)
    say(f"{words(element)[:30]!r} is at {top_of(element):.0f}, wanted {y}")


def whole_lines(app, wide, high, gap):
    """A little lower, so that the window doesn't end in the middle of a line."""
    left, top = put(app, wide, high)
    bottom, cut = top + high, top + high
    for element in everything(window(app)):
        if attribute(element, "AXRole") == "AXStaticText":
            up = top_of(element)
            _, size = AX.AXValueGetValue(attribute(element, "AXSize"), AX.kAXValueCGSizeType, None)
            if size.height and up - gap < bottom < up + size.height + 4:
                cut = min(cut, up - gap)
    if cut < bottom:
        left, top = put(app, wide, round(cut - top))
    say(f"the window is {round(cut - bottom + high)} high")
    return left, top


def text(app, said):
    return next((element for element in everything(app.element) if attribute(element, "AXRole") in ("AXHeading", "AXStaticText") and words(element) == said), None)


def section(app, title):
    """What's on the page from this heading to the next one."""
    inside = False
    for element in everything(app.element):
        if attribute(element, "AXRole") == "AXHeading":
            if inside:
                return
            inside = words(element) == title
        if inside:
            yield element


# ---------- the camera ----------

def ink(image, box):
    """How much of this part of the picture is dark: a page that hasn't been drawn yet has none."""
    part = image.convert("L").crop(box)
    return sum(part.histogram()[:110]) / (part.width * part.height)


def picture(name, box=(900, 300, 1980, 1600), quality=93, tries=8):
    mouse(WIDE - 2, HIGH / 2)
    file = OUT / f"{name}.png"
    for attempt in range(tries):
        time.sleep(0.7)
        run("screencapture", "-x", str(file))
        image = Image.open(file)
        if ink(image, box) > 0.004:
            break
        say(f"{name}: nothing drawn yet")
        time.sleep(1.5)
    run("sips", "--matchTo", SRGB, str(file))
    image = Image.open(file)
    if image.size != SIZE:
        raise SystemExit(f"{name} is {image.size}, not {SIZE}")
    image, corner = image.convert("RGB"), (SIZE[0] - 80, 0, SIZE[0], 60)
    if name == "0-desktop":
        clean["corner"] = image.crop(corner)
    image.paste(clean["corner"], corner[:2])  # macOS puts a purple dot there while the screen is recorded
    image.save(OUT / f"{name}.jpg", quality=quality, subsampling=0, optimize=True, icc_profile=Path(SRGB).read_bytes())
    file.unlink()
    say(f"{name}.jpg, {(OUT / f'{name}.jpg').stat().st_size:,} bytes, {ink(image, box):.3f} ink")


def show():
    """Every picture in the log, because that's the only way out of here without a download."""
    for file in sorted(OUT.glob("*.jpg")):
        text = base64.b64encode(file.read_bytes()).decode()
        for start in range(0, len(text), 6000):
            print(f"PICTURE {file.stem} {text[start:start + 6000]}")
    sys.stdout.flush()


# ---------- what's in them ----------

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    say(f"screen {Quartz.CGDisplayPixelsWide(Quartz.CGMainDisplayID())} x {Quartz.CGDisplayPixelsHigh(Quartz.CGMainDisplayID())}")
    tidy()
    picture("0-desktop", tries=1)

    app = App(APP)
    alone(app)
    whole_lines(app, 700, 850, gap=13)
    picture("2-get-your-data")

    click(app.find("AXButton", "Choose folder…"))
    choose(app, IRENE / "My exports")
    wait(lambda: app.sees("My exports"), "the folder's name")
    click(app.find("AXButton", "Make my page"))
    choose(app, IRENE / "Documents")
    wait(lambda: app.sees("Your page is ready"), "the page", 60)
    say("the page is made")

    safari = Safari()
    wait(lambda: text(safari, "My life at a glance"), "the page in Safari", 40)
    alone(safari, app)
    put(safari, 1180, 820)
    for _ in range(2):  # 100, 115, 125 %
        key(24, CMD)
        time.sleep(0.6)
    whole_lines(safari, 1180, 820, gap=13)
    picture("1-my-life-at-a-glance")

    link = next(element for element in everything(safari.element) if attribute(element, "AXRole") == "AXLink" and words(element) == "2021")
    AX.AXUIElementPerformAction(link, "AXPress")
    time.sleep(1)
    year = list(section(safari, "2021"))
    _, top = put(safari, 1180, 820)
    to(year[0], top + BAR + 46)
    whole_lines(safari, 1180, 820, gap=13)
    picture("5-a-year")

    _, top = put(safari, 1180, 820)
    month = next(element for element in year if words(element) == "August")
    to(month, top + BAR + 30)
    for said in ("posts", "searched"):  # from the bottom up, so the one above stays where it is
        click(next(element for element in year if attribute(element, "AXRole") == "AXDisclosureTriangle"
                   and top_of(element) > top_of(month) and words(element).startswith(said)))
        time.sleep(0.6)
    to(month, top + BAR + 30)
    whole_lines(safari, 1180, 820, gap=13)
    picture("4-a-month")

    alone(app, safari)
    field = next(element for element in everything(app.element) if attribute(element, "AXRole") == "AXTextArea")
    click(field)
    write("When did I meet Leo?")
    key(RETURN)
    wait(lambda: app.sees("Met Leo"), "the answer")
    _, top = put(app, 700, 850)
    to(text(app, "Ask about your life"), top + 60)
    left, top = whole_lines(app, 700, 850, gap=8)
    for kind in (Quartz.kCGEventLeftMouseDown, Quartz.kCGEventLeftMouseUp):  # a click on the empty edge, so nothing blinks
        Quartz.CGEventPost(Quartz.kCGHIDEventTap, Quartz.CGEventCreateMouseEvent(None, kind, (left + 20, top + 400), Quartz.kCGMouseButtonLeft))
        time.sleep(0.1)
    picture("3-an-answer")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        run("screencapture", "-x", str(OUT / "failed.png"))
        run("sips", "-s", "format", "jpeg", "-Z", "1500", str(OUT / "failed.png"), "--out", str(OUT / "failed.jpg"))
        raise
    finally:
        show()
