"""Four things only a Mac can show, tried by the mac-bugs workflow: a chosen folder in the Trash, one on a drive that comes and goes
(a disk image), the memory many iPhone photos take, and quitting in the middle of a copy. Never part of the app.

Run by Python it's the person: python packaging/mac-store/tools/bugs.py dist/Bugs.app
Packed into Bugs.app, it's Selfkeeper in the sandbox: it does one thing, writes what it saw to seen.json in its Documents, and ends.
"""
import contextlib
import json
import os
import plistlib
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
from datetime import datetime
from pathlib import Path

KEYS = {"exports": "folder", "page": "page_folder", "Backup": "backups_folder", "Drive": "also"}
EXPORT = "takeout-20261201T000000Z-001.zip"


# ---------- inside: Selfkeeper in the sandbox ----------

def tell(**said):
    seen = Path.home() / "Documents" / "seen.json"
    seen.parent.mkdir(parents=True, exist_ok=True)
    seen.with_suffix(".new").write_text(json.dumps(said, default=str))
    os.replace(seen.with_suffix(".new"), seen)


def keep():
    """The person chose these folders: opening them with the app gives the same permission."""
    from AppKit import NSApplication
    from Foundation import NSObject
    from PyObjCTools import AppHelper
    from selfkeeper import collect, macstore

    class Opener(NSObject):
        def application_openFiles_(self, app, files):
            for folder in files:
                macstore.remember(folder)
                collect.save_state(dict(collect.load_state(), **{KEYS[Path(folder).name]: str(folder)}))
            macstore.faces_file(collect.load_state()["folder"]).write_text("names")
            tell(kept=sorted(collect.load_state()["permissions"]))
            AppHelper.callLater(0.3, lambda: os._exit(0))

    app = NSApplication.sharedApplication()
    opener = Opener.alloc().init()
    app.setDelegate_(opener)
    app.run()


def resolved(options):
    """Where macOS says each kept folder is, and how long it takes to say so."""
    import base64
    from Foundation import NSURL, NSData
    from selfkeeper import collect
    said = {}
    for path, mark in collect.load_state().get("permissions", {}).items():
        raw, start = base64.b64decode(mark), time.monotonic()
        url, _, error = NSURL.URLByResolvingBookmarkData_options_relativeToURL_bookmarkDataIsStale_error_(NSData.dataWithBytes_length_(raw, len(raw)), options, None, None, None)
        said[path] = [str(url.path()) if url else str(error)[:160], round(time.monotonic() - start, 3)]
    return said


def look(wait=False):
    from selfkeeper import app, collect, macstore, send
    app.show_page = lambda address: None
    said = {"sandbox": macstore.on(), "missing": {folder: macstore.missing(folder) for folder in collect.load_state().get("permissions", {})},
            "found": resolved(1 << 10 | 1 << 8 | 1 << 9)}
    start = time.monotonic()
    app.store_start()
    api = app.Api()
    state = api.collect_state()
    said.update(started=round(time.monotonic() - start, 2), folder=state["folder"], away=state["away"], also=api.downloads_waiting().get("away"),
                volumes=sorted(os.listdir("/Volumes")), pressed=api.reach_folder(state["folder"] or "/nothing"), took=round(time.monotonic() - start, 2),
                permissions=sorted(collect.load_state().get("permissions", {})), backups=api.iphone_backups(),
                page=api.page_folder(state["folder"] or "/nothing") if collect.load_state().get("page_folder") else None,
                names=[path.name for path in collect.data_folder().glob("faces-*")], cards=send.cards(), home=send.home_address())
    if state["folder"]:
        said["names_found"] = macstore.faces_file(state["folder"]).is_file()
        if "folder" in said["pressed"]:
            said["made"] = api.make_page(state["folder"], "")
    tell(**said)
    if wait:  # the app stays open, and the drive comes back
        until = time.monotonic() + 25
        while "folder" not in (now := api.reach_folder(state["folder"])) and time.monotonic() < until:
            time.sleep(0.3)
        tell(back=now, page=api.page_folder(now.get("folder", "/nothing")), made=api.make_page(now.get("folder", "/nothing"), ""), backups=api.iphone_backups(), also=api.downloads_waiting().get("away"))
    os._exit(0)


