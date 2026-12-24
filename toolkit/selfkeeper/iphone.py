#!/usr/bin/env python3
"""Copies your messages out of an iPhone backup on this computer, so Selfkeeper can read them: iMessage and texts, every
WhatsApp chat at once, your calls, and your contacts, which put names on the numbers. On a Mac it can also copy Messages,
calls and Contacts from the Mac itself. Nothing is sent anywhere, and the backup is only read.

    python iphone.py                                # list the iPhone backups on this computer
    python iphone.py EXPORTS [--backup ID] [--password PASSWORD] [--photos]
                                                    # copy the newest backup's messages (or the chosen one's) into EXPORTS
    python iphone.py EXPORTS --mac                  # on a Mac: copy Messages and Contacts from this Mac

To make a backup, connect the iPhone and open the Apple Devices app or iTunes (Windows) or Finder (Mac), choose
"Back up all of the data on your iPhone to this computer", then "Back Up Now". If "Encrypt local backup" is on, the copy
needs that password and the iphone_backup_decrypt package (pip install iphone_backup_decrypt). An iPhone puts its calls
only into encrypted backups.

The copy goes into EXPORTS/iphone-YYYY-MM (the month of the backup). Every copy is kept: an iPhone set to keep messages
for a year forgets older ones, so an older copy may hold messages a newer one doesn't. Selfkeeper counts each message once.

With --photos, the backup's photos are added to EXPORTS/iphone-photos/<the phone>, as they are and in the phone's own
folders. Each later backup adds only the photos that aren't there yet, so none is counted twice. Videos stay in the
backup. With iCloud Photos on, the photos aren't in the backup at all: download them from iCloud instead.
"""
import argparse
import errno
import hashlib
import os
import plistlib
import shutil
import sqlite3
import stat
import sys
import tempfile
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import collect
except ImportError:  # run as a script from this folder
    import collect

# (what it is, iPhone domain, path inside the domain, where the copy goes inside the iphone-YYYY-MM folder)
WANTED = [
    ("messages", "HomeDomain", "Library/SMS/sms.db", "sms.db"),
    ("contacts", "HomeDomain", "Library/AddressBook/AddressBook.sqlitedb", "AddressBook.sqlitedb"),
    ("calls", "HomeDomain", "Library/CallHistoryDB/CallHistory.storedata", "CallHistory.storedata"),  # only in encrypted backups
    ("WhatsApp", "AppDomainGroup-group.net.whatsapp.WhatsApp.shared", "ChatStorage.sqlite", "whatsapp/ChatStorage.sqlite"),
    ("WhatsApp Business", "AppDomainGroup-group.net.whatsapp.WhatsAppSMB.shared", "ChatStorage.sqlite", "whatsapp-business/ChatStorage.sqlite"),
]
ABOUT = "About this copy.txt"
CAMERA_DOMAIN, CAMERA_FOLDER = "CameraRollDomain", "Media/DCIM/"  # where an iPhone keeps the photos it took
PHOTOS = {".jpg", ".jpeg", ".png", ".heic", ".webp"}  # the kinds Selfkeeper reads; videos stay in the backup
BOOK = "AddressBook-v22.abcddb"  # Contacts on a Mac: one in its folder, and one more for each account
SQLITE_REFUSED = ("authorization denied", "access permission denied", "unable to open database file")  # SQLite's words when a Mac says no


class Problem(Exception):
    """Something the person can fix, said in plain words."""


class Refused(Problem):
    """The Mac didn't let Selfkeeper read something that is there, or may be. Never the same as "there's nothing"."""


def backup_folders():
    """Where iTunes, the Apple Devices app and Finder keep iPhone backups."""
    home = Path.home()
    if sys.platform == "win32":
        folders = [Path(os.environ.get("USERPROFILE") or home) / "Apple" / "MobileSync" / "Backup"]  # Apple Devices, iTunes from the Store
        if os.environ.get("APPDATA"):
            folders.append(Path(os.environ["APPDATA"]) / "Apple Computer" / "MobileSync" / "Backup")  # iTunes from apple.com
        return folders
    if sys.platform == "darwin":
        return [home / "Library" / "Application Support" / "MobileSync" / "Backup"]
    return [home / ".local" / "share" / "MobileSync" / "Backup"]  # where libimobiledevice users often keep them


def mac_permission():
    return Refused("Your Mac needs to let Selfkeeper read this. Open System Settings → Privacy & Security → Full Disk Access, "
                   "turn on Selfkeeper (or Terminal, for the script), then try again.")


