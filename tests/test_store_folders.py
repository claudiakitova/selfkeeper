"""The Mac App Store version's folders after a restart: a drive that isn't connected, a folder that was moved, renamed or thrown
away, and one that can't be written. What macOS does is made up here; packaging/mac-store/folders.py tries the real thing on a Mac.

    python -m unittest tests.test_store_folders
"""
import importlib.util
import os
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper")]
import app  # noqa: E402
from test_store_window import Window  # noqa: E402

macstore, collect = app.macstore, app.macstore.collect
SCANDIR = os.scandir
NOT_MOUNTING = 1 << 9  # NSURLBookmarkResolutionWithoutMounting
DAY = "date,title,note\n2024-05-01,Met Irene,In Lisbon\n"


class Mac:
    """macOS's part: a bookmark finds a folder by what it is, not by its name, and a sandboxed app opens nothing without one."""

    def __init__(self, home):
        self.home, self.open, self.refuses, self.image = home, set(), False, None
        mac = self

        class NSURL:
            def __init__(self, path):
                self.place = str(path)

            @staticmethod
            def fileURLWithPath_(path):
                return NSURL(path)

            def path(self):
                return self.place

            def bookmarkDataWithOptions_includingResourceValuesForKeys_relativeToURL_error_(self, *_):
                return (None, "The volume is read only") if mac.refuses else (str(os.stat(self.place).st_ino).encode(), None)

            @staticmethod
            def URLByResolvingBookmarkData_options_relativeToURL_bookmarkDataIsStale_error_(mark, options, *_):
                if mac.image and not options & NOT_MOUNTING:  # macOS connects a disk image or a server by itself then
                    mac.image()
                    mac.image = None
                look = [mac.home]
                for top in look:
                    for item in SCANDIR(top):
                        if item.is_dir() and item.name != "unplugged":
                            look.append(item.path)
                            if str(os.stat(item.path).st_ino).encode() == mark:
                                return NSURL(item.path), False, None
                return None, False, "The file doesn't exist"

            def startAccessingSecurityScopedResource(self):
                mac.open.add(self.place)
                return True

            def stopAccessingSecurityScopedResource(self):
                mac.open.discard(self.place)

        self.foundation = types.SimpleNamespace(NSURL=NSURL, NSData=types.SimpleNamespace(dataWithBytes_length_=lambda data, size: data))

    def closed(self, folder):
        folder = Path(folder)
        return folder.exists() and not any(Path(place) in (folder, *folder.parents) for place in self.open)

    def calls(self):
        """Listing and writing go through the sandbox. Everything else, is_dir() too, says what it always says."""
        write_text = Path.write_text

        def list_it(path="."):
            if self.closed(path):
                raise PermissionError(1, "Operation not permitted", str(path))
            return SCANDIR(path)

        def write_it(path, *args, **kwargs):
            if self.home in path.parents and path.parent != self.home and self.closed(path.parent):
                raise PermissionError(1, "Operation not permitted", str(path))
            return write_text(path, *args, **kwargs)

        return [mock.patch("os.scandir", list_it), mock.patch.object(Path, "write_text", write_it)]