def window(what, how, as_before):
    """The real window. In the middle of something the person closes it, or quits."""
    import AppKit
    from PyObjCTools import AppHelper
    from selfkeeper import app, collect, iphone
    if as_before:
        collect.leave = lambda: None
    exports = Path(collect.load_state()["folder"])
    jobs = {"read": lambda: time.sleep(40), "messages": lambda: iphone.copy_mac(exports, lambda *_: None, Path.home() / "Documents" / "Messages"),
            "move": lambda: collect.move(collect.downloads_folder() / EXPORT, exports)}
    dress = app.dress

    def dressed(view):
        dress(view)
        time.sleep(0.5)
        left = sorted(path.name for path in Path(os.environ["TMPDIR"]).glob("selfkeeper-work-*"))
        problem = []

        def job():
            try:
                jobs[what]()
            except BaseException as error:
                problem.append(repr(error))
        threading.Thread(target=job).start()  # an ordinary thread, like each call from the window's page
        until = time.monotonic() + 20
        while what != "read" and time.monotonic() < until and not problem and not any(path.stat().st_size > 20_000_000 for path in list(exports.rglob("*.part"))):
            time.sleep(0.002)
        tell(left_from_before=left, problem=problem, parts=[[str(path), path.stat().st_size] for path in exports.rglob("*.part")], at=time.time())
        main = next(view for view in AppKit.NSApplication.sharedApplication().windows() if view.title() == "Selfkeeper")
        AppHelper.callAfter((lambda: AppKit.NSApplication.sharedApplication().terminate_(None)) if how == "quit" else (lambda: main.performClose_(None)))

    app.dress = dressed
    app.window()


# ---------- outside: the person ----------

class Person:
    def __init__(self, app):
        self.app = Path(app).resolve()
        self.data = Path.home() / "Library/Containers/app.selfkeeper.bugs/Data"
        self.seen, self.bad = self.data / "Documents" / "seen.json", []

    def start(self, *folders, args, wait=True):
        self.seen.unlink(missing_ok=True)
        run = subprocess.Popen(["open", "-n", "-W", "-a", str(self.app), *map(str, folders), "--args", *args])
        return self.said(run) if wait else run

    def said(self, run, seconds=40):
        try:
            run.wait(seconds)
        except subprocess.TimeoutExpired:
            run.kill()
            print("  it didn't end by itself", flush=True)
        return json.loads(self.seen.read_text()) if self.seen.exists() else {}

    def until_seen(self, seconds=30):
        until = time.monotonic() + seconds
        while not self.seen.exists() and time.monotonic() < until:
            time.sleep(0.1)
        return json.loads(self.seen.read_text()) if self.seen.exists() else {}

    def check(self, what, good, said=""):
        print(("ok   " if good else "BAD  ") + what, "" if good and not said else said, flush=True)
        if not good:
            self.bad.append(what)

    def inside_pids(self):
        return [int(pid) for pid in subprocess.run(["pgrep", "-f", f"{self.app}/Contents/MacOS/"], capture_output=True, text=True).stdout.split()]


def drive(on):
    start = time.monotonic()
    done = subprocess.run(["hdiutil", *(["attach", "t7.sparseimage"] if on else ["detach", "-force", "/Volumes/T7"])], capture_output=True, text=True)
    while os.path.ismount("/Volumes/T7") != on and time.monotonic() < start + 10:
        time.sleep(0.1)
    if done.returncode:  # the app can be faster: it asks for the folder all the time
        print("hdiutil:", done.stderr.strip(), "| mounted now:", os.path.ismount("/Volumes/T7"), subprocess.run(["hdiutil", "info"], capture_output=True, text=True).stdout.count("t7.sparseimage"))
    if os.path.ismount("/Volumes/T7") != on:
        raise RuntimeError("the drive didn't come or go")


