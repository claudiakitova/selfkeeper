"""Why is a web view empty on GitHub's macOS 27? Compares the smallest possible app, the same in Apple's sandbox, pywebview alone, the
store app and Safari on one Mac, with what macOS writes in its log for each, and looks for a setting that makes them draw.

    python packaging/mac-store/tools/safari/draw.py dist/Selfkeeper.app pictures    # needs pillow, pyobjc-framework-Quartz, pyobjc-framework-WebKit

FOUND (runs 51682569630 and 51683652779, macOS 27.0.1): it's GitHub's Mac, not the app. Every web view is empty there, also the one in plain.m,
with or without the sandbox, and all of them write "IOSurface creation failed ... (likely sandbox violation)". WebKit draws pages in its
graphics process only on a Mac with 4 or more processor cores (defaultUseGPUProcessForDOMRenderingEnabled in WebKit's source). GitHub's
Mac has 3, so the page process draws by itself, and there it isn't given a surface to draw on. No real Mac that runs macOS 27 has fewer than 6.

TO MAKE EVERY APP DRAW THERE, before it starts (written for one app only, it does nothing):
    defaults write -g WebKit2GPUProcessForDOMRendering -bool true
"""
import collections
import faulthandler
import plistlib
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

import Quartz
from PIL import Image
from WebKit import WKPreferences

faulthandler.dump_traceback_later(420, exit=True)
HERE = Path(__file__).resolve().parent
RIGHTS = HERE.parents[1] / "entitlements.plist"
APP, PICTURES = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
PICTURES.mkdir(parents=True, exist_ok=True)
WORK = PICTURES.parent / "draw"
WORK.mkdir(exist_ok=True)
GPU, DRAWING = "UseGPUProcessForDOMRenderingEnabled", "AcceleratedDrawingEnabled"
started, results, count = time.time(), [], 0


def tell(*command, seconds=20):
    try:
        return subprocess.run([str(part) for part in command], capture_output=True, text=True, check=False, timeout=seconds)
    except subprocess.TimeoutExpired:
        print("   too slow:", *command, flush=True)
        return subprocess.CompletedProcess(command, 1, "", "too slow")


def bundle(name, sandbox=False, sdk=None):
    app = WORK / f"{name}.app"
    (app / "Contents" / "MacOS").mkdir(parents=True)
    program = app / "Contents" / "MacOS" / name
    made = tell("clang", "-fobjc-arc", "-mmacosx-version-min=14.0", "-framework", "Cocoa", "-framework", "WebKit", HERE / "plain.m", "-o", program, seconds=60)
    if made.returncode:
        sys.exit(made.stderr)
    if sdk:
        print("   ", name, "says it was built with SDK", sdk, tell("vtool", "-set-build-version", "macos", "14.0", sdk, "-replace", "-output", program, program).stderr.strip())
    (app / "Contents" / "Info.plist").write_bytes(plistlib.dumps({"CFBundleIdentifier": f"app.selfkeeper.{name.lower()}", "CFBundleExecutable": name, "CFBundleName": name,
                                                                  "CFBundlePackageType": "APPL", "CFBundleShortVersionString": "1.0", "CFBundleVersion": "1", "NSHighResolutionCapable": True}))
    tell("codesign", "--force", "--sign", "-", *(["--entitlements", RIGHTS] if sandbox else []), app)
    return app


def window_of(name):
    for window in Quartz.CGWindowListCopyWindowInfo(Quartz.kCGWindowListOptionOnScreenOnly, 0) or []:
        box = window["kCGWindowBounds"]
        if window.get("kCGWindowOwnerName") == name and window["kCGWindowLayer"] == 0 and box["Height"] > 200:
            return box


def text_in(file, box):
    """Dark pixels where the page is; the window's title, Safari's bars and the plain app's own line are left out."""
    image = Image.open(file).convert("L")
    scale = image.size[0] / Quartz.CGDisplayBounds(Quartz.CGMainDisplayID()).size.width
    left, top, right, bottom = box["X"] + 20, box["Y"] + 110, box["X"] + box["Width"] - 30, min(box["Y"] + box["Height"] - 20, 690)
    return sum(image.crop(tuple(int(edge * scale) for edge in (left, top, right, bottom))).histogram()[:130])


def try_it(name, start, owner, stop, longest=8):
    """Starts something with a web view, waits until its page has text on the screen (or not), and takes a picture."""
    global count
    count += 1
    begin, end, dark = datetime.now(), time.time() + longest, -1
    file = PICTURES / f"{count:02}-{name}.png"
    child = start()
    while time.time() < end and dark < 400:
        time.sleep(1)
        box = window_of(owner)
        if box:
            tell("screencapture", "-x", file)
            dark = text_in(file, box)
    if not file.exists():
        tell("screencapture", "-x", file)
    results.append((name, dark, begin, datetime.now()))
    print(f"{time.time() - started:6.1f}s  {'no window' if dark < 0 else 'DRAWS    ' if dark >= 400 else 'EMPTY    '} {dark:7,}  {name}", flush=True)
    stop(child)
    time.sleep(0.7)
    return dark >= 400


