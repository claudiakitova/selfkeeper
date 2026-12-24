"""Temporary: does macOS's own encryption give exactly what pycryptodome gives? Run by mac-crypto.yml only.
    theirs/bin/python compare.py make FOLDER     # with pycryptodome: random cases, a made-up backup with an iPhone's 10 million rounds, a 200 MB file
    theirs/bin/python compare.py open FOLDER theirs
    ours/bin/python compare.py open FOLDER ours  # with the stand-ins
    ours/bin/python compare.py check FOLDER
"""
import hashlib
import json
import os
import pickle
import random
import resource
import sys
import time
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
what, folder = sys.argv[1], Path(sys.argv[2])
whose = sys.argv[3] if len(sys.argv) > 3 else {"make": "theirs", "check": "ours"}[what]
sys.path.remove(str(Path(__file__).resolve().parent))  # Python adds a script's own folder, and that would hide pycryptodome
sys.path[:0] = [str(ROOT / "tests"), str(ROOT / "toolkit" / "selfkeeper")] + ([str(Path(__file__).resolve().parent)] if whose == "ours" else [])
import Crypto.Cipher.AES as AES  # noqa: E402
import iphone  # noqa: E402
import test_mac_store_crypto as t  # noqa: E402

print(f"{what} with {AES.__file__}")
PASSWORD, WRONG = t.PASSWORD, "wrong password"


def digest(path):
    with open(path, "rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def memory():
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1 << 20)


if what == "make":
    from Crypto.Hash import SHA1, SHA256
    from Crypto.Protocol.KDF import PBKDF2

    def stretch(kind, password, salt, rounds, size):
        return PBKDF2(password, salt, size, rounds, hmac_hash_module={"sha1": SHA1, "sha256": SHA256}[kind])
    tools = types.SimpleNamespace(encrypt=lambda k, d: AES.new(k, AES.MODE_CBC, iv=bytes(16)).encrypt(d), wrap=lambda k, i: AES.new(k, AES.MODE_KW).seal(i), stretch=stretch)
    folder.mkdir(parents=True)
    rng, cases = random.Random(7), []
    for number in range(400):
        key, iv, data = rng.randbytes(rng.choice((16, 24, 32))), rng.randbytes(16), rng.randbytes(16 * rng.randint(1, 3000))
        cases.append(("cbc", (key, iv, data), AES.new(key, AES.MODE_CBC, iv=iv).decrypt(data)))
        cases.append(("ecb", (key, data), AES.new(key, AES.MODE_ECB).decrypt(data)))
        inside = rng.randbytes(8 * rng.randint(2, 40))
        sealed = AES.new(key, AES.MODE_KW).seal(inside)
        cases.append(("kw", (key, sealed), inside))
        broken = bytearray(sealed)
        broken[rng.randrange(len(broken))] ^= 1 << rng.randrange(8)
        cases.append(("kw", (key, bytes(broken)), ValueError))
        cases.append(("kw", (rng.randbytes(len(key)), sealed), ValueError))
        kind, password, salt = rng.choice(("sha1", "sha256")), rng.randbytes(rng.randint(1, 150)), rng.randbytes(rng.randint(1, 90))
        rounds, size = rng.randint(1, 400), rng.randint(1, 80)
        cases.append(("pbkdf2", (kind, password, salt, rounds, size), stretch(kind, password, salt, rounds, size)))
    (folder / "cases.pickle").write_bytes(pickle.dumps(cases))
    sources = folder / "sources"
    for name, tables, rows in (("sms.db", t.made_up.MESSAGES, t.made_up.messages_rows()), ("AddressBook.sqlitedb", t.made_up.CONTACTS, t.made_up.contacts_rows()),
                               ("ChatStorage.sqlite", t.made_up.WHATSAPP, t.made_up.whatsapp_rows())):
        t.made_up.database(sources / name, tables, rows).close()
    (sources / "IMG_0001.HEIC").write_bytes(rng.randbytes((5 << 20) + 11))
    (sources / "IMG_0002.JPG").write_bytes(rng.randbytes(1 << 20))  # ends exactly at the end of a piece
    files = {("HomeDomain", "Library/SMS/sms.db"): "sms.db", ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"): "AddressBook.sqlitedb",
             ("AppDomainGroup-group.net.whatsapp.WhatsApp.shared", "ChatStorage.sqlite"): "ChatStorage.sqlite",
             ("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.HEIC"): "IMG_0001.HEIC", ("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0002.JPG"): "IMG_0002.JPG"}
    t.encrypted_backup(folder / "Backup", "00008110-REAL", {place: sources / name for place, name in files.items()}, tools, rounds=10_000_000)
    key, cipher = rng.randbytes(32), None
    cipher, total = AES.new(key, AES.MODE_CBC, iv=bytes(16)), hashlib.sha256()
    with open(folder / "big", "wb") as big:
        for number in range(200):
            piece = rng.randbytes(1 << 20)
            total.update(piece)
            big.write(cipher.encrypt(piece))
        big.write(cipher.encrypt(bytes([16]) * 16))
    (folder / "big.json").write_text(json.dumps({"key": key.hex(), "sha256": total.hexdigest()}))
    print(len(cases), "random cases, a backup and a big file")

