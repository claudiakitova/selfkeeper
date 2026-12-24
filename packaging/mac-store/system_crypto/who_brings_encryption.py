"""Temporary: looks in every file of the finished app for the tables and words that encryption can't do without. Run by mac-crypto.yml only."""
import sys
from pathlib import Path

MARKS = {"AES (its table)": [bytes.fromhex("637c777bf26b6fc53001672bfed7ab76")], "AES (the table for opening)": [bytes.fromhex("52096ad53036a538bf40a39e81f3d7fb")],
         "AES (a faster table)": [bytes.fromhex("c66363a5f87c7c84ee777799"), bytes.fromhex("a56363c6847c7cf8997777ee")], "Blowfish": [bytes.fromhex("243f6a8885a308d313198a2e"), bytes.fromhex("886a3f24d308a3852e8a1913")],
         "DES": [bytes.fromhex("0004010100000000000001000404010104000101"), bytes.fromhex("3a322a221a120a02")], "ChaCha or Salsa": [b"expand 32-byte k", b"expa" + b"nd 3"],
         "a crypto library's name": [b"OpenSSL ", b"BoringSSL", b"mbed TLS", b"mbedtls", b"libsodium", b"wolfSSL", b"GnuTLS", b"libgcrypt", b"aes-256-cbc", b"AES-256"],
         "macOS's own": [b"CommonCrypto", b"_CCCrypt", b"_SecKey"]}
app, found = Path(sys.argv[1]), {}
files = [path for path in app.rglob("*") if path.is_file() and not path.is_symlink()]
for path in files:
    data = path.read_bytes()
    for what, marks in MARKS.items():
        if any(mark in data for mark in marks):
            found.setdefault(what, set()).add(path.name)
print(f"{len(files)} files in {app.name}")
for what, names in found.items():
    print(f"  {what}: {', '.join(sorted(names)[:14])}{' and more' if len(names) > 14 else ''}")
