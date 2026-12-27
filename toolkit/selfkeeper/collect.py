"""Getting your data: where each service lets you ask for a copy, which exports have arrived in your Downloads folder,
and moving them into your exports folder. Services don't let any app download your data for you, so you ask on their
page and they email you a link; Selfkeeper only opens the page and keeps track. Nothing is sent anywhere.

    python collect.py                  # which exports are waiting in your Downloads folder
    python collect.py EXPORTS --move   # move them into EXPORTS, one folder per service and month

Only file names, and the list of files inside zips, are looked at. A file is moved only when you ask.

Google can make a copy by itself every two months for a year and put it into your Google Drive. With Google Drive on
this computer, choose the folder they arrive in as the second place to look (also_look), and each one shows up here too.
"""
import argparse
import json
import os
import re
import shutil
import sys
import threading
import zipfile
from datetime import datetime
from pathlib import Path

# The quick ones first, then the ones that take days. "how" says what to choose on the page; "wait" is how long the copy usually takes;
# "now" means you make the file yourself on the spot, so there is nothing to ask for, only to do.
SERVICES = [
    {"key": "netflix", "name": "Netflix", "url": "https://www.netflix.com/viewingactivity", "wait": "right away", "now": True,
     "how": "Choose your profile, then Download all at the bottom of the page."},
    {"key": "goodreads", "name": "Goodreads", "url": "https://www.goodreads.com/review/import", "wait": "right away", "now": True,
     "how": "Export library, then the link that appears under the button."},
    {"key": "linkedin", "name": "LinkedIn", "url": "https://www.linkedin.com/mypreferences/d/download-my-data", "wait": "minutes",
     "how": "Tick only Positions, then Request archive. The link in the email works for 72 hours."},
    {"key": "telegram", "name": "Telegram", "url": "https://desktop.telegram.org/", "wait": "minutes to hours", "now": True,
     "how": "In Telegram Desktop: Settings → Advanced → Export Telegram data. Format: Machine-readable JSON."},
    {"key": "whatsapp", "name": "WhatsApp", "url": "https://faq.whatsapp.com/1180414079177245", "wait": "right away", "now": True,
     "how": "iPhone: every chat comes with the iPhone backup below. Android: open a chat → ⋮ → More → Export chat."},
    {"key": "google", "name": "Google", "url": "https://takeout.google.com/", "wait": "hours to days",
     "how": "Deselect all, then tick what you want: Photos, Calendar, Keep, YouTube, My Activity, Mail. For My Activity and YouTube history choose JSON, not HTML. "
            "Export once, as .zip. The link works for about a week. Or ask once for a whole year: Add to Drive, with scheduled exports every 2 months."},
    {"key": "facebook", "name": "Facebook", "url": "https://accountscenter.facebook.com/info_and_permissions/dyi/", "wait": "hours to days",
     "how": "Create export → Export to device. All time, format JSON, quality High, then Start export. You have 4 days to download it. "
            "Encrypted Messenger chats aren't in it: they come in a second file, from facebook.com/messages."},
    {"key": "instagram", "name": "Instagram", "url": "https://accountscenter.instagram.com/info_and_permissions/dyi/", "wait": "up to 30 days",
     "how": "The same as Facebook: Create export → Export to device, All time, JSON, High. You have 4 days to download it."},
    {"key": "chatgpt", "name": "ChatGPT", "url": "https://chatgpt.com/#settings/DataControls", "wait": "up to 7 days",
     "how": "Export data → Export → Confirm export. The link comes by email or text message and works for 24 hours."},
    {"key": "x", "name": "X (Twitter)", "url": "https://x.com/settings/download_your_data", "wait": "a day or more",
     "how": "Request archive."},
    {"key": "spotify", "name": "Spotify", "url": "https://www.spotify.com/account/privacy/", "wait": "up to 30 days",
     "how": "Tick only Extended streaming history, then Request data."},
]
NAMES = {service["key"]: service["name"] for service in SERVICES}
# read too, and told apart when they arrive, with no steps on the page
NAMES |= {"journal": "Apple Journal", "dayone": "Day One", "journey": "Journey", "claude": "Claude", "signal": "Signal", "snapchat": "Snapchat", "tiktok": "TikTok", "letterboxd": "Letterboxd", "storygraph": "StoryGraph"}

