"""Would Apple refuse this app? Looks for what App Store Connect and App Review are known to refuse, before anything is uploaded.

    python packaging/mac-store/check_app.py Selfkeeper.app    # on a Mac with Xcode, with PyInstaller and the Python the app was built with

First it checks itself: it makes a small app with every fault in it, and stops if it doesn't find them all.
"""
import os
import plistlib
import re
import stat
import struct
import subprocess
import sys
import tempfile
import types
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

WORD = "itms" + "-services"  # App Review's scanner takes this word in any file for an app that installs other apps
NOT_OURS = re.compile(r"(?i)x26[45]|avcodec|avformat|libtk|libtcl|tkinter|pillow_heif")  # GPL, or the plain window's old toolkit
ENCRYPTION = re.compile(r"(?i)^(lib(ssl|crypto|mbedtls|sodium)\b|_ssl\.|_hashlib\.)|(^|/)Crypto(dome)?/.*\.(so|dylib)$|(^|/)cryptography/")
RIGHTS = {"com.apple.security.app-sandbox", "com.apple.security.files.user-selected.read-write", "com.apple.security.files.bookmarks.app-scope",
          "com.apple.security.files.downloads.read-write", "com.apple.security.network.client", "com.apple.security.network.server"}
FROM_THE_PROFILE = {"com.apple.application-identifier", "com.apple.developer.team-identifier"}  # sign.sh adds these two with Apple's profile
LISTING = Path(__file__).resolve().parents[2] / "mobile" / "store" / "listing.md"

# Names that are in none of Apple's headers and are fine all the same, with the reason. Anything else that isn't in a header is an error.
# None of them is something the code asks for by name. Apple's compiler and linker write them into programs, so every app has some of them.
FINE = {
    "__memcpy_chk __memmove_chk __memset_chk __strcat_chk __strcpy_chk __strlcat_chk __strlcpy_chk __strncat_chk __strncpy_chk":
        "memcpy and its like with a check of the length. Apple's headers (usr/include/secure) turn the plain ones into these",
    "__stack_chk_fail __stack_chk_guard __chkstk_darwin": "how clang notices that a function writes past its place in memory",
    "__cxa_atexit __objc_personality_v0": "errors and endings in C++ and Objective-C, from the published C++ ABI",
    "dyld_stub_binder": "the linker's: finds a library's function at its first use",
    "__udivti3 _availability_version_check": "clang's own small runtime: dividing 128-bit numbers, and the question \"is this macOS new enough?\" (@available)",
    "__CFConstantStringClassReference": "every constant text in Objective-C, @\"like this\", points to it",
    "OBJC_EHTYPE_id objc_ehtype_vtable": "what clang writes for @try and @catch in Objective-C",
    "objc_alloc objc_retain objc_release objc_autorelease objc_autoreleasePoolPush objc_autoreleasePoolPop objc_loadWeakRetained objc_destroyWeak objc_msgSendSuper2 _objc_empty_cache":
        "what clang writes for [alloc], [retain], @autoreleasepool, weak variables, [super ...] and every class. In Clang's published description of ARC and Apple's published source of the runtime",
}
FINE = {name: why for names, why in FINE.items() for name in names.split()}


def output(*command):
    return subprocess.run(command, capture_output=True, text=True, check=False).stdout


