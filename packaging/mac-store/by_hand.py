"""Uses the finished app the way a person does, on GitHub's Mac: clicks its buttons with the mouse, chooses folders in the
system's own windows, asks a question, quits, opens it again, and takes pictures on the way. Everything it reads is made up.
The mac-store workflow runs it on every build, because nobody has to own a Mac to work on this app.

    python packaging/mac-store/by_hand.py dist/Selfkeeper.app pictures

It puts made-up messages, contacts, an iPhone backup and exports into this Mac's home folder, so it runs only on GitHub.
"""
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

if not os.environ.get("GITHUB_ACTIONS"):
    sys.exit("This fills the home folder with made-up messages and contacts, so it runs only on GitHub's Macs.")

import ApplicationServices as AX  # noqa: E402
import Quartz  # noqa: E402
from AppKit import NSRunningApplication, NSWorkspace  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
HOME = Path.home()
APP, PICTURES = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
BUNDLE = "io.github.claudiakitova.selfkeeper"
EXPORTS, PAGES = HOME / "My exports", HOME / "Documents"
MESSAGES = HOME / "Library" / "Messages"
CONTACTS = HOME / "Library" / "Application Support" / "AddressBook"
BACKUPS = HOME / "Library" / "Application Support" / "MobileSync" / "Backup"
MONTH = f"{datetime.now():%Y-%m}"
report, started = {}, time.time()


def say(text):
    print(f"{time.time() - started:5.1f}s  {text}", flush=True)


# ---------- the made-up home folder ----------

