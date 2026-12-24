"""Uses the finished app the way a person does, on GitHub's Mac: clicks its buttons with the mouse, chooses folders in the
system's own windows, asks a question, quits, opens it again, and takes pictures on the way. Everything it reads is made up.
The mac-store workflow runs it on every build, because nobody has to own a Mac to work on this app.

    python packaging/mac-store/by_hand.py dist/Selfkeeper.app pictures

ANSWER="Don't Allow" gives that answer, not Allow, if macOS asks whether the app may look for devices on the local network.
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
import tomllib
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

if not os.environ.get("GITHUB_ACTIONS"):
    sys.exit("This fills the home folder with made-up messages and contacts, so it runs only on GitHub's Macs.")

from AppKit import NSWorkspace  # noqa: E402

import hands  # noqa: E402
from hands import (  # noqa: E402
    AX, CMD, CTRL, SHIFT, A, App, C, F, Q, Quartz, RETURN, V, W, Z,
    answer_question, attribute, cancel, choose, click, everything, key, look, size, wait, words, write)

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
MONTH = f"{datetime.now():%Y-%m}"
hands.PICTURES = PICTURES
report, started = {}, time.time()


def say(text):
    print(f"{time.time() - started:5.1f}s  {text}", flush=True)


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
    encrypted_backup.write_encrypted_backup(BACKUPS, "00008120-001122334455667E", {
        ("HomeDomain", "Library/SMS/sms.db"): sources / "sms.db", ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"): sources / "AddressBook.sqlitedb"},
        PASSWORD, encrypted_backup.REAL, "Irene's old iPhone", datetime(2026, 11, 20, 9, 0))
    shutil.copy(ROOT / "demo" / "exports" / "goodreads_library_export.csv", HOME / "Downloads" / "goodreads_library_export.csv")
    return made_up  # keeps the messages database open: its newest rows are only in its "-wal" file, like on a real Mac


# ---------- what a person does ----------

def step(name):
    def run(test):
        began = time.time()
        try:
            said = test()
            report[name] = {"works": True, "said": str(said or "")}
        except Exception as error:
            report[name] = {"works": False, "said": f"{type(error).__name__}: {error}"}
            look(f"failed-{len(report):02}")
        say(("yes  " if report[name]["works"] else "NO   ") + f"{name} ({time.time() - began:.0f}s)  " + report[name]["said"][:400])
    return run


def same(seen, meant):
    if seen != meant:
        raise RuntimeError(f"{seen!r}, not {meant!r}")


def button(name):
    return app.find("AXButton", name)


def said(text, seconds=20):
    wait(lambda: app.sees(text), f"“{text}”", seconds)


def question():
    return next(element for element in everything(app.element) if attribute(element, "AXRole") == "AXTextArea")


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


kept = prepare()
say(f"screen {Quartz.CGDisplayPixelsWide(Quartz.CGMainDisplayID())} x {Quartz.CGDisplayPixelsHigh(Quartz.CGMainDisplayID())}, may use the mouse: {bool(AX.AXIsProcessTrusted())}")
app = App(APP)
app.front()


@step("opens with its first page")
def _():
    look("01-first-start")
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


@step("Cancel changes nothing")
def _():
    click(button("Choose folder…"))
    cancel(app)
    said("The folder with your exports")
    same(bool(attribute(button("Make my page"), "AXEnabled")), False)
    click(button("Choose that folder…"))
    cancel(app)
    same(bool(button("Choose that folder…")), True)


@step("chooses the exports folder in the system's window")
def _():
    click(button("Choose folder…"))
    choose(app, EXPORTS, "03-choosing-a-folder")
    said(EXPORTS.name)


@step("asks for a folder for the page, and not one inside the exports")
def _():
    click(button("Make my page"))
    cancel(app)
    said("Choose a folder for your page, then press Make my page again")
    click(button("Make my page"))
    choose(app, EXPORTS)
    said("Choose a folder outside your exports")


@step("makes the page in a folder I choose")
def _():
    click(button("Make my page"))
    choose(app, PAGES)
    said("Your page is ready", 60)
    page = PAGES / "my-life.html"
    time.sleep(3)
    look("04-the-page-in-the-browser")
    front = NSWorkspace.sharedWorkspace().frontmostApplication().localizedName()
    return f"{page.stat().st_size:,} bytes, in front now: {front}"


@step("says when a folder has nothing to read")
def _():
    app.front()
    time.sleep(0.5)
    click(button("Choose folder…"))
    choose(app, EMPTY)
    said(EMPTY.name)
    click(button("Make my page"))
    said("Nothing with a date was found in that folder")
    look("05-an-empty-folder")
    click(button("Choose folder…"))
    choose(app, EXPORTS)
    said(EXPORTS.name)


@step("makes one page when pressed twice quickly")
def _():
    click(button("Make my page"), times=2)
    said("Your page is ready", 60)
    time.sleep(2)
    app.front()
    same(app.sees("Your page is ready"), True)


@step("answers a question")
def _():
    time.sleep(0.5)
    click(question())
    write("When did I meet Leo?")
    key(RETURN)
    said("Met Leo")
    time.sleep(0.5)
    look("06-an-answer")


@step("copies, pastes and undoes in the question")
def _():
    click(question())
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


@step("doesn't copy Messages from a wrong folder")
def _():
    click(buttons("Copy")[-1])
    cancel(app)
    said("press Copy again, then Open")
    click(buttons("Copy")[-1])
    choose(app, PAGES)
    said("Your messages aren't in that folder")


@step("copies Messages without names when I don't open Contacts")
def _():
    click(buttons("Copy")[-1])
    choose(app)
    cancel(app)
    said("Copied 8 messages")
    said("without names. For names, press Copy again")


@step("says what to do when macOS doesn't let it read Messages")
def _():
    MESSAGES.joinpath("chat.db").chmod(0)
    try:
        for advice in ("Press Copy again, then Open, without clicking anything inside", "type ~/Library/Messages, copy that folder to your Desktop"):
            click(buttons("Copy")[-1])
            choose(app)
            said(advice)
    finally:
        MESSAGES.joinpath("chat.db").chmod(0o644)
    look("07-macos-said-no")
    if app.sees("Full Disk Access"):
        raise RuntimeError("it points to Full Disk Access")


@step("copies Messages from a copy of its folder, and says when contacts are refused")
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
        said("without names: macOS didn't let Selfkeeper read your contacts")
    finally:
        book.chmod(0o644)
        shutil.rmtree(copy)
    look("07-contacts-refused")
    return f"8 messages, with {waiting:,} bytes of them in the -wal file"


@step("copies Messages and contacts from this Mac")
def _():
    click(buttons("Copy")[-1])
    choose(app, None, "07-the-messages-folder")
    choose(app)
    wait(lambda: app.sees("Copied 8 messages") and not app.sees("without names"), "the copy")
    look("08-messages-copied")
    folder = EXPORTS / f"mac-messages-{MONTH}"
    names = sqlite3.connect(next(folder.glob("contacts/*/AddressBook-v22.abcddb"))).execute("SELECT count(*) FROM ZABCDRECORD").fetchone()[0]
    return f"8 messages and {names} contacts in {folder.name}"


@step("finds the iPhone backup and copies it")
def _():
    click(button("Find backups"))
    cancel(app)
    said("press Find backups again")
    click(button("Find backups"))
    choose(app, PAGES)
    said("There are no iPhone backups in that folder")
    click(button("Find backups"))
    choose(app)
    said("Irene's iPhone")
    look("09-iphone-backup")
    click(button("Copy messages"))
    wait(lambda: (EXPORTS / "iphone-2026-12" / "sms.db").is_file(), "the copy")


@step("opens an encrypted iPhone backup, only with its password")
def _():
    said("Irene's old iPhone")
    copy = lambda: click(buttons("Copy messages")[1])  # noqa: E731
    copy()
    said("This backup is encrypted. Type the password")
    folder, field = EXPORTS / "iphone-2026-11", app.find("AXTextField", "The backup's password", exact=False)
    click(field)
    write(PASSWORD.replace("rings", "ring"))
    copy()
    said("That password didn't open the backup", 90)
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


@step("sees a new export in Downloads and moves it")
def _():
    click(app.find("AXCheckBox", "Watch my Downloads folder for exports", exact=False))
    click(wait(lambda: button("Move to my folder"), "the export"))
    wait(lambda: (EXPORTS / f"goodreads-{MONTH}" / "goodreads_library_export.csv").is_file(), "the move")
    if (HOME / "Downloads" / "goodreads_library_export.csv").exists():
        raise RuntimeError("it's still in Downloads")


@step("offers everything to the phone")
def _():
    click(button("Send to my phone"))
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


@step("finds faces and keeps a name")
def _():
    if not (EXPORTS / "photos").is_dir():
        return "no photos of people here, skipped"
    click(button("Find faces"))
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


@step("closes with the red button, opens again, and still has my folders")
def _():
    before = (PAGES / "my-life.html").stat().st_mtime
    click(attribute(app.window("Selfkeeper"), "AXCloseButton"))
    reopen()
    said(EXPORTS.name)
    click(button("Make my page"))
    said("Your page is ready", 60)  # without asking for a folder
    if (PAGES / "my-life.html").stat().st_mtime <= before:
        raise RuntimeError("the page wasn't written again")
    time.sleep(1)
    app.front()
    look("15-after-a-restart")
    if "text message" not in (PAGES / "my-life.html").read_text(encoding="utf-8"):
        raise RuntimeError("the copied messages aren't on the page")
    click(button("Find backups"))
    said("Irene's iPhone")  # without asking for its folder


@step("closes with Cmd+W, and quits with Cmd+Q")
def _():
    app.front()
    time.sleep(0.5)
    key(W, CMD)
    reopen()
    key(Q, CMD)
    wait(lambda: not app.open(), "the app to quit", 10)


bad = [name for name, result in report.items() if not result["works"]]
(PICTURES / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
say("Everything works by hand." if not bad else "DOESN'T WORK BY HAND: " + ", ".join(bad))
sys.exit(1 if bad else 0)
