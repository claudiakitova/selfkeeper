"""What works inside Apple's sandbox. The mac-store workflow builds this with the same parts and permissions as the real
app and runs it on GitHub's Mac. It's never part of the app. Each line of the report is one thing the app does today.

A "no" is a finding, not a failure of the run. Only the lines in MUST have to be "yes".
"""
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

MUST = {"runs in the sandbox", "reads its own packed files", "makes the page from exports", "answers a question", "the window opens and talks to Python"}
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
    import pillow_heif
    return f"opencv {cv2.__version__}, pillow {PIL.__version__}, heif {pillow_heif.__version__}"


@check("encrypted backup reader loads")
def _():
    import iphone_backup_decrypt  # noqa: F401


@check("downloads over https")
def _():
    import urllib.request
    with urllib.request.urlopen("https://github.com/robots.txt", timeout=30) as response:
        return response.status == 200


@check("offers a file on the Wi-Fi (Send to my phone)")
def _():
    from selfkeeper import send
    file = Path(tempfile.gettempdir()) / "my-life.selfkeeper.json"
    file.write_text("{}")
    offer = send.Offer(file)
    link = offer.link
    offer.stop()
    return link


@check("opens a page Python's usual way (osascript)")
def _():
    done = subprocess.run(["osascript", "-e", 'open location "https://selfkeeper.app/"'], capture_output=True, text=True, timeout=60)
    if done.returncode:
        raise RuntimeError(done.stderr.strip() or f"code {done.returncode}")


@check("opens the finished page with Apple's own call")
def _():
    from AppKit import NSWorkspace
    from Foundation import NSURL
    page = Path.home() / "Documents" / "probe.html"
    page.parent.mkdir(parents=True, exist_ok=True)
    page.write_text("<p>hello")
    return bool(NSWorkspace.sharedWorkspace().openURL_(NSURL.fileURLWithPath_(str(page))))


def window():
    import webview
    from selfkeeper import app, webui
    said = {}
    api = app.Api()
    api._window = view = webview.create_window("Selfkeeper", html=webui.PAGE, js_api=api, width=700, height=880)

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
    return f"{len(said['state']['services'])} services listed"


check("the window opens and talks to Python")(window)
report.pop("life", None)
missing = sorted(name for name in MUST if not report.get(name, {}).get("works"))
print("\nMUST WORK, AND DOESN'T: " + ", ".join(missing) if missing else "\nEverything the app can't do without works.", flush=True)
sys.exit(1 if missing else 0)
