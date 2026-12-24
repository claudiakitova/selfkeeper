"""macOS's own encryption (CommonCrypto, a part of libSystem), for the app in the Mac App Store.

Apple asks about the encryption an app brings along. The store version brings none: pycryptodome and OpenSSL are left out.
iphone_backup_decrypt, which opens an encrypted iPhone backup, finds the stand-ins in this folder instead: Crypto/Cipher/AES.py
and fastpbkdf2.py. Both go through this file. It calls only functions from Apple's public headers (CommonCryptor.h,
CommonKeyDerivation.h, CommonSymmetricKeywrap.h), and has only what that package uses: anything else is refused, not guessed.
"""
import ctypes
import sys
from ctypes import POINTER, c_char_p, c_int32, c_size_t, c_uint32, c_void_p

if sys.platform != "darwin":
    raise ImportError("This is macOS's own encryption: it's only on a Mac")

# kCCDecodeError: what CCSymmetricKeyUnwrap answers when the key doesn't fit. Apple's header doesn't say it, its published source does
# (CommonSymmetricKeywrap.c, the same from macOS 14.0 on), and so did macOS 15 and 26 in 800 tries each.
WRONG_KEY = -4304
NAMES = {-4300: "kCCParamError", -4301: "kCCBufferTooSmall", -4302: "kCCMemoryFailure", -4303: "kCCAlignmentError", WRONG_KEY: "kCCDecodeError",
         -4305: "kCCUnimplemented", -4306: "kCCOverflow", -4307: "kCCRNGFailure", -4308: "kCCUnspecifiedError", -4309: "kCCCallSequenceError",
         -4310: "kCCKeySizeError", -4311: "kCCInvalidKey"}
_system = ctypes.CDLL(None)


class SystemCryptoError(RuntimeError):
    """macOS couldn't do it. Not a ValueError on purpose: that's how iphone_backup_decrypt learns of a wrong password."""


def _function(name, *takes):
    function = getattr(_system, name)
    function.restype, function.argtypes = c_int32, takes
    return function


create = _function("CCCryptorCreate", c_uint32, c_uint32, c_uint32, c_char_p, c_size_t, c_char_p, POINTER(c_void_p))
update = _function("CCCryptorUpdate", c_void_p, c_char_p, c_size_t, c_void_p, c_size_t, POINTER(c_size_t))
release = _function("CCCryptorRelease", c_void_p)
unwrap = _function("CCSymmetricKeyUnwrap", c_uint32, c_char_p, c_size_t, c_char_p, c_size_t, c_char_p, c_size_t, c_void_p, POINTER(c_size_t))
stretch = _function("CCKeyDerivationPBKDF", c_uint32, c_char_p, c_size_t, c_char_p, c_size_t, c_uint32, c_uint32, c_void_p, c_size_t)


def checked(status, what):
    if status != 0:
        raise SystemCryptoError(f"{what} said {NAMES.get(status, status)}")


def only_bytes(**values):
    for name, value in values.items():
        if not isinstance(value, bytes):
            raise TypeError(f"{name} must be bytes, not {type(value).__name__}")