def folders(person):
    drive(True)
    top = Path("/Volumes/T7")
    for name in KEYS:
        (top / name).mkdir()
    backup = top / "Backup" / "00008110-000A1B2C3D4E5F6A"
    backup.mkdir()
    (backup / "Manifest.plist").write_bytes(plistlib.dumps({"IsEncrypted": False, "Date": datetime(2026, 12, 1)}))
    shutil.copy("demo/exports/my_events.csv", top / "exports")
    print("chosen:", person.start(*(top / name for name in KEYS), args=["keep"]))
    here = person.start(args=["look"])
    print("--- the drive is on\n", json.dumps(here, indent=1))
    person.check("in the sandbox", here.get("sandbox"))
    person.check("the page is on the drive", (here.get("made") or {}).get("out") == "/Volumes/T7/page/my-life.html", here.get("made"))

    drive(False)
    gone = person.start(args=["look"])
    print("--- the drive is off, its image is still there\n", json.dumps(gone, indent=1))
    person.check("the start doesn't mount it", gone.get("volumes") == ["Macintosh HD"] and "can't be opened now" in str(gone.get("away")), gone.get("volumes"))
    person.check("a button does", gone.get("pressed") == {"folder": "/Volumes/T7/exports"} and "out" in (gone.get("made") or {}), gone.get("pressed"))
    if os.path.ismount("/Volumes/T7"):
        drive(False)
    os.chmod("t7.sparseimage", 0)  # now it's like a real drive: macOS can't bring it back
    gone = person.start(args=["look"])
    print("--- the drive is off, and macOS can't bring it back\n", json.dumps(gone, indent=1))
    person.check("a drive that's off is said", "can't be opened now" in str(gone.get("away")) and gone.get("folder") == "/Volumes/T7/exports")
    person.check("so are the page's folder, the second place and the backups", all("now" in str(gone.get(key)) for key in ("page", "also", "backups")))
    person.check("every permission is kept", len(gone.get("permissions", [])) == 4)
    person.check("it starts fast without the drive", gone.get("started", 99) < 3, [gone.get("started"), gone.get("took")])

    run = person.start(args=["wait"], wait=False)
    person.until_seen()
    person.seen.unlink(missing_ok=True)
    os.chmod("t7.sparseimage", 0o600)
    drive(True)
    back = person.said(run)
    print("--- the drive came back while the app was open\n", json.dumps(back, indent=1))
    person.check("connecting the drive is enough", back.get("back") == {"folder": "/Volumes/T7/exports"} and back.get("page") == {"ok": True}
                 and "out" in back.get("made", {}) and len(back.get("backups", {}).get("backups", [])) == 1 and back.get("also") is None)
    again = person.start(args=["look"])
    person.check("and at the next start all is as before", again.get("away") is None and "out" in (again.get("made") or {}), again)


def trash(person):
    home = Path.home() / "bugs-test"
    for name in ("exports", "page"):
        (home / name).mkdir(parents=True)
    shutil.copy("demo/exports/my_events.csv", home / "exports")
    print("chosen:", person.start(home / "exports", home / "page", args=["keep"]))
    os.rename(home / "exports", home / "My old exports")
    moved = person.start(args=["look"])
    print("--- renamed\n", json.dumps(moved, indent=1))
    person.check("a renamed folder is followed, with the names of faces", moved.get("folder") == str(home / "My old exports") and moved.get("names_found"))
    for number, name in enumerate(("My old exports", "page")):
        trashed = subprocess.run(["/usr/bin/trash", str(home / name)], capture_output=True, text=True) if Path("/usr/bin/trash").exists() else None
        if (home / name).exists():
            print("trash:", trashed and trashed.stderr)
            os.rename(home / name, Path.home() / ".Trash" / f"{name} {number}")
    said = person.start(args=["look"])
    print("--- in the Trash\n", json.dumps(said, indent=1))
    person.check("macOS does find it in the Trash", ".Trash" in str(said.get("found")), said.get("found"))
    person.check("a folder in the Trash isn't used", said.get("folder") is None and said.get("away") is None and said.get("page") is None)


