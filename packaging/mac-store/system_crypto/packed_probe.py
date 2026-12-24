"""Temporary: the stand-ins inside a packed app in Apple's sandbox. Run by mac-crypto.yml only."""
import json
import os
import shutil
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

bad = []


def check(name):
    def run(test):
        try:
            print("yes  ", name, " ", test() or "", flush=True)
        except BaseException as error:
            bad.append(name)
            print("NO   ", name, " ", f"{type(error).__name__}: {error}", flush=True)
    return run


packed, exports = Path(sys._MEIPASS), Path(tempfile.mkdtemp())
sys.path[:0] = []
from selfkeeper import iphone  # noqa: E402

found = iphone.backups([packed / "locked"])[0]


@check("runs in the sandbox")
def _():
    if not os.environ.get("APP_SANDBOX_CONTAINER_ID"):
        raise RuntimeError("no sandbox")


@check("a wrong password is recognised")
def _():
    start = time.time()
    try:
        iphone.copy_backup(found, exports, "wrong", progress=lambda text: None)
    except iphone.Problem as problem:
        if "That password didn't open the backup" in str(problem):
            return f"after {time.time() - start:.1f} s"
        raise
    raise RuntimeError("it opened")


@check("the right password opens the backup")
def _():
    start = time.time()
    result = iphone.copy_backup(found, exports, json.loads((packed / "locked.json").read_text())["password"], progress=lambda text: None, photos=True)
    if (result["messages"], result["whatsapp"], result["photos"]) != (8, 8, 1):
        raise RuntimeError(str(result))
    return f"{result['copied']}, {result['photos']} photo after {time.time() - start:.1f} s"


@check("with macOS's own encryption")
def _():
    import Crypto.Cipher.AES
    import commoncrypto  # noqa: F401
    import fastpbkdf2
    if "macOS itself" not in Crypto.Cipher.AES.__doc__ or "macOS itself" not in fastpbkdf2.__doc__:
        raise RuntimeError("that's another package")
    left = sorted(name for name in sys.modules if name.split(".")[0] in ("ssl", "_ssl", "_hashlib", "cryptography"))
    if left:
        raise RuntimeError(f"loaded: {left}")


@check("cannot open a secure web address, so nothing can go out that way")
def _():
    try:
        urllib.request.urlopen("https://example.com", timeout=5)
    except urllib.error.URLError as error:
        return str(error.reason)
    raise RuntimeError("it could")


@check("the window opens and talks to Python")
def _():
    import webview
    from selfkeeper import app, webui
    said, api = {}, app.Api()
    api._window = view = webview.create_window("Selfkeeper", html=webui.PAGE, js_api=api, width=700, height=880)

    def look():
        try:
            view.events.loaded.wait(20)
            said["title"] = view.evaluate_js("document.querySelector('h1') ? document.querySelector('h1').innerText : document.title")
        finally:
            view.destroy()
    webview.start(look)
    if not said.get("title"):
        raise RuntimeError("no answer from the window")
    return said["title"]


shutil.rmtree(exports, ignore_errors=True)
print("packed app: everything works" if not bad else "PACKED APP: " + "; ".join(bad), flush=True)
sys.exit(1 if bad else 0)