@contextmanager
def reading():
    """Around everything a Mac may keep from the app: a refusal becomes Refused, whether Python meets it or SQLite."""
    try:
        yield
    except (PermissionError, sqlite3.Error) as error:
        if sys.platform == "darwin" and (isinstance(error, PermissionError) or any(words in str(error) for words in SQLITE_REFUSED)):
            raise mac_permission() from None
        raise


def there(path):
    """Is this file there? When the computer won't say, that's an error. Path.is_file() says no then, from Python 3.14 on."""
    try:
        return stat.S_ISREG(os.stat(path).st_mode)
    except PermissionError:
        raise
    except OSError:
        return False


def backups(folders=None):
    """The backups on this computer, newest first: id, folder, device name, iOS version, backup day, encrypted or not."""
    found = []
    for folder in folders or backup_folders():
        try:
            candidates = sorted(folder.iterdir())
        except PermissionError:
            raise mac_permission() from None
        except OSError:  # no such folder
            continue
        for path in candidates:
            try:
                if not there(path / "Manifest.plist"):
                    continue
                info = plistlib.loads((path / "Info.plist").read_bytes()) if there(path / "Info.plist") else {}
                manifest = plistlib.loads((path / "Manifest.plist").read_bytes())
            except PermissionError:
                raise mac_permission() from None
            except (OSError, ValueError, plistlib.InvalidFileException):
                continue
            when = info.get("Last Backup Date") or manifest.get("Date")
            day = when.strftime("%Y-%m-%d") if isinstance(when, datetime) else datetime.fromtimestamp(path.stat().st_mtime).strftime("%Y-%m-%d")
            found.append({"id": path.name, "path": str(path), "device": info.get("Device Name") or info.get("Display Name") or "iPhone",
                          "ios": info.get("Product Version") or "", "day": day, "encrypted": bool(manifest.get("IsEncrypted"))})
    return sorted(found, key=lambda item: item["day"], reverse=True)


def self_contained(source, wal, target):
    """Write a database as one file, with what's still in its "-wal" journal folded in, so it can be read anywhere."""
    with tempfile.TemporaryDirectory() as work:
        database = Path(work) / "copy.sqlite"
        with reading():
            shutil.copyfile(source, database)
            if wal:
                shutil.copyfile(wal, Path(work) / "copy.sqlite-wal")
        target.parent.mkdir(parents=True, exist_ok=True)
        partial = target.with_name(target.name + ".part")
        partial.unlink(missing_ok=True)
        with collect.unfinished(partial, partial.with_name(partial.name + "-journal")):
            old, new = sqlite3.connect(database), sqlite3.connect(partial)
            try:
                old.backup(new)
                new.execute("PRAGMA journal_mode = DELETE")  # an ordinary single file, not one that expects a journal next to it
            finally:
                new.close()
                old.close()
            with collect.WRITING:
                os.replace(partial, target)


def listed(backup, wanted, values):
    """(name, path in the phone) of the files a plain backup's own list has, or None for an old backup without a list."""
    manifest = backup / "Manifest.db"
    with reading():
        if not there(manifest):
            return None
        connection = sqlite3.connect(manifest.resolve().as_uri() + "?immutable=1", uri=True)
        try:
            return connection.execute(f"SELECT fileID, relativePath FROM Files WHERE {wanted} AND flags = 1", values).fetchall()
        finally:
            connection.close()


def in_backup(backup, name):
    """The file with this name in a backup, or None. iOS 10 and later keep files in folders by their first two letters."""
    with reading():
        return next((path for path in (backup / name[:2] / name, backup / name) if there(path)), None)


def stored(backup, domain, relative):
    """The file in a plain backup that holds domain/relative, or None. Files are named by a hash of their path."""
    rows = listed(backup, "domain = ? AND relativePath = ?", (domain, relative))
    if rows is None:
        return in_backup(backup, hashlib.sha1(f"{domain}-{relative}".encode()).hexdigest())
    return in_backup(backup, rows[0][0]) if rows else None


