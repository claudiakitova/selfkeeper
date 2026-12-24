"""Eyes and hands for GitHub's Mac: finds a button in an app's window, clicks it with the mouse, types, takes a picture.
by_hand.py tests the app with it and pictures.py takes the App Store pictures. It's never part of the app.
Needs pyobjc-framework-ApplicationServices and pyobjc-framework-Quartz.
"""
import re
import subprocess
import time
from pathlib import Path

import ApplicationServices as AX
import Quartz
from AppKit import NSRunningApplication
from Foundation import NSURL

BUNDLE = "io.github.claudiakitova.selfkeeper"
PICTURES = Path("pictures")  # whoever uses this sets it
OTHERS = {"Window Server", "Dock", "Finder", "Safari", "Control Center", "Spotlight", "SystemUIServer", "Wallpaper", "Terminal"}  # never ask anything here


# ---------- eyes ----------

def attribute(element, name):
    error, value = AX.AXUIElementCopyAttributeValue(element, name, None)
    return value if error == 0 else None


def everything(element, depth=0):
    yield element
    if depth < 45:
        for child in attribute(element, "AXChildren") or []:
            yield from everything(child, depth + 1)


def words(element):
    return next((str(value) for value in (attribute(element, name) for name in ("AXTitle", "AXDescription", "AXValue", "AXPlaceholderValue")) if value), "")


def running(path):
    """The process number of the app at this path, or None. Asked fresh each time: macOS tells a script about apps that end only much later."""
    inside = f"{path}/Contents/MacOS/"
    for line in subprocess.run(["ps", "-axww", "-o", "pid=,comm="], capture_output=True, text=True, check=False).stdout.splitlines():
        pid, _, program = line.strip().partition(" ")
        if program.strip().startswith(inside):
            return int(pid)
    return None


class App:
    def __init__(self, path):
        subprocess.run(["open", "-a", str(path)], check=True)
        self.path = path
        self.pid = wait(lambda: running(path), "the app to start")
        self.element = AX.AXUIElementCreateApplication(self.pid)
        self.running = wait(lambda: NSRunningApplication.runningApplicationWithProcessIdentifier_(self.pid), "macOS to know the app")
        wait(lambda: self.find("AXButton", "Choose folder…"), "its window")

    def find(self, role, name, exact=True):
        for element in everything(self.element):
            if attribute(element, "AXRole") == role and (words(element) == name if exact else name in words(element)):
                return element

    def text(self):
        return " ".join(words(element) for element in everything(self.element) if attribute(element, "AXRole") == "AXStaticText")

    def sees(self, text):
        return text in re.sub(r"\s+", " ", self.text())

    def front(self):
        self.running.activateWithOptions_(3)
        AX.AXUIElementSetAttributeValue(self.element, "AXFrontmost", True)

    def open(self):
        return running(self.path) == self.pid

    def window(self, title=None):
        windows = attribute(self.element, "AXWindows") or []
        return next((window for window in windows if title is None or attribute(window, "AXTitle") == title), None)

    def bring(self, title):
        """This window in front of the app's others, as when a person clicks its edge."""
        AX.AXUIElementPerformAction(self.window(title), "AXRaise")
        time.sleep(0.5)

    def menu(self, title, item):
        """Opens a menu at the top of the screen with the mouse and clicks this line in it."""
        bar = attribute(self.element, "AXMenuBar")
        top = next(entry for entry in attribute(bar, "AXChildren") if attribute(entry, "AXTitle") == title)
        click(top)
        time.sleep(0.6)
        click(next(entry for entry in everything(top) if attribute(entry, "AXRole") == "AXMenuItem" and attribute(entry, "AXTitle") == item))


def wait(test, what, seconds=30):
    end = time.time() + seconds
    while time.time() < end:
        found = test()
        if found:
            return found
        time.sleep(0.25)
    raise RuntimeError(f"waited {seconds} seconds for {what}")


def in_front():
    """The name of the app whose window is in front."""
    return next((window.get("kCGWindowOwnerName", "") for window in
                 Quartz.CGWindowListCopyWindowInfo(Quartz.kCGWindowListOptionOnScreenOnly, Quartz.kCGNullWindowID) or [] if window["kCGWindowLayer"] == 0), "")


def asked(answer, but=()):
    """A question that macOS itself puts in front of everything, as (the button with this answer, its words), or None."""
    seen = {window["kCGWindowOwnerPID"]: window.get("kCGWindowOwnerName", "")
            for window in Quartz.CGWindowListCopyWindowInfo(Quartz.kCGWindowListOptionOnScreenOnly, Quartz.kCGNullWindowID) or []}
    for pid, owner in seen.items():
        if owner in OTHERS or pid in but:
            continue
        parts = list(everything(AX.AXUIElementCreateApplication(pid)))
        button = next((part for part in parts if attribute(part, "AXRole") == "AXButton" and words(part).replace("’", "'") == answer), None)
        if button:
            return button, f"{owner}: " + " ".join(words(part) for part in parts if attribute(part, "AXRole") == "AXStaticText")
    return None


