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

BUNDLE = "io.github.claudiakitova.selfkeeper"
PICTURES = Path("pictures")  # whoever uses this sets it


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


class App:
    def __init__(self, path):
        subprocess.run(["open", "-a", str(path)], check=True)
        self.running = wait(lambda: next(iter(NSRunningApplication.runningApplicationsWithBundleIdentifier_(BUNDLE)), None), "the app to start")
        self.element = AX.AXUIElementCreateApplication(self.running.processIdentifier())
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

    def open(self):
        return not self.running.isTerminated()


def wait(test, what, seconds=30):
    end = time.time() + seconds
    while time.time() < end:
        found = test()
        if found:
            return found
        time.sleep(0.25)
    raise RuntimeError(f"waited {seconds} seconds for {what}")


# ---------- hands ----------

def place(element):
    at, size = attribute(element, "AXPosition"), attribute(element, "AXSize")
    _, point = AX.AXValueGetValue(at, AX.kAXValueCGPointType, None)
    _, wide = AX.AXValueGetValue(size, AX.kAXValueCGSizeType, None)
    return point.x + wide.width / 2, point.y + wide.height / 2


def click(element):
    AX.AXUIElementPerformAction(element, "AXScrollToVisible")
    time.sleep(0.3)
    spot = place(element)
    for kind in (Quartz.kCGEventMouseMoved, Quartz.kCGEventLeftMouseDown, Quartz.kCGEventLeftMouseUp):
        Quartz.CGEventPost(Quartz.kCGHIDEventTap, Quartz.CGEventCreateMouseEvent(None, kind, spot, Quartz.kCGMouseButtonLeft))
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


RETURN, G, Q, CMD, SHIFT = 36, 5, 12, Quartz.kCGEventFlagMaskCommand, Quartz.kCGEventFlagMaskShift


def choose(app, folder=None, picture=None):
    """In the system's window for choosing a folder: go to this one, or take the one it shows, and press Open."""
    wait(lambda: app.find("AXButton", "Open") if app.find("AXButton", "Cancel") else None, "the window for choosing a folder")
    time.sleep(0.8)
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
    wait(lambda: not app.find("AXButton", "Cancel"), "that window to close")


def look(name):
    subprocess.run(["screencapture", "-x", str(PICTURES / f"{name}.png")], check=False)
