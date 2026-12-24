"""Closing Selfkeeper in the middle of something: no readable copy of messages stays behind, and no file of the person's is left
half written. Each case runs in a program of its own, which is then stopped.

    python -m unittest tests.test_leaving
"""
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

TOOLKIT = Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"
sys.path[:0] = [str(Path(__file__).resolve().parent), str(TOOLKIT)]
import app  # noqa: E402
import collect  # noqa: E402
import iphone  # noqa: E402
import selfkeeper  # noqa: E402

SECRET = b"a private message"
MESSAGES = """
import sqlite3
database = sqlite3.connect(top / "Messages" / "chat.db")
database.execute("CREATE TABLE message (text TEXT)")
database.executemany("INSERT INTO message VALUES (?)", (("a private message %d " % n * 20,) for n in range(3000)))
database.commit(); database.close()
"""


class Program:
    """Another copy of Selfkeeper: runs these lines, with its own temporary folder, and says "ready" when it's where it should be."""

    def __init__(self, top, lines, *before):
        code = f"import sys, time, threading, shutil, os\nfrom pathlib import Path\nsys.path.insert(0, {str(TOOLKIT)!r})\nimport app, collect, iphone\ntop = Path({str(top)!r})\n" + "\n".join((*before, lines))
        names = dict(os.environ, TMPDIR=str(top / "tmp"), TEMP=str(top / "tmp"), TMP=str(top / "tmp"), PYTHONDONTWRITEBYTECODE="1")
        self.run = subprocess.Popen([sys.executable, "-c", code], stdout=subprocess.PIPE, stderr=subprocess.PIPE, stdin=subprocess.PIPE, env=names, text=True)

    def until_ready(self):
        line = self.run.stdout.readline().strip()
        if line != "ready":
            raise AssertionError(line + self.run.communicate()[1])
        return self

    def end(self):
        out, said = self.run.communicate(timeout=20)
        if "Error" in said:
            raise AssertionError(said)
        return out


