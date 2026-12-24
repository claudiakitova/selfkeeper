"""Opens what an iPhone encrypted (AES), done by macOS itself. The names are pycryptodome's, because iphone_backup_decrypt
calls them: new(key, MODE_CBC, iv).decrypt(data), again and again for a big file; new(key, MODE_ECB).decrypt(data); and
new(key, MODE_KW).unseal(wrapped), which takes a key out of its wrapping (RFC 3394). It can't encrypt anything.
"""
import ctypes
import weakref

import commoncrypto as macos

MODE_ECB, MODE_CBC, MODE_KW = 1, 2, 13  # pycryptodome's numbers
block_size = 16
key_size = (16, 24, 32)

_DECRYPT, _AES, _ECB, _WRAP_AES = 1, 0, 2, 1  # kCCDecrypt, kCCAlgorithmAES, kCCOptionECBMode, kCCWRAPAES
_WRAP_START = b"\xa6" * 8  # RFC 3394's own check value


def new(key, mode, iv=None):
    macos.only_bytes(key=key)
    if len(key) not in key_size:
        raise ValueError(f"An AES key has 16, 24 or 32 bytes, not {len(key)}")
    if mode == MODE_CBC:
        macos.only_bytes(iv=iv)
        if len(iv) != block_size:
            raise ValueError(f"CBC starts from {block_size} bytes, not {len(iv)}")
        return _Decrypting(key, iv)
    if iv is not None:
        raise TypeError("Only CBC takes an iv")
    if mode == MODE_ECB:
        return _Decrypting(key, None)
    if mode == MODE_KW:
        return _Unwrapping(key)
    raise ValueError(f"The store version has no AES mode {mode}, only ECB, CBC and KW")


class _Decrypting:
    def __init__(self, key, iv):
        self._state = ctypes.c_void_p()
        macos.checked(macos.create(_DECRYPT, _AES, _ECB if iv is None else 0, key, len(key), iv, ctypes.byref(self._state)), "CCCryptorCreate")
        weakref.finalize(self, macos.release, self._state)

    def decrypt(self, data):
        """The next piece. Each one goes on where the last one ended."""
        macos.only_bytes(data=data)
        if len(data) % block_size:
            raise ValueError(f"The data must come in blocks of {block_size} bytes")
        if not data:
            return b""
        out, moved = ctypes.create_string_buffer(len(data)), ctypes.c_size_t()
        macos.checked(macos.update(self._state, data, len(data), out, len(data), ctypes.byref(moved)), "CCCryptorUpdate")
        if moved.value != len(data):
            raise macos.SystemCryptoError(f"CCCryptorUpdate gave back {moved.value} of {len(data)} bytes")
        return out.raw


class _Unwrapping:
    def __init__(self, key):
        self._key = key

    def unseal(self, wrapped):
        """The key inside. ValueError when this isn't the key it was wrapped with: that's how a wrong password shows."""
        macos.only_bytes(wrapped=wrapped)
        if len(wrapped) < 24 or len(wrapped) % 8:
            raise ValueError(f"A wrapped key has 24 bytes or more, in eights, not {len(wrapped)}")
        out, size = ctypes.create_string_buffer(len(wrapped) - 8), ctypes.c_size_t(len(wrapped) - 8)
        status = macos.unwrap(_WRAP_AES, _WRAP_START, len(_WRAP_START), self._key, len(self._key), wrapped, len(wrapped), out, ctypes.byref(size))
        if status == macos.WRONG_KEY:
            raise ValueError("This isn't the key it was wrapped with")
        macos.checked(status, "CCSymmetricKeyUnwrap")
        if size.value != len(wrapped) - 8:
            raise macos.SystemCryptoError(f"CCSymmetricKeyUnwrap gave back {size.value} of {len(wrapped) - 8} bytes")
        return out.raw
