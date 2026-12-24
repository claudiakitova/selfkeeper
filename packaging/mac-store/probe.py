"""What works inside Apple's sandbox. The mac-store workflow builds this with the same parts and permissions as the real
app and runs it on GitHub's Mac. It's never part of the app. Each line of the report is one thing the app does today.

Everything has to be "yes", except the lines in FINDINGS: those say what this Mac lets an app see, and GitHub's Macs let it see more.
"""
import json
import os
import sys
import tempfile
import threading
import time
from pathlib import Path

FINDINGS = {"reads exports nobody chose (should be NO)", "lists Messages on this Mac, nobody chose it", "lists iPhone backups, nobody chose them"}
report = {}


def check(name):
    def run(test):
        try:
            result = test()
            report[name] = {"works": result is not False, "said": "" if result in (None, True, False) else str(result)}
        except BaseException as error:  # SystemExit too: every line gets its answer
            report[name] = {"works": False, "said": f"{type(error).__name__}: {error}"[:300]}
        print(("yes  " if report[name]["works"] else "NO   ") + name + "  " + report[name]["said"], flush=True)
    return run


real_home = Path("/Users") / os.environ.get("USER", "runner")  # Path.home() is the app's own container in the sandbox
packed = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))


@check("runs in the sandbox")
def _():
    try:
        (real_home / "selfkeeper-probe.txt").write_text("x")
    except PermissionError:
        return f"home is {Path.home()}"
    raise RuntimeError("it could write to the real home folder, so there is no sandbox")


@check("reads its own packed files")
def _():
    return (packed / "exports").is_dir() and (packed / "selfkeeper" / "cities.tsv.gz").is_file()


@check("is the store version")
def _():
    from selfkeeper import app, macstore
    app.store_start()
    return macstore.on()


@check("dates an iPhone photo")
def _():
    from selfkeeper import selfkeeper
    day, lat, lon = selfkeeper.photo_info("IMG.HEIC", (packed / "photos" / "turned.heic").read_bytes(), None)
    if day != "2023-07-15" or abs(lat - 38.71) > 0.01 or abs(lon + 9.14) > 0.01:
        raise RuntimeError(f"{day} {lat} {lon}")
    return f"{day}, {lat:.2f}, {lon:.2f}"


@check("turns an iPhone photo the right way")
def _():
    from PIL import Image, ImageOps
    picture = ImageOps.exif_transpose(Image.open(packed / "photos" / "turned.heic")).convert("RGB")
    usual = ImageOps.exif_transpose(Image.open(packed / "photos" / "turned.jpg")).convert("RGB")
    spots = [(10, 10), (picture.width - 10, 10), (10, picture.height - 10), (picture.width - 10, picture.height - 10)]
    far = max(abs(a - b) for spot in spots for a, b in zip(picture.getpixel(spot), usual.getpixel(spot)))
    if picture.size != usual.size or far > 25:
        raise RuntimeError(f"{picture.size} and {usual.size}, colors {far} apart")
    return f"{picture.size}, colors at most {far} apart"


@check("finds faces with the packed models")
def _():
    import cv2
    import numpy
    from selfkeeper import faces
    finder, reader = faces.models()
    cv2.FaceRecognizerSF.create(str(reader), "")
    detector = cv2.FaceDetectorYN.create(str(finder), "", (320, 320), 0.8, 0.3, 5000)
    detector.detect(numpy.zeros((320, 320, 3), "uint8"))
    photos, _ = faces.scan(str(packed / "photos"))
    if photos != 2 or not faces.selfkeeper.faces_file(packed / "photos").is_file():
        raise RuntimeError(f"{photos} photos looked at")
    return f"{photos} photos looked at"


@check("sends nothing to Gemini")
def _():
    from selfkeeper import app, ask
    def refuse(*_):
        raise RuntimeError("it called Gemini")
    ask.gemini = refuse
    api = app.Api()
    api._records = []
    said = api.ask("When did I meet Leo?", "gemini", "key")
    return "called Gemini" not in str(said)


@check("makes the page from exports")
def _():
    from selfkeeper import app
    out, life = app.make_page(str(packed / "exports"), "Irene Brooks")
    report["life"] = life
    return f"saved to {out}, {out.stat().st_size:,} bytes"


@check("answers a question")
def _():
    from selfkeeper import ask
    text = ask.answer(ask.records(report["life"]), "When did I meet Leo?", None)
    return text[:120].replace("\n", " ") or False


