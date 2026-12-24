"""The Mac App Store version's window: which folders it asks for, what it says when the wrong one is chosen, and which it remembers.

    python -m unittest tests.test_store_window
"""
import os
import plistlib
import shutil
import sqlite3
import sys
import tempfile
import types
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper")]
import app  # noqa: E402
import iphone  # noqa: E402
from test_collect import MESSAGES, database, messages_rows  # noqa: E402

macstore, collect = app.macstore, app.macstore.collect
LOCKS = os.name == "posix" and os.geteuid() != 0  # chmod 000 keeps nobody out on Windows, nor root anywhere


class Window:
    """Stands in for the window: hands back the folders the person would choose, one after another. None is Cancel."""

    def __init__(self, *folders):
        self.folders, self.opened, self.uid = list(folders), [], "master"
        self.gui = types.SimpleNamespace(create_file_dialog=self._store_panel)

    def _store_panel(self, kind, start, several, name, types, uid):
        self.opened.append(Path(start))
        return self._next()

    def create_file_dialog(self, kind):
        self.opened.append(None)
        return self._next()

    def _next(self):
        folder = self.folders.pop(0)
        return (str(folder),) if folder else None

    def evaluate_js(self, script):
        pass


class Store(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name).resolve()
        self.library, self.exports, self.other = self.home / "Library", self.home / "My exports", self.home / "Other"
        self.messages, self.books = self.library / "Messages", self.library / "Application Support" / "AddressBook"
        self.backups = self.library / "Application Support" / "MobileSync" / "Backup"
        for place in (self.exports, self.other):
            place.mkdir(parents=True)
        self.remembered = []
        for patch in (mock.patch.object(macstore, "on", return_value=True), mock.patch.object(macstore, "real_home", return_value=self.home),
                      mock.patch.object(macstore, "remember", self.remembered.append), mock.patch.object(collect, "state_file", return_value=self.home / "state.json"),
                      mock.patch.dict(sys.modules, webview=types.SimpleNamespace(FileDialog=types.SimpleNamespace(FOLDER=20))),
                      mock.patch.object(iphone.sys, "platform", "darwin")):
            patch.start()
            self.addCleanup(patch.stop)
        self.api = app.Api()

    def choosing(self, *folders):
        self.api._window = Window(*folders)
        return self.api

    def lock(self, path):
        """Nobody can read this anymore, like a folder macOS protects."""
        before = path.stat().st_mode
        path.chmod(0)
        self.addCleanup(lambda: path.exists() and path.chmod(before))
        return lambda: path.chmod(before)

    def says_no(self, said, *parts):
        """A refusal is never told as "there's nothing", and never sends anyone to Full Disk Access."""
        for part in ("macOS didn't let Selfkeeper read", *parts):
            self.assertIn(part, said)
        for part in ("Full Disk Access", "Terminal", "There are no", "There is no", "aren't in that folder", "didn't finish"):
            self.assertNotIn(part, said)

    def one_backup(self):
        backup = self.backups / "00008110-000A1B2C3D4E5F6A"
        backup.mkdir(parents=True)
        (backup / "Manifest.plist").write_bytes(plistlib.dumps({"IsEncrypted": False, "Date": datetime(2026, 12, 1)}))
        (backup / "Info.plist").write_bytes(plistlib.dumps({"Device Name": "Irene's iPhone"}))


