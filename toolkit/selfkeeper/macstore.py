"""The Mac App Store version. Apple keeps a store app in a sandbox: it can open its own files, Downloads, and the folders the
person chooses in the system's window. This remembers those folders for the next start, as long as they're used, opens pages
with Apple's own call, and reads iPhone photos (.heic) with macOS itself. Everywhere else, on() is False and none of this is used.
"""
import base64
import functools
import hashlib
import io
import os
import sys
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import collect
except ImportError:  # run as a script from this folder
    import collect

KEEP, OPEN = 1 << 11, 1 << 10  # NSURLBookmarkCreationWithSecurityScope, NSURLBookmarkResolutionWithSecurityScope
QUIETLY = 1 << 8 | 1 << 9  # NSURLBookmarkResolutionWithoutUI, NSURLBookmarkResolutionWithoutMounting
CHOSEN = ("folder", "also", "page_folder", "backups_folder")  # the folders Selfkeeper goes back to, by their names in its settings
TRASH = {".Trash", ".Trashes"}  # on the Mac's own disk and in iCloud Drive, and on other drives


def on():
    """True inside Apple's sandbox. macOS sets this name for every sandboxed app."""
    return sys.platform == "darwin" and bool(os.environ.get("APP_SANDBOX_CONTAINER_ID"))


def real_home():
    """The person's own home folder. In the sandbox Path.home() is a folder made for the app."""
    import pwd
    return Path(pwd.getpwuid(os.getuid()).pw_dir)


def remember(folder):
    """Keep the permission the person gave by choosing this folder, for the next start."""
    from Foundation import NSURL
    mark, error = NSURL.fileURLWithPath_(str(folder)).bookmarkDataWithOptions_includingResourceValuesForKeys_relativeToURL_error_(KEEP, None, None, None)
    if mark is None:
        raise OSError(f"Your Mac didn't let Selfkeeper remember this folder: {error}")
    state = collect.load_state()
    state.setdefault("permissions", {})[str(folder)] = base64.b64encode(bytes(mark)).decode("ascii")
    collect.save_state(state)


def save_changes(state, before):
    """Only when something changed, and a full disk is no reason not to start: next time it's found out again."""
    if state != before:
        try:
            collect.save_state(state)
        except OSError:
            pass


def forget_unused():
    """Drop the permission for folders that aren't used anymore, for example exports from before another folder was chosen."""
    before = collect.load_state()
    used = {before.get(key) for key in CHOSEN}
    save_changes(dict(before, permissions={folder: mark for folder, mark in before.get("permissions", {}).items() if folder in used}), before)


def missing(folder):
    """True only when there's surely no such folder. When the Mac won't say, it may well be there."""
    try:
        os.lstat(folder)
        return False
    except FileNotFoundError:
        return True
    except OSError:
        return False


def restore(only=None, mount=False):
    """At the start: open the folders chosen before, or only this one. One that was moved is found where it is now. One that
    can't be found keeps its permission, because its drive may be connected later. One in the Trash was thrown away: it's forgotten.
    With mount, macOS connects a disk image or a server that a folder is on. That can take long, and nobody wants it by itself."""
    from Foundation import NSURL, NSData
    before = collect.load_state()
    state, kept, opened = dict(before), {}, []
    for path, mark in before.get("permissions", {}).items():
        url = None
        if only is None or path == str(only):
            try:
                raw = base64.b64decode(mark)
                url, _, _ = NSURL.URLByResolvingBookmarkData_options_relativeToURL_bookmarkDataIsStale_error_(
                    NSData.dataWithBytes_length_(raw, len(raw)), OPEN if mount else OPEN | QUIETLY, None, None, None)
            except ValueError:
                pass
        if url is None or not url.startAccessingSecurityScopedResource():
            kept[path] = mark
            continue
        now = str(url.path())
        if TRASH.intersection(Path(now).parts):
            url.stopAccessingSecurityScopedResource()
            now = None
        else:
            kept[now] = mark
            opened.append(now)
        if now != path:
            state.update({key: now for key in CHOSEN if before.get(key) == path})
            if now:
                move_faces(path, now)
    if "permissions" in state:
        state["permissions"] = kept
    save_changes(state, before)
    return opened


def listed(folder):
    try:
        os.scandir(folder).close()
        return True
    except OSError:
        return False


def reach(folder, mount=True):
    """Where this chosen folder is now, or None when it can't be opened. Tries its permission again, so connecting its drive is enough."""
    if listed(folder):
        return str(folder)
    if str(folder) in collect.load_state().get("permissions", {}):
        return next((now for now in restore(folder, mount) if listed(now)), None)
    return None


def open_page(address):
    """A web address or a file of this app, in the person's browser."""
    from AppKit import NSWorkspace
    from Foundation import NSURL
    return bool(NSWorkspace.sharedWorkspace().openURL_(NSURL.URLWithString_(address)))


def faces_file(root):
    """The sandbox doesn't let the app write next to the exports folder, so the faces are kept with the app's own files."""
    name = hashlib.sha256(str(Path(root).resolve()).encode("utf-8")).hexdigest()[:16]
    collect.data_folder().mkdir(parents=True, exist_ok=True)
    return collect.data_folder() / f"faces-{name}.sqlite3"