def unlocked(backup, password):
    """An encrypted backup, opened with its password."""
    if not password:
        raise Problem("This backup is encrypted. Type the password you chose for it in the Apple Devices app, iTunes or Finder.")
    try:
        from iphone_backup_decrypt import EncryptedBackup
    except ImportError:
        raise Problem("Encrypted backups need one more package: pip install iphone_backup_decrypt") from None
    try:
        with reading():
            opened = EncryptedBackup(backup_directory=str(backup), passphrase=password)
            opened.test_decryption()
    except Refused:
        raise
    except Exception as error:  # the library says "incorrect passphrase" in its own words
        if "passphrase" in str(error).lower() or type(error).__name__ == "IncorrectPassphraseError":
            raise Problem("That password didn't open the backup. It's the one chosen for encrypted backups, not the iPhone's passcode.") from None
        raise Problem("This backup couldn't be opened. It may be unfinished or damaged: make a new one and try again.") from error
    return opened


def counted(path, table):
    try:
        connection = sqlite3.connect(Path(path).resolve().as_uri() + "?immutable=1", uri=True)
        try:
            return connection.execute(f"SELECT count(*) FROM {table}").fetchone()[0]
        finally:
            connection.close()
    except sqlite3.Error:
        return 0


def target_folder(exports, month, backup_id):
    """exports/iphone-YYYY-MM, or iphone-YYYY-MM-2 and on when that month already holds another iPhone's copy."""
    for number in range(1, 100):
        folder = Path(exports) / (f"iphone-{month}" if number == 1 else f"iphone-{month}-{number}")
        about = folder / ABOUT
        if not folder.exists() or (about.is_file() and backup_id in about.read_text(encoding="utf-8", errors="replace")):
            return folder
    raise Problem("There are too many iPhone copies for this month in your folder.")


def photos_folder(exports, backup):
    """One folder per phone, which each backup fills a little more: exports/iphone-photos/<the start of the phone's id>."""
    return Path(exports) / "iphone-photos" / backup["id"][:8]


def photo_target(folder, relative):
    """Where a photo goes: the phone's own folders (100APPLE and on) inside the phone's folder."""
    return folder.joinpath(*relative[len(CAMERA_FOLDER):].split("/"))


def plain_photos(path):
    """(the stored file, its path in the phone) for every photo in a plain backup."""
    found = []
    for file_id, relative in listed(path, "domain = ? AND relativePath LIKE ?", (CAMERA_DOMAIN, CAMERA_FOLDER + "%")) or []:
        if Path(relative).suffix.lower() in PHOTOS:
            source = in_backup(path, file_id)
            if source:
                found.append((source, relative))
    return found


def size_text(size):
    return f"{size / (1 << 30):.1f} GB" if size >= 1 << 30 else f"{size / (1 << 20):.0f} MB"


def finish(partials):
    """Give the photos written under a temporary name their real one: a copy that stopped halfway never looks finished."""
    for partial in partials:
        if partial.is_file():
            os.replace(partial, partial.with_name(partial.name[:-len(".part")]))


def copy_photos(path, opened, folder, progress):
    """Add the backup's photos that aren't in folder yet. Returns (photos added, photos that were already there)."""
    if opened is None:
        found = plain_photos(path)
        todo = [(source, relative) for source, relative in found if not photo_target(folder, relative).exists()]
        need = sum(source.stat().st_size for source, _ in todo)
        folder.mkdir(parents=True, exist_ok=True)
        free = shutil.disk_usage(folder).free
        if todo and need + (500 << 20) > free:
            raise Problem(f"The new photos need {size_text(need)}, and the drive with your folder has {size_text(free)} free. "
                          "Free some space, or choose a folder on a bigger drive.")
        for number, (source, relative) in enumerate(todo, 1):
            if number % 25 == 1:
                progress(f"Copying photos: {number:,} of {len(todo):,}")
            target = photo_target(folder, relative)
            target.parent.mkdir(parents=True, exist_ok=True)
            partial = target.with_name(target.name + ".part")
            with collect.unfinished(partial):
                shutil.copyfile(source, partial)
                with collect.WRITING:
                    finish([partial])
        return len(todo), len(found) - len(todo)
    pending, counts = [], {"added": 0, "already": 0}  # pending: the photo that's being written, and where it goes
    work = folder / "unfinished.part"  # the library writes under names of its own, so it does that in here

    def written():
        with collect.WRITING:
            for partial, target in pending:
                if partial.is_file():
                    os.replace(partial, target)
            pending.clear()

    def pick(*, relative_path, n=0, total_files=0, **kwargs):  # the library asks about each file before decrypting it
        written()  # the photo before this one, in full by now
        if Path(relative_path).suffix.lower() not in PHOTOS:
            return False
        target = photo_target(folder, relative_path)
        if target.exists():
            counts["already"] += 1
            return False
        if n % 25 == 0:
            progress(f"Copying photos: {n + 1:,} of {total_files:,} files")
        for place in (target.parent, work):
            place.mkdir(parents=True, exist_ok=True)
        pending.append((work / (target.name + ".part"), target))
        counts["added"] += 1
        return str(pending[-1][0])

    folder.mkdir(parents=True, exist_ok=True)
    with collect.unfinished(work):
        try:
            opened.extract_files(relative_paths_like=CAMERA_FOLDER + "%", domain_like=CAMERA_DOMAIN, output_folder=str(folder), filter_callback=pick)
            written()
        finally:
            shutil.rmtree(work, ignore_errors=True)
    return counts["added"], counts["already"]


