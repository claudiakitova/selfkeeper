"""Uses the finished app the way a person does, on GitHub's Mac: clicks its buttons with the mouse, chooses folders in the
system's own windows, asks a question, quits, opens it again, and takes pictures on the way. Everything it reads is made up.
The mac-store workflow runs it on every build, because nobody has to own a Mac to work on this app.

    python packaging/mac-store/by_hand.py dist/Selfkeeper.app pictures

ANSWER="Don't Allow" gives that answer, not Allow, if macOS asks whether the app may look for devices on the local network.
It puts made-up messages, contacts, an iPhone backup and exports into this Mac's home folder, so it runs only on GitHub.
"""
import hashlib
import html
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import time
import tomllib
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

if not os.environ.get("GITHUB_ACTIONS"):
    sys.exit("This fills the home folder with made-up messages and contacts, so it runs only on GitHub's Macs.")

import hands  # noqa: E402
from hands import (  # noqa: E402
    AX, CMD, CTRL, SHIFT, A, App, C, F, Q, Quartz, RETURN, V, W, Z,
    answer_question, attribute, cancel, choose, click, everything, in_front, key, look, place, shades, size, wait, words, write)

ROOT = Path(__file__).resolve().parents[2]
HOME = Path.home()
APP, PICTURES = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
EXPORTS, PAGES, EMPTY = HOME / "My exports", HOME / "Documents", HOME / "Nothing here (yet)"
VERSION = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))["project"]["version"]
ANSWER = os.environ.get("ANSWER") or "Allow"
PASSWORD = "tree rings, 2026"
MESSAGES = HOME / "Library" / "Messages"
CONTACTS = HOME / "Library" / "Application Support" / "AddressBook"
BACKUPS = HOME / "Library" / "Application Support" / "MobileSync" / "Backup"
KEPT = HOME / "Library" / "Containers" / "io.github.claudiakitova.selfkeeper" / "Data" / "Library" / "Application Support" / "lifekeeper"
IRENE = "The made-up life of Irene Brooks"
MONTH = f"{datetime.now():%Y-%m}"
hands.PICTURES = PICTURES
report, started = {}, time.time()


def say(text):
    print(f"{time.time() - started:5.1f}s  {text}", flush=True)


def ready_safari():
    """Safari on GitHub's macOS 26 draws no text without this setting (tools/safari/look.py), and only keeps it once it has run
    and made its own settings folder. It changes nothing in Selfkeeper's window."""
    name = "WebKitExperimentalUseGPUProcessForDOMRenderingEnabled"
    subprocess.run(["open", "-g", "-a", "Safari"], check=True)
    wait(lambda: safari() and attribute(safari(), "AXWindows"), "Safari's first window", 60)
    time.sleep(2)
    subprocess.run(["pkill", "-x", "Safari"], check=False)
    wait(lambda: not safari(), "Safari to quit", 10)
    subprocess.run(["defaults", "write", "com.apple.Safari", name, "-bool", "true"], check=True)
    return subprocess.run(["defaults", "read", "com.apple.Safari", name], capture_output=True, text=True).stdout.strip() == "1"


def ready_windows():
    """GitHub's virtual Mac with macOS 27 has 3 processor cores and draws no web page in any app, not in Safari and not in the smallest
    possible app from Apple's own parts. With this setting for all apps, macOS draws them in its graphics process, as it does by itself
    on Macs with 4 cores or more (tools/safari/draw.py). Only this test sets it, never Selfkeeper."""
    version = subprocess.run(["sw_vers", "-productVersion"], capture_output=True, text=True, check=True).stdout.strip()
    if int(version.split(".")[0]) < 27:
        return f"macOS {version}, web pages are drawn without a setting"
    subprocess.run(["defaults", "write", "-g", "WebKit2GPUProcessForDOMRendering", "-bool", "true"], check=True)
    return f"macOS {version}, with a setting for drawing web pages that only this test uses"


# ---------- the made-up home folder ----------