def move_faces(before, now):
    """The faces file is named after its exports folder, so when that has a new name or place, so has the file."""
    try:
        old, new = faces_file(before), faces_file(now)
        if old.is_file() and not new.exists():
            os.replace(old, new)
    except OSError:
        pass


def packed_models():
    """The face models inside the app: a store app may not download parts of itself."""
    return Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "selfkeeper" / "models"


def kept_faces():
    """Every file with faces in it: one for each exports folder they were ever looked for in."""
    return sorted(collect.data_folder().glob("faces-*.sqlite3*"))


def delete_faces():
    """Every face picture, the numbers that describe it, and the names typed for them."""
    for path in kept_faces():
        path.unlink(missing_ok=True)


def sample():
    """The made-up exports inside the app (sample.py), or None if this copy has none."""
    folder = Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "selfkeeper" / "sample"
    return folder.resolve() if folder.is_dir() else None


# ---------- words ----------

SERVICES = {  # what Get your data says of a service, for someone with a Mac and an iPhone
    "whatsapp": "Every chat comes with the iPhone backup below. For one chat, open it on your iPhone → its name at the top → Export Chat, "
                "then AirDrop the file to this Mac."}
HOW_TO = "How to get each one: Get your data, at the top of Selfkeeper's window."  # at the end of the page
SAID = (("the Apple Devices app, iTunes or Finder", "Finder"),
        ("Start it, or install it from ollama.com.", "Open it, then ask again. My records works without it."))


def say_it_for_a_mac(selfkeeper):
    """Once at the start: no other systems' names, and no way that leads out of the app and nowhere."""
    collect.OTHER_WORDS, selfkeeper.HOW_TO = SERVICES, HOW_TO


def in_mac_words(problem):
    """What went wrong, for the window. Only this version says it differently."""
    text = str(problem)
    for before, after in SAID if on() else ():
        text = text.replace(before, after)
    return text


# ---------- iPhone photos ----------

def read_heic():
    """Teach Pillow to open .heic with macOS. The usual reader brings x265, whose license doesn't fit the App Store."""
    import objc
    import Quartz
    from Foundation import NSData, NSMutableData
    from PIL import Image, ImageFile

    def accept(start):
        return start[4:8] == b"ftyp" and start[8:12] in (b"heic", b"heix", b"hevc", b"hevx", b"heim", b"heis", b"mif1", b"msf1")

    def pooled(call):
        """What macOS makes for a photo goes when a pool ends. The threads that the window's calls run in have none of their own."""
        @functools.wraps(call)
        def inside(picture):
            with objc.autorelease_pool():
                return call(picture)
        return inside

    class AppleHeic(ImageFile.ImageFile):
        format, format_description = "HEIF", "iPhone photo"

        @pooled
        def _open(self):
            data = self.fp.read()
            self._source = Quartz.CGImageSourceCreateWithData(NSData.dataWithBytes_length_(data, len(data)), None)
            facts = self._source and Quartz.CGImageSourceCopyPropertiesAtIndex(self._source, 0, None)
            if not facts:
                raise SyntaxError("not a picture macOS can read")
            self._size = (int(facts["PixelWidth"]), int(facts["PixelHeight"]))
            self._mode, self.tile = "RGB", []
            exif, taken, place = Image.Exif(), facts.get("{Exif}") or {}, facts.get("{GPS}") or {}
            if facts.get("Orientation"):
                exif[0x0112] = int(facts["Orientation"])
            if (facts.get("{TIFF}") or {}).get("DateTime"):
                exif[306] = str(facts["{TIFF}"]["DateTime"])
            if taken.get("DateTimeOriginal"):
                exif.get_ifd(0x8769)[36867] = str(taken["DateTimeOriginal"])
            if "Latitude" in place and "Longitude" in place:
                gps = exif.get_ifd(0x8825)
                for number, name, usual in ((1, "Latitude", "N"), (3, "Longitude", "E")):
                    gps[number] = str(place.get(name + "Ref") or usual)
                    gps[number + 1] = (float(place[name]), 0.0, 0.0)  # whole degrees with a fraction: no minutes or seconds needed
            self._found = exif

        def getexif(self):
            return self._found if getattr(self, "_found", None) is not None else super().getexif()

        @pooled
        def load(self):
            if getattr(self, "_source", None) is not None:  # the pixels, only when they're asked for: dates need none
                source, self._source = self._source, None
                out = NSMutableData.data()
                made = Quartz.CGImageDestinationCreateWithData(out, "public.jpeg", 1, None)
                Quartz.CGImageDestinationAddImage(made, Quartz.CGImageSourceCreateImageAtIndex(source, 0, None),
                                                  {Quartz.kCGImageDestinationLossyCompressionQuality: 0.95})
                if not Quartz.CGImageDestinationFinalize(made):
                    raise OSError("macOS couldn't read this picture")
                picture = Image.open(io.BytesIO(bytes(out))).convert("RGB")
                self._size, self.im = picture.size, picture.im
            return super().load()

    Image.register_open("HEIF", AppleHeic, accept)
    Image.register_extensions("HEIF", [".heic", ".heif"])