def opened(app, name):
    return lambda: tell("open", "-F", "-n", app), name, lambda child: tell("pkill", "-9", "-x", name)


def with_python():
    script = WORK / "alone.py"
    script.write_text("import webview\nwebview.create_window('Alone', html='<!doctype html>' + ''.join(f'<p>Line {n} of a very simple page</p>' for n in range(200)), width=700, height=600)\nwebview.start()\n")
    return subprocess.Popen([sys.executable, str(script)])


def safari():
    page = WORK / "simple.html"
    page.write_text("<!doctype html><meta charset=utf-8><title>simple</title>" + "".join(f"<p>Line {n} of a very simple page</p>" for n in range(200)))
    return tell("open", "-F", "-a", "Safari", page)


SAFARI = (safari, "Safari", lambda child: tell("pkill", "-9", "-x", "Safari"), 22)
SELFKEEPER = opened(APP, "Selfkeeper")

print("this Mac:", tell("sysctl", "-n", "kern.hv_vmm_present", "hw.model", "machdep.cpu.brand_string").stdout.split("\n"), "(1 first: a virtual Mac)")
print("processor cores:", tell("sysctl", "-n", "hw.physicalcpu").stdout.strip(), "- WebKit draws pages in its graphics process only from 4 up")
print("graphics:", sorted(set(re.findall(r'"IOClass" = "([^"]*(?:AGX|Paravirt|GPU|Accel)[^"]*)"', tell("ioreg", "-l", "-w0", seconds=40).stdout)))[:12])
features = {str(feature.key()): feature for feature in WKPreferences._features()}
print("WebKit's own choice here:", {key: bool(features[key].defaultValue()) for key in (GPU, DRAWING, "UseGPUProcessForCanvasRenderingEnabled") if key in features})
sdk = re.search(r"sdk ([\d.]+)", tell("vtool", "-show-build", APP / "Contents" / "MacOS" / "Selfkeeper").stdout)
print("Selfkeeper's program says SDK", sdk and sdk.group(1), "| this Xcode has", tell("xcrun", "--sdk", "macosx", "--show-sdk-version").stdout.strip())
log = open(WORK / "log.txt", "w")
listener = subprocess.Popen(["log", "stream", "--style", "compact", "--predicate", 'eventMessage CONTAINS "IOSurface" OR eventMessage CONTAINS "deny("'], stdout=log, stderr=subprocess.DEVNULL)
plain, boxed = bundle("Plain"), bundle("Boxed", sandbox=True)
time.sleep(1)

print("--- as they are", flush=True)
try_it("plain-app", *opened(plain, "Plain"))
try_it("plain-app-in-the-sandbox", *opened(boxed, "Boxed"))
try_it("selfkeeper", *SELFKEEPER)

print("--- one setting at a time, for every app on this Mac", flush=True)
found = []
for key, value in (("WebKit2GPUProcessForDOMRendering", "true"), (f"WebKit{GPU}", "true"), (f"WebKitDebug{DRAWING}", "false")):
    tell("defaults", "write", "-g", key, "-bool", value)
    if try_it(f"plain-app-{key}", *opened(plain, "Plain")):
        found.append((key, value))
        try_it(f"sandbox-{key}", *opened(boxed, "Boxed"))
        try_it(f"selfkeeper-{key}", *SELFKEEPER)
    tell("defaults", "delete", "-g", key)
print("--- the control again: without a setting", flush=True)
try_it("plain-app-again", *opened(plain, "Plain"))
print("--- the setting only for one app, not for all", flush=True)
for key, value in found:
    tell("defaults", "write", "io.github.claudiakitova.selfkeeper", key, "-bool", value)
    try_it(f"selfkeeper-only-{key}", *SELFKEEPER)
    tell("defaults", "delete", "io.github.claudiakitova.selfkeeper", key)
if found:
    tell("defaults", "write", "-g", found[0][0], "-bool", found[0][1])
    try_it(f"safari-{found[0][0]}", *SAFARI)
    tell("defaults", "delete", "-g", found[0][0])

time.sleep(2)
listener.terminate()
log.close()
entries = []
for line in (WORK / "log.txt").read_text(errors="replace").splitlines():
    stamp = re.match(r"(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d+)", line)
    if stamp and re.search(r"(?i)webkit|webcontent", line):
        entries.append((datetime.strptime(stamp.group(1), "%Y-%m-%d %H:%M:%S.%f"), line[24:]))
print(f"--- what macOS wrote about web pages' drawing ({len(entries)} lines)")
for name, dark, begin, end in results:
    said = collections.Counter(re.sub(r"0x[0-9a-f]+|(?<![A-Za-z])\d+(?![A-Za-z0-9.])", "#", text)[:260] for at, text in entries if begin <= at <= end)
    print(f"{name} ({'draws' if dark >= 400 else 'empty'}): {sum(said.values())} lines")
    for text, times in said.most_common(4):
        print(f"    {times} x {text}")
shutil.rmtree(WORK / "Plain.app")
print("settings that make every web view draw here:", [f"{key} -bool {value}" for key, value in found] or "none")