class Folders(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name).resolve()
        self.mac, self.drive, self.downloads = Mac(self.home), self.home / "Volumes" / "T7", self.home / "Downloads"
        self.exports, self.page = self.drive / "exports", self.drive / "page"
        for place in (self.exports, self.page, self.downloads, self.home / "unplugged", self.home / "Documents"):
            place.mkdir(parents=True)
        (self.exports / "my_events.csv").write_text(DAY, encoding="utf-8")
        for patch in (mock.patch.object(macstore, "on", return_value=True), mock.patch.object(macstore, "real_home", return_value=self.home),
                      mock.patch.object(collect, "state_file", return_value=self.home / "state.json"),
                      mock.patch.object(collect, "data_folder", return_value=self.home / "data"),
                      mock.patch.object(collect, "downloads_folder", return_value=self.downloads),
                      mock.patch.object(app, "show_page"),
                      mock.patch.dict(sys.modules, webview=types.SimpleNamespace(FileDialog=types.SimpleNamespace(FOLDER=20)), Foundation=self.mac.foundation),
                      *self.mac.calls()):
            patch.start()
            self.addCleanup(patch.stop)
        self.mac.open.update((str(self.downloads), str(self.home / "data")))

    def start(self, *folders):
        """The app starts, and later the person chooses these folders in the system's window."""
        self.mac.open.clear()
        self.mac.open.update((str(self.downloads), str(self.home / "data")))
        macstore.forget_unused()
        macstore.restore()
        return self.choosing(app.Api(), *folders)

    def choosing(self, api, *folders):
        api._window = Window(*folders)
        following = api._window._next

        def allowed():
            chosen = following()
            if chosen:
                self.mac.open.add(chosen[0])
            return chosen

        api._window._next = allowed
        return api

    def chosen(self, **folders):
        for key, folder in folders.items():
            macstore.remember(folder)
            collect.save_state(dict(collect.load_state(), **{key: str(folder)}))

    def unplug(self):
        self.drive.rename(self.home / "unplugged" / "T7")
        self.mac.open = {place for place in self.mac.open if not place.startswith(str(self.drive))}

    def plug_in(self, name="T7"):
        (self.home / "unplugged" / "T7").rename(self.drive.with_name(name))


class Drive(Folders):
    def test_the_permission_outlives_a_start_without_the_drive(self):
        self.chosen(folder=self.exports, page_folder=self.page)
        self.unplug()
        self.start()
        self.plug_in()
        api = self.start()
        self.assertEqual(collect.load_state()["folder"], str(self.exports))
        self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})
        self.assertEqual(api.make_page(str(self.exports), "").get("out"), str(self.page / "my-life.html"))
        self.assertEqual(api._window.opened, [])

    def test_the_window_says_so_and_connecting_the_drive_is_enough(self):
        self.chosen(folder=self.exports)
        self.unplug()
        api = self.start()
        state = api.collect_state()
        self.assertEqual(state["folder"], str(self.exports))
        for said in (state["away"], api.reach_folder(str(self.exports))["error"]):
            self.assertIn("can't be opened now", said)
            self.assertIn(str(self.exports), said)
            self.assertIn("Choose folder", said)
        self.plug_in()
        self.assertEqual(api.reach_folder(str(self.exports)), {"folder": str(self.exports)})
        self.assertIsNone(api.collect_state()["away"])

    def test_a_disk_image_or_a_server_is_connected_only_when_a_button_is_pressed(self):
        self.chosen(folder=self.exports, also=self.page)
        self.unplug()
        self.mac.image = self.plug_in
        api = self.start()
        self.assertIsNotNone(api.collect_state()["away"])
        self.assertIsNotNone(api.downloads_waiting()["away"])  # it looks every 15 seconds, also after someone ejected the image
        self.assertFalse(self.drive.exists())
        self.assertEqual(api.reach_folder(str(self.exports)), {"folder": str(self.exports)})

    def test_the_same_drive_under_another_name(self):
        self.chosen(folder=self.exports)
        self.unplug()
        api = self.start()
        self.plug_in("T7 1")
        now = str(self.drive.with_name("T7 1") / "exports")
        self.assertEqual(api.reach_folder(str(self.exports)), {"folder": now})
        self.assertEqual(collect.load_state()["folder"], now)

    def test_a_folder_whose_permission_was_lost_is_not_taken_for_an_open_one(self):
        self.chosen(folder=self.exports)
        collect.save_state({"folder": str(self.exports)})
        self.assertIn("can't be opened now", self.start().collect_state()["away"])

    def test_nothing_is_said_without_a_folder_or_in_the_other_versions(self):
        self.assertEqual((self.start().collect_state()["folder"], self.start().collect_state()["away"]), (None, None))
        collect.save_state({"folder": str(self.home / "gone")})
        with mock.patch.object(macstore, "on", return_value=False):
            state = app.Api().collect_state()
            self.assertEqual((state["folder"], state["away"]), (None, None))
            self.assertEqual(app.Api().reach_folder("/anything"), {"folder": "/anything"})

    def test_the_folder_for_the_page(self):
        self.chosen(folder=self.home / "Documents", page_folder=self.page)
        exports, other = str(self.home / "Documents"), self.home / "Pictures"
        other.mkdir()
        self.unplug()
        api = self.start(other)
        said = api.page_folder(exports)["error"]
        self.assertIn("can't be used now", said)
        self.assertIn(str(self.page), said)
        self.assertEqual(api._window.opened, [])  # first it's said, then it asks
        self.assertEqual(api.page_folder(exports), {"ok": True})
        self.assertEqual(app.store_page_folder(exports), other)

    def test_the_second_place_for_copies(self):
        (self.downloads / "takeout-20261201T000000Z-001.zip").write_bytes(b"x")
        (self.page / "takeout-20261202T000000Z-001.zip").write_bytes(b"x")
        self.chosen(also=self.page)
        self.unplug()
        api = self.start()
        waiting = api.downloads_waiting()
        self.assertEqual(len(waiting["items"]), 1)  # Downloads is still looked at
        self.assertIn("can't be opened now", waiting["away"])
        self.plug_in()
        self.assertEqual([len(api.downloads_waiting()["items"]), api.downloads_waiting().get("away")], [2, None])

    def test_backups_on_a_drive_are_not_said_to_be_none(self):
        import plistlib
        from datetime import datetime
        backup = self.drive / "Backup" / "00008110-000A1B2C3D4E5F6A"
        backup.mkdir(parents=True)
        (backup / "Manifest.plist").write_bytes(plistlib.dumps({"IsEncrypted": False, "Date": datetime(2026, 12, 1)}))
        self.chosen(backups_folder=self.drive / "Backup")
        self.unplug()
        api = self.start()
        self.assertIn("can't be opened now", api.iphone_backups()["error"])
        self.plug_in()
        self.assertEqual(len(api.iphone_backups()["backups"]), 1)
        self.unplug()
        api = self.start(self.home / "Documents")
        self.assertIn("can't be opened now", api.iphone_backups()["error"])
        self.assertIn("no iPhone backups in that folder", api.iphone_backups()["error"])  # pressed again, it asks for another folder


