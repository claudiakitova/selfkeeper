"""Getting the Mac app's certificates from Apple (packaging/mac-store/apple.py), tried on a made-up App Store Connect: what it makes,
what it uses again, what a person reads when something is wrong, and that no part of a key is ever shown.

    python -m unittest discover -s tests

On GitHub's Mac the whole way to TestFlight is rehearsed with it, all but Apple's own upload tool:

    python3 tests/test_mac_store_apple.py rehearse Selfkeeper.app
"""
import base64
import contextlib
import io
import json
import os
import plistlib
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "packaging" / "mac-store"))
import apple  # noqa: E402

BUNDLE, TEAM, APP = "app.selfkeeper.madeup", "MADEUP1234", "1234567890"
KEY_ID, ISSUER = "ABCDE12345", "11111111-2222-3333-4444-555555555555"
SECRETS = ("ASC_KEY", "ASC_KEY_ID", "ASC_ISSUER_ID", "MAC_SIGNING_KEY")
NAMES = {"MAC_APP_DISTRIBUTION": "3rd Party Mac Developer Application", "DISTRIBUTION": "Apple Distribution",
         "MAC_INSTALLER_DISTRIBUTION": "3rd Party Mac Developer Installer"}
# What Apple's description of its API (4.6.1) allows in each address, as far as it's used here. Apple refuses any other name.
ALLOWED = {
    "/v1/apps": {"filter[bundleId]", "fields[apps]", "limit"},
    f"/v1/apps/{APP}/appStoreVersions": {"filter[platform]", "fields[appStoreVersions]", "limit"},
    f"/v1/apps/{APP}/buildUploads": {"filter[cfBundleVersion]", "filter[cfBundleShortVersionString]", "filter[platform]", "fields[buildUploads]", "limit"},
    "/v1/certificates": {"filter[certificateType]", "fields[certificates]", "limit"},
    "/v1/bundleIds": {"filter[identifier]", "fields[bundleIds]", "limit"},
    "/v1/profiles": {"filter[profileType]", "filter[profileState]", "fields[profiles]", "include", "limit", "limit[certificates]"},
    "/v1/builds": {"filter[app]", "filter[version]", "filter[preReleaseVersion.version]", "filter[preReleaseVersion.platform]", "fields[builds]", "limit"}}


def run(*arguments, data=None):
    done = subprocess.run(["openssl", *map(str, arguments)], input=data, capture_output=True, check=False)
    if done.returncode:
        raise RuntimeError(f"openssl {arguments[0]}: {done.stderr.decode(errors='replace')[-600:]}")
    return done.stdout


def new_key(path, *kind):
    run("genpkey", *(kind or ("-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:2048")), "-out", path)
    return path


def stamp(moment):
    return f"{moment:%Y-%m-%dT%H:%M:%S}.000+00:00"


