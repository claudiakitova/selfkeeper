"""Takes the calls Apple doesn't publish out of the window library (pywebview), before the store version is built. App Review
refuses them, and Selfkeeper uses none: they're for printing, the developer's inspector, see-through windows and two old
settings. Stops the build if pywebview has changed, so a new one is looked at first.

    python packaging/mac-store/no_private_calls.py    # changes the copy installed in this Python: run it on the build machine only
"""
import importlib.util
import re
from pathlib import Path

FILE = Path(importlib.util.find_spec("webview").origin).parent / "platforms" / "cocoa.py"
SWAPS = [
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
]

text = FILE.read_text(encoding="utf-8")
for old, new in SWAPS:
    if text.count(old) != 1:
        raise SystemExit(f"pywebview has changed, look at this again: {old.strip()[:90]}")
    text = text.replace(old, new)
left = re.findall(r"setValue_forKey_\(.*|webview\._[a-z]\w*\(.*|_inspector'.*", text)
if left:
    raise SystemExit("Still there: " + "; ".join(left))
compile(text, str(FILE), "exec")
FILE.write_text(text, encoding="utf-8")
print(f"Took {len(SWAPS)} private calls out of {FILE}")