class Leaving(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.top = Path(folder.name).resolve()
        for name in ("tmp", "exports", "Messages", "Downloads", "data"):
            (self.top / name).mkdir()

    def program(self, lines, *before):
        program = Program(self.top, lines, *before)
        self.addCleanup(program.run.stdout.close)
        self.addCleanup(program.run.stderr.close)
        self.addCleanup(program.run.stdin.close)
        self.addCleanup(program.run.wait)
        self.addCleanup(program.run.kill)
        return program.until_ready()

    def readable(self):
        """Every file with the messages in it, outside the folder they came from. Windows lets nobody read the empty file its owner holds."""
        return [path.relative_to(self.top).as_posix() for top in ("tmp", "exports") for path in (self.top / top).rglob("*")
                if path.is_file() and path.name != collect.HELD and SECRET in path.read_bytes()]

    COPYING = """
def stop_here(*_):
    print("ready", flush=True); time.sleep(60)
real = shutil.copyfile
def copy(source, target, **more):
    real(source, target, **more); stop_here()
shutil.copyfile = copy
"""
    COPY = "iphone.copy_mac(top / 'exports', print_nothing, top / 'Messages')"
    MAC = "import types; iphone.sys = types.SimpleNamespace(platform='darwin'); print_nothing = lambda *_: None"


class Copies(Leaving):
    def test_a_stopped_copy_of_messages_goes_at_the_next_start(self):
        program = self.program(self.COPY, MESSAGES, self.COPYING, self.MAC)
        self.assertEqual(len(self.readable()), 1)
        program.run.kill()  # as when a Mac ends a program: nothing of Python's cleans up
        program.run.wait()
        with mock.patch.object(tempfile, "tempdir", str(self.top / "tmp")):
            with mock.patch.object(collect.time, "time", return_value=time.time() + 10):
                collect.empty_work()
        self.assertEqual(self.readable(), [])
        self.assertEqual(list((self.top / "tmp").iterdir()), [])

    def test_a_copy_that_another_selfkeeper_is_using_stays(self):
        program = self.program(self.COPY, MESSAGES, self.COPYING, self.MAC)
        with mock.patch.object(tempfile, "tempdir", str(self.top / "tmp")), mock.patch.object(collect.time, "time", return_value=time.time() + 10):
            collect.empty_work()
            self.assertEqual(len(self.readable()), 1)
            program.run.kill()
            program.run.wait()
            collect.empty_work()
        self.assertEqual(self.readable(), [])
        self.assertEqual(list((self.top / "tmp").iterdir()), [])

    def test_only_selfkeepers_own_folders_are_emptied(self):
        others = [self.top / "tmp" / name for name in ("tmpabc", collect.WORK + "notes", collect.WORK + "file")]
        for place in others[:2]:
            place.mkdir()
            (place / "mine.txt").write_text("x")
        others[2].write_text("x")
        old = time.time() - 9999
        for place in others:
            os.utime(place, (old, old))
        with mock.patch.object(tempfile, "tempdir", str(self.top / "tmp")):
            collect.empty_work()
        self.assertTrue(all(place.exists() for place in others))
        self.assertTrue((others[1] / "mine.txt").exists())

    @unittest.skipIf(os.name == "nt", "making links needs more rights there")
    def test_a_link_is_not_followed(self):
        mine = self.top / "Downloads"
        (mine / collect.HELD).write_text("x")
        (mine / "photo.jpg").write_text("x")
        os.utime(mine / collect.HELD, (1, 1))
        (self.top / "tmp" / (collect.WORK + "link")).symlink_to(mine)
        with mock.patch.object(tempfile, "tempdir", str(self.top / "tmp")):
            collect.empty_work()
        self.assertTrue((mine / "photo.jpg").exists())

    def test_every_temporary_copy_goes_into_that_folder_and_only_meanwhile(self):
        usual, seen = tempfile.gettempdir(), []

        @collect.private_copies()
        def inner():
            seen.append(tempfile.mkdtemp())  # the way the library for encrypted backups does it

        with collect.private_copies():
            inner()
            seen.append(tempfile.gettempdir())
        self.assertEqual(tempfile.gettempdir(), usual)
        for place in seen:
            self.assertIn(collect.WORK, place)
        self.assertEqual(Path(seen[0]).parent, Path(seen[1]))
        for call in (iphone.copy_backup, iphone.copy_mac, app.make_page):
            self.assertTrue(hasattr(call, "__wrapped__"), call.__name__)

    def test_nothing_stays_after_an_ordinary_end(self):
        self.program("collect.private_copies().__enter__()\nprint('ready', flush=True)").end()
        self.assertEqual(list((self.top / "tmp").iterdir()), [])


@unittest.skipIf(os.name == "nt", "only a Mac leaves this way")
class Leave(Leaving):
    LEAVE = "threading.Thread(target=work).start()\nwait.wait(20); print('ready', flush=True); before = time.time(); collect.leave()"
    MOVE = """
import types
wait = threading.Event()
collect.same_drive = lambda a, b: False
collect.data_folder = lambda: top / "data"
collect.downloads_folder = lambda: top / "Downloads"
def work(): collect.move(top / "Downloads" / "takeout-20261201T000000Z-001.zip", top / "exports")
"""

    def setUp(self):
        super().setUp()
        self.export = self.top / "Downloads" / "takeout-20261201T000000Z-001.zip"
        self.export.write_bytes(b"zip" * 1000)

    def left(self):
        return sorted(path.relative_to(self.top).as_posix() for path in (self.top / "exports").rglob("*") if path.is_file())

    def test_during_a_long_read(self):
        start = time.monotonic()
        self.program(self.LEAVE, "wait = threading.Event()\ndef work(): wait.set(); time.sleep(60)").end()
        self.assertLess(time.monotonic() - start, 15)

    def test_a_move_that_is_still_copying_is_undone(self):
        self.program(self.LEAVE, self.MOVE, """
real = shutil.copy2
def copy(source, target):
    real(source, target); wait.set(); time.sleep(60)
shutil.copy2 = copy
""").end()
        self.assertEqual(self.left(), [])
        self.assertEqual(self.export.read_bytes(), b"zip" * 1000)

    def test_a_copied_move_is_finished(self):
        self.program(self.LEAVE, self.MOVE, """
real = os.replace
def replace(source, target):
    wait.set(); time.sleep(1); real(source, target)
os.replace = replace
""").end()
        self.assertEqual(len(self.left()), 1)
        self.assertFalse(self.left()[0].endswith(".part"))
        self.assertFalse(self.export.exists())

    def test_a_page_being_written_is_finished(self):
        (self.top / "exports" / "my_events.csv").write_text("date,title,note\n2024-05-01,Met Irene,In Lisbon\n")
        self.program(self.LEAVE, """
wait = threading.Event()
real = Path.write_text
def write(path, text, **more):
    if path.name != "my-life.html":
        return real(path, text, **more)
    with open(path, "w", encoding="utf-8") as file:
        file.write(text[:1000]); file.flush(); wait.set(); time.sleep(1); file.write(text[1000:])
Path.write_text = write
def work(): app.make_page(str(top / "exports"), "")
""").end()
        self.assertTrue((self.top / "my-life.html").read_text(encoding="utf-8").rstrip().endswith("</html>"))

    def test_a_copy_of_messages_is_undone(self):
        self.program(self.LEAVE, MESSAGES, self.MAC, """
wait = threading.Event()
real = os.replace
def replace(source, target): raise AssertionError("it had time to finish")
class Slow:
    def __init__(self, path): self.path = path; self.real = sqlite3_connect(path)
    def backup(self, new): self.real.backup(new.real); wait.set(); time.sleep(60)
    def execute(self, *a): return self.real.execute(*a)
    def close(self): self.real.close()
sqlite3_connect = iphone.sqlite3.connect
iphone.sqlite3 = types.SimpleNamespace(connect=Slow, Error=iphone.sqlite3.Error)
def work(): iphone.copy_mac(top / "exports", print_nothing, top / "Messages")
""").end()
        self.assertEqual(self.readable(), [])
        self.assertEqual(list((self.top / "tmp").iterdir()), [])

    def test_photos_under_way_are_undone(self):
        for number in range(3):
            (self.top / "Downloads" / f"{number}.jpg").write_bytes(b"jpeg")
        self.program(self.LEAVE, """
wait = threading.Event()
real, done = shutil.copyfile, []
def copy(source, target, **more):
    real(source, target, **more); done.append(target)
    if len(done) == 2: wait.set(); time.sleep(60)
shutil.copyfile = copy
iphone.plain_photos = lambda path: [(top / "Downloads" / f"{n}.jpg", f"Media/DCIM/100APPLE/{n}.jpg") for n in range(3)]
def work(): iphone.copy_photos(None, None, top / "exports" / "iphone-photos", lambda *_: None)
""").end()
        self.assertEqual(self.left(), ["exports/iphone-photos/100APPLE/0.jpg"])

    def test_a_photo_being_decrypted_is_undone(self):
        self.program(self.LEAVE, """
import tempfile
wait = threading.Event()
class Opened:  # like the library: each photo is written under a made-up name next to where it goes, and then renamed
    def extract_files(self, filter_callback, **more):
        for n in range(2):
            out = filter_callback(relative_path=f"Media/DCIM/100APPLE/{n}.jpg", n=n, total_files=2)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=os.path.dirname(out), delete=False) as half:
                half.write(b"half of a photo")
            if n: wait.set(); time.sleep(60)
            os.replace(half.name, out)
def work(): iphone.copy_photos(None, Opened(), top / "exports" / "iphone-photos", lambda *_: None)
""").end()
        self.assertEqual(self.left(), ["exports/iphone-photos/100APPLE/0.jpg"])
        self.assertEqual([path.name for path in (self.top / "exports" / "iphone-photos").iterdir()], ["100APPLE"])


if __name__ == "__main__":
    unittest.main()