class Moved(Folders):
    def test_a_folder_in_the_trash_is_not_used(self):
        for trash in (self.home / ".Trash", self.drive / ".Trashes" / "501"):
            with self.subTest(trash=trash):
                self.chosen(folder=self.exports, page_folder=self.page)
                trash.mkdir(parents=True)
                self.exports.rename(trash / "exports")
                state = self.start().collect_state()
                self.assertEqual((state["folder"], state["away"]), (None, None))
                self.assertEqual(list(collect.load_state()["permissions"]), [str(self.page)])
                self.assertFalse(any(place.startswith(str(trash)) for place in self.mac.open))
                (trash / "exports").rename(self.exports)

    def test_the_names_of_faces_move_with_the_folder(self):
        self.chosen(folder=self.exports)
        names, now = macstore.faces_file(self.exports), self.home / "Documents" / "My exports"
        names.write_bytes(b"names")
        self.exports.rename(now)
        self.start()
        self.assertEqual(collect.load_state()["folder"], str(now))
        self.assertEqual(macstore.faces_file(now).read_bytes(), b"names")
        self.assertFalse(names.exists())

    def test_names_already_there_are_kept(self):
        now = self.home / "Documents" / "exports"
        self.chosen(folder=self.exports)
        macstore.faces_file(self.exports).write_bytes(b"old")
        macstore.faces_file(now).write_bytes(b"new")
        self.exports.rename(now)
        self.start()
        self.assertEqual(macstore.faces_file(now).read_bytes(), b"new")