class Program:
    """A program or library, read from the file itself: what it needs, what it asks macOS for, and what it brings."""
    def __init__(self, path):
        data = path.read_bytes()
        self.path, self.name, self.chips = path, path.name, [struct.unpack("<I", data[4:8])[0]]
        if data[:4] == b"\xca\xfe\xba\xbe":  # several programs in one file, one for each chip
            parts = [struct.unpack(">5I", data[8 + 20 * i:28 + 20 * i]) for i in range(struct.unpack(">I", data[4:8])[0])]
            self.chips = [part[0] for part in parts]
            start, size = next((part[2:4] for part in parts if part[0] == ARM), parts[0][2:4])
            data = data[start:start + size]
        self.data = data
        self.kind, count = struct.unpack("<2I", data[12:20])
        self.oldest = self.sdk = None
        self.libraries, self.folders, self.asks, self.brings, sections, symbols, at = [], [], [], set(), {}, None, 32
        for _ in range(count):
            command, size = struct.unpack("<2I", data[at:at + 8])
            command &= 0x7fffffff
            if command in (0xc, 0x18, 0x1f, 0x20, 0x23):  # a library it loads
                self.libraries.append(self.text(at + struct.unpack("<I", data[at + 8:at + 12])[0]))
            elif command == 0x1c:  # a folder it looks for them in
                self.folders.append(self.text(at + struct.unpack("<I", data[at + 8:at + 12])[0]))
            elif command == 0x32:
                self.oldest, self.sdk = ((value >> 16, value >> 8 & 255) for value in struct.unpack("<2I", data[at + 12:at + 20]))
            elif command == 0x24:
                self.oldest, self.sdk = ((value >> 16, value >> 8 & 255) for value in struct.unpack("<2I", data[at + 8:at + 16]))
            elif command == 2:
                symbols = struct.unpack("<3I", data[at + 8:at + 20])
            elif command == 0x19:
                for i in range(struct.unpack("<I", data[at + 64:at + 68])[0]):
                    head = data[at + 72 + 80 * i:at + 152 + 80 * i]
                    where = struct.unpack("<I", head[48:52])[0]
                    sections[head[:16].rstrip(b"\0").decode()] = data[where:where + struct.unpack("<Q", head[40:48])[0]] if where else b""
            at += size
        methods = set()
        for i in range(symbols[1] if symbols else 0):
            name, kind, _, about, _ = struct.unpack("<IBBHQ", data[symbols[0] + 16 * i:symbols[0] + 16 * i + 16])
            name = self.text(symbols[2] + name)
            method = re.match(r"[-+]\[\S+ (\S+)\]$", name)
            if method:
                methods.add(method.group(1))
            elif kind & 0xe0 or not kind & 1:
                continue
            elif kind & 0xe == 0:
                number = about >> 8  # which library it wants the name from. 254: whichever has it
                self.asks.append((name, self.libraries[number - 1] if 0 < number <= len(self.libraries) else None))
            else:
                self.brings.add(name)
        self.methods = {name.decode("latin1") for name in sections.get("__objc_methname", b"").split(b"\0") if name.startswith(b"_")} - methods
        code = sections.get("__text", b"")
        self.matrix = sum(1 for found in re.finditer(rb"(?s)[\x00-\xff][\x10-\x13]\x20\x00", code) if found.start() % 4 == 0)

    def text(self, at):
        return self.data[at:self.data.index(b"\0", at)].decode("latin1")


ARM = 0x100000c


