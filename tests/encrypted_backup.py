"""Makes a made-up iPhone backup that is really encrypted, the way an iPhone does it: every file has its own key, the keys
are wrapped with class keys, and those with a key made from the password. Needs the cryptography package, on purpose not
the one Selfkeeper reads backups with, so that one can't hide a mistake of the other.
"""
import hashlib
import os
import plistlib
import sqlite3
import struct
import tempfile
from datetime import datetime
from pathlib import Path

FAST, REAL = (1000, 100), (10_000_000, 10_000)  # rounds for the password; an iPhone makes them so many that guessing takes long
FILES, LIST = 3, 4  # protection classes: for the files, and for the list of files


def encrypted(data, key):
    from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
    fill = 16 - len(data) % 16
    maker = Cipher(algorithms.AES(key), modes.CBC(bytes(16))).encryptor()
    return maker.update(data + bytes([fill]) * fill) + maker.finalize()


def write_encrypted_backup(folder, device_id, files, password, rounds=FAST, device="Irene's iPhone", day=datetime(2026, 12, 8, 21, 30)):
    from cryptography.hazmat.primitives.keywrap import aes_key_wrap
    backup = Path(folder) / device_id
    backup.mkdir(parents=True)
    salt, first_salt, classes = os.urandom(20), os.urandom(20), {FILES: os.urandom(32), LIST: os.urandom(32)}
    first = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), first_salt, rounds[0], 32)
    lock = hashlib.pbkdf2_hmac("sha1", first, salt, rounds[1], 32)

    def field(tag, value):
        value = struct.pack(">L", value) if isinstance(value, int) else value
        return tag + struct.pack(">L", len(value)) + value

    keybag = b"".join(field(tag, value) for tag, value in (
        (b"VERS", 5), (b"TYPE", 1), (b"UUID", os.urandom(16)), (b"HMCK", os.urandom(40)), (b"WRAP", 0), (b"SALT", salt), (b"ITER", rounds[1]),
        (b"DPWT", 0), (b"DPIC", rounds[0]), (b"DPSL", first_salt)))
    for number, key in classes.items():
        keybag += b"".join(field(tag, value) for tag, value in (
            (b"UUID", os.urandom(16)), (b"CLAS", number), (b"WRAP", 2), (b"KTYP", 0), (b"WPKY", aes_key_wrap(lock, key))))

    def new_key(number):
        key = os.urandom(32)
        return key, struct.pack("<l", number) + aes_key_wrap(classes[number], key)

    with tempfile.TemporaryDirectory() as work:
        listed = sqlite3.connect(Path(work) / "Manifest.db")
        listed.execute("CREATE TABLE Files (fileID TEXT PRIMARY KEY, domain TEXT, relativePath TEXT, flags INTEGER, file BLOB)")
        for (domain, relative), source in files.items():
            data, (key, wrapped) = Path(source).read_bytes(), new_key(FILES)
            name = hashlib.sha1(f"{domain}-{relative}".encode()).hexdigest()
            (backup / name[:2]).mkdir(exist_ok=True)
            (backup / name[:2] / name).write_bytes(encrypted(data, key))
            about = {"$version": 100000, "$archiver": "NSKeyedArchiver", "$top": {"root": plistlib.UID(1)}, "$objects": [
                "$null", {"Size": len(data), "LastModified": int(day.timestamp()), "Birth": int(day.timestamp()), "Mode": 33188, "ProtectionClass": FILES,
                          "RelativePath": plistlib.UID(2), "EncryptionKey": plistlib.UID(3)}, relative, {"NS.data": wrapped}]}
            listed.execute("INSERT INTO Files VALUES (?, ?, ?, 1, ?)", (name, domain, relative, plistlib.dumps(about, fmt=plistlib.FMT_BINARY)))
        listed.commit()
        listed.close()
        key, wrapped = new_key(LIST)
        (backup / "Manifest.db").write_bytes(encrypted((Path(work) / "Manifest.db").read_bytes(), key))
    (backup / "Manifest.plist").write_bytes(plistlib.dumps({"IsEncrypted": True, "Date": day, "BackupKeyBag": keybag, "ManifestKey": wrapped}))
    (backup / "Info.plist").write_bytes(plistlib.dumps({"Device Name": device, "Product Version": "26.2", "Last Backup Date": day}))
    return backup