BY_NAME = [  # how each service names its download
    ("google", r"^takeout-\d{8}T\d{6}Z?(-\d+)*\.(zip|tgz)$"),
    ("facebook", r"^facebook-.+\.zip$"),
    ("instagram", r"^instagram-.+\.zip$"),
    ("x", r"^twitter-\d{4}-\d{2}-\d{2}-.+\.zip$"),
    ("spotify", r"^my_spotify_data.*\.zip$"),
    ("linkedin", r"^(basic|complete)_linkedindataexport_.+\.zip$"),
    ("netflix", r"^netflixviewinghistory.*\.csv$"),
    ("goodreads", r"^goodreads_library_export.*\.csv$"),
    ("journal", r"^applejournalentries.*\.zip$"),
    ("signal", r"^signal-export-\d{4}-.*\.zip$"),
    ("snapchat", r"^mydata~\d+.*\.zip$"),
    ("tiktok", r"^(tiktok_data_\d+.*\.zip|user_data(_tiktok)?\.(json|zip))$"),
    ("letterboxd", r"^letterboxd-.+-utc.*\.zip$"),
    ("whatsapp", r"^(whatsapp|chat de whatsapp|conversa do whatsapp|discussion whatsapp|czat whatsapp|чат whatsapp).*\.(zip|txt)$"),
]
BY_CONTENT = [  # a zip with an unfamiliar name: told apart by the files inside it
    ("google", lambda names: any(name.startswith("Takeout/") for name in names)),
    ("x", lambda names: any(name.endswith(("data/tweets.js", "data/tweet.js")) for name in names)),
    ("spotify", lambda names: any("StreamingHistory" in name or "Streaming_History" in name for name in names)),
    ("instagram", lambda names: any("your_instagram_activity/" in name for name in names)),
    ("facebook", lambda names: any("your_facebook_activity/" in name for name in names)),
    ("facebook", lambda names: any(re.search(r"(?:^|/)messages/[^/]+_\d+\.json$", name) for name in names)),  # the encrypted Messenger chats
    ("linkedin", lambda names: any(name.rsplit("/", 1)[-1] == "Positions.csv" for name in names)),
    ("chatgpt", lambda names: any(re.fullmatch(r"conversations(?:-\d+)?\.json", name) for name in names) and ("index.html" in names or "chat.html" in names)),  # a big one comes in parts; earlier exports had chat.html
    ("claude", lambda names: "conversations.json" in names and "users.json" in names),
    ("signal", lambda names: any(name.rsplit("/", 1)[-1] == "main.jsonl" for name in names) and any(name.rsplit("/", 1)[-1] == "metadata.json" for name in names)),
    ("snapchat", lambda names: "json/chat_history.json" in names),
    ("tiktok", lambda names: any(re.fullmatch(r"(?:.*/)?user_data[^/]*\.json", name) for name in names)),
    ("letterboxd", lambda names: "diary.csv" in names and "ratings.csv" in names),
    ("journal", lambda names: any(name.startswith("AppleJournalEntries") for name in names)),
    ("journey", lambda names: any(re.fullmatch(r"(?:.*/)?\d{13}-[0-9a-f]{16}\.json", name) for name in names)),
    ("dayone", lambda names: all(re.match(r"[^/]+\.json$|(?:photos|videos|audios|pdfs)/", name) for name in names) and any(name == "Journal.json" or re.match(r"(?:photos|videos|audios|pdfs)/", name) for name in names)
     and any(name.endswith(".json") for name in names)),
    ("netflix", lambda names: any(name.endswith("ViewingActivity.csv") for name in names)),
    ("whatsapp", lambda names: any(name.rsplit("/", 1)[-1] == "_chat.txt" for name in names)),
]
DOWNLOADING = re.compile(r"(?i)\.(crdownload|part|partial|download|opdownload)$")  # Chrome and Edge, Firefox, Safari, Opera
MOVING, MOVING_LOCK = set(), threading.Lock()  # exports being moved right now: a second Move of the same one is refused


def data_folder():
    """Where Selfkeeper keeps its own small files (what you asked for, and when), outside your exports."""
    if sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share")
    return base / "lifekeeper"