@collect.private_copies()
def copy_backup(backup, exports, password=None, progress=print, photos=False):
    """Copy the messages, contacts and WhatsApp chats out of one backup (a dict from backups()), and with photos=True add
    its photos to the phone's photo folder. Returns what was copied."""
    path = Path(backup["path"])
    folder = target_folder(exports, backup["day"][:7], backup["id"])
    opened = unlocked(path, password) if backup["encrypted"] else None
    copied, added, had = {}, None, 0
    try:
        with tempfile.TemporaryDirectory() as work:
            for what, domain, relative, name in WANTED:
                progress(f"Copying {what}")
                if opened is None:
                    source, wal = stored(path, domain, relative), stored(path, domain, relative + "-wal")
                else:
                    source, wal = Path(work) / "file", Path(work) / "file-wal"
                    for suffix, out in (("", source), ("-wal", wal)):
                        out.unlink(missing_ok=True)
                        try:
                            with reading():
                                opened.extract_file(relative_path=relative + suffix, domain_like=domain, output_filename=str(out))
                        except FileNotFoundError:
                            pass
                    source, wal = (source if source.is_file() else None), (wal if wal.is_file() else None)
                if source is None:
                    continue
                self_contained(source, wal, folder / name)
                copied[what] = str(folder / name)
        if photos:
            progress("Copying photos")
            pictures = photos_folder(exports, backup)
            added, had = copy_photos(path, opened, pictures, progress)
            if added or had:
                (pictures / "About these photos.txt").write_text(
                    f"Photos from the iPhone backups of \"{backup['device']}\" (backup id {backup['id']}), as they are. "
                    f"Each copy adds the photos that aren't here yet. The last one was on {datetime.now():%Y-%m-%d}, from the backup "
                    f"made on {backup['day']}.\n", encoding="utf-8")
    except OSError as error:
        if error.errno == errno.ENOSPC:
            raise Problem("The drive with your folder is full. Free some space and copy again: what's done stays.") from None
        raise
    finally:
        del opened  # the library removes its temporary decrypted list of files when it's let go
    if not copied and not (added or had):
        raise Problem("No messages were found in this backup. Make a new one with \"Back up all of the data on your iPhone to this computer\".")
    if copied:
        (folder / ABOUT).write_text(
            f"Copied by Selfkeeper on {datetime.now():%Y-%m-%d} from the iPhone backup of \"{backup['device']}\""
            f"{' (iOS ' + backup['ios'] + ')' if backup['ios'] else ''} made on {backup['day']}.\nBackup id: {backup['id']}\n"
            "Selfkeeper reads these files as they are. The backup itself wasn't changed.\n", encoding="utf-8")
    return {"folder": str(folder) if copied else None, "copied": sorted(copied),
            "messages": counted(copied["messages"], "message") if "messages" in copied else 0,
            "calls": counted(copied["calls"], "ZCALLRECORD") if "calls" in copied else 0,
            "whatsapp": sum(counted(copied[what], "ZWAMESSAGE") for what in ("WhatsApp", "WhatsApp Business") if what in copied),
            "photos": added, "photos_before": had}


def has_messages(folder):
    """Is this the folder where Messages keeps its messages, or a copy of it? Reads a little, so a refusal is known right away."""
    with reading():
        if not there(Path(folder) / "chat.db"):
            os.listdir(folder)  # a folder that can't be read isn't one without messages
            return False
        with open(Path(folder) / "chat.db", "rb") as file:
            file.read(1)
        return True


