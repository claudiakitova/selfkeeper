"""Does a folder the person chose stay open after a restart? The mac-store workflow hands this small sandboxed app a folder
with "open -a", which gives it permission the way choosing one in a window does, then starts it again with nothing.
It's never part of the app. What it saw goes to seen.json in its own Documents.
"""
import json
import os
import sys
import threading
from pathlib import Path

import objc
from AppKit import NSApplication
from Foundation import NSObject
from PyObjCTools import AppHelper

from selfkeeper import collect, macstore

SEEN = Path.home() / "Documents" / "seen.json"
TOLD = {}


def look(folder):
    try:
        names = sorted(path.name for path in Path(folder).iterdir())
        said = {"files": len(names)}
        if "chat.db" in names:
            said["bytes"] = len((Path(folder) / "chat.db").read_bytes())
        (Path(folder) / ".selfkeeper-test").write_text("x")
        (Path(folder) / ".selfkeeper-test").unlink()
        return dict(said, writes=True)
    except OSError as error:
        return dict(locals().get("said") or {}, error=str(error))


def finish():
    SEEN.parent.mkdir(parents=True, exist_ok=True)
    SEEN.write_text(json.dumps(TOLD))
    os._exit(0)


class Opener(NSObject):
    def application_openFiles_(self, app, files):
        for folder in files:
            before = look(folder)
            try:
                macstore.remember(folder)
                before["remembered"] = True
            except Exception as error:
                before["remembered"] = repr(error)
            TOLD[str(folder)] = before
        AppHelper.callLater(0.5, finish)


kept = collect.load_state().get("permissions", {})
if kept:  # the second start: nothing was handed over
    without = {folder: look(folder) for folder in kept}
    opened = macstore.restore()
    TOLD.update(sandbox=macstore.on(), without={k: v for k, v in without.items()}, opened=opened, after={folder: look(folder) for folder in opened})
    finish()
timer = threading.Timer(20, finish)
timer.daemon = True
timer.start()
app = NSApplication.sharedApplication()
opener = Opener.alloc().init()
app.setDelegate_(opener)
app.run()
