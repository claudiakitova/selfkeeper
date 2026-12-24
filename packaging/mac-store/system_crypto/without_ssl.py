"""Temporary: the store version's code with ssl, _ssl and _hashlib impossible to import. Says who asks for them, and what still works. Run by mac-crypto.yml only."""
import sys

asked = {}


class Refuse:
    def find_spec(self, name, path=None, target=None):
        if name in ("ssl", "_ssl", "_hashlib"):
            frame = sys._getframe(1)
            while frame and "importlib" in frame.f_code.co_filename:
                frame = frame.f_back
            asked.setdefault(name, set()).add(frame.f_globals.get("__name__") if frame else "?")
            raise ModuleNotFoundError(f"No module named {name!r} (left out)", name=name)


sys.meta_path.insert(0, Refuse())
assert not {"ssl", "_ssl", "_hashlib"} & set(sys.modules)
import http.server  # noqa: E402
import importlib  # noqa: E402
import json  # noqa: E402
import pkgutil  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402
import threading  # noqa: E402
import urllib.request  # noqa: E402
from pathlib import Path  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(ROOT / "toolkit")]
bad = []


def check(name):
    def run(test):
        try:
            print("yes  ", name, " ", test() or "", flush=True)
        except BaseException as error:
            bad.append(name)
            print("NO   ", name, " ", f"{type(error).__name__}: {error}", flush=True)
    return run


@check("every part of the app loads")
def _():
    import selfkeeper
    names = [module.name for module in pkgutil.iter_modules(selfkeeper.__path__)]
    for name in names:
        importlib.import_module("selfkeeper." + name)
    return ", ".join(names)


@check("the window library loads")
def _():
    import webview
    import webview.platforms.cocoa  # noqa: F401
    return webview.__file__


@check("makes the page and answers")
def _():
    from selfkeeper import app, ask
    folder = Path(tempfile.mkdtemp()) / "exports"
    shutil.copytree(ROOT / "demo" / "exports", folder)
    out, life = app.make_page(str(folder), "Irene Brooks")
    return f"{out.stat().st_size:,} bytes; " + ask.answer(ask.records(life), "When did I meet Leo?", None)[:80].replace("\n", " ")


@check("asks a model on this computer (Ollama's plain http)")
def _():
    from selfkeeper import ask

    class Model(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            answer = json.dumps({"message": {"content": "hello from " + body["model"]}, "response": "hello from " + body["model"]}).encode()
            self.send_response(200)
            self.send_header("Content-Length", str(len(answer)))
            self.end_headers()
            self.wfile.write(answer)

        def log_message(self, *_):
            pass
    server = http.server.HTTPServer(("127.0.0.1", 0), Model)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return ask.ollama("be kind", "hello", "gemma3", host=f"http://127.0.0.1:{server.server_port}")


@check("offers a file to the phone")
def _():
    from selfkeeper import send
    file = Path(tempfile.mkdtemp()) / "my-life.selfkeeper.json"
    file.write_text("{}")
    offer = send.Offer(file)
    page = urllib.request.urlopen(offer.link, timeout=10).read()
    offer.stop()
    return f"{offer.link}, {len(page)} bytes"


@check("keeps its small files and names folders by a fingerprint")
def _():
    import hashlib
    from selfkeeper import faces
    return hashlib.sha256(b"x").hexdigest()[:8], hashlib.sha1(b"x").hexdigest()[:8], str(faces.selfkeeper.faces_file(Path("/tmp/x")))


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


print("asked for them:", {name: sorted(who) for name, who in asked.items()})
print("loaded after all that:", sorted(name for name in sys.modules if name.split(".")[0] in ("ssl", "_ssl", "_hashlib", "Crypto", "cryptography", "Cryptodome", "OpenSSL")))
print("everything works without them" if not bad else "DOESN'T WORK WITHOUT THEM: " + "; ".join(bad))
sys.exit(1 if bad else 0)