class Backups(Store):
    def test_no_window_when_no_iphone_was_ever_backed_up(self):
        api = self.choosing()
        self.assertEqual(api.iphone_backups(), {"backups": []})
        self.assertEqual(api._window.opened, [])

    def test_asked_once_then_remembered(self):
        self.one_backup()
        api = self.choosing(self.backups)
        for _ in range(2):  # the second time there's no window left to answer
            self.assertEqual([item["device"] for item in api.iphone_backups()["backups"]], ["Irene's iPhone"])
        self.assertEqual(api._window.opened, [self.backups])
        self.assertEqual(self.remembered, [str(self.backups)])

    def test_a_wrong_folder_is_said_and_not_kept(self):
        self.one_backup()
        api = self.choosing(self.other, None, self.backups)
        self.assertIn("no iPhone backups in that folder", api.iphone_backups()["error"])
        self.assertIn("press Find backups again", api.iphone_backups()["error"])  # Cancel
        self.assertEqual(self.remembered, [])
        self.assertEqual(len(api.iphone_backups()["backups"]), 1)  # it asks again, so the right one can still be chosen

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_a_folder_the_mac_keeps_closed(self):
        self.one_backup()
        copy = self.other / "Backup"
        shutil.copytree(self.backups, copy)
        unlock = self.lock(self.backups)
        api = self.choosing(self.backups, self.backups, self.exports, copy)
        self.says_no(api.iphone_backups()["error"], "Press Find backups again, then Open, without clicking anything inside.")
        self.says_no(api.iphone_backups()["error"], "type ~/Library/Application Support/MobileSync/Backup, copy that folder to your Desktop, press Find backups again and choose the copy there.")
        self.assertIn("choose the copy you made", api.iphone_backups()["error"])  # a wrong folder now
        self.assertEqual(self.remembered, [])
        self.assertEqual(len(api.iphone_backups()["backups"]), 1)  # the copy
        self.assertEqual(self.remembered, [str(copy)])
        unlock()

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_one_backup_or_its_list_kept_closed(self):
        self.one_backup()
        backup = next(self.backups.iterdir())
        for locked in (backup, backup / "Manifest.plist"):
            unlock = self.lock(locked)
            self.says_no(self.choosing(self.backups).iphone_backups()["error"])
            unlock()
        (backup / "Manifest.db").write_bytes(b"")
        self.assertEqual(len(self.choosing(self.backups).iphone_backups()["backups"]), 1)
        self.lock(backup / "Manifest.db")  # SQLite meets this one, and says "unable to open database file"
        self.says_no(self.api.iphone_copy(backup.name, str(self.exports), "")["error"], "Find backups again")
        self.assertIsNone(self.api._store_backups())  # so Find backups does ask for the folder

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_a_remembered_folder_that_closed_is_asked_for_again(self):
        self.one_backup()
        copy = self.other / "Backup"
        shutil.copytree(self.backups, copy)
        self.assertEqual(len(self.choosing(copy).iphone_backups()["backups"]), 1)
        self.lock(copy)
        api = self.choosing(self.backups)
        self.assertEqual(len(api.iphone_backups()["backups"]), 1)
        self.assertEqual(api._window.opened, [self.backups])

    def test_a_folder_the_mac_hides_is_not_taken_for_missing(self):
        self.assertTrue(macstore.missing(self.home / "nothing here"))
        self.assertFalse(macstore.missing(self.other))
        with mock.patch("os.lstat", side_effect=PermissionError(1, "Operation not permitted")):
            self.assertFalse(macstore.missing(self.backups))


