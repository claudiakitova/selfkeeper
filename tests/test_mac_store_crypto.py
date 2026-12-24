"""The store version opens encrypted iPhone backups with macOS's own encryption (packaging/mac-store/system_crypto).
Checked against the published examples, then with a made-up encrypted backup. Only on a Mac; the backup part also needs
iphone_backup_decrypt, installed with --no-deps so that pycryptodome stays out.
"""
import ctypes
import hashlib
import importlib.util
import os
import plistlib
import sqlite3
import struct
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "toolkit" / "selfkeeper")]
import iphone  # noqa: E402
import test_collect as made_up  # noqa: E402

STAND_INS = HERE.parent / "packaging" / "mac-store" / "system_crypto"
OURS = ("Crypto", "commoncrypto", "fastpbkdf2", "iphone_backup_decrypt")
PASSWORD = "correct horse, батарея"
put_aside = {}
hexed = bytes.fromhex


def setUpModule():
    if sys.platform != "darwin":
        raise unittest.SkipTest("macOS's own encryption is only on a Mac")
    for name in [name for name in sys.modules if name.split(".")[0] in OURS]:
        put_aside[name] = sys.modules.pop(name)
    sys.path.insert(0, str(STAND_INS))


def tearDownModule():
    if str(STAND_INS) in sys.path:
        sys.path.remove(str(STAND_INS))
        for name in [name for name in sys.modules if name.split(".")[0] in OURS]:
            del sys.modules[name]
        sys.modules.update(put_aside)


# ---------- the published examples ----------