def answer_question(answer="Allow", seconds=2, but=()):
    """If macOS asks something within these seconds, presses this answer and returns the question. None when it doesn't ask."""
    end = time.time() + seconds
    while True:
        question = asked(answer, but)
        if question:
            click(question[0])
            time.sleep(0.5)
            return question[1]
        if time.time() > end:
            return None
        time.sleep(0.25)


# ---------- hands ----------

def place(element):
    at, size = attribute(element, "AXPosition"), attribute(element, "AXSize")
    _, point = AX.AXValueGetValue(at, AX.kAXValueCGPointType, None)
    _, wide = AX.AXValueGetValue(size, AX.kAXValueCGSizeType, None)
    return point.x + wide.width / 2, point.y + wide.height / 2


def size(element):
    _, wide = AX.AXValueGetValue(attribute(element, "AXSize"), AX.kAXValueCGSizeType, None)
    return round(wide.width), round(wide.height)


def click(element, times=1):
    AX.AXUIElementPerformAction(element, "AXScrollToVisible")
    time.sleep(0.3)
    spot = place(element)
    Quartz.CGEventPost(Quartz.kCGHIDEventTap, Quartz.CGEventCreateMouseEvent(None, Quartz.kCGEventMouseMoved, spot, Quartz.kCGMouseButtonLeft))
    time.sleep(0.05)
    for count in range(1, times + 1):
        for kind in (Quartz.kCGEventLeftMouseDown, Quartz.kCGEventLeftMouseUp):
            event = Quartz.CGEventCreateMouseEvent(None, kind, spot, Quartz.kCGMouseButtonLeft)
            Quartz.CGEventSetIntegerValueField(event, Quartz.kCGMouseEventClickState, count)
            Quartz.CGEventPost(Quartz.kCGHIDEventTap, event)
            time.sleep(0.05)


def key(code, *held):
    for down in (True, False):
        event = Quartz.CGEventCreateKeyboardEvent(None, code, down)
        Quartz.CGEventSetFlags(event, sum(held))
        Quartz.CGEventPost(Quartz.kCGHIDEventTap, event)
        time.sleep(0.05)


def write(text):
    for start in range(0, len(text), 16):  # a keyboard event carries only a few letters
        for down in (True, False):
            event = Quartz.CGEventCreateKeyboardEvent(None, 0, down)
            Quartz.CGEventSetFlags(event, 0)
            Quartz.CGEventKeyboardSetUnicodeString(event, len(text[start:start + 16]), text[start:start + 16])
            Quartz.CGEventPost(Quartz.kCGHIDEventTap, event)
        time.sleep(0.05)


A, C, F, G, M, Q, V, W, Z, RETURN = 0, 8, 3, 5, 46, 12, 9, 13, 6, 36
CMD, SHIFT, CTRL = Quartz.kCGEventFlagMaskCommand, Quartz.kCGEventFlagMaskShift, Quartz.kCGEventFlagMaskControl


def panel(app):
    """Waits for the system's window for choosing a folder. Returns its Cancel button: another window has another one."""
    wait(lambda: app.find("AXButton", "Open") if app.find("AXButton", "Cancel") else None, "the window for choosing a folder")
    time.sleep(0.8)
    return app.find("AXButton", "Cancel")


def closed(app, button):
    """Waits for that window to close. The next one may open in the same moment, as for messages and then contacts."""
    wait(lambda: app.find("AXButton", "Cancel") != button, "that window to close")


def choose(app, folder=None, picture=None):
    """In the system's window for choosing a folder: go to this one, or take the one it shows, and press Open."""
    button = panel(app)
    if folder:
        key(G, CMD, SHIFT)
        time.sleep(0.8)
        write(str(folder))
        time.sleep(0.6)
        key(RETURN)
        time.sleep(1)
    if picture:
        look(picture)
    click(app.find("AXButton", "Open"))
    closed(app, button)


def cancel(app):
    """In the system's window for choosing a folder: press Cancel."""
    button = panel(app)
    click(button)
    closed(app, button)


def shades(window):
    """How many different greys this window shows, on a small picture of what's under its title bar. A blank page has one or two."""
    _, at = AX.AXValueGetValue(attribute(window, "AXPosition"), AX.kAXValueCGPointType, None)
    wide, high = size(window)
    part = PICTURES / "part.png"
    subprocess.run(["screencapture", "-x", "-R", f"{at.x + 20},{at.y + 60},{wide - 60},{high - 100}", str(part)], check=True)
    source = Quartz.CGImageSourceCreateWithURL(NSURL.fileURLWithPath_(str(part)), None)
    pixels = bytearray(200 * 200)
    paper = Quartz.CGBitmapContextCreate(pixels, 200, 200, 8, 200, Quartz.CGColorSpaceCreateDeviceGray(), Quartz.kCGImageAlphaNone)
    Quartz.CGContextDrawImage(paper, Quartz.CGRectMake(0, 0, 200, 200), Quartz.CGImageSourceCreateImageAtIndex(source, 0, None))
    part.unlink()
    return len(set(pixels))


def look(name):
    subprocess.run(["screencapture", "-x", str(PICTURES / f"{name}.png")], check=False)