class App:
    def __init__(self, path):
        self.path, self.contents = path, path / "Contents"
        self.info = plistlib.loads((self.contents / "Info.plist").read_bytes())
        self.main = self.contents / "MacOS" / str(self.info.get("CFBundleExecutable"))
        self.files = sorted(path.rglob("*"))
        self.programs = []
        for file in self.files:
            if file.is_file() and not file.is_symlink() and os.access(file, os.R_OK):
                with open(file, "rb") as opened:
                    if opened.read(4) in (b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe"):
                        self.programs.append(Program(file))
        self.python = None  # the packed Python modules
        try:
            from PyInstaller.archive.readers import CArchiveReader
            packed = CArchiveReader(str(self.main))
            self.python = {name: archive.extract(name) for archive in (packed.open_embedded_archive(name) for name in packed.toc if name.endswith(".pyz")) for name in archive.toc}
        except Exception as error:
            self.no_python = f"{type(error).__name__}: {error}"

    def short(self, path):
        return str(path.relative_to(self.path))

    # ---------- what the checks look at: each gives back what's wrong ----------

    def says_what_apple_asks_for(self):
        info = self.info
        yield from (f"Info.plist has no {key}" for key in (
            "CFBundleIdentifier", "CFBundleName", "CFBundleExecutable", "CFBundleIconFile", "CFBundlePackageType", "CFBundleShortVersionString", "CFBundleVersion", "LSMinimumSystemVersion",
            "LSApplicationCategoryType", "NSHumanReadableCopyright", "CFBundleSupportedPlatforms", "DTXcode", "DTXcodeBuild", "DTSDKName", "DTSDKBuild",
            "DTPlatformName", "DTPlatformVersion", "NSHighResolutionCapable", "ITSAppUsesNonExemptEncryption") if key not in info or info[key] in ("", [], None))
        for key in ("CFBundleShortVersionString", "CFBundleVersion"):
            if not re.fullmatch(r"\d+(\.\d+){0,2}", str(info.get(key, ""))):
                yield f"{key} is {info.get(key)}, and has to be one to three numbers with dots"
        if not re.fullmatch(r"[A-Za-z0-9.-]+", str(info.get("CFBundleIdentifier", ""))):
            yield f"CFBundleIdentifier is {info.get('CFBundleIdentifier')}"
        if info.get("CFBundlePackageType") != "APPL":
            yield "CFBundlePackageType isn't APPL"
        if tuple(int(part) for part in re.findall(r"\d+", str(info.get("LSMinimumSystemVersion", "0")))) < (13,):
            yield f"LSMinimumSystemVersion is {info.get('LSMinimumSystemVersion')}, and an app only for Apple chips needs at least 13.0"
        wanted = re.search(r"Primary: ([^.\n]+)", LISTING.read_text(encoding="utf-8")).group(1)  # the iPhone app's. The Mac app shares it
        if info.get("LSApplicationCategoryType") != "public.app-category." + re.sub(r"\W+", "-", wanted.lower()):
            yield f"LSApplicationCategoryType is {info.get('LSApplicationCategoryType')}, and the store page says {wanted}"
        # Made with a finished Xcode, not a beta: a beta's build number ends in a small letter
        if info.get("CFBundleSupportedPlatforms") != ["MacOSX"] or info.get("DTPlatformName") != "macosx" or not re.fullmatch(r"\d{4}", str(info.get("DTXcode"))):
            yield "Info.plist doesn't say it's made with Xcode for a Mac"
        yield from (f"{key} is {info.get(key)}, a beta" for key in ("DTXcodeBuild", "DTSDKBuild") if re.search(r"[a-z]$", str(info.get(key))))
        # PyInstaller puts the SDK of Python's own library (12.1) into the main program, so that macOS treats both the same way. So it's older than
        # DTSDKName, the one it's really made with. TestFlight wants Xcode 13 or later, and that one had 12.0.
        sdk = next((program.sdk for program in self.programs if program.path == self.main), None)
        stated = tuple(int(part) for part in re.findall(r"\d+", str(info.get("DTSDKName"))))
        if not sdk or not (12, 0) <= sdk <= stated:
            yield f"DTSDKName is {info.get('DTSDKName')}, and the main program says {sdk}"

    def has_an_icon_in_every_size(self):
        name = str(self.info.get("CFBundleIconFile") or "")
        path = self.contents / "Resources" / (name if name.endswith(".icns") else name + ".icns")
        if not path.is_file():
            yield "no .icns icon"
            return
        data, at, sizes = path.read_bytes(), 8, set()
        while at < len(data):
            sizes.add(data[at:at + 4].decode("latin1"))
            at += struct.unpack(">I", data[at + 4:at + 8])[0]
        yield from (f"the icon has no {size} picture" for code, size in (("ic09", "512 x 512"), ("ic10", "1024 x 1024")) if code not in sizes)

    def doesnt_have_the_word_app_review_looks_for(self):
        for path in self.files:
            if path.is_symlink() or not path.is_file() or not os.access(path, os.R_OK):
                continue
            data = path.read_bytes()
            if WORD.encode() in data:
                yield self.short(path)
            if data[:4] == b"PK\x03\x04":
                with zipfile.ZipFile(path) as archive:
                    yield from (f"{path.name}/{name}" for name in archive.namelist() if WORD.encode() in archive.read(name))
        if self.python is None:
            yield f"the packed Python couldn't be opened: {self.no_python}"
        for name, code in (self.python or {}).items():
            if isinstance(code, types.CodeType) and any(WORD in text for text in texts(code)):
                yield f"packed Python module {name}"

    def frameworks_are_laid_out_the_way_apple_wants(self):
        for framework in (path for path in self.files if path.suffix == ".framework" and not path.is_symlink()):
            if not (framework / "Versions" / "Current").is_symlink():
                yield f"{framework.name}: Versions/Current isn't a link"
            for item in framework.iterdir():
                if item.name != "Versions" and (not item.is_symlink() or not os.readlink(item).startswith("Versions/Current/")):
                    yield f"{framework.name}/{item.name} isn't a link into Versions/Current"
            about = framework / "Resources" / "Info.plist"
            facts = plistlib.loads(about.read_bytes()) if about.is_file() else {}
            yield from (f"{framework.name}'s Info.plist has no {key}" for key in ("CFBundleIdentifier", "CFBundleVersion", "CFBundlePackageType", "CFBundleExecutable") if not facts.get(key))

    def has_no_files_apple_refuses(self):
        for path in self.files:
            name = self.short(path)
            if path.is_symlink():
                target = os.readlink(path)
                if os.path.isabs(target) or not path.exists() or not path.resolve().is_relative_to(self.path.resolve()):
                    yield f"{name} links to {target}, which isn't in the app"
                continue
            needed = 0o555 if path.is_dir() else 0o444
            if stat.S_IMODE(path.stat().st_mode) & needed != needed:
                yield f"{name} can't be read by everyone"
            if path.name in (".DS_Store", "__MACOSX") or path.name.startswith("._"):
                yield f"{name} is a leftover"
        marks = subprocess.run(["xattr", *(str(path) for path in self.files if path.is_file() and not path.is_symlink())], capture_output=True, text=True, check=True).stdout
        yield from (f"{line.split(': ')[0]} is marked as downloaded" for line in marks.splitlines() if line.endswith("com.apple.quarantine"))

    def has_nothing_with_a_license_that_doesnt_fit(self):
        yield from (self.short(path) for path in self.files if NOT_OURS.search(path.name))

    def brings_no_encryption_of_its_own(self):
        """Info.plist says so (ITSAppUsesNonExemptEncryption). Only macOS's own is used: packaging/mac-store/system_crypto."""
        if self.info.get("ITSAppUsesNonExemptEncryption") is not False:
            yield f"ITSAppUsesNonExemptEncryption is {self.info.get('ITSAppUsesNonExemptEncryption')}"
        yield from (self.short(path) for path in self.files if ENCRYPTION.search(path.name) or ENCRYPTION.search(self.short(path)))
        for program in self.programs:
            found = re.search(rb"(OpenSSL|LibreSSL|BoringSSL|mbed ?TLS|wolfSSL) \d[\w.]*", program.data)
            if found:
                yield f"{program.name} holds {found.group().decode()}"
        yield from (f"packed Python module {name}" for name in self.python or {} if re.match(r"(_?ssl|_hashlib|cryptography|Cryptodome|Crypto\.(Util|Hash|Protocol)|fastpbkdf2\.)(\.|$)", name))
        if self.python is not None and "commoncrypto" not in self.python:
            yield "macOS's own encryption (commoncrypto) isn't packed"

    def runs_on_the_oldest_macos_it_says(self):
        oldest = tuple(int(part) for part in str(self.info.get("LSMinimumSystemVersion", "0.0")).split("."))
        for program in self.programs:
            if program.oldest is None or program.oldest > oldest:
                yield f"{program.name} needs macOS {program.oldest}"
            if program.chips != [ARM]:
                yield f"{program.name} isn't only for Apple chips"
            if program.matrix:
                yield f"{program.name} has {program.matrix} instructions of Apple's matrix unit, which only Apple's own libraries may use"

    def uses_only_its_own_libraries_and_macos(self):
        for program in self.programs:
            for library in program.libraries + program.folders:
                if not library.startswith(("/usr/lib/", "/System/Library/Frameworks/", "@rpath", "@loader_path", "@executable_path")):
                    yield f"{program.name} loads {library}"

    def asks_for_the_permissions_it_needs_and_no_others(self):
        for program in (program for program in self.programs if program.kind == 2):  # what macOS can start on its own
            rights = plistlib.loads(output("codesign", "-d", "--entitlements", "-", "--xml", str(program.path)).encode() or plistlib.dumps({}))
            signed = FROM_THE_PROFILE if (self.contents / "embedded.provisionprofile").exists() else set()
            yield from (f"{program.name}: {name}" for name in sorted((RIGHTS | signed) ^ {name for name, given in rights.items() if given}))
            if program.path != self.main:
                yield f"{self.short(program.path)} is a second program"

    def is_signed_all_through(self):
        done = subprocess.run(["codesign", "--verify", "--deep", "--strict", str(self.path)], capture_output=True, text=True, check=False)
        if done.returncode:
            yield done.stderr.strip()

    def uses_only_what_apple_publishes(self):
        """What the programs ask macOS for that isn't in any of Apple's own headers."""
        brings, used = set().union(*(program.brings for program in self.programs)), {}
        wrong = {}
        for program in self.programs:
            for symbol, library in program.asks:
                if library is None or library.startswith("@"):
                    if symbol in brings:
                        continue
                elif re.match(r"/usr/lib/libc\+\+(abi)?\.", library):
                    continue  # the C++ standard library: the compiler makes these names from ones in its headers
                name = re.sub(r"\$(NOCANCEL|DARWIN_EXTSN|UNIX2003|INODE64|1050)$", "", symbol.removeprefix("_"))  # how the headers spell another version of a function
                name = re.sub(r"^OBJC_(CLASS|METACLASS|EHTYPE)_\$_", "", name)
                if name.encode() in published():
                    continue
                if name in FINE:
                    used.setdefault(name, set()).add(program.name)
                else:
                    wrong.setdefault((name, os.path.basename(library or "anywhere")), set()).add(program.name)
            for method in program.methods:
                wrong.setdefault((method, "an object of macOS"), set()).add(program.name)
        self.fine = used
        yield from (f"{name} from {library}, used by {', '.join(sorted(programs)[:3])}" for (name, library), programs in sorted(wrong.items()))


def texts(code):
    for item in code.co_consts:
        if isinstance(item, types.CodeType):
            yield from texts(item)
        elif isinstance(item, str):
            yield item
        elif isinstance(item, (tuple, frozenset)):
            yield from (part for part in item if isinstance(part, str))


def words_in(path):
    """The names in one of Apple's headers, without the ones that are only in a comment."""
    return set(re.findall(rb"[A-Za-z_]\w+", re.sub(rb"(?s)/\*.*?\*/|//[^\n]*", b" ", path.read_bytes())))


def published(known=set()):  # noqa: B006, read once and kept
    if not known:
        sdk = Path(os.environ.get("SDKROOT") or output("xcrun", "--sdk", "macosx", "--show-sdk-path").strip())
        headers = [path for root in (sdk / "usr" / "include", sdk / "System" / "Library" / "Frameworks") for path in root.rglob("*.h") if path.is_file()]
        with ProcessPoolExecutor() as pool:
            known.update(*pool.map(words_in, headers, chunksize=200))
        print(f"     {len(headers):,} of Apple's headers, {len(known):,} names")
    return known


CHECKS = [App.says_what_apple_asks_for, App.has_an_icon_in_every_size, App.doesnt_have_the_word_app_review_looks_for, App.frameworks_are_laid_out_the_way_apple_wants,
          App.has_no_files_apple_refuses, App.has_nothing_with_a_license_that_doesnt_fit, App.brings_no_encryption_of_its_own, App.runs_on_the_oldest_macos_it_says,
          App.uses_only_its_own_libraries_and_macos, App.asks_for_the_permissions_it_needs_and_no_others, App.is_signed_all_through, App.uses_only_what_apple_publishes]


def catches_every_fault():
    """A small app with everything wrong. Gives back the faults that weren't found."""
    faults = {  # the check, and what it has to say
        App.says_what_apple_asks_for: ["no CFBundleVersion", "no DTXcode", "DTSDKBuild is 25F5042g", "needs at least 13.0", "the store page says", "the main program says"],
        App.has_an_icon_in_every_size: ["no .icns icon"],
        App.doesnt_have_the_word_app_review_looks_for: ["Resources/list.txt", "archive.zip/inside.txt"],
        App.frameworks_are_laid_out_the_way_apple_wants: ["Versions/Current isn't a link", "Bad.framework/Bad isn't a link", "no CFBundleIdentifier"],
        App.has_no_files_apple_refuses: ["secret.txt can't be read", ".DS_Store is a leftover", "away links to /usr/lib", "lost links to nowhere", "list.txt is marked as downloaded"],
        App.has_nothing_with_a_license_that_doesnt_fit: ["libx264.dylib"],
        App.brings_no_encryption_of_its_own: ["ITSAppUsesNonExemptEncryption is None", "libcrypto.3.dylib", "Bad holds OpenSSL 3.0"],
        App.runs_on_the_oldest_macos_it_says: ["needs macOS (15, 0)", "Bad has 1 instructions"],
        App.uses_only_its_own_libraries_and_macos: ["/opt/homebrew/lib/libthing.dylib"],
        App.asks_for_the_permissions_it_needs_and_no_others: ["Bad: com.apple.security.app-sandbox"],
        App.is_signed_all_through: ["Bad.app"],
        App.uses_only_what_apple_publishes: ["responsibility_spawnattrs_setdisclaim from libSystem.B.dylib", "CGSMainConnectionID from anywhere", "cblas_dgemm$NEWLAPACK$ILP64", "_setPrivateThing: from an object"]}
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        app = folder / "Bad.app"
        contents, framework = app / "Contents", app / "Contents" / "Frameworks" / "Bad.framework"
        for made in (contents / "MacOS", contents / "Resources", framework / "Versions" / "Current"):
            made.mkdir(parents=True)
        (contents / "Info.plist").write_bytes(plistlib.dumps({"CFBundleExecutable": "Bad", "CFBundleIdentifier": "app.bad", "LSMinimumSystemVersion": "12.0", "DTSDKBuild": "25F5042g", "DTSDKName": "macosx1.0"}))
        (contents / "Resources" / "list.txt").write_text(WORD + "://?action=")
        with zipfile.ZipFile(contents / "Resources" / "archive.zip", "w") as archive:
            archive.writestr("inside.txt", WORD)
        (framework / "Bad").write_text("")
        (contents / "Resources" / ".DS_Store").write_text("")
        (contents / "Frameworks" / "libx264.dylib").write_text("")
        (contents / "Frameworks" / "libcrypto.3.dylib").write_text("")
        (contents / "Resources" / "away").symlink_to("/usr/lib")
        (contents / "Resources" / "lost").symlink_to("nowhere")
        (contents / "Resources" / "secret.txt").write_text("")
        (contents / "Resources" / "secret.txt").chmod(0o600)
        for name, library, symbols in (("system", "/usr/lib/libSystem.B.dylib", "_responsibility_spawnattrs_setdisclaim, '_cblas_dgemm$NEWLAPACK$ILP64', dyld_stub_binder"), ("thing", "/opt/homebrew/lib/libthing.dylib", "_thing")):
            (folder / f"lib{name}.tbd").write_text(f"--- !tapi-tbd\ntbd-version: 4\ntargets: [ arm64-macos ]\ninstall-name: '{library}'\nexports:\n  - targets: [ arm64-macos ]\n    symbols: [ {symbols} ]\n...\n")
        (folder / "bad.c").write_text("""
            int responsibility_spawnattrs_setdisclaim(void); int CGSMainConnectionID(void); int thing(void); int dgemm(void) __asm("_cblas_dgemm$NEWLAPACK$ILP64");
            __attribute__((used, section("__TEXT,__objc_methname,cstring_literals"))) static const char method[] = "_setPrivateThing:";
            __attribute__((used)) static const char library[] = "OpenSSL 3.0.15 3 Sep 2024";
            int main(void) { __asm__(".long 0x00201000"); return responsibility_spawnattrs_setdisclaim() + CGSMainConnectionID() + thing() + dgemm(); }""")
        subprocess.run(["clang", "-target", "arm64-apple-macos15.0", "-nostdlib", "-ffreestanding", *os.environ.get("CHECK_LINKER", "").split(), "-Wl,-U,_CGSMainConnectionID", f"-L{folder}", "-lsystem", "-lthing",
                        str(folder / "bad.c"), "-o", str(contents / "MacOS" / "Bad")], check=True)
        subprocess.run(["xattr", "-w", "com.apple.quarantine", "0081;0;x;", str(contents / "Resources" / "list.txt")], check=True)
        bad = App(app)
        for check in CHECKS:
            said = "\n".join(check(bad))
            yield from (f"{check.__name__}: {fault}" for fault in faults[check] if fault not in said)


if __name__ == "__main__":
    missed = list(catches_every_fault())
    if missed:
        sys.exit("This check doesn't find everything it should:\n  " + "\n  ".join(missed))
    print(f"yes  this check finds every fault in a made-up app: {len(CHECKS)} kinds")
    app, problems = App(Path(sys.argv[1])), 0
    print(f"{app.path.name} {app.info.get('CFBundleShortVersionString')} ({app.info.get('CFBundleVersion')}), {len(app.programs)} programs and libraries, "
          + ", ".join(f"{key} {app.info.get(key)}" for key in ("DTXcode", "DTXcodeBuild", "DTSDKName", "DTSDKBuild", "DTPlatformVersion")))
    print("Libraries: " + ", ".join(sorted(program.name for program in app.programs if program.name.endswith(".dylib"))))
    for check in CHECKS:
        wrong = list(check(app))
        problems += len(wrong)
        print(("NO   " if wrong else "yes  ") + check.__name__.replace("_", " ").replace("doesnt", "doesn't").replace("apple", "Apple").replace("macos", "macOS").replace("app review", "App Review") + "".join(f"\n       {item}" for item in wrong), flush=True)
    print("In none of Apple's headers, and fine:")
    for why in dict.fromkeys(FINE[name] for name in app.fine):
        print(f"       {', '.join(sorted(name for name in app.fine if FINE[name] == why))}: {why}")
    unused = sorted(set(FINE) - set(app.fine))
    if unused:
        print("       Nothing asks for these anymore, so they can go from the list: " + ", ".join(unused))
    print("Nothing here that Apple is known to refuse." if not problems else f"{problems} things to fix.")
    sys.exit(1 if problems else 0)
