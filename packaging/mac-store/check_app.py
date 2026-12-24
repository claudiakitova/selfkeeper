"""Would Apple refuse this app? Looks for what App Store Connect and App Review are known to refuse, before anything is uploaded.

    python packaging/mac-store/check_app.py dist/Selfkeeper.app    # on a Mac with Xcode and PyInstaller
"""
import os
import plistlib
import re
import struct
import subprocess
import sys
import types
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

APP = Path(sys.argv[1])
CONTENTS = APP / "Contents"
WORD = "itms" + "-services"  # App Review's scanner takes this word in any file for an app that installs other apps
NOT_OURS = re.compile(r"(?i)x26[45]|avcodec|avformat|libtk|libtcl|tkinter|pillow_heif")  # GPL, or the plain window's old toolkit
RIGHTS = {"com.apple.security.app-sandbox", "com.apple.security.files.user-selected.read-write", "com.apple.security.files.bookmarks.app-scope",
          "com.apple.security.files.downloads.read-write", "com.apple.security.network.client", "com.apple.security.network.server"}
# Made by the compiler itself or by the C library's own headers under another name: not something the code asks for
COMPILER = re.compile(r"^(__(memcpy|memmove|memset|strcpy|strncpy|strcat|strncat|sprintf|snprintf|vsnprintf|vsprintf|stpcpy|strlcpy|strlcat|bzero)(_chk)?|dyld_stub_binder|__objc_personality_v0"
                      r"|__(gxx|gcc)_personality_v0|_tlv_bootstrap|__stack_chk_(fail|guard)|_Unwind_\w+|__cxa_\w+|objc_\w+|_objc_empty_cache|__chkstk_darwin)$")
problems = []


def output(*command):
    return subprocess.run(command, capture_output=True, text=True, check=False).stdout


def check(name, wrong):
    wrong = [str(item) for item in wrong]
    print(("NO   " if wrong else "yes  ") + name + ("" if not wrong else ": " + "; ".join(wrong[:12]) + (f" and {len(wrong) - 12} more" if len(wrong) > 12 else "")), flush=True)
    problems.extend(wrong)