class Examples(unittest.TestCase):
    def test_key_wrap(self):  # RFC 3394, sections 4.1 to 4.6: key length, what's wrapped, the wrapped key
        from Crypto.Cipher import AES
        inside = hexed("00112233445566778899aabbccddeeff000102030405060708090a0b0c0d0e0f")
        for size, length, wrapped in [
                (16, 16, "1fa68b0a8112b447aef34bd8fb5a7b829d3e862371d2cfe5"),
                (24, 16, "96778b25ae6ca435f92b5b97c050aed2468ab8a17ad84e5d"),
                (32, 16, "64e8c3f9ce0f5ba263e9777905818a2a93c8191e7d6e8ae7"),
                (24, 24, "031d33264e15d33268f24ec260743edce1c6c7ddee725a936ba814915c6762d2"),
                (32, 24, "a8f9bc1612c68b3ff6e6f4fbe30e71e4769c8b80a32cb8958cd5d17d6b254da1"),
                (32, 32, "28c9f404c4b810f4cbccb35cfb87f8263f5786e2d80ed326cbc7f0e71a99f43bfb988b9b7a02dd21")]:
            with self.subTest(key=size, inside=length):
                key = bytes(range(size))
                self.assertEqual(AES.new(key, AES.MODE_KW).unseal(hexed(wrapped)), inside[:length])
                for wrong, sealed in ((key[:-1] + b"\x00", hexed(wrapped)), (key, hexed(wrapped[:-2] + "00"))):
                    with self.assertRaises(ValueError):  # iphone_backup_decrypt takes a ValueError for a wrong password
                        AES.new(wrong, AES.MODE_KW).unseal(sealed)

    def test_cbc_and_ecb(self):  # NIST SP 800-38A, F.1 and F.2
        from Crypto.Cipher import AES
        plain = hexed("6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710")
        for key, cbc, ecb in [
                ("2b7e151628aed2a6abf7158809cf4f3c",
                 "7649abac8119b246cee98e9b12e9197d5086cb9b507219ee95db113a917678b273bed6b8e3c1743b7116e69e222295163ff1caa1681fac09120eca307586e1a7",
                 "3ad77bb40d7a3660a89ecaf32466ef97f5d3d58503b9699de785895a96fdbaaf43b1cd7f598ece23881b00e3ed0306887b0c785e27e8ad3f8223207104725dd4"),
                ("8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b",
                 "4f021db243bc633d7178183a9fa071e8b4d9ada9ad7dedf4e5e738763f69145a571b242012fb7ae07fa9baac3df102e008b0e27988598881d920a9e64f5615cd",
                 "bd334f1d6e45f25ff712a214571fa5cc974104846d0ad3ad7734ecb3ecee4eefef7afd2270e2e60adce0ba2face6444e9a4b41ba738d6c72fb16691603c18e0e"),
                ("603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4",
                 "f58c4c04d6e5f1ba779eabfb5f7bfbd69cfc4e967edb808d679f777bc6702c7d39f23369a9d9bacfa530e26304231461b2eb05e2c39be9fcda6c19078c6a9d1b",
                 "f3eed1bdb5d2a03c064b5a7e3db181f8591ccb10d410ed26dc5ba74a31362870b6ed21b99ca6f4f9f153e7b1beafed1d23304b7a39f9f3ff067d8d8f9e24ecc7")]:
            with self.subTest(key=len(key) // 2):
                self.assertEqual(AES.new(hexed(key), AES.MODE_CBC, iv=bytes(range(16))).decrypt(hexed(cbc)), plain)
                self.assertEqual(AES.new(hexed(key), AES.MODE_ECB).decrypt(hexed(ecb)), plain)
                pieces = AES.new(hexed(key), AES.MODE_CBC, bytes(range(16)))  # a big file comes in pieces
                self.assertEqual(b"".join(pieces.decrypt(part) for part in (hexed(cbc)[:16], b"", hexed(cbc)[16:48], hexed(cbc)[48:])), plain)

    def test_password_to_key(self):  # RFC 6070 (sha1), RFC 7914 section 11 (sha256)
        from fastpbkdf2 import pbkdf2_hmac
        for kind, password, salt, rounds, size, key in [
                ("sha1", b"password", b"salt", 1, 20, "0c60c80f961f0e71f3a9b524af6012062fe037a6"),
                ("sha1", b"password", b"salt", 2, 20, "ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957"),
                ("sha1", b"password", b"salt", 4096, 20, "4b007901b765489abead49d926f721d065a429c1"),
                ("sha1", b"passwordPASSWORDpassword", b"saltSALTsaltSALTsaltSALTsaltSALTsalt", 4096, 25, "3d2eec4fe41c849b80c8d83662c0e44a8b291a964cf2f07038"),
                ("sha1", b"pass\0word", b"sa\0lt", 4096, 16, "56fa6aa75548099dcc37d7f03425e0c3"),
                ("sha256", b"passwd", b"salt", 1, 64, "55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc"
                                                     "49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783"),
                ("sha256", b"Password", b"NaCl", 80000, 64, "4ddcd8f60b98be21830cee5ef22701f9641a4418d04c0414aeff08876b34ab56"
                                                           "a1d425a1225833549adb841b51c9b3176a272bdebba1d078478f62b397f33c8d")]:
            with self.subTest(kind=kind, rounds=rounds, size=size):
                self.assertEqual(pbkdf2_hmac(kind, password, salt, rounds, size), hexed(key))
        self.assertEqual(pbkdf2_hmac("sha256", b"passwd", b"salt", 1), hexed("55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc"))
        self.assertEqual(len(pbkdf2_hmac("sha1", b"passwd", b"salt", 1)), 20)

    def test_refuses_what_it_does_not_have(self):
        import commoncrypto
        from Crypto.Cipher import AES
        from fastpbkdf2 import pbkdf2_hmac
        key, iv = bytes(32), bytes(16)
        for wrong in (lambda: AES.new(b"short", AES.MODE_CBC, iv), lambda: AES.new(key, 6), lambda: AES.new(key, AES.MODE_CBC, b"short"),
                      lambda: AES.new(key, AES.MODE_CBC, iv).decrypt(b"not whole blocks"[:15]), lambda: AES.new(key, AES.MODE_KW).unseal(bytes(20)),
                      lambda: AES.new(key, AES.MODE_KW).unseal(bytes(16)), lambda: pbkdf2_hmac("md5", b"a", b"b", 1), lambda: pbkdf2_hmac("sha1", b"a", b"b", 0),
                      lambda: pbkdf2_hmac("sha1", b"a", b"b", 1 << 32), lambda: pbkdf2_hmac("sha1", b"a", b"b", 1, 0)):
            self.assertRaises(ValueError, wrong)
        for wrong in (lambda: AES.new("a" * 32, AES.MODE_ECB), lambda: AES.new(key, AES.MODE_CBC), lambda: AES.new(key, AES.MODE_ECB, iv),
                      lambda: AES.new(key, AES.MODE_KW).unseal("text"), lambda: pbkdf2_hmac("sha1", "password", b"salt", 1)):
            self.assertRaises(TypeError, wrong)
        self.assertFalse(hasattr(AES.new(key, AES.MODE_CBC, iv), "encrypt"))
        self.assertFalse(issubclass(commoncrypto.SystemCryptoError, ValueError))  # trouble in macOS must not look like a wrong password
        with self.assertRaisesRegex(commoncrypto.SystemCryptoError, "kCCParamError"):
            commoncrypto.checked(-4300, "a call")


# ---------- a made-up encrypted backup, built the way an iPhone's looks ----------

class MacOS:
    """The other direction, only for these tests: the app itself never encrypts."""
    def __init__(self):
        import fastpbkdf2
        self.system, self.stretch = ctypes.CDLL(None), fastpbkdf2.pbkdf2_hmac

    def encrypt(self, key, data):
        out, moved = ctypes.create_string_buffer(len(data)), ctypes.c_size_t()
        size = ctypes.c_size_t
        assert self.system.CCCrypt(0, 0, 0, key, size(len(key)), bytes(16), data, size(len(data)), out, size(len(data)), ctypes.byref(moved)) == 0
        return out.raw

    def wrap(self, key, inside):
        out, size = ctypes.create_string_buffer(len(inside) + 8), ctypes.c_size_t(len(inside) + 8)
        long = ctypes.c_size_t
        assert self.system.CCSymmetricKeyWrap(1, b"\xa6" * 8, long(8), key, long(len(key)), inside, long(len(inside)), out, ctypes.byref(size)) == 0
        return out.raw


def encrypted_backup(folder, device_id, files, tools, password=PASSWORD, rounds=1000, day=datetime(2026, 12, 8, 21, 30)):
    """files is {(domain, path in the phone): a file here}, like made_up.write_backup's. tools: encrypt(key, data), wrap(key, inside), stretch(…)."""
    backup = made_up.write_backup(folder, device_id, {}, encrypted=True, day=day)
    salts, protection = (os.urandom(20), os.urandom(20)), 3

    def block(name, value):
        value = struct.pack(">L", value) if isinstance(value, int) else value
        return name + struct.pack(">L", len(value)) + value

    def sealed(data):
        """(the encrypted data, its key wrapped for the backup)"""
        key, padding = os.urandom(32), 16 - len(data) % 16
        return tools.encrypt(key, data + bytes([padding]) * padding), struct.pack("<l", protection) + tools.wrap(class_key, key)

    first = tools.stretch("sha256", password.encode(), salts[0], rounds, 32)
    from_password, class_key = tools.stretch("sha1", first, salts[1], 10, 32), os.urandom(32)
    bag = [block(b"VERS", 5), block(b"TYPE", 1), block(b"UUID", os.urandom(16)), block(b"HMCK", os.urandom(40)), block(b"WRAP", 1),
           block(b"SALT", salts[1]), block(b"ITER", 10), block(b"DPWT", 0), block(b"DPIC", rounds), block(b"DPSL", salts[0])]
    for number, key in ((1, os.urandom(32)), (protection, class_key), (11, os.urandom(32))):
        bag += [block(b"UUID", os.urandom(16)), block(b"CLAS", number), block(b"WRAP", 2), block(b"KTYP", 0), block(b"WPKY", tools.wrap(from_password, key))]
    plain = folder / f"{device_id}-list.db"
    manifest = sqlite3.connect(plain)
    manifest.execute("CREATE TABLE Files (fileID TEXT PRIMARY KEY, domain TEXT, relativePath TEXT, flags INTEGER, file BLOB)")
    for (domain, relative), source in files.items():
        file_id, data = hashlib.sha1(f"{domain}-{relative}".encode()).hexdigest(), Path(source).read_bytes()
        hidden, key = sealed(data)
        (backup / file_id[:2]).mkdir(exist_ok=True)
        (backup / file_id[:2] / file_id).write_bytes(hidden)
        about = {"$version": 100000, "$archiver": "NSKeyedArchiver", "$top": {"root": plistlib.UID(1)}, "$objects": ["$null", {
            "ProtectionClass": protection, "Size": len(data), "Mode": 0o100644, "LastModified": 1700000000, "Birth": 1700000000, "EncryptionKey": plistlib.UID(2)},
            {"NS.data": key}]}
        manifest.execute("INSERT INTO Files VALUES (?, ?, ?, 1, ?)", (file_id, domain, relative, plistlib.dumps(about, fmt=plistlib.FMT_BINARY)))
    manifest.commit()
    manifest.close()
    hidden, key = sealed(plain.read_bytes())
    plain.unlink()
    (backup / "Manifest.db").write_bytes(hidden)
    (backup / "Manifest.plist").write_bytes(plistlib.dumps({"IsEncrypted": True, "Date": day, "BackupKeyBag": b"".join(bag), "ManifestKey": key}))
    return backup


class EncryptedBackup(unittest.TestCase):
    def setUp(self):
        if importlib.util.find_spec("iphone_backup_decrypt") is None:
            self.skipTest("iphone_backup_decrypt isn't installed")
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.base = Path(folder.name)
        sources = self.base / "sources"
        made_up.database(sources / "sms.db", made_up.MESSAGES, made_up.messages_rows()).close()
        made_up.database(sources / "AddressBook.sqlitedb", made_up.CONTACTS, made_up.contacts_rows()).close()
        made_up.database(sources / "ChatStorage.sqlite", made_up.WHATSAPP, made_up.whatsapp_rows()).close()
        (sources / "IMG_0001.HEIC").write_bytes(os.urandom(3 << 20))  # three times what's opened at once
        self.files = {("HomeDomain", "Library/SMS/sms.db"): sources / "sms.db",
                      ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"): sources / "AddressBook.sqlitedb",
                      ("AppDomainGroup-group.net.whatsapp.WhatsApp.shared", "ChatStorage.sqlite"): sources / "ChatStorage.sqlite",
                      ("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.HEIC"): sources / "IMG_0001.HEIC"}
        self.found = iphone.backups([encrypted_backup(self.base / "Backup", "00008110-LOCKED", self.files, MacOS()).parent])

    def test_the_right_password_opens_it(self):
        result = iphone.copy_backup(self.found[0], self.base / "exports", PASSWORD, progress=lambda text: None, photos=True)
        self.assertEqual((result["copied"], result["messages"], result["whatsapp"], result["photos"]), (["WhatsApp", "contacts", "messages"], 8, 8, 1))
        photo = self.base / "exports" / "iphone-photos" / "00008110" / "100APPLE" / "IMG_0001.HEIC"
        self.assertEqual(photo.read_bytes(), self.files["CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.HEIC"].read_bytes())
        import Crypto
        import fastpbkdf2
        self.assertEqual([Path(module.__file__).is_relative_to(STAND_INS) for module in (Crypto, fastpbkdf2)], [True, True])

    def test_a_wrong_password_is_recognised(self):
        with self.assertRaisesRegex(iphone.Problem, "That password didn't open the backup"):
            iphone.copy_backup(self.found[0], self.base / "exports", "wrong", progress=lambda text: None)

    def test_a_damaged_backup_is_not_called_a_wrong_password(self):
        manifest = Path(self.found[0]["path"]) / "Manifest.db"
        manifest.write_bytes(manifest.read_bytes()[:-16])
        with self.assertRaisesRegex(iphone.Problem, "unfinished or damaged"):
            iphone.copy_backup(self.found[0], self.base / "exports", PASSWORD, progress=lambda text: None)


if __name__ == "__main__":
    unittest.main()