if what == "open":
    from iphone_backup_decrypt import utils
    found, said, exports = iphone.backups([folder / "Backup"])[0], {}, folder / f"exports-{whose}"
    start = time.time()
    try:
        iphone.copy_backup(found, exports, WRONG, progress=lambda text: None)
    except iphone.Problem as problem:
        said["wrong password"] = str(problem)
    print(f"  a wrong password is refused after {time.time() - start:.1f} s: {said['wrong password']}")
    start = time.time()
    said["result"] = iphone.copy_backup(found, exports, PASSWORD, progress=lambda text: None, photos=True)
    print(f"  the right password: everything copied after {time.time() - start:.1f} s")
    said["result"]["folder"] = Path(said["result"]["folder"]).name
    said["files"] = {str(path.relative_to(exports)): digest(path) for path in sorted(exports.rglob("*")) if path.is_file() and not path.suffix == ".txt"}
    big, before, start = json.loads((folder / "big.json").read_text()), memory(), time.time()
    size = utils.aes_decrypt_chunked(in_filename=str(folder / "big"), key=bytes.fromhex(big["key"]), out_filepath=str(folder / "opened"))
    print(f"  a file of {size / (1 << 20):.0f} MB opened in {time.time() - start:.1f} s, memory {before:.0f} MB before and {memory():.0f} MB at most")
    said["big"] = digest(folder / "opened") == big["sha256"]
    (folder / f"{whose}.json").write_text(json.dumps(said, indent=1, sort_keys=True))

if what == "check":
    import commoncrypto
    import ctypes
    from fastpbkdf2 import pbkdf2_hmac
    run = {"cbc": lambda k, iv, d: AES.new(k, AES.MODE_CBC, iv=iv).decrypt(d), "ecb": lambda k, d: AES.new(k, AES.MODE_ECB).decrypt(d),
           "kw": lambda k, d: AES.new(k, AES.MODE_KW).unseal(d), "pbkdf2": lambda kind, p, s, r, n: pbkdf2_hmac(kind, p, s, r, n)}
    codes, wrong, counts = {}, [], {}
    for name, given, wanted in pickle.loads((folder / "cases.pickle").read_bytes()):
        try:
            got = run[name](*given)
        except Exception as error:
            got = type(error)
        counts[name] = counts.get(name, 0) + 1
        if got != wanted:
            wrong.append((name, [len(part) if isinstance(part, bytes) else part for part in given], str(wanted)[:40], str(got)[:40]))
        if name == "kw":
            key, sealed = given
            out, size = ctypes.create_string_buffer(len(sealed)), ctypes.c_size_t(len(sealed) - 8)
            code = commoncrypto.unwrap(1, b"\xa6" * 8, 8, key, len(key), sealed, len(sealed), out, ctypes.byref(size))
            fits = "right key" if wanted is not ValueError else "wrong key"
            codes[fits, code, size.value == len(sealed) - 8] = codes.get((fits, code, size.value == len(sealed) - 8), 0) + 1
    print("random cases:", counts, "different:", wrong[:5], len(wrong))
    print("what CCSymmetricKeyUnwrap answers (key, code, size as expected): times", codes)
    theirs, ours = (json.loads((folder / f"{name}.json").read_text()) for name in ("theirs", "ours"))
    print("backup:", ours["result"], len(ours["files"]), "files; the same as with pycryptodome:", theirs == ours)
    sys.exit(1 if wrong or theirs != ours or not ours["big"] or len(ours["files"]) != 5 else 0)