def is_program(path):
    if path.is_symlink() or not path.is_file():
        return False
    with open(path, "rb") as file:
        return file.read(4) in (b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe")


def words_in(path):
    return set(re.findall(rb"[A-Za-z_]\w+", path.read_bytes()))


def texts(code):
    for item in code.co_consts:
        if isinstance(item, types.CodeType):
            yield from texts(item)
        elif isinstance(item, str):
            yield item
        elif isinstance(item, (tuple, frozenset)):
            yield from (part for part in item if isinstance(part, str))


def with_the_word():
    for path in APP.rglob("*"):
        if path.is_symlink() or not path.is_file():
            continue
        data = path.read_bytes()
        if WORD.encode() in data:
            yield path.relative_to(APP)
        if data[:4] == b"PK\x03\x04":
            with zipfile.ZipFile(path) as archive:
                yield from (f"{path.name}/{name}" for name in archive.namelist() if WORD.encode() in archive.read(name))
    from PyInstaller.archive.readers import CArchiveReader
    packed = CArchiveReader(str(CONTENTS / "MacOS" / info["CFBundleExecutable"]))
    for name in (name for name in packed.toc if name.endswith(".pyz")):
        modules = packed.open_embedded_archive(name)
        for module in modules.toc:
            code = modules.extract(module)
            if isinstance(code, types.CodeType) and any(WORD in text for text in texts(code)):
                yield f"packed Python module {module}"


def frameworks():
    for framework in CONTENTS.rglob("*.framework"):
        if framework.is_symlink():
            continue
        current = framework / "Versions" / "Current"
        if not current.is_symlink():
            yield f"{framework.name}: Versions/Current isn't a link"
        for item in framework.iterdir():
            if item.name != "Versions" and (not item.is_symlink() or not os.readlink(item).startswith("Versions/Current/")):
                yield f"{framework.name}/{item.name} isn't a link into Versions/Current"
        about = framework / "Resources" / "Info.plist"
        if not about.is_file():
            yield f"{framework.name} has no Info.plist"
        else:
            facts = plistlib.loads(about.read_bytes())
            yield from (f"{framework.name}'s Info.plist has no {key}" for key in ("CFBundleIdentifier", "CFBundleVersion", "CFBundlePackageType", "CFBundleExecutable") if not facts.get(key))


def icon():
    name = str(info.get("CFBundleIconFile") or "")
    path = CONTENTS / "Resources" / (name if name.endswith(".icns") else name + ".icns")
    if not path.is_file():
        yield "no .icns icon"
        return
    data, at, sizes = path.read_bytes(), 8, set()
    while at < len(data):
        sizes.add(data[at:at + 4].decode("latin1"))
        at += struct.unpack(">I", data[at + 4:at + 8])[0]
    yield from (f"the icon has no {size} picture" for code, size in (("ic09", "512 x 512"), ("ic10", "1024 x 1024")) if code not in sizes)


def unpublished():
    """Functions the programs take from macOS that aren't in any of Apple's own headers."""
    sdk = Path(output("xcrun", "--sdk", "macosx", "--show-sdk-path").strip())
    headers = [path for root in (sdk / "usr" / "include", sdk / "System" / "Library" / "Frameworks") for path in root.rglob("*.h") if path.is_file()]
    with ProcessPoolExecutor() as pool:
        known = set().union(*pool.map(words_in, headers, chunksize=200))
    own = {line.split()[-1] for path in programs for line in output("nm", "-gU", str(path)).splitlines() if line.strip()}
    print(f"     {len(headers):,} of Apple's headers, {len(known):,} names")
    asked = {}
    for path in programs:
        for line in output("nm", "-um", str(path)).splitlines():
            found = re.search(r"external (\S+) \(from ([^)]+)\)", line)
            if found and found.group(1) not in own and not found.group(2).startswith("libc++"):
                asked.setdefault(found.group(1), []).append((found.group(2), path.name))
    for symbol, places in sorted(asked.items()):
        name = re.sub(r"^_", "", symbol)
        name = re.sub(r"^OBJC_(CLASS|METACLASS|EHTYPE)_\$_", "", name)
        name = re.sub(r"\$(NOCANCEL|DARWIN_EXTSN|UNIX2003|INODE64|1050)$", "", name)
        if name.encode() not in known and not COMPILER.match(name):
            yield f"{name} from {places[0][0]}, used by {', '.join(sorted({place[1] for place in places})[:3])}"


if __name__ == "__main__":
    info = plistlib.loads((CONTENTS / "Info.plist").read_bytes())
    programs = [path for path in APP.rglob("*") if is_program(path)]
    print(f"{APP.name} {info.get('CFBundleShortVersionString')} ({info.get('CFBundleVersion')}), {len(programs)} programs and libraries")
    check("says what Apple asks for", [f"Info.plist has no {key}" for key in (
        "CFBundleIdentifier", "CFBundleShortVersionString", "CFBundleVersion", "LSMinimumSystemVersion", "LSApplicationCategoryType", "NSHumanReadableCopyright",
        "CFBundleSupportedPlatforms", "DTXcode", "DTXcodeBuild", "DTSDKName", "DTSDKBuild", "DTPlatformName", "DTPlatformVersion", "NSHighResolutionCapable") if not info.get(key)])
    check("has an icon in every size", icon())
    check("doesn't have the word App Review looks for", with_the_word())
    check("frameworks are laid out the way Apple wants", frameworks())
    check("nothing with a license that doesn't fit", [path.relative_to(APP) for path in APP.rglob("*") if NOT_OURS.search(path.name)])
    newest = tuple(int(part) for part in str(info["LSMinimumSystemVersion"]).split("."))
    wrong = []
    for path in programs:
        needs = re.search(r"minos (\d+)\.(\d+)", output("otool", "-l", str(path)))
        if needs and (int(needs.group(1)), int(needs.group(2))) > newest:
            wrong.append(f"{path.name} needs macOS {needs.group(1)}.{needs.group(2)}")
        if output("lipo", "-archs", str(path)).split() != ["arm64"]:
            wrong.append(f"{path.name} isn't only for Apple chips")
    check("every part runs on the oldest macOS it says", wrong)
    rights = plistlib.loads(output("codesign", "-d", "--entitlements", "-", "--xml", str(APP)).encode() or plistlib.dumps({}))
    check("asks for the permissions it needs and no others", sorted(RIGHTS ^ {name for name in rights if name not in ("com.apple.application-identifier", "com.apple.developer.team-identifier")}))
    check("uses only what Apple publishes", unpublished())
    print("Nothing here that Apple is known to refuse." if not problems else f"{len(problems)} things to fix.")
    sys.exit(1 if problems else 0)
