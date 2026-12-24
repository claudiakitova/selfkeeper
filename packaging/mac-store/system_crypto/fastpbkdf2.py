"""Turns a backup's password into its key (PBKDF2, 10 million rounds for an iPhone), done by macOS itself.
iphone_backup_decrypt looks for a package of this name before it takes pycryptodome's slower way.
"""
import ctypes

import commoncrypto as macos

_PBKDF2 = 2  # kCCPBKDF2
_HASHES = {"sha1": (1, 20), "sha256": (3, 32)}  # kCCPRFHmacAlgSHA1, kCCPRFHmacAlgSHA256, and how many bytes each gives


def pbkdf2_hmac(hash_name, password, salt, iterations, dklen=None):
    """The same answer as hashlib.pbkdf2_hmac, for sha1 and sha256."""
    if hash_name not in _HASHES:
        raise ValueError(f"The store version has only sha1 and sha256, not {hash_name}")
    macos.only_bytes(password=password, salt=salt)
    kind, usual = _HASHES[hash_name]
    size = usual if dklen is None else dklen
    if not 1 <= iterations < 1 << 32 or size < 1:
        raise ValueError(f"{iterations} rounds for {size} bytes can't be")
    out = ctypes.create_string_buffer(size)
    macos.checked(macos.stretch(_PBKDF2, password, len(password), salt, len(salt), kind, iterations, out, size), "CCKeyDerivationPBKDF")
    return out.raw