def prepare():
    sys.path[:0] = [str(ROOT / "tests"), str(ROOT / "toolkit" / "selfkeeper")]
    import encrypted_backup
    import test_collect as made_up
    PICTURES.mkdir(parents=True, exist_ok=True)
    shutil.copytree(ROOT / "demo" / "exports", EXPORTS)
    EMPTY.mkdir()
    for number, photo in enumerate(sorted((ROOT / "faces").glob("*.jpg")) if (ROOT / "faces").is_dir() else [], 1):
        (EXPORTS / "photos").mkdir(exist_ok=True)
        shutil.copy(photo, EXPORTS / "photos" / f"2024050{number}_120000.jpg")
    for folder in (MESSAGES, CONTACTS):  # what this Mac made for itself is empty; it's put aside, not mixed in
        if folder.exists():
            folder.rename(folder.with_name(folder.name + "-before"))
        folder.mkdir(parents=True)
    open_now = made_up.database(MESSAGES / "chat.db", made_up.MESSAGES, made_up.messages_rows(), wal=True)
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
    encrypted_backup.write_encrypted_backup(BACKUPS, "00008120-001122334455667E", {
        ("HomeDomain", "Library/SMS/sms.db"): sources / "sms.db", ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"): sources / "AddressBook.sqlitedb"},
        PASSWORD, encrypted_backup.REAL, "Irene's old iPhone", datetime(2026, 11, 20, 9, 0))
    shutil.copy(ROOT / "demo" / "exports" / "goodreads_library_export.csv", HOME / "Downloads" / "goodreads_library_export.csv")
    if not (MESSAGES / "chat.db-wal").stat().st_size:
        raise RuntimeError("the newest messages aren't in a file of their own")
    return open_now  # stays open like on a real Mac, where the newest rows are only in the "-wal" file


def originals():
    """What every file the app reads from holds: Messages with its "-wal" file, Contacts, the iPhone backups and the exports."""
    return {str(path.relative_to(HOME)): hashlib.sha256(path.read_bytes()).hexdigest()
            for folder in (MESSAGES, CONTACTS, BACKUPS, EXPORTS) for path in sorted(folder.rglob("*")) if path.is_file()}


# ---------- what a person does ----------

def step(name, needs=(), settled=True):
    """One thing a person does. A step that fails doesn't bring down the next ones: before each, what's still open is closed
    (settle), and what it needs from earlier steps is there or made now (needs)."""
    def run(test):
        began = time.time()
        try:
            if settled:
                settle()
            for need in needs:
                need()
            said = test()
            report[name] = {"works": True, "said": str(said or "")}
        except Exception as error:
            report[name] = {"works": False, "said": f"{type(error).__name__}: {error}"}
            look(f"failed-{len(report):02}")
        say(("yes  " if report[name]["works"] else "NO   ") + f"{name} ({time.time() - began:.0f}s)  " + report[name]["said"][:400])
        if not report[name]["works"]:
            window = re.sub(r"\s+", " ", app.text()) if app.open() else "the app isn't open"
            say(f"       in front: {in_front()}, windows: {[attribute(part, 'AXTitle') for part in attribute(app.element, 'AXWindows') or []]}, "
                f"it says: … {window[window.find('Watch my Downloads'):][:900]}")
    return run


def settle():
    """The app is open, in front and with only its own window, whatever the step before left behind."""
    global app
    if not app.open():
        app = App(APP)
    for _ in range(3):  # a folder window for messages is followed by one for contacts
        if button("Cancel"):
            cancel(app)
            time.sleep(0.5)
    window = app.window("Selfkeeper")
    if attribute(window, "AXFullScreen"):
        AX.AXUIElementSetAttributeValue(window, "AXFullScreen", False)
        time.sleep(2)
    if in_front() != "Selfkeeper":
        app.front()
        wait(lambda: in_front() == "Selfkeeper", "the app in front", 10)
        time.sleep(0.5)
    for other in [part for part in attribute(app.element, "AXWindows") or [] if attribute(part, "AXTitle") not in ("Selfkeeper", IRENE)]:
        AX.AXUIElementPerformAction(attribute(other, "AXCloseButton") or other, "AXPress")  # About
    if button("Stop, and use my own data"):
        app.bring("Selfkeeper")
        press("Stop, and use my own data")
        wait(lambda: not app.window(IRENE), "her window to close", 10)


def my_exports():
    if not app.sees(str(EXPORTS)):
        press("Choose folder…")
        choose(app, EXPORTS)
        said(str(EXPORTS))


def my_page():
    """A page is made and the app knows its folder, so that questions, the phone and the faces are on."""
    my_exports()
    if attribute(question(), "AXEnabled") and (PAGES / "my-life.html").is_file():
        return
    press("Make my page")
    wait(lambda: button("Cancel") or app.sees("Your page is ready"), "the page or the window for its folder", 60)
    if button("Cancel"):
        choose(app, PAGES)
        said("Your page is ready", 60)
    time.sleep(2)
    settle()


def my_backups():
    if not app.sees("Irene's old iPhone"):
        press("Find backups")
        wait(lambda: button("Cancel") or app.sees("Irene's old iPhone"), "the backups or the window for their folder")
        if button("Cancel"):
            choose(app)
        said("Irene's old iPhone")


def my_faces():
    if (EXPORTS / "photos").is_dir() and not button("Delete all faces"):
        press("Find faces")
        wait(lambda: button("Delete all faces") and app.find("AXTextField", "Who is this?"), "the faces", 90)


def same(seen, meant):
    if seen != meant:
        raise RuntimeError(f"{seen!r}, not {meant!r}")


def button(name):
    return app.find("AXButton", name)


def press(name, times=1):
    click(wait(lambda: button(name), f"the button “{name}”", 10), times)


def said(text, seconds=20):
    wait(lambda: app.sees(text), f"“{text}”", seconds)


def in_sight(text):
    """The words are on the screen where a person sees them, not further down in the window."""
    window = app.window("Selfkeeper")
    top = place(window)[1] - size(window)[1] / 2
    found = next(element for element in everything(window) if attribute(element, "AXRole") == "AXStaticText" and text in re.sub(r"\s+", " ", words(element)))
    if not top + 30 < place(found)[1] < top + size(window)[1]:
        raise RuntimeError(f"“{text}” is there, but outside the window")


def question():
    return next(element for element in everything(app.window("Selfkeeper")) if attribute(element, "AXRole") == "AXTextArea")


def shows(title, text):
    """Does this window show this text? The app can have two windows."""
    window = app.window(title)
    return bool(window) and text in re.sub(r"\s+", " ", " ".join(words(element) for element in everything(window) if attribute(element, "AXRole") == "AXStaticText"))


def named(window, role, name):
    """A link or a heading by its text, which may be on the text inside it."""
    return next((element for element in everything(window) if attribute(element, "AXRole") == role
                 and name in (words(element).strip(), *(words(part).strip() for part in attribute(element, "AXChildren") or []))), None)


def made_up_life():
    app.bring("Selfkeeper")
    press("Try it with a made-up life")
    wait(lambda: shows(IRENE, "Met Leo"), "her page")
    time.sleep(1)


def safari():
    """Safari, or None while it isn't running."""
    pid = subprocess.run(["pgrep", "-x", "Safari"], capture_output=True, text=True).stdout.split()
    return AX.AXUIElementCreateApplication(int(pid[0])) if pid else None


def safari_window(title):
    return next((window for window in (attribute(safari(), "AXWindows") if safari() else None) or [] if title in (attribute(window, "AXTitle") or "")), None)


def comes_to_front(what):
    """The browser has to lie in front of the app, or a person thinks nothing happened. Its first start can take over 10 seconds."""
    began = time.time()
    wait(lambda: in_front() == "Safari", f"Safari in front with {what}", 40)
    return f"Safari in front after {time.time() - began:.0f}s"


def opens_in_browser(name):
    settle()
    press(name)
    front = comes_to_front(name)
    time.sleep(1)
    fields = [attribute(element, "AXValue") for element in everything(safari()) if attribute(element, "AXRole") == "AXTextField"]
    return f"{name}: {front}, shows {next((field for field in fields if field), 'no address')}"


def buttons(name):
    return [element for element in everything(app.element) if attribute(element, "AXRole") == "AXButton" and words(element) == name]


def clipboard(text=None):
    if text is None:
        return subprocess.run(["pbpaste"], capture_output=True, text=True, check=True).stdout
    return subprocess.run(["pbcopy"], input=text, text=True, check=True)


def reopen():
    global app
    wait(lambda: not app.open(), "the app to end", 10)
    app = App(APP)
    app.front()
    time.sleep(0.5)


drawn = {}  # how many greys each window shows, see "draws the words in its windows"
say(ready_windows())
say(f"Safari is ready, with its setting for drawing: {ready_safari()}")
kept = prepare()
before_all = originals()
say(f"screen {Quartz.CGDisplayPixelsWide(Quartz.CGMainDisplayID())} x {Quartz.CGDisplayPixelsHigh(Quartz.CGMainDisplayID())}, may use the mouse: {bool(AX.AXIsProcessTrusted())}")
app = App(APP)
app.front()


@step("opens with its first page")
def _():
    look("01-first-start")
    drawn["its first page"] = shades(app.window("Selfkeeper"))
    if button("Google Gemini"):
        raise RuntimeError("it offers Gemini, so it isn't the store version")


@step("has a Mac's menus, and About says the version")
def _():
    titles = [attribute(entry, "AXTitle") for entry in attribute(attribute(app.element, "AXMenuBar"), "AXChildren")]
    same(titles[1:], ["Selfkeeper", "Edit", "View", "Window"])
    app.menu("Selfkeeper", "About Selfkeeper")
    said(f"Version {VERSION}")
    time.sleep(0.5)
    look("02-about")
    about = " ".join(words(part) for window in attribute(app.element, "AXWindows") if attribute(window, "AXTitle") != "Selfkeeper"
                     for part in everything(window) if attribute(part, "AXRole") == "AXStaticText")
    key(W, CMD)  # closes only the window in front
    wait(lambda: not app.sees(f"Version {VERSION}"), "About to close")
    if not app.window("Selfkeeper"):
        raise RuntimeError("the app's own window closed too")
    return about


@step("shows a made-up life, without any folder of mine")
def _():
    made_up_life()
    if button("Cancel"):
        raise RuntimeError("it asks for a folder")
    look("03-a-made-up-life")
    drawn["the made-up life"] = shades(app.window(IRENE))
    down = lambda: round(place(named(app.window(IRENE), "AXHeading", "2021"))[1])  # noqa: E731
    before = down()
    click(named(app.window(IRENE), "AXLink", "2021"))
    time.sleep(1.5)
    after = down()
    look("03-her-2021")
    if not 0 < after < 350 or after >= before:
        raise RuntimeError(f"the link 2021 on her page doesn't go there: the heading was {before} points down, now {after}")
    key(W, CMD)  # closes only her window
    wait(lambda: not app.window(IRENE), "her window to close", 10)
    if not app.window("Selfkeeper"):
        raise RuntimeError("the app's own window closed too")
    press("Open her page")
    wait(lambda: shows(IRENE, "Met Leo"), "her page again")
    app.bring("Selfkeeper")
    click(question())
    write("When did I meet Leo?")
    key(RETURN)
    wait(lambda: shows("Selfkeeper", "Met Leo"), "the answer", 20)
    time.sleep(0.5)
    look("03-a-question-about-her")
    press("Stop, and use my own data")
    wait(lambda: not app.window(IRENE), "her window to close", 10)
    said("Get your data")
    same(bool(attribute(button("Make my page"), "AXEnabled")), False)
    return f"2021 went from {before} to {after} points down"


@step("Cancel changes nothing")
def _():
    press("Choose folder…")
    cancel(app)
    said("The folder with your exports")
    same(bool(attribute(button("Make my page"), "AXEnabled")), False)
    press("Choose that folder…")
    cancel(app)
    same(bool(button("Choose that folder…")), True)


@step("chooses the exports folder in the system's window")
def _():
    made_up_life()  # choosing my own folder ends it
    app.bring("Selfkeeper")
    press("Choose folder…")
    choose(app, EXPORTS, "03-choosing-a-folder")
    said(EXPORTS.name)
    wait(lambda: not app.window(IRENE), "her window to close", 10)
    same(app.sees("Irene Brooks is made up"), False)


@step("asks for a folder for the page, and not one inside the exports", needs=(my_exports,))
def _():
    press("Make my page")
    cancel(app)
    said("Choose a folder for your page, then press Make my page again")
    press("Make my page")
    choose(app, EXPORTS)
    said("Choose a folder outside your exports")


@step("makes the page in a folder I choose", needs=(my_exports,))
def _():
    press("Make my page")
    choose(app, PAGES)
    said("Your page is ready", 60)
    page = PAGES / "my-life.html"
    title = html.unescape(re.search(r"<title>(.*?)</title>", page.read_text(encoding="utf-8")).group(1))
    window = wait(lambda: safari_window(title), f"Safari with “{title}”", 60)
    wait(lambda: named(window, "AXHeading", title), "the page's heading", 20)
    front = comes_to_front("the page")
    try:
        wait(lambda: shades(window) > 20, "the page to be drawn", 20)
    finally:
        look("04-the-page-in-the-browser")
    return f"{page.stat().st_size:,} bytes, with “{title}”, {front}"


@step("says when a folder has nothing to read", needs=(my_page,))
def _():
    press("Choose folder…")
    choose(app, EMPTY)
    said(EMPTY.name)
    press("Make my page")
    said("Nothing with a date was found in that folder")
    look("05-an-empty-folder")
    press("Choose folder…")
    choose(app, EXPORTS)
    said(EXPORTS.name)


@step("makes one page when pressed twice quickly", needs=(my_page,))
def _():
    press("Make my page", times=2)
    said("Your page is ready", 60)
    time.sleep(2)
    app.front()
    same(app.sees("Your page is ready"), True)


@step("answers a question", needs=(my_page,))
def _():
    click(question())
    key(A, CMD)
    write("When did I meet Leo?")
    key(RETURN)
    said("Met Leo")
    time.sleep(0.5)
    look("06-an-answer")


@step("copies, pastes and undoes in the question", needs=(my_page,))
def _():
    click(question())
    key(A, CMD)
    write("When did I meet Leo?")
    key(A, CMD)
    key(C, CMD)
    time.sleep(0.3)
    same(clipboard(), "When did I meet Leo?")
    clipboard("Who did I write to most?")
    key(A, CMD)
    key(V, CMD)
    wait(lambda: attribute(question(), "AXValue") == "Who did I write to most?", "the pasted question", 5)
    key(Z, CMD)
    wait(lambda: attribute(question(), "AXValue") == "When did I meet Leo?", "the question from before", 5)
    key(Z, CMD, SHIFT)
    wait(lambda: attribute(question(), "AXValue") == "Who did I write to most?", "the pasted question again", 5)


@step("doesn't copy Messages from a wrong folder", needs=(my_exports,))
def _():
    click(buttons("Copy")[-1])
    cancel(app)
    said("press Copy again, then Open")
    click(buttons("Copy")[-1])
    choose(app, PAGES)
    said("Your messages aren't in that folder")


@step("copies Messages without names when I don't open Contacts", needs=(my_exports,))
def _():
    click(buttons("Copy")[-1])
    choose(app)
    cancel(app)
    said("Copied 8 messages")
    said("without names. For names, press Copy again")


@step("says what to do when macOS doesn't let it read Messages", needs=(my_exports,))
def _():
    MESSAGES.joinpath("chat.db").chmod(0)
    try:
        for advice in ("Press Copy again, then Open, without clicking anything inside", "type ~/Library/Messages, copy that folder to your Desktop"):
            click(buttons("Copy")[-1])
            choose(app)
            said(advice)
            time.sleep(0.7)
            in_sight(advice)
    finally:
        MESSAGES.joinpath("chat.db").chmod(0o644)
    look("07-macos-said-no")
    if app.sees("Full Disk Access"):
        raise RuntimeError("it points to Full Disk Access")


@step("copies Messages from a copy of its folder, and says when contacts are refused", needs=(my_exports,))
def _():
    copy, book = HOME / "Desktop" / "Messages", next(CONTACTS.glob("Sources/*/AddressBook-v22.abcddb"))
    shutil.copytree(MESSAGES, copy)
    waiting = (copy / "chat.db-wal").stat().st_size
    book.chmod(0)
    try:
        click(buttons("Copy")[-1])
        choose(app, copy)
        choose(app)
        said("Copied 8 messages")
        said("names: macOS didn't let Selfkeeper read your contacts")  # or "some of the names": macOS itself may put a book of its own there
    finally:
        book.chmod(0o644)
        shutil.rmtree(copy)
    look("07-contacts-refused")
    return f"8 messages, with {waiting:,} bytes of them in the -wal file"


@step("copies Messages and contacts from this Mac", needs=(my_exports,))
def _():
    click(buttons("Copy")[-1])
    choose(app, None, "07-the-messages-folder")
    choose(app)
    wait(lambda: app.sees("Copied 8 messages") and not app.sees("without names"), "the copy")
    look("08-messages-copied")
    folder = EXPORTS / f"mac-messages-{MONTH}"
    names = sum(sqlite3.connect(book).execute("SELECT count(*) FROM ZABCDRECORD WHERE ZLASTNAME IN ('Berg', 'Hart')").fetchone()[0]
                for book in folder.glob("contacts/*/AddressBook-v22.abcddb"))
    same(names, 2)
    return f"8 messages and {names} contacts in {folder.name}"


@step("finds the iPhone backup and copies it", needs=(my_exports,))
def _():
    press("Find backups")
    cancel(app)
    said("press Find backups again")
    press("Find backups")
    choose(app, PAGES)
    said("There are no iPhone backups in that folder")
    press("Find backups")
    choose(app)
    said("Irene's iPhone")
    look("09-iphone-backup")
    press("Copy messages")
    wait(lambda: (EXPORTS / "iphone-2026-12" / "sms.db").is_file(), "the copy")


@step("opens an encrypted iPhone backup, only with its password", needs=(my_exports, my_backups))
def _():
    copy = lambda: click(buttons("Copy messages")[1])  # noqa: E731
    copy()
    said("This backup is encrypted. Type the password")
    folder, field = EXPORTS / "iphone-2026-11", app.find("AXTextField", "The backup's password", exact=False)
    click(field)
    write(PASSWORD.replace("rings", "ring"))
    copy()
    said("That password didn't open the backup", 90)
    time.sleep(0.7)
    in_sight("That password didn't open the backup")
    if folder.exists():
        raise RuntimeError("the wrong password left something behind")
    look("10-wrong-password")
    click(field)
    key(A, CMD)
    write(PASSWORD)
    began = time.time()
    copy()
    said("Copied 8 messages into iphone-2026-11", 90)
    took = time.time() - began
    messages = sqlite3.connect(folder / "sms.db").execute("SELECT count(*) FROM message").fetchone()[0]
    names = sqlite3.connect(folder / "AddressBook.sqlitedb").execute("SELECT count(*) FROM ABPerson").fetchone()[0]
    return f"{messages} messages and {names} contacts, opened and copied in {took:.0f}s"


@step("sees a new export in Downloads and moves it", needs=(my_exports,))
def _():
    click(app.find("AXCheckBox", "Watch my Downloads folder for exports", exact=False))
    click(wait(lambda: button("Move to my folder"), "the export"))
    wait(lambda: (EXPORTS / f"goodreads-{MONTH}" / "goodreads_library_export.csv").is_file(), "the move")
    if (HOME / "Downloads" / "goodreads_library_export.csv").exists():
        raise RuntimeError("it's still in Downloads")


@step("offers everything to the phone", needs=(my_page,))
def _():
    press("Send to my phone")
    began = time.time()
    link = wait(lambda: re.search(r"http://[\d.]+:\d+/\w+", app.text()), "the link").group(0)
    took = time.time() - began
    asked = answer_question(ANSWER, 2, [app.pid])
    look("11-send-to-my-phone")
    page = urllib.request.urlopen(link, timeout=10).read().decode()
    file = re.search(r'href="((?!selfkeeper:)[^"]+\.selfkeeper\.json)"', page).group(1)
    life = json.loads(urllib.request.urlopen(urllib.parse.urljoin(link + "/", file), timeout=20).read())
    said("Sent. Your phone has everything on your page", 10)
    if took > 6:
        raise RuntimeError(f"the code took {took:.0f} seconds")
    return f"the code came after {took:.1f}s, {len(json.dumps(life)):,} letters arrived, macOS asked: {asked or 'nothing'}"


@step("finds faces and keeps a name", needs=(my_page,))
def _():
    if not (EXPORTS / "photos").is_dir():
        return "no photos of people here, skipped"
    press("Find faces")
    field = wait(lambda: app.find("AXTextField", "Who is this?"), "the faces", 90)
    click(field)
    write("Eileen")
    key(RETURN)
    click(wait(lambda: button("Update my page with these names"), "the button for the names"))
    said("Your page is ready", 60)
    time.sleep(1)
    app.front()
    wait(lambda: any(attribute(element, "AXValue") == "Eileen" for element in everything(app.element) if attribute(element, "AXRole") == "AXTextField"), "the name")
    look("12-faces")
    if "Eileen" not in (PAGES / "my-life.html").read_text(encoding="utf-8"):
        raise RuntimeError("the name isn't on the page")


@step("deletes all faces", needs=(my_page, my_faces))
def _():
    if not (EXPORTS / "photos").is_dir():
        return "no photos of people here, skipped"
    same(bool(list(KEPT.glob("faces-*"))), True)
    press("Delete all faces")
    click(wait(lambda: button("Keep them"), "the second question", 5))
    click(wait(lambda: button("Delete all faces"), "the button again", 5))
    click(wait(lambda: button("Yes, delete them"), "the second question", 5))
    said("All faces are deleted")
    look("12-faces-deleted")
    same([bool(app.find("AXTextField", "Who is this?")), bool(button("Delete all faces")), [path.name for path in KEPT.glob("faces-*")]], [False, False, []])
    before = (PAGES / "my-life.html").stat().st_mtime
    press("Make my page")
    wait(lambda: (PAGES / "my-life.html").stat().st_mtime > before, "the page without names", 60)
    said("Your page is ready", 60)
    if "Eileen" in (PAGES / "my-life.html").read_text(encoding="utf-8"):
        raise RuntimeError("the name is still on the page")
    time.sleep(1)
    app.front()


@step("opens its privacy policy and contact page in the browser")
def _():
    seen = [opens_in_browser(name) for name in ("Privacy policy", "Contact")]
    app.front()
    time.sleep(0.5)
    return "; ".join(seen)


@step("draws the words in its windows", settled=False)
def _():
    if len(drawn) < 2 or min(drawn.values()) < 20:
        raise RuntimeError(f"blank: greys in each window {drawn}")
    return f"greys in each window: {drawn}"


@step("fits in a small window and fills the screen")
def _():
    window = app.window("Selfkeeper")
    before = size(window)
    AX.AXUIElementSetAttributeValue(window, "AXSize", AX.AXValueCreate(AX.kAXValueCGSizeType, Quartz.CGSizeMake(200, 200)))
    time.sleep(0.7)
    small = size(window)
    look("13-small")
    if small[0] < 500 or small[1] < 500:
        raise RuntimeError(f"it can be made as small as {small}")
    key(F, CTRL, CMD)
    wait(lambda: attribute(window, "AXFullScreen"), "full screen", 10)
    time.sleep(1.5)
    look("14-full-screen")
    key(F, CTRL, CMD)
    wait(lambda: not attribute(window, "AXFullScreen"), "the window again", 10)
    time.sleep(1.5)
    return f"from {before} to {small}"


@step("closes with the red button, opens again, and still has my folders", needs=(my_page, my_backups))
def _():
    before = (PAGES / "my-life.html").stat().st_mtime
    click(attribute(app.window("Selfkeeper"), "AXCloseButton"))
    reopen()
    said(EXPORTS.name)
    press("Make my page")
    said("Your page is ready", 60)  # without asking for a folder
    if (PAGES / "my-life.html").stat().st_mtime <= before:
        raise RuntimeError("the page wasn't written again")
    time.sleep(1)
    app.front()
    look("15-after-a-restart")
    if (EXPORTS / f"mac-messages-{MONTH}").is_dir() and "text message" not in (PAGES / "my-life.html").read_text(encoding="utf-8"):
        raise RuntimeError("the copied messages aren't on the page")
    press("Find backups")
    said("Irene's iPhone")  # without asking for its folder


@step("ends when its own window closes, with the made-up life open")
def _():
    made_up_life()
    app.bring("Selfkeeper")
    click(attribute(app.window("Selfkeeper"), "AXCloseButton"))
    reopen()


@step("closes with Cmd+W, and quits with Cmd+Q")
def _():
    app.front()
    time.sleep(0.5)
    key(W, CMD)
    reopen()
    key(Q, CMD)
    wait(lambda: not app.open(), "the app to quit", 10)


@step("leaves every original byte for byte as it was", settled=False)
def _():
    now = originals()
    same([name for name in before_all if now.get(name) != before_all[name]], [])
    chat = [f"{name.rsplit('/', 1)[1]} {(HOME / name).stat().st_size:,} bytes" for name in before_all if "/Messages/" in name]
    new = sorted({name.rsplit("/", 1)[0] for name in now if name not in before_all and not name.startswith("My exports/")})
    beside = [name for name in now if name not in before_all and name.startswith("Library/Messages/chat.db")]
    if beside:
        raise RuntimeError(f"new files next to the messages: {beside}")
    return f"{len(before_all)} files the same, among them {', '.join(chat)}" + (f"; new files from macOS itself in: {new}" if new else "")


late = answer_question(ANSWER, 1)  # a question stays until it's answered, so one that came at any time is still there
say(f"macOS asked at the end: {late or 'nothing'}")
bad = [name for name, result in report.items() if not result["works"]]
(PICTURES / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
say("Everything works by hand." if not bad else "DOESN'T WORK BY HAND: " + ", ".join(bad))
sys.exit(1 if bad else 0)
