"""Takes out of Python and the window library (pywebview) what Apple refuses, before the store version is built:
- calls Apple doesn't publish. pywebview has them for printing, the developer's inspector, see-through windows and two old settings
- OpenSSL, for a local web server with a certificate that Selfkeeper doesn't start. Then the app brings no encryption of its own
- a word in Python's urllib that App Review's scanner takes for an app that installs other apps. Python 3.13 has the same change for app stores
Selfkeeper uses none of it. Stops the build if one of these files has changed, so a new one is looked at first.

    python packaging/mac-store/no_private_calls.py build/store/changed    # run by build.sh, with the build's own Python

pywebview is changed where it's installed. Python stays as it is: the changed copy goes into the folder, which comes first in the build.
"""
import importlib.util
import re
import shutil
import sys
import urllib
from pathlib import Path

WORD = "itms" + "-services"
WINDOW = Path(importlib.util.find_spec("webview").origin).parent
COPY = Path(sys.argv[1]) / "urllib"
SWAPS = {
    WINDOW / "platforms" / "cocoa.py": [
        ("""        try:
            config.preferences().setValue_forKey_(False, 'backspaceKeyNavigationEnabled')
        except KeyError:
            pass  # backspaceKeyNavigationEnabled does not exist prior to macOS Mojave
""", ""),
        ("""        config.preferences().setValue_forKey_(
            webview_settings['ALLOW_FILE_URLS'], 'allowFileAccessFromFileURLs'
        )
""", ""),
        ("            config.preferences().setValue_forKey_(True, 'developerExtrasEnabled')\n", "            pass\n"),
        ("            self.webview.setValue_forKey_(True, 'drawsTransparentBackground')\n", ""),
        ("webview._printOperationWithPrintInfo_(info)", "webview.printOperationWithPrintInfo_(info)"),
        ("""            if hasattr(webview, '_inspector'):
                inspector = webview._inspector()
                if inspector and hasattr(inspector, 'show'):
                    inspector.show()
                    return True

""", ""),
    ],
    WINDOW / "http.py": [
        ("import socket\nimport ssl\nimport threading\n", "import socket\nimport threading\n"),
        ("        ssl_context = ssl.SSLContext()\n", "        import ssl\n        ssl_context = ssl.SSLContext()\n"),
    ],
    COPY / "parse.py": [("               'ws', 'wss', '" + WORD + "']\n", "               'ws', 'wss']\n")],
}
GONE = {"cocoa.py": r"setValue_forKey_\(.*|webview\._[a-z]\w*\(.*|_inspector'.*", "http.py": r"(?m)^import ssl.*", "parse.py": WORD}

shutil.rmtree(COPY, ignore_errors=True)
shutil.copytree(Path(urllib.__file__).parent, COPY, ignore=shutil.ignore_patterns("__pycache__"))
changed = {}
for file, swaps in SWAPS.items():
    text = file.read_text(encoding="utf-8")
    for old, new in swaps:
        if text.count(old) != 1:
            raise SystemExit(f"{file} has changed, look at this again: {old.strip()[:90]}")
        text = text.replace(old, new)
    left = re.findall(GONE[file.name], text)
    if left:
        raise SystemExit(f"Still in {file}: " + "; ".join(left))
    compile(text, str(file), "exec")
    changed[file] = text
for file, text in changed.items():
    file.write_text(text, encoding="utf-8")
    print(f"Changed {len(SWAPS[file])} places in {file}")