class Page(Folders):
    def setUp(self):
        super().setUp()
        self.chosen(folder=self.exports)

    def test_a_folder_that_cant_be_written_is_not_kept(self):
        readonly = self.home / "NTFS"
        readonly.mkdir()
        api = self.start(readonly, self.page)
        write = Path.write_text
        with mock.patch.object(Path, "write_text", lambda path, *a, **k: write(path, *a, **k) if readonly not in path.parents else exec("raise OSError(30, 'Read-only file system')")):
            self.assertIn("can't save", api.page_folder(str(self.exports))["error"])
            self.assertIsNone(collect.load_state().get("page_folder"))
            self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})  # it asks again
            self.assertEqual(api.make_page(str(self.exports), "")["out"], str(self.page / "my-life.html"))

    def test_a_folder_that_became_read_only(self):
        self.chosen(page_folder=self.page)
        api = self.start(self.home / "Documents")
        write = Path.write_text
        with mock.patch.object(Path, "write_text", lambda path, *a, **k: write(path, *a, **k) if self.page not in path.parents else exec("raise OSError(30, 'Read-only file system')")):
            self.assertIn("can't be used now", api.page_folder(str(self.exports))["error"])
            self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})
        self.assertEqual(collect.load_state()["page_folder"], str(self.home / "Documents"))

    def test_never_inside_exports_chosen_later(self):
        self.chosen(page_folder=self.page)
        api = self.start(self.home / "Documents")
        api.remember_folder(str(self.drive))
        self.mac.open.add(str(self.drive))
        self.assertIn("inside your exports", api.page_folder(str(self.drive))["error"])
        self.assertEqual(api.page_folder(str(self.drive)), {"ok": True})
        self.assertEqual(api.make_page(str(self.drive), "")["out"], str(self.home / "Documents" / "my-life.html"))
        self.assertEqual(list(self.page.iterdir()), [])

    def test_without_a_bookmark_the_folder_works_until_the_app_closes(self):
        self.mac.refuses = True
        backups = self.home / "Backup"
        backups.mkdir()
        api = self.start(self.home / "Documents", self.page)
        self.assertEqual(api.choose_folder(), str(self.home / "Documents"))
        self.assertEqual(api.page_folder(str(self.exports)), {"ok": True})
        self.assertEqual(api.make_page(str(self.exports), "")["out"], str(self.page / "my-life.html"))


class FullDisk(Folders):
    def test_it_starts_without_writing_its_settings(self):
        self.chosen(folder=self.exports)
        with mock.patch.object(collect, "save_state", side_effect=OSError(28, "No space left on device")) as save:
            self.assertEqual(self.start().collect_state()["away"], None)
            save.assert_not_called()  # nothing changed
            now = self.home / "Documents" / "exports"
            self.exports.rename(now)
            self.assertEqual(macstore.restore(), [str(now)])
            collect.state_file().write_text('{"permissions": {"/before": "MQ=="}}')
            self.start()


@unittest.skipUnless(importlib.util.find_spec("PIL"), "needs Pillow")
class Photos(unittest.TestCase):
    def test_macos_gives_back_the_memory_of_each_photo(self):
        """What macOS makes for a photo goes when a pool ends, and the threads the window's calls run in have none of their own."""
        import io
        from PIL import Image
        jpeg, pools, made = io.BytesIO(), [], []
        Image.new("RGB", (4, 4), "red").save(jpeg, "jpeg")

        class Pool:
            def __enter__(self):
                pools.append(self)

            def __exit__(self, *_):
                pools.pop()

        def makes(result):
            def call(*_):
                made.append(bool(pools))
                return result
            return call

        quartz = types.SimpleNamespace(CGImageSourceCreateWithData=makes("source"), CGImageDestinationAddImage=makes(None), CGImageDestinationFinalize=makes(True),
                                       CGImageSourceCopyPropertiesAtIndex=makes({"PixelWidth": 4, "PixelHeight": 4}), CGImageDestinationCreateWithData=makes("made"),
                                       CGImageSourceCreateImageAtIndex=makes("image"), kCGImageDestinationLossyCompressionQuality="quality")
        foundation = types.SimpleNamespace(NSData=types.SimpleNamespace(dataWithBytes_length_=makes(b"")), NSMutableData=types.SimpleNamespace(data=makes(jpeg.getvalue())))
        Image.init()
        with mock.patch.dict(sys.modules, Quartz=quartz, Foundation=foundation, objc=types.SimpleNamespace(autorelease_pool=Pool)), \
                mock.patch.dict(Image.OPEN), mock.patch.dict(Image.EXTENSION), mock.patch.object(Image, "ID", list(Image.ID)):
            macstore.read_heic()
            picture = Image.open(io.BytesIO(b"\0\0\0\x18ftypheic" + b"\0" * 20))
            picture.load()
        self.assertEqual((picture.size, len(made)), ((4, 4), 8))
        self.assertTrue(all(made), made)


if __name__ == "__main__":
    unittest.main()