def address_books(folder):
    """The address books in a chosen folder: its own and one for each account. Looks nowhere else, because a folder chosen by
    mistake can be huge, and doesn't use glob(), which finds nothing when it's refused."""
    folder, accounts = Path(folder), []
    with reading():
        os.listdir(folder)
        if os.path.isdir(folder / "Sources"):
            accounts = sorted((folder / "Sources").iterdir())
        return [place / BOOK for place in (folder, *accounts) if there(place / BOOK)]


@collect.private_copies()
def copy_mac(exports, progress=print, messages=None, books=None):
    """On a Mac: Messages (with iCloud, every message ever synced), the calls it keeps, and Contacts, from the Mac itself.
    The Mac App Store version can open only the folders the person chose, so it says which: Messages, and Contacts if chosen.
    There the result also has names (how many address books were copied) and refused (True when the Mac kept them from us)."""
    if sys.platform != "darwin":
        raise Problem("This copies Messages from a Mac. On this computer, use an iPhone backup.")
    home, chosen = Path.home(), messages is not None
    messages = Path(messages) / "chat.db" if chosen else home / "Library" / "Messages" / "chat.db"
    books = (Path(books) if books else None) if chosen else home / "Library" / "Application Support" / "AddressBook"
    calls = home / "Library" / "Application Support" / "CallHistoryDB" / "CallHistory.storedata"
    folder = Path(exports) / f"mac-messages-{datetime.now():%Y-%m}"
    copied, refused = 0, False
    try:
        if not there(messages):
            raise Problem("There are no messages in Messages on this Mac.")
        progress("Copying Messages")
        self_contained(messages, messages.with_name("chat.db-wal") if there(messages.with_name("chat.db-wal")) else None, folder / "chat.db")
        if not chosen and there(calls):
            progress("Copying calls")
            wal = calls.with_name("CallHistory.storedata-wal")
            self_contained(calls, wal if there(wal) else None, folder / "CallHistory.storedata")
        progress("Copying Contacts")
        try:
            for book in (address_books(books) if books else []) if chosen else sorted(books.glob("**/" + BOOK)):
                wal = book.with_name(book.name + "-wal")
                self_contained(book, wal if there(wal) else None, folder / "contacts" / str(copied) / BOOK)
                copied += 1
        except Refused:
            if not chosen:
                raise
            refused = True  # the messages are copied, and only the names are missing
    except PermissionError:
        if chosen:  # what was read is covered above, so this is about the exports folder
            raise
        raise mac_permission() from None
    said = {"folder": str(folder), "copied": ["messages", "contacts"], "messages": counted(folder / "chat.db", "message"), "whatsapp": 0,
            "calls": counted(folder / "CallHistory.storedata", "ZCALLRECORD") if (folder / "CallHistory.storedata").is_file() else 0}
    return dict(said, names=copied, refused=refused) if chosen else said


def main():
    parser = argparse.ArgumentParser(description="Copy messages out of an iPhone backup on this computer. Nothing leaves it.")
    parser.add_argument("exports", nargs="?", help="your exports folder; without it, the backups are listed")
    parser.add_argument("--backup", help="the backup's id (from the list); the newest one if left out")
    parser.add_argument("--password", help="the password of an encrypted backup")
    parser.add_argument("--mac", action="store_true", help="copy Messages and Contacts from this Mac instead")
    parser.add_argument("--photos", action="store_true", help="also add the backup's photos to EXPORTS/iphone-photos")
    args = parser.parse_args()
    try:
        if args.mac:
            result = copy_mac(args.exports or sys.exit("Say which exports folder to copy into."))
        else:
            found = backups()
            if not args.exports:
                for item in found:
                    print(f"{item['id']}  {item['device']}  iOS {item['ios']}  {item['day']}{'  encrypted' if item['encrypted'] else ''}")
                print("" if found else "There are no iPhone backups on this computer.")
                return
            chosen = [item for item in found if not args.backup or item["id"].startswith(args.backup)]
            if not chosen:
                sys.exit("There is no such iPhone backup on this computer." if found else "There are no iPhone backups on this computer.")
            result = copy_backup(chosen[0], args.exports, args.password, photos=args.photos)
    except Problem as problem:
        sys.exit(str(problem))
    if result["folder"]:
        print(f"Copied {', '.join(result['copied'])} into {result['folder']}: {result['messages']:,} messages, "
              f"{result['whatsapp']:,} WhatsApp messages, {result['calls']:,} calls.")
    if result.get("photos") is not None:
        print(f"Photos: {result['photos']:,} added, {result['photos_before']:,} were already there.")


if __name__ == "__main__":
    main()