def quitting(person):
    top, tmp = Path("/Volumes/T7"), person.data / "tmp"
    chosen = person.start(top / "exports", args=["keep"])
    print("chosen:", chosen)
    if not chosen:
        raise SystemExit("the exports folder on the drive wasn't opened")
    messages = person.data / "Documents" / "Messages"
    messages.mkdir(parents=True, exist_ok=True)
    database = sqlite3.connect(messages / "chat.db")
    database.execute("CREATE TABLE message (text TEXT)")
    database.executemany("INSERT INTO message VALUES (?)", (("a private message " * 230,) for _ in range(150_000)))
    database.commit()
    database.close()
    export = Path.home() / "Downloads" / EXPORT
    export.parent.mkdir(exist_ok=True)
    subprocess.run(["mkfile", "900m", str(export)], check=True)

    def copies():
        return sorted(f"{path.parent.name}/{path.name}" for place in (tmp, top / "exports") for path in place.rglob("*") if path.is_file() and (path.name.startswith(("copy.sqlite", EXPORT)) or ".part" in path.name))

    def go(what, how, as_before=""):
        run = person.start(args=[what, how, as_before], wait=False)
        said = person.until_seen()
        try:
            run.wait(6)
            took = round(time.time() - said["at"], 1) if said else None
        except subprocess.TimeoutExpired:
            took = None
            for pid in person.inside_pids():
                os.kill(pid, 9)
            run.wait(10)
        print(f"--- {how} during {what}{' (the code as it was)' if as_before else ''}: ended after {took} s, stays behind: {copies()}, before it: {said}", flush=True)
        return took, copies(), said

    took, left, said = go("messages", "quit", "before")
    person.check("as it was, readable messages stay behind", any("copy.sqlite" in name for name in left) and any(".part" in name for name in left), left)
    took, left, said = go("read", "close", "before")
    person.check("as it was, the app stays without a window", took is None, took)
    person.check("the next start deletes the copy that stayed", not said.get("left_from_before") and not any("copy.sqlite" in name for name in left), said)
    for part in (top / "exports").rglob("*.part*"):
        part.unlink()
    for what, how in (("read", "close"), ("messages", "quit"), ("messages", "close"), ("move", "quit")):
        took, left, said = go(what, how)
        person.check(f"{how} during {what}: gone at once, nothing half done", took is not None and took < 4 and not left and not said.get("problem"), said)
        person.check(f"{how} during {what}: it really was in the middle", what == "read" or bool(said.get("parts")), said)
    person.check("the export is still in Downloads", export.stat().st_size == 900 << 20)


def photos(person):
    """The same 12-megapixel photo again and again, in a thread like the window's: with what macOS makes freed after each, and without."""
    from PIL import Image
    Image.effect_noise((4032, 3024), 60).convert("RGB").save("big.jpg", quality=92)
    subprocess.run(["sips", "-s", "format", "heic", "big.jpg", "--out", "big.heic"], check=True, capture_output=True)
    print(f"--- photos of {os.path.getsize('big.heic') >> 10} KB")
    runs = {(pools, pixels): subprocess.Popen([sys.executable, __file__, "photos", pools, pixels], stdout=subprocess.PIPE, text=True)
            for pools in ("as-it-was", "now") for pixels in ("dates", "pixels")}
    grew = {}
    for key, run in runs.items():
        out = run.communicate(timeout=100)[0]
        print(*key, out.strip())
        grew[key] = json.loads(out)["grew_mb"]
    person.check("dates: the memory stays the same now, and grew before", grew["now", "dates"] < 60 < grew["as-it-was", "dates"], str(grew))
    person.check("pixels: the memory stays the same now, and grew before", grew["now", "pixels"] < 200 < grew["as-it-was", "pixels"], str(grew))