class MadeUpApple(ThreadingHTTPServer):
    """An App Store Connect with one app in it. It gives out certificates like Apple's, signed by a root of its own."""
    daemon_threads = True

    def __init__(self, folder):
        super().__init__(("127.0.0.1", 0), Answers)
        self.folder, self.place = Path(folder), f"http://127.0.0.1:{self.server_address[1]}"
        (self.folder / "index.txt").write_text("", encoding="ascii")
        (self.folder / "ca.cnf").write_text(f"""
[ca]
default_ca = made_up
[made_up]
database = {self.folder.as_posix()}/index.txt
new_certs_dir = {self.folder.as_posix()}
serial = {self.folder.as_posix()}/serial
default_md = sha256
policy = any
unique_subject = no
[any]
commonName = supplied
organizationalUnitName = optional
organizationName = optional
[req]
distinguished_name = any_name
[any_name]
[root]
basicConstraints = critical,CA:true
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
[between]
basicConstraints = critical,CA:true
keyUsage = critical,keyCertSign,cRLSign
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid
[app]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid
authorityInfoAccess = caIssuers;URI:{self.place}/between.cer
1.2.840.113635.100.6.1.7 = critical,DER:05:00
[installer]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,1.2.840.113635.100.4.9
subjectKeyIdentifier = hash
authorityKeyIdentifier = keyid
authorityInfoAccess = caIssuers;URI:{self.place}/between.cer
1.2.840.113635.100.6.1.8 = critical,DER:05:00
""", encoding="ascii")
        mark = secrets.token_hex(3)  # a name of its own every time, so nothing old is taken for it
        self.root, self.between = self.folder / "root.pem", self.folder / "between.pem"
        run("req", "-x509", "-new", "-sha256", "-days", 3650, "-key", new_key(self.folder / "root.key"), "-subj", f"/O=Made up/CN=Made-up Root {mark}",
            "-config", self.folder / "ca.cnf", "-extensions", "root", "-out", self.root)
        request = run("req", "-new", "-key", new_key(self.folder / "between.key"), "-subj", "/CN=x", "-config", self.folder / "ca.cnf").decode()
        self.between.write_bytes(self.sign(request, f"/O=Made up/CN=Made-up Developer Relations {mark}", "between", self.root, self.folder / "root.key"))
        run("genpkey", "-algorithm", "EC", "-pkeyopt", "ec_paramgen_curve:P-256", "-pkeyopt", "ec_param_enc:named_curve", "-out", self.folder / "AuthKey.p8")
        run("pkey", "-in", self.folder / "AuthKey.p8", "-pubout", "-out", self.folder / "AuthKey.pub")
        self.start_over()
        threading.Thread(target=self.serve_forever, daemon=True).start()

    def start_over(self):
        self.platforms, self.certificates, self.profiles, self.builds, self.uploads = {"IOS": ["1.4"], "MAC_OS": ["0.2.2"]}, [], [], [], []
        self.bundles = [{"type": "bundleIds", "id": "LONGER", "attributes": {"identifier": BUNDLE + ".widget", "platform": "IOS"}},
                        {"type": "bundleIds", "id": "EXACT", "attributes": {"identifier": BUNDLE, "platform": "UNIVERSAL"}}]
        self.refuse, self.busy, self.asked, self.orders = {}, 0, [], []  # refuse: the start of an address, and Apple's answer to it

    def sign(self, request, subject, extensions, issuer, key, start=None, end=None):
        start, end = start or datetime.now(timezone.utc) - timedelta(hours=1), end or datetime.now(timezone.utc) + timedelta(days=365)
        file, out = self.folder / "request.pem", self.folder / "out.pem"
        file.write_text(request, encoding="ascii")
        (self.folder / "serial").write_text("5" + secrets.token_hex(8)[1:] + "\n", encoding="ascii")
        run("ca", "-batch", "-notext", "-config", self.folder / "ca.cnf", "-extensions", extensions, "-in", file, "-subj", subject, "-cert", issuer, "-keyfile", key,
            "-startdate", f"{start:%Y%m%d%H%M%SZ}", "-enddate", f"{end:%Y%m%d%H%M%SZ}", "-out", out)
        return out.read_bytes()

    def certificate(self, kind, request, end=None):
        """What Apple's website or its API makes from a request."""
        end = end or datetime.now(timezone.utc) + timedelta(days=365)
        pem = self.sign(request, f"/O=Made-up Person/OU={TEAM}/CN={NAMES[kind]}: Made-up Person ({TEAM})", "installer" if "INSTALLER" in kind else "app",
                        self.between, self.folder / "between.key", start=end - timedelta(days=365), end=end)
        item = {"type": "certificates", "id": "C" + secrets.token_hex(4).upper(), "attributes": {
            "certificateType": kind, "displayName": "Made-up Person", "expirationDate": stamp(end),
            "certificateContent": base64.b64encode(run("x509", "-outform", "DER", data=pem)).decode()}}
        self.certificates.append(item)
        return item

    def profile(self, bundle, certificates, name="Made up", days=365):
        end = datetime.now(timezone.utc) + timedelta(days=days)
        identifier = next(item["attributes"]["identifier"] for item in self.bundles if item["id"] == bundle)
        text = plistlib.dumps({
            "AppIDName": "Selfkeeper", "ApplicationIdentifierPrefix": [TEAM], "Platform": ["OSX"], "TeamIdentifier": [TEAM], "TeamName": "Made-up Person", "Name": name,
            "CreationDate": datetime.now(), "ExpirationDate": end.replace(tzinfo=None), "TimeToLive": days, "UUID": str(uuid.uuid4()), "Version": 1,
            "DeveloperCertificates": [base64.b64decode(item["attributes"]["certificateContent"]) for item in self.certificates if item["id"] in certificates],
            "Entitlements": {"com.apple.application-identifier": f"{TEAM}.{identifier}", "com.apple.developer.team-identifier": TEAM, "keychain-access-groups": [f"{TEAM}.*"]}})
        content = run("smime", "-sign", "-nodetach", "-binary", "-outform", "DER", "-signer", self.between, "-inkey", self.folder / "between.key", data=text)
        item = {"type": "profiles", "id": "P" + secrets.token_hex(4).upper(),
                "attributes": {"name": name, "profileType": "MAC_APP_STORE", "profileState": "ACTIVE", "expirationDate": stamp(end), "profileContent": base64.b64encode(content).decode()},
                "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bundle}}, "certificates": {"data": [{"type": "certificates", "id": one} for one in certificates]}}}
        self.profiles.append(item)
        return item

    def let_in(self, header):
        """Checks a token the way Apple does: the right key, for this service, and good for less than twenty minutes."""
        try:
            text, _, signature = header.removeprefix("Bearer ").rpartition(".")
            head, body = (json.loads(base64.urlsafe_b64decode(part + "==")) for part in text.split("."))
            signature, now = base64.urlsafe_b64decode(signature + "=="), time.time()
            assert head == {"alg": "ES256", "kid": KEY_ID, "typ": "JWT"} and body["iss"] == ISSUER and body["aud"] == "appstoreconnect-v1"
            assert body["iat"] <= now < body["exp"] <= body["iat"] + 1200 and len(signature) == 64
            numbers = [b"\0" * (part[0] > 127) + part for part in (signature[:32].lstrip(b"\0"), signature[32:].lstrip(b"\0"))]
            wrapped = b"".join(b"\x02" + bytes([len(number)]) + number for number in numbers)
            with tempfile.TemporaryDirectory() as folder:
                file = Path(folder) / "signature"
                file.write_bytes(b"\x30" + bytes([len(wrapped)]) + wrapped)
                run("dgst", "-sha256", "-verify", self.folder / "AuthKey.pub", "-signature", file, data=text.encode())
            return True
        except (AssertionError, ValueError, KeyError, IndexError, RuntimeError):
            return False


class Answers(BaseHTTPRequestHandler):
    def log_message(self, *arguments):
        pass

    def reply(self, status, answer):
        body = answer if isinstance(answer, bytes) else json.dumps(answer).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def no(self, status, code, detail):
        self.reply(status, {"errors": [{"id": "1", "status": str(status), "code": code, "title": "No", "detail": detail}]})

    def do_GET(self):  # noqa: N802 (the name http.server calls)
        world, address = self.server, urllib.parse.urlsplit(self.path)
        path, query = address.path, dict(urllib.parse.parse_qsl(address.query))
        if path == "/between.cer":
            return self.reply(200, run("x509", "-in", world.between, "-outform", "DER"))
        page = int(query.pop("page", 0))
        world.asked.append(("GET", path, query, None))
        if self.stopped(path):
            return None
        if path not in ALLOWED or set(query) - ALLOWED[path]:
            return self.no(400, "PARAMETER_ERROR.ILLEGAL", f"{path} doesn't take {sorted(set(query) - ALLOWED.get(path, set()))}")
        kind = path.rsplit("/", 1)[1]
        if kind == "apps":
            found = [{"type": "apps", "id": number, "attributes": {"bundleId": name, "name": "Selfkeeper"}} for number, name in (("99", BUNDLE + ".old"), (APP, BUNDLE))
                     if name.startswith(query["filter[bundleId]"])]
        elif kind == "appStoreVersions":
            found = [{"type": kind, "id": name, "attributes": {"platform": query["filter[platform]"], "versionString": name}} for name in world.platforms.get(query["filter[platform]"], [])]
        elif kind == "certificates":
            found = [item for item in world.certificates if item["attributes"]["certificateType"] in query["filter[certificateType]"].split(",")]
        elif kind == "bundleIds":
            found = [item for item in world.bundles if item["attributes"]["identifier"].startswith(query["filter[identifier]"])]
        elif kind == "profiles":
            found = [item for item in world.profiles if item["attributes"]["profileState"] == query["filter[profileState]"]]
        else:
            found = world.uploads if kind == "buildUploads" else world.builds
            found = [item["now"].pop(0) if len(item["now"]) > 1 else item["now"][0] for item in found if item["build"] == query.get("filter[version]", query.get("filter[cfBundleVersion]"))]
            found = [item for item in found if item]
        links = {"next": f"{world.place}{path}?{urllib.parse.urlencode({**query, 'page': page + 1})}"} if len(found) > 2 * page + 2 else {}  # Apple's pages, but short
        return self.reply(200, {"data": found[2 * page:2 * page + 2], "links": links})

    def do_POST(self):  # noqa: N802
        world, body = self.server, json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        world.asked.append(("POST", self.path, {}, body))
        if self.stopped(self.path):
            return None
        order = body["data"]
        world.orders.append(order)
        if self.path == "/v1/certificates":
            kind = order["attributes"]["certificateType"]
            if len([item for item in world.certificates if item["attributes"]["certificateType"] == kind and apple.lasts(item)]) >= 2:
                return self.no(409, "ENTITY_ERROR.ATTRIBUTE.INVALID", f"You already have a current {kind} certificate or a pending certificate request.")
            return self.reply(201, {"data": world.certificate(kind, order["attributes"]["csrContent"])})
        links = order["relationships"]
        return self.reply(201, {"data": world.profile(links["bundleId"]["data"]["id"], [one["id"] for one in links["certificates"]["data"]], order["attributes"]["name"])})

    def stopped(self, path):
        if self.server.busy:
            self.server.busy -= 1
            self.no(503, "UNEXPECTED_ERROR", "Busy")
        elif not self.server.let_in(self.headers.get("Authorization", "")):
            self.no(401, "NOT_AUTHORIZED", "Provide a properly configured and signed bearer token.")
        else:
            refusal = next((answer for start, answer in self.server.refuse.items() if f"{self.command} {path}".startswith(start)), None)
            if not refusal:
                return False
            self.no(*refusal)
        return True


ROLE = (403, "FORBIDDEN_ERROR", "The API key in use does not allow this request")


@unittest.skipUnless(shutil.which("openssl"), "needs the openssl command")
class FromApple(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.keep = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.keep.cleanup)
        folder = Path(cls.keep.name)
        (folder / "apple").mkdir()
        cls.world = MadeUpApple(folder / "apple")
        cls.addClassCleanup(cls.world.server_close)
        cls.addClassCleanup(cls.world.shutdown)
        cls.p8 = (cls.world.folder / "AuthKey.p8").read_text()
        cls.key, cls.other = (new_key(folder / name).read_text() for name in ("mine.key", "other.key"))

    def setUp(self):
        self.world.start_over()
        self.folder = Path(tempfile.mkdtemp(dir=self.keep.name))
        self.secrets = {"ASC_KEY": self.p8, "ASC_KEY_ID": KEY_ID, "ASC_ISSUER_ID": ISSUER, "MAC_SIGNING_KEY": self.key}

    def request(self, key):
        (self.folder / "k").write_text(key)
        return apple.make_request(self.folder, self.folder / "k")

    def ask(self, command, *rest, works=True, **changed):
        """Runs it like upload.sh does, and gives back what a person sees. Nothing of a secret may be in it."""
        work, given = Path(tempfile.mkdtemp(dir=self.folder)), {**self.secrets, **changed}
        self.work, seen = work, io.StringIO()
        before = os.getcwd()
        os.chdir(self.folder)
        try:
            with mock.patch.dict(os.environ, {**given, "APPLE_PATIENCE": "0.0005", "GITHUB_STEP_SUMMARY": str(self.folder / "page.md")}), \
                    mock.patch.object(apple, "APPLE", self.world.place), contextlib.redirect_stdout(seen), contextlib.redirect_stderr(seen):
                code = apple.main(command, str(work), *rest)
        finally:
            os.chdir(before)
        said = seen.getvalue()
        self.assertEqual(code, 0 if works else 1, said)
        for name in ("ASC_KEY", "MAC_SIGNING_KEY"):
            for line in re.findall(r"[A-Za-z0-9+/=]{20,}", given[name]):
                for part in (line[:20], line[-20:]):
                    self.assertNotIn(part, said, f"a part of {name} is shown")
        return said

    def made(self):
        return [order["attributes"].get("certificateType") or order["attributes"]["profileType"] for order in self.world.orders]

    # ---------- certificates and the profile ----------

    def test_makes_what_is_missing_then_uses_it_again(self):
        self.ask("prepare", BUNDLE)
        self.assertEqual(self.made(), ["MAC_APP_DISTRIBUTION", "MAC_INSTALLER_DISTRIBUTION", "MAC_APP_STORE"])
        self.assertEqual(self.world.orders[2]["relationships"]["bundleId"]["data"]["id"], "EXACT")
        for name, item in zip(("app", "installer"), self.world.certificates):
            self.assertEqual((self.work / f"{name}.cer").read_bytes(), base64.b64decode(item["attributes"]["certificateContent"]))
        self.assertEqual((self.work / "store.provisionprofile").read_bytes(), base64.b64decode(self.world.profiles[0]["attributes"]["profileContent"]))
        self.assertEqual((self.work / "upload.ids").read_text(), f"{KEY_ID} {ISSUER}\n")
        said = self.ask("prepare", BUNDLE)
        self.assertEqual(len(self.world.orders), 3, "it made something again")
        self.assertEqual(said.count("is there"), 3)
        self.assertNotIn("Made-up Person", said)  # the log is public

    def test_takes_an_apple_distribution_certificate_made_with_our_key(self):
        self.world.certificate("DISTRIBUTION", self.request(self.key))
        self.assertIn("Apple Distribution", self.ask("prepare", BUNDLE))
        self.assertEqual(self.made(), ["MAC_INSTALLER_DISTRIBUTION", "MAC_APP_STORE"])

    def test_leaves_the_iphone_apps_and_expired_certificates_alone(self):
        yesterday = datetime.now(timezone.utc) - timedelta(days=1)
        theirs = [self.world.certificate("DISTRIBUTION", self.request(self.other)), self.world.certificate("MAC_APP_DISTRIBUTION", self.request(self.key), yesterday),
                  self.world.certificate("MAC_INSTALLER_DISTRIBUTION", self.request(self.other)), self.world.certificate("MAC_INSTALLER_DISTRIBUTION", self.request(self.key), yesterday)]
        self.ask("prepare", BUNDLE)
        self.assertEqual(self.made(), ["MAC_APP_DISTRIBUTION", "MAC_INSTALLER_DISTRIBUTION", "MAC_APP_STORE"])
        self.assertEqual(self.world.certificates[:4], theirs)
        self.assertEqual({method for method, *_ in self.world.asked}, {"GET", "POST"})
        self.assertEqual(self.ask("prepare", BUNDLE).count("is there"), 3, "ours are on a later page of Apple's list")

    def test_takes_only_a_profile_for_this_app_and_this_certificate(self):
        self.ask("prepare", BUNDLE)
        certificate = self.world.certificates[0]["id"]
        self.world.profiles.clear()
        self.world.profile("LONGER", [certificate])
        self.world.profile("EXACT", ["SOMEONES"])
        self.world.profile("EXACT", [certificate], days=1)
        self.world.profile("EXACT", [certificate])["attributes"]["profileState"] = "INVALID"
        self.world.orders.clear()
        self.ask("prepare", BUNDLE)
        self.assertEqual(self.made(), ["MAC_APP_STORE"])

    # ---------- what a person reads ----------

    def test_apple_makes_no_certificates_so_the_person_does(self):
        self.world.refuse["POST /v1/certificates"] = ROLE
        said = self.ask("prepare", BUNDLE, works=False)
        for part in ("certificate-request", "certificates/add", "**Mac App Distribution**", "**Mac Installer Distribution**", "Re-run failed jobs", ROLE[2]):
            self.assertIn(part, said)
        self.assertIn("Two minutes in the browser", (self.folder / "page.md").read_text(encoding="utf-8"))
        request = (self.folder / apple.REQUEST).read_text()
        self.assertIn(request.strip(), said)
        for kind in ("MAC_APP_DISTRIBUTION", "MAC_INSTALLER_DISTRIBUTION"):
            self.world.certificate(kind, request)
        self.assertEqual(self.ask("prepare", BUNDLE).count("is there"), 2)
        self.assertEqual(self.made(), ["MAC_APP_STORE"])

    def test_only_one_certificate_is_missing(self):
        self.world.certificate("MAC_APP_DISTRIBUTION", self.request(self.key))
        self.world.refuse["POST /v1/certificates"] = ROLE
        said = self.ask("prepare", BUNDLE, works=False)
        self.assertIn("choose **Mac Installer Distribution**", said)
        self.assertNotIn("**Mac App Distribution**", said)

    def test_too_many_certificates_means_stop_and_ask(self):
        for _ in range(2):
            self.world.certificate("MAC_INSTALLER_DISTRIBUTION", self.request(self.other))
        said = self.ask("prepare", BUNDLE, works=False)
        self.assertIn("stop here and ask. Don't revoke anything", said)
        self.assertEqual(said.count("- Mac Installer Distribution (until "), 2)
        self.assertFalse((self.folder / apple.REQUEST).exists())

    def test_apple_makes_no_profile(self):
        self.world.refuse["POST /v1/profiles"] = ROLE
        said = self.ask("prepare", BUNDLE, works=False)
        self.assertIn("profiles/add", said)
        self.world.profile("EXACT", [self.world.certificates[0]["id"]])
        self.assertEqual(self.ask("prepare", BUNDLE).count("is there"), 3)

    def test_macos_is_not_added_yet(self):
        del self.world.platforms["MAC_OS"]
        said = self.ask("prepare", BUNDLE, works=False)
        self.assertIn("**Add Platform**", said)
        self.assertIn(f"/apps/{APP}", said)
        self.assertEqual(self.world.orders, [])

    def test_other_answers_from_apple(self):
        self.assertIn("doesn't accept the App Store Connect key", self.ask("prepare", BUNDLE, works=False, ASC_KEY_ID="ZZZZZ99999"))
        self.assertIn("has no app", self.ask("prepare", "app.someone.else", works=False))
        for refusal, words in ((ROLE, "It needs the role Admin"),
                               ((403, "FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED", "A required agreement is missing or has expired."), "newest agreement"),
                               ((500, "UNEXPECTED_ERROR", "Oops"), "busy or not working now")):
            self.world.refuse = {"GET /v1/certificates": refusal}
            self.assertIn(words, self.ask("prepare", BUNDLE, works=False))
        self.assertEqual(self.world.orders, [])
        self.world.refuse, self.world.busy = {}, 2
        self.ask("prepare", BUNDLE)

    # ---------- pasted keys ----------

    def test_keys_however_they_were_pasted(self):
        body = "".join(self.key.splitlines()[1:-1])
        numbers = run("rsa", "-in", self.write("k", self.key), "-outform", "DER")
        ways = {"Windows line ends": self.key.replace("\n", "\r\n"), "no last line end": self.key.rstrip(), "a mark at the start": "\ufeff" + self.key,
                "spaces": "  \n" + self.key.replace("\n", "  \n   ") + "  ", "one line": self.key.replace("\n", " "), "one line, no spaces": self.key.replace("\n", ""),
                "written-out line ends": self.key.replace("\n", "\\n"), "quotes": f'"{self.key.strip()}"', "clever dashes": self.key.replace("-----", "\u2014\u2014-"),
                "without its first and last line": body, "ssh-keygen's older form, without them": base64.b64encode(numbers).decode()}
        path, right = self.folder / "read.pem", apple.public_half(self.write("k", self.key))
        for way, text in ways.items():
            with self.subTest(way), mock.patch.dict(os.environ, {"MAC_SIGNING_KEY": text}):
                self.assertEqual(apple.public_half(apple.key_from("MAC_SIGNING_KEY", path, apple.RSA)), right)
        if os.name != "nt":
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)

    def write(self, name, text):
        (self.folder / name).write_text(text)
        return self.folder / name

    def test_wrong_keys_are_explained(self):
        lines = self.key.splitlines()
        public = run("pkey", "-in", self.write("k", self.key), "-pubout").decode()
        for text, words in (("", "is missing"), (public, "public half"), ("ssh-rsa AAAAB3NzaC1yc2E person@computer", "public half"), (self.p8, "not the .p8 file"),
                            ("\n".join(lines[:-1]), "A part of the key"), ("\n".join(lines[:9] + lines[12:]), "can't be read"), ("hello", "doesn't hold a whole private key"),
                            (self.key.replace("PRIVATE KEY", "ENCRYPTED PRIVATE KEY"), "has a password"),
                            (new_key(self.folder / "big", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072").read_text(), "2048 bits")):
            with self.subTest(words):
                self.assertIn(words, self.ask("prepare", BUNDLE, works=False, MAC_SIGNING_KEY=text))
        self.assertIn("It needs the text of the .p8 file", self.ask("prepare", BUNDLE, works=False, ASC_KEY=self.key))
        self.assertIn("are swapped", self.ask("prepare", BUNDLE, works=False, ASC_KEY_ID=ISSUER, ASC_ISSUER_ID=KEY_ID))
        self.assertIn("ASC_KEY_ID is missing", self.ask("prepare", BUNDLE, works=False, ASC_KEY_ID=""))
        self.assertIn("ASC_ISSUER_ID does not look right", self.ask("prepare", BUNDLE, works=False, ASC_ISSUER_ID="me"))
        self.assertEqual(self.world.orders, [])
        self.ask("prepare", BUNDLE, ASC_KEY_ID=f" AuthKey_{KEY_ID}.p8\n", ASC_ISSUER_ID=f" {ISSUER.upper().lower()} ")

    @unittest.skipUnless(shutil.which("ssh-keygen"), "needs ssh-keygen")
    def test_the_command_in_the_guide(self):
        guide = (ROOT / "docs" / "mac-app-store.md").read_text(encoding="utf-8")
        command = re.search(r"ssh-keygen (.+) -f mac-signing-key", guide).group(1).split()
        self.assertEqual(command, "-t rsa -b 2048 -m PEM".split())
        for name, options in (("as in the guide", command), ("without -m PEM", command[:4])):
            with self.subTest(name):
                file = self.folder / name.split()[0]
                subprocess.run(["ssh-keygen", "-q", *options, "-N", "", "-C", "someone@somewhere", "-f", str(file)], check=True, capture_output=True)
                text = file.read_bytes().decode()
                self.assertTrue(text.startswith("-----BEGIN RSA PRIVATE KEY-----" if "PEM" in options else "-----BEGIN OPENSSH PRIVATE KEY-----"))
                if "PEM" in options or os.name != "nt":  # the other form is only ever turned around on GitHub's Mac
                    self.world.start_over()
                    self.ask("prepare", BUNDLE, MAC_SIGNING_KEY=text)
                    self.assertIn("public half", self.ask("prepare", BUNDLE, works=False, MAC_SIGNING_KEY=file.with_name(file.name + ".pub").read_text()))

    # ---------- after the upload ----------

    def arrives(self, *states, errors=(), asked=False):
        """Each time Apple is asked it's one step further. None: Apple doesn't show it yet."""
        self.world.builds = [{"build": "7.1", "now": [state and {"type": "builds", "id": "B", "attributes": {
            "version": "7.1", "processingState": state, "usesNonExemptEncryption": False if asked else None}} for state in states]}]
        self.world.uploads = [{"build": "7.1", "now": [{"type": "buildUploads", "id": "U", "attributes": {
            "state": {"state": "FAILED", "errors": [{"code": "1", "description": error} for error in errors]}}} if errors else None]}]

    def test_waits_until_apple_has_gone_through_it(self):
        self.arrives(None, "PROCESSING", "VALID")
        said = self.ask("wait", BUNDLE, "0.2.2", "7.1")
        self.assertIn(f"https://appstoreconnect.apple.com/apps/{APP}/testflight/macos", said)
        self.assertIn("one question about encryption", said)
        self.arrives("VALID", asked=True)
        self.world.platforms["MAC_OS"] = ["1.0"]
        said = self.ask("wait", BUNDLE, "0.2.2", "7.1")
        self.assertIn("is called 1.0. Change it to 0.2.2", said)
        self.assertNotIn("encryption", said)

    def test_apple_refuses_the_upload(self):
        self.arrives(None, errors=["Invalid Signature. The app isn't signed."])
        self.assertIn("- Invalid Signature. The app isn't signed.", self.ask("wait", BUNDLE, "0.2.2", "7.1", works=False))
        self.arrives("INVALID")
        self.world.refuse = {f"GET /v1/apps/{APP}/buildUploads": ROLE}
        self.assertIn("in the email Apple sent", self.ask("wait", BUNDLE, "0.2.2", "7.1", works=False))

    def test_apple_takes_longer_than_we_wait(self):
        self.arrives("PROCESSING")
        self.assertIn("still going through it", self.ask("wait", BUNDLE, "0.2.2", "7.1"))
        self.arrives(None)
        self.assertIn("no sign of the upload", self.ask("wait", BUNDLE, "0.2.2", "7.1", works=False))

    def test_finds_the_certificate_behind_ours(self):
        self.ask("prepare", BUNDLE)
        work = self.work
        with mock.patch.object(tempfile, "mkdtemp", return_value=str(work)):
            self.ask("issuer", "app")
        self.assertEqual((work / "issuer.cer").read_bytes(), run("x509", "-in", self.world.between, "-outform", "DER"))


# ---------- the rehearsal on GitHub's Mac ----------

def shell(*command, **options):
    done = subprocess.run([str(part) for part in command], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, check=False, **options)
    if done.returncode:
        raise RuntimeError(f"{command[0]} {command[1]}: {done.stdout[-1500:]}")
    return done.stdout


def looks_right(package, folder, world, build):
    """Takes the finished package apart and looks at it like Apple does."""
    assert "signed by a certificate trusted" in shell("pkgutil", "--check-signature", package), "the package's signature"
    assert NAMES["MAC_INSTALLER_DISTRIBUTION"] in shell("pkgutil", "--check-signature", package)
    shell("pkgutil", "--expand-full", package, folder / "open")
    app = next((folder / "open").rglob("*.app"))
    shell("codesign", "--verify", "--deep", "--strict", "--verbose=2", app)
    rights = plistlib.loads(subprocess.run(["codesign", "-d", "--entitlements", "-", "--xml", str(app)], capture_output=True, check=True).stdout)
    wanted = plistlib.loads((ROOT / "packaging" / "mac-store" / "entitlements.plist").read_bytes())
    assert rights == {**wanted, "com.apple.application-identifier": f"{TEAM}.{BUNDLE}", "com.apple.developer.team-identifier": TEAM}, rights
    assert (app / "Contents" / "embedded.provisionprofile").read_bytes() == base64.b64decode(world.profiles[-1]["attributes"]["profileContent"])
    assert plistlib.loads((app / "Contents" / "Info.plist").read_bytes())["CFBundleVersion"] == build
    files = [file for file in app.rglob("*") if file.is_file() and not file.is_symlink()]
    programs = [file for file in files if file.open("rb").read(4) in (b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe")]
    signed = subprocess.run(["codesign", "-dvv", *map(str, programs)], capture_output=True, text=True, check=True).stderr.split("Executable=")[1:]
    for one in signed:
        chain = re.findall(r"^Authority=(.+)$", one, re.MULTILINE)
        assert len(chain) == 3 and chain[0].startswith(tuple(NAMES.values())), f"signed by {chain}: {one.splitlines()[0]}"
    assert len(signed) == len(programs) > 0
    assert not [file for file in files if file.stat().st_mode & 0o044 != 0o044], "files only their owner can read"
    assert not shell("xattr", "-r", app).strip(), "marks on files"
    return f"{len(programs)} programs and libraries, all signed with the made-up certificate"


def rehearse(app):
    """The whole of upload.sh on a finished app, with the made-up Apple and a root this Mac is told to trust. Changes the Mac, so only GitHub's."""
    global BUNDLE
    if sys.platform != "darwin" or not os.environ.get("GITHUB_ACTIONS"):
        sys.exit("The rehearsal makes the Mac trust a made-up Apple, so it runs only on GitHub's.")
    facts = plistlib.loads((Path(app) / "Contents" / "Info.plist").read_bytes())
    BUNDLE, version = facts["CFBundleIdentifier"], facts["CFBundleShortVersionString"]
    keep = Path(tempfile.mkdtemp()).resolve()
    (keep / "apple").mkdir()
    world = MadeUpApple(keep / "apple")
    shell("sudo", "security", "add-trusted-cert", "-d", "-r", "trustRoot", "-k", "/Library/Keychains/System.keychain", world.root)
    tool = keep / "altool"
    tool.write_text(f"""#!/bin/bash
# stands in for Apple's upload tool, and is as strict about how it's called
[ "$#" = 10 ] && [ -s "$2" ] && [ "$3 $4" = "--apple-id {APP}" ] && [ "$5 $6" = "--api-key {KEY_ID}" ] && [ "$7 $8" = "--api-issuer {ISSUER}" ] && [ "$9" = --p8-file-path ] && grep -q BEGIN "${{10}}" || exit 1
echo "$1" >> {keep}/called; cp "$2" {keep}/sent.pkg
""", encoding="ascii")
    tool.chmod(0o755)
    keys = {"ASC_KEY": (world.folder / "AuthKey.p8").read_text(), "MAC_SIGNING_KEY": new_key(keep / "mine.key").read_text()}
    turn, before = 0, shell("security", "list-keychains", "-d", "user")

    def upload(what, works=True, words=(), orders=()):
        nonlocal turn
        turn, started = turn + 1, time.time()
        folder = keep / f"turn{turn}"
        (folder / "tmp").mkdir(parents=True)
        shell("ditto", app, folder / "Selfkeeper.app")
        world.orders.clear()
        (keep / "called").write_text("")
        if "MAC_OS" in world.platforms:
            world.platforms["MAC_OS"] = [version]
        world.builds = [{"build": f"7.{turn}", "now": [state and {"type": "builds", "id": "B", "attributes": {
            "version": f"7.{turn}", "processingState": state, "usesNonExemptEncryption": None}} for state in (None, "PROCESSING", "VALID")]}]
        done = subprocess.run([ROOT / "packaging" / "mac-store" / "upload.sh", "Selfkeeper.app"], cwd=folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, check=False, env={
            **os.environ, **keys, "ASC_KEY_ID": KEY_ID, "ASC_ISSUER_ID": ISSUER, "APPLE_API": world.place, "APPLE_PATIENCE": "0.01", "ALTOOL": str(tool), "TMPDIR": str(folder / "tmp"),
            "GITHUB_RUN_NUMBER": "7", "GITHUB_RUN_ATTEMPT": str(turn), "GITHUB_STEP_SUMMARY": str(folder / "page.md")})
        print(f"\n===== {what}: {time.time() - started:.0f}s\n" + done.stdout, flush=True)
        assert (done.returncode == 0) == works, f"it ended with {done.returncode}"
        for word in words:
            assert word in done.stdout, f"it doesn't say {word!r}"
        made = [order["attributes"].get("certificateType") or order["attributes"]["profileType"] for order in world.orders]
        assert made == list(orders), f"made at Apple: {made}"
        shown = [line for text in keys.values() for line in text.splitlines()[1:-1] if line[:24] in done.stdout or line[-24:] in done.stdout]
        assert not shown and "Made-up Person" not in done.stdout, "a part of a key, or the name on a certificate, is in the log"
        assert not list((folder / "tmp").iterdir()), f"left behind: {list((folder / 'tmp').iterdir())}"
        assert shell("security", "list-keychains", "-d", "user") == before, "the Mac's list of keychains has changed"
        assert (keep / "called").read_text().split() == (["--validate-app", "--upload-package"] if works else [])
        if works:
            print(looks_right(keep / "sent.pkg", folder, world, f"7.{turn}"), flush=True)
        return folder

    both, mac = ["MAC_APP_DISTRIBUTION", "MAC_INSTALLER_DISTRIBUTION"], world.platforms.pop("MAC_OS")
    upload("macOS isn't added yet", works=False, words=["**Add Platform**"])
    world.platforms["MAC_OS"] = mac
    yesterday, other = datetime.now(timezone.utc) - timedelta(days=1), keep / "other"
    other.mkdir()
    new_key(other / "k")
    ours, theirs = (apple.make_request(folder, folder / name) for folder, name in ((keep, "mine.key"), (other, "k")))
    world.certificate("DISTRIBUTION", theirs)
    for kind in both:
        world.certificate(kind, ours, yesterday)
    world.refuse["POST /v1/certificates"] = ROLE
    folder = upload("Apple makes no certificates; there's an expired one of each kind, and the iPhone app's", works=False, words=["**Artifacts**", ROLE[2]])
    for kind in both:  # what the person does in the browser
        world.certificate(kind, (folder / apple.REQUEST).read_text())
    upload("started again after the person made them", words=["is there", "is in TestFlight"], orders=["MAC_APP_STORE"])
    world.start_over()
    upload("a new account", words=["is made", "is in TestFlight"], orders=[*both, "MAC_APP_STORE"])
    shell("ssh-keygen", "-q", "-p", "-P", "", "-N", "", "-f", keep / "mine.key")  # the same key, written in OpenSSH's own format
    keys["MAC_SIGNING_KEY"] = (keep / "mine.key").read_text()
    assert "BEGIN OPENSSH PRIVATE KEY" in keys["MAC_SIGNING_KEY"]
    upload("the next version, with the key in OpenSSH's format", words=["is there", "is in TestFlight"])
    print("\nThe rehearsal went through.")


if __name__ == "__main__":
    if sys.argv[1:2] == ["rehearse"]:
        rehearse(sys.argv[2])
    else:
        unittest.main()