class Messages(Store):
    def setUp(self):
        super().setUp()
        self.messages.mkdir(parents=True)
        database(self.messages / "chat.db", MESSAGES, messages_rows()).close()
        self.book = self.books / "Sources" / "A" / "AddressBook-v22.abcddb"
        database(self.book, "CREATE TABLE ZABCDRECORD (Z_PK INTEGER PRIMARY KEY);", []).close()

    def copy(self, *folders):
        return self.choosing(*folders).iphone_copy("mac", str(self.exports), "")

    def test_both_folders(self):
        result = self.copy(self.messages, self.books)
        self.assertEqual((result["messages"], result["names"]), (8, 1))
        self.assertEqual(self.api._window.opened, [self.messages, self.books])
        self.assertEqual(self.remembered, [])  # read once, never kept

    def test_without_contacts(self):
        for second in (None, self.other):
            self.assertEqual(self.copy(self.messages, second)["names"], 0)

    def test_a_wrong_folder_is_said_before_the_second_window(self):
        self.assertIn("aren't in that folder", self.copy(self.other)["error"])
        self.assertEqual(self.api._window.opened, [self.messages])
        self.assertIn("press Copy again", self.copy(None)["error"])
        (self.messages / "chat.db").unlink()
        self.assertIn("no messages in Messages on this Mac", self.copy(self.messages)["error"])

    def test_every_way_the_mac_says_no(self):
        for error in (PermissionError(1, "Operation not permitted"), sqlite3.DatabaseError("authorization denied"), sqlite3.OperationalError("unable to open database file")):
            for call in ("os.stat", "os.listdir", "builtins.open", "shutil.copyfile"):
                self.api._refused.clear()
                if call == "os.listdir":
                    (self.messages / "chat.db").rename(self.messages / "elsewhere")
                with self.subTest(error=str(error), call=call), mock.patch(call, side_effect=error):
                    self.says_no(self.copy(self.messages, self.books)["error"], "Press Copy again, then Open, without clicking anything inside.")
                if call == "os.listdir":
                    (self.messages / "elsewhere").rename(self.messages / "chat.db")
        self.assertEqual(list(self.exports.iterdir()), [])  # nothing half done stays

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_a_folder_the_mac_keeps_closed(self):
        for locked in (self.messages, self.messages / "chat.db"):
            self.api._refused.clear()
            unlock = self.lock(locked)
            self.says_no(self.copy(self.messages)["error"], "Press Copy again, then Open, without clicking anything inside.")
            self.says_no(self.copy(self.messages)["error"], "In Finder, choose Go → Go to Folder, type ~/Library/Messages, copy that folder to your Desktop, "
                                                            "press Copy again and choose the copy there.")
            self.assertIn("choose the copy you made", self.copy(self.other)["error"])
            unlock()
            self.assertEqual(self.copy(self.messages, None)["messages"], 8)
            unlock = self.lock(locked)
            self.says_no(self.copy(self.messages)["error"], "then Open")  # it worked in between, so it starts from the first advice
            unlock()

    def test_a_copy_of_the_folder_in_another_place(self):
        (self.messages / "chat.db").unlink()
        open_now = database(self.messages / "chat.db", MESSAGES, messages_rows(), wal=True)  # the newest rows are only in the "-wal" file
        self.addCleanup(open_now.close)
        copy, books = self.other / "Messages", self.other / "AddressBook"
        shutil.copytree(self.messages, copy, ignore=shutil.ignore_patterns("*-shm"))  # Windows doesn't let anyone copy that one while it's open
        shutil.copytree(self.books, books)
        self.assertTrue((copy / "chat.db-wal").stat().st_size)
        result = self.copy(copy, books)
        self.assertEqual((result["messages"], result["names"], result["refused"]), (8, 1, False))

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_only_the_contacts_kept_closed(self):
        for locked in (self.books, self.books / "Sources", self.book.parent, self.book):
            self.api._refused.clear()
            unlock = self.lock(locked)
            result = self.copy(self.messages, self.books)
            self.assertEqual((result["messages"], result["names"], result["refused"]), (8, 0, True))
            self.says_no(result["nameless"], "your contacts", "Open in both windows")
            self.says_no(self.copy(self.messages, self.books)["nameless"], "~/Library/Application Support/AddressBook", "in the second window")
            unlock()
            self.assertNotIn("nameless", self.copy(self.messages, self.books))

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_the_website_version_still_says_full_disk_access(self):
        self.lock(self.messages)
        with mock.patch.object(macstore, "on", return_value=False), mock.patch.object(Path, "home", return_value=self.home):
            self.assertIn("Full Disk Access, turn on Selfkeeper (or Terminal, for the script)", self.api.iphone_copy("mac", str(self.exports), "")["error"])

    @unittest.skipUnless(LOCKS, "needs a computer and a user that chmod 000 keeps out")
    def test_an_exports_folder_that_cant_be_written_is_not_blamed_on_messages(self):
        self.lock(self.exports)
        self.assertIn("The copy didn't finish", self.copy(self.messages, self.books)["error"])


class PageFolder(Store):
    def test_only_a_folder_outside_the_exports_is_kept(self):
        (self.exports / "inside").mkdir()
        api = self.choosing(None, self.exports, self.exports / "inside", self.other)
        self.assertIn("press Make my page again", api.page_folder(str(self.exports))["error"])
        for _ in range(2):
            self.assertIn("outside your exports", api.page_folder(str(self.exports))["error"])
        self.assertEqual((self.remembered, app.store_page_folder(self.exports)), ([], None))
        self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})
        self.assertEqual((self.remembered, app.store_page_folder(self.exports)), ([str(self.other)], self.other))
        self.assertTrue(api.collect_state()["placed"])

    def test_an_empty_folder_is_said_without_a_way_that_isnt_there(self):
        said = self.api.make_page(str(self.other), "")["error"]
        self.assertIn("Nothing with a date was found", said)
        self.assertNotIn("docs/", said)


class Permissions(Store):
    def test_only_folders_in_use_stay_open(self):
        collect.save_state({"folder": "/a", "page_folder": "/b", "backups_folder": "/c", "permissions": {"/a": "1", "/b": "2", "/c": "3", "/before": "4"}})
        macstore.forget_unused()
        self.assertEqual(collect.load_state()["permissions"], {"/a": "1", "/b": "2", "/c": "3"})


if __name__ == "__main__":
    unittest.main()