def state_file():
    return data_folder() / "collect.json"


def load_state():
    try:
        state = json.loads(state_file().read_text(encoding="utf-8"))
        return state if isinstance(state, dict) else {}
    except (OSError, ValueError):
        return {}


def save_state(state):
    path = state_file()
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    partial.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(partial, path)


def services(state=None):
    """Every service, with the day you asked for your copy and the day it arrived, if you did."""
    state = load_state() if state is None else state
    asked, arrived = state.get("asked", {}), state.get("arrived", {})
    return [dict(service, asked=asked.get(service["key"]), arrived=arrived.get(service["key"])) for service in SERVICES]


def mark_asked(key, on=True):
    state = load_state()
    asked = state.setdefault("asked", {})
    if on:
        asked[key] = datetime.now().strftime("%Y-%m-%d")
    else:
        asked.pop(key, None)
    save_state(state)
    return services(state)


def downloads_folder():
    """The Downloads folder, also when it was moved to another drive (Windows asks the system where it is)."""
    if sys.platform == "win32":
        try:
            import ctypes
            from ctypes import wintypes

            class GUID(ctypes.Structure):
                _fields_ = [("Data1", wintypes.DWORD), ("Data2", wintypes.WORD), ("Data3", wintypes.WORD), ("Data4", ctypes.c_ubyte * 8)]

            downloads = GUID(0x374DE290, 0x123F, 0x4565, (ctypes.c_ubyte * 8)(0x91, 0x64, 0x39, 0xC4, 0x92, 0x5E, 0x46, 0x7B))
            found = ctypes.c_wchar_p()
            if ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(downloads), 0, None, ctypes.byref(found)) == 0:
                path = found.value
                ctypes.windll.ole32.CoTaskMemFree(found)
                if path:
                    return Path(path)
        except Exception:  # an older or unusual Windows: the usual place
            pass
    return Path.home() / "Downloads"


def by_name(name):
    return next((key for key, pattern in BY_NAME if re.match(pattern, name, re.IGNORECASE)), None)


def recognize(path):
    """Which service an export came from, or None. A folder is a Telegram export when it holds result.json, and Signal's when it
    holds main.jsonl."""
    path = Path(path)
    name = path.name.lower()
    if path.is_dir():
        return "telegram" if (path / "result.json").is_file() else "signal" if (path / "main.jsonl").is_file() else None
    if by_name(name):
        return by_name(name)
    if name.endswith(".zip"):
        try:
            with zipfile.ZipFile(path) as archive:  # only the list of files is read, however big the zip is
                names = archive.namelist()
        except (zipfile.BadZipFile, OSError):
            return None
        for key, test in BY_CONTENT:
            if test(names):
                return key
    return None


def candidates(folder):
    """What could be an export: the files in Downloads, and the folders Telegram Desktop and Signal save their exports in."""
    folder = Path(folder)
    if not folder.is_dir():
        return []
    found = [path for path in folder.iterdir() if path.is_file() or re.match(r"(?i)^signal-export-\d{4}-", path.name)]
    telegram = folder / "Telegram Desktop"
    if telegram.is_dir():
        found += [path for path in telegram.iterdir() if path.is_dir() and re.match(r"(?i)^(DataExport|ChatExport)", path.name)]
    return sorted(found, key=lambda path: path.name.lower())


def size_of(path):
    path = Path(path)
    if path.is_dir():
        return sum(item.stat().st_size for item in path.rglob("*") if item.is_file())
    return path.stat().st_size


def second_folder(state=None):
    """The other folder where copies arrive, if one was chosen and is there now: one in Google Drive, say."""
    folder = (load_state() if state is None else state).get("also")
    return Path(folder) if folder and Path(folder).is_dir() else None


def also_look(folder):
    """Look for exports in this folder too, or only in Downloads with None."""
    state = load_state()
    kept = state.get("folder")
    if folder and (not Path(folder).is_dir() or (kept and Path(folder).resolve() == Path(kept).resolve())):
        raise ValueError("Choose the folder where new copies arrive, not the one your exports are kept in.")
    state["also"] = str(folder) if folder else None
    save_state(state)
    return state["also"]