def read_photos(pools, pixels):
    sys.path.insert(0, "toolkit")
    import io
    import objc
    from PIL import Image
    from selfkeeper import macstore, selfkeeper
    if pools == "as-it-was":
        objc.autorelease_pool = contextlib.nullcontext
    macstore.read_heic()
    data, sizes, count = Path("big.heic").read_bytes(), [], 40 if pixels == "pixels" else 150

    def size():
        return int(subprocess.run(["ps", "-o", "rss=", "-p", str(os.getpid())], capture_output=True, text=True).stdout) >> 10

    def job():
        for number in range(count):
            if pixels == "pixels":
                Image.open(io.BytesIO(data)).load()
            else:
                selfkeeper.photo_info("IMG.HEIC", data, None)
            if number % (count // 5) == count // 5 - 1:
                sizes.append(size())

    thread = threading.Thread(target=job)
    thread.start()
    thread.join()
    print(json.dumps({"mb": sizes, "grew_mb": sizes[-1] - sizes[0]}))


def vpn(person):
    """A real tunnel that the way out goes through, as with a VPN. Only for the two addresses that are asked about, so the Mac stays online."""
    code = ("import socket, subprocess, sys, time\n"
            "s = socket.socket(socket.AF_SYSTEM, socket.SOCK_DGRAM, 2)\n"
            "s.connect('com.apple.net.utun_control')\n"
            "name = s.getsockopt(2, 2, 20).rstrip(b'\\0').decode()\n"
            "subprocess.run(['ifconfig', name, '10.8.0.2', '10.8.0.1', 'up'], check=True)\n"
            "[subprocess.run(['route', '-n', 'add', '-host', far, '-interface', name], check=True, stdout=subprocess.DEVNULL) for far in ('10.255.255.255', '192.0.2.1')]\n"
            "print(name, flush=True); time.sleep(40)\n")
    before = person.start(args=["look"])
    tunnel = subprocess.Popen(["sudo", sys.executable, "-c", code], stdout=subprocess.PIPE, text=True)
    print("tunnel:", tunnel.stdout.readline().strip())
    after = person.start(args=["look"])
    subprocess.run(["sudo", "kill", str(tunnel.pid)])
    print("--- cards", before.get("cards"), before.get("home"), "\nwith a tunnel", after.get("cards"), after.get("home"))
    person.check("the phone's link has the home network's address with a VPN on", ["10.8.0.2", True] in after.get("cards", []) and after.get("home") == before.get("home"), after.get("home"))


if getattr(sys, "frozen", False):
    args = sys.argv[1:] or ["look"]
    {"keep": keep, "look": look, "wait": lambda: look(True)}.get(args[0], lambda: window(args[0], args[1], len(args) > 2 and args[2] == "before"))()
elif sys.argv[1] == "photos":
    read_photos(*sys.argv[2:])
else:
    person = Person(sys.argv[1])
    subprocess.run(["hdiutil", "create", "-quiet", "-size", "4g", "-type", "SPARSE", "-fs", "APFS", "-volname", "T7", "t7"], check=True)
    for part in (photos, folders, vpn, quitting, trash):
        print(f"\n===== {part.__name__}", flush=True)
        start = time.monotonic()
        try:
            part(person)
        except Exception as error:
            import traceback
            traceback.print_exc(file=sys.stdout)
            person.check(part.__name__, False, repr(error))
        print(f"({time.monotonic() - start:.0f} s)", flush=True)
    print("\nDidn't pass:", person.bad) if person.bad else print("\nAll good")
    sys.exit(bool(person.bad))
