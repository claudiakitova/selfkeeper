"""The Mac App Store version's window: which folders it asks for, what it says when the wrong one is chosen, and which it remembers.

    python -m unittest tests.test_store_window
"""
import plistlib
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
        book = self.books / "Sources" / "A" / "AddressBook-v22.abcddb"
        database(book, "CREATE TABLE ZABCDRECORD (Z_PK INTEGER PRIMARY KEY);", []).close()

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

    def test_a_folder_the_mac_protects(self):
        with mock.patch.object(Path, "is_file", side_effect=PermissionError(1, "Operation not permitted")):
            said = self.copy(self.messages)["error"]
        self.assertIn("Full Disk Access", said)
        self.assertNotIn("Terminal", said)


class PageFolder(Store):
    def test_only_a_folder_outside_the_exports_is_kept(self):
        (self.exports / "inside").mkdir()
        api = self.choosing(None, self.exports, self.exports / "inside", self.other)
        self.assertIn("press Make my page again", api.page_folder(str(self.exports))["error"])
        for _ in range(2):
            self.assertIn("outside your exports", api.page_folder(str(self.exports))["error"])
        self.assertEqual((self.remembered, app.store_page_folder()), ([], None))
        self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})
        self.assertEqual((self.remembered, app.store_page_folder()), ([str(self.other)], self.other))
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