def prepare():
    sys.path[:0] = [str(ROOT / "tests"), str(ROOT / "toolkit" / "selfkeeper")]
    import test_collect as made_up
    PICTURES.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / "demo" / "exports", EXPORTS)
    for number, photo in enumerate(sorted((ROOT / "faces").glob("*.jpg")) if (ROOT / "faces").is_dir() else [], 1):
        (EXPORTS / "photos").mkdir(exist_ok=True)
        shutil.copy(photo, EXPORTS / "photos" / f"2024050{number}_120000.jpg")
    for folder in (MESSAGES, CONTACTS):  # what this Mac made for itself is empty; it's put aside, not mixed in
        if folder.exists():
            folder.rename(folder.with_name(folder.name + "-before"))
        folder.mkdir(parents=True)
    made_up.database(MESSAGES / "chat.db", made_up.MESSAGES, made_up.messages_rows(), wal=True)
    book = CONTACTS / "Sources" / "MADE-UP" / "AddressBook-v22.abcddb"
    made_up.database(book, """
        CREATE TABLE ZABCDRECORD (Z_PK INTEGER PRIMARY KEY, ZFIRSTNAME TEXT, ZLASTNAME TEXT, ZORGANIZATION TEXT);
        CREATE TABLE ZABCDPHONENUMBER (Z_PK INTEGER PRIMARY KEY, ZOWNER INTEGER, ZFULLNUMBER TEXT);
        CREATE TABLE ZABCDEMAILADDRESS (Z_PK INTEGER PRIMARY KEY, ZOWNER INTEGER, ZADDRESS TEXT);""",
        [("ZABCDRECORD", [(1, "Anna", "Berg", None), (2, "Leo", "Hart", None)]), ("ZABCDPHONENUMBER", [(1, 1, "(555) 010-2345")]),
         ("ZABCDEMAILADDRESS", [(1, 2, "leo@example.com")])]).close()
    sources = Path(os.environ["RUNNER_TEMP"]) / "sources"
    made_up.database(sources / "sms.db", made_up.MESSAGES, made_up.messages_rows()).close()
    made_up.database(sources / "AddressBook.sqlitedb", made_up.CONTACTS, made_up.contacts_rows()).close()
    made_up.write_backup(BACKUPS, "00008110-000A1B2C3D4E5F6A", {("HomeDomain", "Library/SMS/sms.db"): sources / "sms.db",
                                                               ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"): sources / "AddressBook.sqlitedb"})
    shutil.copy(ROOT / "demo" / "exports" / "goodreads_library_export.csv", HOME / "Downloads" / "goodreads_library_export.csv")
    return made_up  # keeps the messages database open: its newest rows are only in its "-wal" file, like on a real Mac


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
    def __init__(self):
        subprocess.run(["open", "-a", str(APP)], check=True)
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


# ---------- what a person does ----------

def step(name):
    def run(test):
        try:
            said = test()
            report[name] = {"works": True, "said": str(said or "")}
        except Exception as error:
            report[name] = {"works": False, "said": f"{type(error).__name__}: {error}"}
            look(f"failed-{len(report):02}")
        say(("yes  " if report[name]["works"] else "NO   ") + name + "  " + report[name]["said"][:300])
    return run


kept = prepare()
say(f"screen {Quartz.CGDisplayPixelsWide(Quartz.CGMainDisplayID())} x {Quartz.CGDisplayPixelsHigh(Quartz.CGMainDisplayID())}, may use the mouse: {bool(AX.AXIsProcessTrusted())}")
app = App()
app.front()


@step("opens with its first page")
def _():
    look("1-first-start")
    if app.find("AXButton", "Google Gemini"):
        raise RuntimeError("it offers Gemini, so it isn't the store version")


@step("chooses the exports folder in the system's window")
def _():
    click(app.find("AXButton", "Choose folder…"))
    choose(app, EXPORTS, "2-choosing-a-folder")
    wait(lambda: app.sees(EXPORTS.name), "the folder's name")


@step("makes the page in a folder I choose")
def _():
    click(app.find("AXButton", "Make my page"))
    choose(app, PAGES)
    wait(lambda: app.sees("Your page is ready"), "the page", 60)
    page = PAGES / "my-life.html"
    time.sleep(4)
    look("3-the-page-in-the-browser")
    front = NSWorkspace.sharedWorkspace().frontmostApplication().localizedName()
    return f"{page.stat().st_size:,} bytes, in front now: {front}"


@step("answers a question")
def _():
    app.front()
    time.sleep(0.5)
    click(next(element for element in everything(app.element) if attribute(element, "AXRole") == "AXTextArea"))
    write("When did I meet Leo?")
    key(RETURN)
    wait(lambda: app.sees("Met Leo"), "the answer")
    time.sleep(0.5)
    look("4-an-answer")


@step("copies Messages and contacts from this Mac")
def _():
    row = app.find("AXStaticText", "Messages on this Mac")
    buttons = [element for element in everything(app.element) if attribute(element, "AXRole") == "AXButton" and words(element) == "Copy"]
    click(buttons[-1])
    choose(app, None, "5-the-messages-folder")
    choose(app)
    wait(lambda: app.sees("Copied 8 messages"), "the copy")
    look("6-messages-copied")
    folder = EXPORTS / f"mac-messages-{MONTH}"
    names = sqlite3.connect(next(folder.glob("contacts/*/AddressBook-v22.abcddb"))).execute("SELECT count(*) FROM ZABCDRECORD").fetchone()[0]
    return f"8 messages and {names} contacts in {folder.name}" + ("" if row else ", but the row has no name")


@step("finds the iPhone backup and copies it")
def _():
    click(app.find("AXButton", "Find backups"))
    choose(app)
    wait(lambda: app.sees("Irene's iPhone"), "the backup")
    look("7-iphone-backup")
    click(app.find("AXButton", "Copy messages"))
    wait(lambda: (EXPORTS / "iphone-2026-12" / "sms.db").is_file(), "the copy")


@step("sees a new export in Downloads and moves it")
def _():
    click(app.find("AXCheckBox", "Watch my Downloads folder for exports", exact=False))
    click(wait(lambda: app.find("AXButton", "Move to my folder"), "the export"))
    wait(lambda: (EXPORTS / f"goodreads-{MONTH}" / "goodreads_library_export.csv").is_file(), "the move")
    if (HOME / "Downloads" / "goodreads_library_export.csv").exists():
        raise RuntimeError("it's still in Downloads")


@step("offers everything to the phone")
def _():
    click(app.find("AXButton", "Send to my phone"))
    link = wait(lambda: re.search(r"http://[\d.]+:\d+/\w+", app.text()), "the link").group(0)
    time.sleep(0.5)
    look("8-send-to-my-phone")
    page = urllib.request.urlopen(link, timeout=10).read().decode()
    file = re.search(r'href="([^"]+\.selfkeeper\.json)"', page).group(1)
    life = json.loads(urllib.request.urlopen(urllib.parse.urljoin(link + "/", file), timeout=20).read())
    return f"{len(json.dumps(life)):,} letters arrived"


@step("finds faces and keeps a name")
def _():
    if not (EXPORTS / "photos").is_dir():
        return "no photos of people here, skipped"
    click(app.find("AXButton", "Find faces"))
    field = wait(lambda: app.find("AXTextField", "Who is this?"), "the faces", 120)
    click(field)
    write("Eileen")
    key(RETURN)
    time.sleep(1)
    look("9-faces")


@step("quits, opens again, and still has my folders")
def _():
    global app
    app.front()
    time.sleep(0.5)
    before = (PAGES / "my-life.html").stat().st_mtime
    key(Q, CMD)
    wait(lambda: not app.open(), "the app to quit")
    app = App()
    app.front()
    wait(lambda: app.sees(EXPORTS.name), "the folder it had")
    click(app.find("AXButton", "Make my page"))
    wait(lambda: app.sees("Your page is ready"), "the page, without asking for a folder", 60)
    if (PAGES / "my-life.html").stat().st_mtime <= before:
        raise RuntimeError("the page wasn't written again")
    text = (PAGES / "my-life.html").read_text(encoding="utf-8")
    time.sleep(1)
    app.front()
    look("10-after-a-restart")
    return "the copied messages are on the page" if "text message" in text else "the page doesn't show the copied messages"


bad = [name for name, result in report.items() if not result["works"]]
(PICTURES / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
say("Everything works by hand." if not bad else "DOESN'T WORK BY HAND: " + ", ".join(bad))
sys.exit(1 if bad else 0)