def waiting(folder=None):
    """The exports in Downloads and in the second folder: [{path, name, key, service, size, downloading}]."""
    out = []
    places = [Path(folder)] if folder else [downloads_folder()] + [place for place in [second_folder()] if place]
    for path in [path for place in places for path in candidates(place)]:
        plain = DOWNLOADING.sub("", path.name)
        downloading = plain != path.name
        key = by_name(plain) if downloading else recognize(path)  # a download still coming in is told apart by its name only
        if key:
            try:
                out.append({"path": str(path), "name": path.name, "key": key, "service": NAMES[key], "size": size_of(path),
                            "downloading": downloading, "moving": str(path) in MOVING})
            except OSError:  # gone while looking
                continue
    return out


def same_drive(a, b):
    return Path(a).stat().st_dev == Path(b).stat().st_dev


def move(path, exports, downloads=None):
    """Move one export from Downloads into exports/<service>-YYYY-MM (the month it arrived), as it is. Returns the new path."""
    path, downloads, second = Path(path), Path(downloads or downloads_folder()), second_folder()
    if path.parent.resolve() not in [place.resolve() for place in (downloads, downloads / "Telegram Desktop", second) if place]:
        raise ValueError("Only exports in your Downloads folder, or in the other folder you chose, are moved.")
    if DOWNLOADING.search(path.name):
        raise ValueError("This one is still downloading.")
    key = recognize(path)
    if key is None:
        raise ValueError("This doesn't look like an export Selfkeeper knows.")
    exports = Path(exports)
    if not exports.is_dir():
        raise ValueError("Choose your exports folder first.")
    with MOVING_LOCK:
        if str(path) in MOVING:
            raise ValueError("This one is already being moved.")
        MOVING.add(str(path))
    try:
        month = datetime.fromtimestamp(path.stat().st_mtime).strftime("%Y-%m")
        folder = exports / f"{key}-{month}"
        folder.mkdir(parents=True, exist_ok=True)
        target, number = folder / path.name, 2
        while target.exists():  # never over an earlier copy: "takeout-….zip" becomes "takeout-… (2).zip"
            target = folder / f"{path.stem} ({number}){path.suffix}" if path.is_file() else folder / f"{path.name} ({number})"
            number += 1
        if same_drive(path, folder):
            os.replace(path, target)  # the same drive: renamed in place, at once
        else:  # another drive: copied under a temporary name first, so a copy that was stopped never looks finished
            partial = target.with_name(target.name + ".part")
            if partial.is_dir():
                shutil.rmtree(partial)
            partial.unlink(missing_ok=True)
            if path.is_dir():
                shutil.copytree(path, partial)
            else:
                shutil.copy2(path, partial)
            os.replace(partial, target)
            if path.is_dir():
                shutil.rmtree(path)
            else:
                path.unlink()
    finally:
        with MOVING_LOCK:
            MOVING.discard(str(path))
    state = load_state()
    state.setdefault("arrived", {})[key] = datetime.now().strftime("%Y-%m-%d")
    save_state(state)
    return target


def size_text(size):
    for unit, step in (("GB", 1 << 30), ("MB", 1 << 20), ("KB", 1 << 10)):
        if size >= step:
            return f"{size / step:.1f} {unit}"
    return f"{size} bytes"


def main():
    parser = argparse.ArgumentParser(description="Find your exports in Downloads and move them into your exports folder. Nothing leaves this computer.")
    parser.add_argument("exports", nargs="?", help="your exports folder")
    parser.add_argument("--move", action="store_true", help="move the exports that have arrived into it")
    parser.add_argument("--downloads", help="look in this folder instead of Downloads")
    args = parser.parse_args()
    found = waiting(args.downloads)
    if not found:
        print(f"No exports in {args.downloads or downloads_folder()} yet. Ask for them on these pages:")
        for service in SERVICES:
            print(f"  {service['name']}: {service['url']}\n    {service['how']}")
        return
    for item in found:
        print(f"{item['service']}: {item['name']} ({size_text(item['size'])}){', still downloading' if item['downloading'] else ''}")
        if args.move and args.exports and not item["downloading"]:
            print(f"  moved to {move(item['path'], args.exports, args.downloads)}")
    if args.move and not args.exports:
        sys.exit("Say which exports folder to move them into.")


if __name__ == "__main__":
    main()