@check("keeps its own small files")
def _():
    from selfkeeper import collect
    collect.save_state({"folder": "x"})
    return collect.load_state() == {"folder": "x"} and str(collect.state_file())


@check("temporary files")
def _():
    with tempfile.NamedTemporaryFile() as file:
        return file.name


@check("sees a file in Downloads")
def _():
    from selfkeeper import collect
    names = [path.name for path in collect.candidates(collect.downloads_folder())]
    return "takeout-20261201T000000Z-001.zip" in names and f"{collect.downloads_folder()}"


@check("reads exports nobody chose (should be NO)")
def _():
    return len(list((real_home / "selfkeeper-exports").iterdir())) > 0


@check("lists Messages on this Mac, nobody chose it")
def _():
    return len(list((real_home / "Library/Messages").iterdir()))


@check("lists iPhone backups, nobody chose them")
def _():
    return len(list((real_home / "Library/Application Support/MobileSync/Backup").iterdir()))


@check("face finder and photo readers load")
def _():
    import cv2
    import PIL
    return f"opencv {cv2.__version__}, pillow {PIL.__version__}"


@check("encrypted backup reader loads, and macOS does the decrypting")
def _():
    import iphone_backup_decrypt  # noqa: F401
    from Crypto.Cipher import AES
    opened = AES.new(bytes(range(16)), AES.MODE_KW).unseal(bytes.fromhex("1fa68b0a8112b447aef34bd8fb5a7b829d3e862371d2cfe5"))  # RFC 3394, 4.1
    return "commoncrypto" in sys.modules and opened == bytes.fromhex("00112233445566778899aabbccddeeff")


@check("offers a file on the Wi-Fi (Send to my phone)")
def _():
    from selfkeeper import send
    file = Path(tempfile.gettempdir()) / "my-life.selfkeeper.json"
    file.write_text("{}")
    offer = send.Offer(file)
    link = offer.link
    offer.stop()
    return link


@check("opens the finished page with Apple's own call")
def _():
    from selfkeeper import macstore
    page = Path.home() / "Documents" / "probe.html"
    page.parent.mkdir(parents=True, exist_ok=True)
    page.write_text("<p>hello")
    return macstore.open_page(page.as_uri())


def window():
    import webview
    from selfkeeper import app, macstore, webui
    said = {}
    api = app.Api()
    api._window = view = webview.create_window("Selfkeeper", html=webui.page(macstore.on()), js_api=api, width=700, height=880)
    gemini = "document.querySelector('[data-mode=gemini]') ? 'yes' : 'no'"

    def look():
        try:
            view.events.loaded.wait(40)
            for _ in range(40):  # the bridge to Python arrives a moment after the page
                if view.evaluate_js("!!(window.pywebview && window.pywebview.api && window.pywebview.api.collect_state)"):
                    break
                time.sleep(0.5)
            view.evaluate_js("window.pywebview.api.collect_state().then(s => { window.probe = JSON.stringify(s) }); 0")
            for _ in range(40):
                if view.evaluate_js("window.probe || ''"):
                    break
                time.sleep(0.5)
            for _ in range(40):  # the page takes the button away when its own question is answered, and that can be just after this one
                said["gemini"] = view.evaluate_js(gemini)
                if said["gemini"] == "no":
                    break
                time.sleep(0.25)
            said["state"] = json.loads(view.evaluate_js("window.probe || 'null'") or "null")
        except Exception as error:
            said["error"] = repr(error)
        finally:
            view.destroy()

    def give_up():
        if "state" not in said:
            print("NO   the window opens and talks to Python  no answer in 120 seconds", flush=True)
            os._exit(1)

    timer = threading.Timer(120, give_up)
    timer.daemon = True
    timer.start()
    webview.start(look)
    timer.cancel()
    if not said.get("state"):
        raise RuntimeError(said.get("error", "no answer from the page"))
    if not said["state"]["store"] or said["gemini"] != "no":
        raise RuntimeError(f"not the store version: {said['state']['store']}, Gemini button: {said['gemini']}")
    return f"{len(said['state']['services'])} services listed"


check("the window opens and talks to Python")(window)
report.pop("life", None)
missing = sorted(name for name in report if name not in FINDINGS and not report[name]["works"])
print("\nMUST WORK, AND DOESN'T: " + ", ".join(missing) if missing else "\nEverything the app can't do without works.", flush=True)
sys.exit(1 if missing else 0)
