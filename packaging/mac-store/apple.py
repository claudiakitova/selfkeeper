"""Gets what the Mac app needs to go into the App Store from Apple, so nobody has to own a Mac: the two certificates it's
signed with and its provisioning profile. Only Python and the openssl command. upload.sh runs it on GitHub's Mac:

    python3 apple.py prepare FOLDER BUNDLE          # checks the keys and the account, writes the certificates and the profile into FOLDER
    python3 apple.py issuer FOLDER NAME             # downloads Apple's certificate that stands behind FOLDER/NAME.cer
    python3 apple.py wait FOLDER BUNDLE VERSION BUILD   # after the upload: waits until Apple has gone through it

It reads four secrets: ASC_KEY (the text of the .p8 file), ASC_KEY_ID and ASC_ISSUER_ID from App Store Connect, and MAC_SIGNING_KEY,
the key the certificates are made for. docs/mac-app-store.md says how to make them. A certificate that belongs to that key is used
again; only what's missing is made. Nothing at Apple is ever revoked or deleted: the iPhone app's certificate is in the same account.
"""
import base64
import hashlib
import http.client
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

APPLE = os.environ.get("APPLE_API") or "https://api.appstoreconnect.apple.com"  # the tests bring an Apple of their own
CONNECT, ACCOUNT = "https://appstoreconnect.apple.com", "https://developer.apple.com/account/resources"
REQUEST = "selfkeeper.certSigningRequest"
RSA, P256, CURVE = (bytes.fromhex(kind) for kind in ("2a864886f70d010101", "2a8648ce3d030107", "2a8648ce3d0201"))  # how a key says what it is
# The kinds that will do. Only the first is ever made: a team may have very few of each, and the iPhone app has the Apple Distribution one.
CERTIFICATES = {"app": ("MAC_APP_DISTRIBUTION", "DISTRIBUTION"), "installer": ("MAC_INSTALLER_DISTRIBUTION",)}
CALLED = {"MAC_APP_DISTRIBUTION": "Mac App Distribution", "DISTRIBUTION": "Apple Distribution", "MAC_INSTALLER_DISTRIBUTION": "Mac Installer Distribution"}
AGAIN = "Then run this again: on this run's page on GitHub, **Re-run jobs** → **Re-run failed jobs**."
NEW_KEY = "App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys"


class Stop(Exception):
    """Something only a person can do. The text says what, and it's the last thing they read."""


class Refused(Exception):
    """Apple said no, with its reasons."""

    def __init__(self, status, reasons):
        self.status, self.codes = status, " ".join(str(reason.get("code") or "") for reason in reasons)
        self.text = " ".join(str(reason.get("detail") or reason.get("title") or "") for reason in reasons).strip() or f"error {status}"
        super().__init__(self.text)


def tell(text):
    """Into the log, and onto the run's page, where a person looks first."""
    print(text, flush=True)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as page:
            page.write(text + "\n\n")


def openssl(*arguments, data=None):
    done = subprocess.run(["openssl", *map(str, arguments)], input=data, capture_output=True, check=False)
    if done.returncode:
        raise ValueError("openssl " + str(arguments[0]))  # never what it printed: that can be about a key
    return done.stdout


# ---------- the secrets ----------

def private(path, text):
    """A file only this user can read."""
    path.unlink(missing_ok=True)
    with open(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="ascii", newline="\n") as file:
        file.write(text)
    return path


def key_from(name, path, wanted):
    """Writes the private key in this secret to a file, however it was pasted: Windows line ends, all on one line, spaces or quotes
    around it, without its first and last line, or in ssh-keygen's own format."""
    text = os.environ.get(name, "").replace("\ufeff", "").replace("\\n", "\n").strip().strip("\"'")
    whole = f"Copy everything in the file, from the line with BEGIN to the line with END, and save the secret {name} again."
    if not text:
        raise Stop(f"The secret {name} is missing. It belongs in this repository's Settings → Environments → app-store.")
    if re.match(r"(ssh|ecdsa|sk)-\S+ ", text) or "PUBLIC KEY" in text:
        raise Stop(f"The secret {name} holds the public half of a key. Paste the other file: the one without .pub at the end of its name.")
    if "ENCRYPTED" in text:
        raise Stop(f"The key in the secret {name} has a password. Make a new one and press Enter both times it asks for a passphrase.")
    marked = re.search(r"BEGIN ([A-Z0-9 ]*PRIVATE KEY)\W*?[-\u2013\u2014]+(.*?)[-\u2013\u2014]+\s*END", text, re.DOTALL)
    if not marked and re.search(r"BEGIN |[-\u2013\u2014]\s*END|PRIVATE KEY", text):
        raise Stop(f"A part of the key in the secret {name} is missing. {whole}")
    body = re.sub(r"\s+", "", marked.group(2) if marked else text)
    try:
        data = base64.b64decode(body, validate=True)
    except ValueError:
        raise Stop(f"The secret {name} doesn't hold a whole private key. {whole}") from None
    if data.startswith(b"openssh-key-v1"):
        kind = "OPENSSH PRIVATE KEY"
    else:  # a key in Apple's format says what kind it is, ssh-keygen's older format starts with the numbers
        kind = marked.group(1) if marked else "PRIVATE KEY" if RSA in data[:40] or CURVE in data[:40] else "RSA PRIVATE KEY"
    private(path, f"-----BEGIN {kind}-----\n" + "".join(body[at:at + 64] + "\n" for at in range(0, len(body), 64)) + f"-----END {kind}-----\n")
    if kind == "OPENSSH PRIVATE KEY":
        try:
            subprocess.run(["ssh-keygen", "-p", "-P", "", "-N", "", "-m", "PEM", "-f", str(path)], capture_output=True, check=True)
        except (OSError, subprocess.CalledProcessError):
            raise Stop(f"The key in the secret {name} has a password, or is cut off. Make a new one with the command in the guide, "
                       "and press Enter both times it asks for a passphrase.") from None
    try:
        public = public_half(path)
    except ValueError:
        raise Stop(f"The key in the secret {name} can't be read: a part of it is missing or changed. {whole}") from None
    if wanted == P256 and P256 not in public:
        raise Stop(f"The secret {name} holds another key. It needs the text of the .p8 file from App Store Connect (AuthKey_….p8).")
    if wanted == RSA and RSA not in public:
        raise Stop(f"The secret {name} holds another key. It needs the one you made with ssh-keygen, not the .p8 file from App Store Connect.")
    if wanted == RSA and not 290 <= len(public) <= 294:
        raise Stop(f"The key in the secret {name} has the wrong size: Apple takes only 2048 bits. Make a new one with the command in the guide.")
    return path


def public_half(path):
    return openssl("pkey", "-in", path, "-pubout", "-outform", "DER")


def key_id_and_issuer():
    key_id, issuer = (os.environ.get(name, "").strip().strip("\"'") for name in ("ASC_KEY_ID", "ASC_ISSUER_ID"))
    key_id = re.sub(r"^AuthKey_|\.p8$", "", key_id)
    uuid = r"(?i)[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}"
    if re.fullmatch(uuid, key_id) and not re.fullmatch(uuid, issuer):
        raise Stop("The secrets ASC_KEY_ID and ASC_ISSUER_ID are swapped: the Issuer ID is the long one with dashes.")
    if not re.fullmatch(r"[A-Z0-9]{8,14}", key_id):
        raise Stop(f"The secret ASC_KEY_ID {'is missing' if not key_id else 'does not look right'}. It's the short Key ID next to the key's name: {NEW_KEY}.")
    if not re.fullmatch(uuid, issuer):
        raise Stop(f"The secret ASC_ISSUER_ID {'is missing' if not issuer else 'does not look right'}. It's the long Issuer ID above the list of keys: {NEW_KEY}.")
    return key_id, issuer


# ---------- App Store Connect ----------

class Connect:
    """App Store Connect, opened with the key in the three ASC secrets."""

    def __init__(self, folder):
        self.key = key_from("ASC_KEY", folder / "upload.p8", P256)
        self.key_id, self.issuer = key_id_and_issuer()
        private(folder / "upload.ids", f"{self.key_id} {self.issuer}\n")  # without what was pasted around them, for Apple's upload tool

    def token(self):
        now = int(time.time())
        parts = [{"alg": "ES256", "kid": self.key_id, "typ": "JWT"}, {"iss": self.issuer, "iat": now - 60, "exp": now + 600, "aud": "appstoreconnect-v1"}]
        text = b".".join(url_safe(json.dumps(part).encode()) for part in parts)
        return (text + b"." + url_safe(two_numbers(openssl("dgst", "-sha256", "-sign", self.key, data=text)))).decode()

    def ask(self, path, query=None, body=None):
        """Apple's answer. Asks again when Apple is busy, but never sends the same order twice."""
        address = (path if path.startswith("http") else APPLE + path) + ("?" + urllib.parse.urlencode(query) if query else "")
        for rest in (3, 10, 30, None):
            request = urllib.request.Request(address, None if body is None else json.dumps(body).encode(),
                                             {"Authorization": f"Bearer {self.token()}", "Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(request, timeout=60) as answer:
                    return json.load(answer)
            except urllib.error.HTTPError as error:
                if rest is None or error.code not in ((429, 500, 502, 503, 504) if body is None else (429,)):
                    try:
                        reasons = json.load(error).get("errors") or []
                    except (ValueError, AttributeError):
                        reasons = []
                    raise Refused(error.code, reasons) from None
            except (OSError, http.client.HTTPException) as error:
                if rest is None or body is not None:
                    raise Stop(f"App Store Connect doesn't answer ({getattr(error, 'reason', error)}). Wait a while. {AGAIN}") from None
            time.sleep(rest * float(os.environ.get("APPLE_PATIENCE", 1)))

    def all(self, path, query):
        while path:
            page = self.ask(path, query)
            yield from page["data"]
            path, query = (page.get("links") or {}).get("next"), None


def url_safe(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=")


def two_numbers(signature):
    """A signature the way a token wants it: two numbers of 32 bytes. openssl wraps each one with its length."""
    size = signature[3]
    first, second = signature[4:4 + size], signature[6 + size:]
    return b"".join(int.from_bytes(number, "big").to_bytes(32, "big") for number in (first, second))


def explained(refused):
    """What Apple's no means, and what to do about it."""
    if refused.status == 401:
        return ("Apple doesn't accept the App Store Connect key. Check that the secrets ASC_KEY, ASC_KEY_ID and ASC_ISSUER_ID belong to the same key, "
                f"and that it's still in the list: {NEW_KEY}. {AGAIN}")
    if "AGREEMENT" in refused.codes:
        return f"Apple waits until you accept its newest agreement. Open {CONNECT} or https://developer.apple.com/account and accept it there. {AGAIN}"
    if refused.status == 403:
        return (f"The App Store Connect key isn't allowed to do this. Apple says: “{refused.text}” It needs the role Admin, and a key's role can't be changed: "
                f"make a new one with that role ({NEW_KEY}) and put it into the three ASC secrets. {AGAIN}")
    if refused.status == 429 or refused.status >= 500:
        return f"App Store Connect is busy or not working now (error {refused.status}). Wait a while. {AGAIN}"
    return f"Apple refused with error {refused.status}: “{refused.text}”"


def find_app(connect, bundle):
    for app in connect.all("/v1/apps", {"filter[bundleId]": bundle, "fields[apps]": "bundleId,name"}):
        if app["attributes"]["bundleId"] == bundle:  # the filter also finds longer ones that start the same
            return app["id"]
    raise Stop(f"This Apple account has no app {bundle} in App Store Connect. The key has to be from the account that has the iPhone app.")


def mac_versions(connect, app):
    query = {"filter[platform]": "MAC_OS", "fields[appStoreVersions]": "platform,versionString,appVersionState"}
    return [version["attributes"]["versionString"] for version in connect.all(f"/v1/apps/{app}/appStoreVersions", query)]


# ---------- certificates and the profile ----------

def day(text):
    return datetime.strptime(text[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc)


def lasts(item):
    return day(item["attributes"]["expirationDate"]) > datetime.now(timezone.utc) + timedelta(days=2)


def belongs(certificate, public):
    """Was it made for our key? Everyone in the account sees all certificates, but only who has the key can sign with one."""
    try:
        text = openssl("x509", "-inform", "DER", "-noout", "-pubkey", data=base64.b64decode(certificate["attributes"]["certificateContent"]))
    except (ValueError, TypeError, KeyError):
        return False
    return base64.b64decode(b"".join(text.splitlines()[1:-1])) == public


def make_request(folder, key):
    """What Apple makes a certificate from. It's no secret: the key's public half and a name Apple doesn't use."""
    settings = folder / "request.cnf"
    settings.write_text("[req]\ndistinguished_name = name\nprompt = no\n[name]\nCN = Selfkeeper for Mac\n", encoding="ascii")
    return openssl("req", "-new", "-sha256", "-key", key, "-config", settings).decode().replace("\r", "")


def described(certificate):
    """Without the name on it: the log is public."""
    return f"{CALLED[certificate['attributes']['certificateType']]} (until {certificate['attributes']['expirationDate'][:10]})"


def get_certificates(connect, folder, key):
    public, request, ids, refusals = public_half(key), make_request(folder, key), {}, {}
    there = list(connect.all("/v1/certificates", {"filter[certificateType]": ",".join(CALLED), "limit": 200,
                                                  "fields[certificates]": "certificateType,certificateContent,expirationDate"}))
    for name, kinds in CERTIFICATES.items():
        ours = [item for item in there if item["attributes"]["certificateType"] in kinds and lasts(item) and belongs(item, public)]
        certificate, how = max(ours, key=lambda item: item["attributes"]["expirationDate"], default=None), "is there"
        if not certificate:
            order = {"type": "certificates", "attributes": {"certificateType": kinds[0], "csrContent": request}}
            try:
                certificate, how = connect.ask("/v1/certificates", body={"data": order})["data"], "is made"
            except Refused as refused:
                if refused.status == 401 or "AGREEMENT" in refused.codes:
                    raise
                refusals[name] = refused
                continue
        ids[name] = certificate["id"]
        data = base64.b64decode(certificate["attributes"]["certificateContent"])
        (folder / f"{name}.cer").write_bytes(data)
        (folder / f"{name}.sha1").write_text(hashlib.sha1(data).hexdigest().upper(), encoding="ascii")
        print(f"The certificate {described(certificate)} {how}.", flush=True)
    if refusals:
        in_the_browser(refusals, there, request)
    return ids


def in_the_browser(refusals, there, request):
    """Apple's API didn't make a certificate. Its website can, from the same request: then the next run finds it."""
    full = [name for name, refused in refusals.items() if "already have a current" in refused.text]
    if full:
        have = "\n".join(f"- {described(item)}" for item in there if item["attributes"]["certificateType"] in [CERTIFICATES[name][0] for name in full])
        raise Stop(f"Apple says this account has too many certificates of this kind already:\n\n{have or '- none that this key can see'}\n\nNone of them fits the key in the secret "
                   f"MAC_SIGNING_KEY. If you still have the key they were made for, put it into MAC_SIGNING_KEY. {AGAIN}\n\n"
                   "If not, stop here and ask. Don't revoke anything: the iPhone app is signed with a certificate from the same list.")
    Path(REQUEST).write_text(request, encoding="ascii", newline="\n")
    names = [CALLED[CERTIFICATES[name][0]] for name in refusals]
    more = "" if len(names) == 1 else f"\n3. Do the same once more with **{names[1]}**."
    said = " ".join(dict.fromkeys(refused.text for refused in refusals.values()))
    raise Stop(f"""## Two minutes in the browser

Apple didn't let the App Store Connect key make {'the certificate' if len(names) == 1 else 'the certificates'}. It says: “{said}”

Make {'it' if len(names) == 1 else 'them'} yourself:

1. On this run's page on GitHub, under **Artifacts**, download **certificate-request** and unzip it.
2. Open {ACCOUNT}/certificates/add, choose **{names[0]}**, press Continue, choose the file `{REQUEST}`, and press Continue. You don't need to download anything.{more}

{AGAIN} It finds {'it' if len(names) == 1 else 'them'} by itself.

This is what's in the file. It's no secret:

```
{request.strip()}
```""")


def get_profile(connect, folder, bundle, certificate):
    """Apple's permission for this app and this certificate, which goes into the app."""
    known = next((item["id"] for item in connect.all("/v1/bundleIds", {"filter[identifier]": bundle, "fields[bundleIds]": "identifier,platform", "limit": 200})
                  if item["attributes"]["identifier"] == bundle), None)
    if not known:
        raise Stop(f"This Apple account has no app ID {bundle}. The key has to be from the account that has the iPhone app.")
    query = {"filter[profileType]": "MAC_APP_STORE", "filter[profileState]": "ACTIVE", "include": "bundleId,certificates", "limit": 200, "limit[certificates]": 50,
             "fields[profiles]": "name,profileContent,expirationDate,bundleId,certificates"}
    profile, how = None, "is there"
    for item in connect.all("/v1/profiles", query):
        linked = {name: item["relationships"].get(name, {}).get("data") for name in ("bundleId", "certificates")}
        if lasts(item) and (linked["bundleId"] or {}).get("id") == known and certificate in [one["id"] for one in linked["certificates"] or []]:
            profile = item
    if not profile:
        order = {"type": "profiles", "attributes": {"name": f"Selfkeeper Mac {datetime.now(timezone.utc):%Y-%m-%d %H%M%S}", "profileType": "MAC_APP_STORE"},
                 "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": known}}, "certificates": {"data": [{"type": "certificates", "id": certificate}]}}}
        try:
            profile, how = connect.ask("/v1/profiles", body={"data": order})["data"], "is made"
        except Refused as refused:
            if refused.status == 401 or "AGREEMENT" in refused.codes:
                raise
            raise Stop(f"""## A minute in the browser

Apple didn't let the App Store Connect key make the provisioning profile. It says: “{refused.text}”

1. Open {ACCOUNT}/profiles/add, choose **Mac App Store Connect** under Distribution, and press Continue.
2. Choose the app ID `{bundle}`, then the newest Mac App Distribution certificate, and give it any name.
3. Press Generate. You don't need to download it.

{AGAIN} It finds the profile by itself.""") from None
    (folder / "store.provisionprofile").write_bytes(base64.b64decode(profile["attributes"]["profileContent"]))
    print(f"The profile {how}. It ends on {profile['attributes']['expirationDate'][:10]}.", flush=True)


def prepare(folder, bundle):
    connect = Connect(folder)
    key = key_from("MAC_SIGNING_KEY", folder / "key.pem", RSA)
    app = find_app(connect, bundle)
    if not mac_versions(connect, app):  # checked before anything is made at Apple
        raise Stop(f"macOS isn't part of the app in App Store Connect yet. Open {CONNECT}/apps/{app}, press **Add Platform** at the left, choose **macOS**, and press Add. {AGAIN}")
    print("App Store Connect knows the app, and macOS is added.", flush=True)
    private(folder / "app.id", app)  # so Apple's upload tool doesn't have to guess which app it is
    certificates = get_certificates(connect, folder, key)
    get_profile(connect, folder, bundle, certificates["app"])


def issuer(folder, name):
    """Finds the certificate Apple signed this one with. upload.sh checks it against Apple's root before it's used."""
    certificate = ("x509", "-inform", "DER", "-in", folder / f"{name}.cer", "-noout")
    wanted = openssl(*certificate, "-issuer_hash")
    places = re.findall(r"CA Issuers - URI:(\S+)", openssl(*certificate, "-text").decode("utf-8", "replace"))
    for place in places + [f"https://www.apple.com/certificateauthority/AppleWWDRCAG{number}.cer" for number in range(2, 10)]:
        try:
            with urllib.request.urlopen(place, timeout=30) as answer:
                data = answer.read()
            if openssl("x509", "-inform", "DER", "-noout", "-subject_hash", data=data) == wanted:
                (folder / "issuer.cer").write_bytes(data)
                return
        except (OSError, ValueError):
            continue
    raise Stop(f"Apple's own certificate behind ours can't be downloaded from apple.com now. Wait a while. {AGAIN}")


# ---------- after the upload ----------

def wait(folder, bundle, version, build):
    """Until Apple has gone through the upload, but no longer than ten minutes: it goes on without us."""
    connect = Connect(folder)
    app, patience = find_app(connect, bundle), float(os.environ.get("APPLE_PATIENCE", 1))
    page, end, seen = f"{CONNECT}/apps/{app}/testflight/macos", time.time() + 600 * patience, False
    while True:
        try:
            uploads = list(connect.all(f"/v1/apps/{app}/buildUploads", {"filter[cfBundleVersion]": build, "filter[cfBundleShortVersionString]": version,
                                                                        "filter[platform]": "MAC_OS", "fields[buildUploads]": "state"}))
            states = [upload["attributes"].get("state") or {} for upload in uploads]
        except Refused:  # only for the reasons: the build itself is asked for below
            states = []
        builds = [item["attributes"] for item in connect.all("/v1/builds", {
            "filter[app]": app, "filter[version]": build, "filter[preReleaseVersion.version]": version, "filter[preReleaseVersion.platform]": "MAC_OS",
            "fields[builds]": "version,processingState,usesNonExemptEncryption"})]
        seen = seen or bool(states or builds)
        if any(state.get("state") == "FAILED" for state in states) or any(item["processingState"] in ("FAILED", "INVALID") for item in builds):
            reasons = [reason.get("description") or reason.get("code") for state in states for reason in state.get("errors") or []]
            raise Stop(f"Apple refused Selfkeeper {version} ({build}) after the upload" + (":\n\n" + "\n".join(f"- {reason}" for reason in reasons) if reasons else
                       ". The reasons are in the email Apple sent to the account."))
        ready = next((item for item in builds if item["processingState"] == "VALID"), None)
        if ready:
            notes = [f"**Selfkeeper {version} ({build}) for Mac is in TestFlight:** {page}"]
            if ready.get("usesNonExemptEncryption") is None:
                notes.append("TestFlight asks one question about encryption there before anyone can install it.")
            versions = mac_versions(connect, app)
            if versions and version not in versions:
                notes.append(f"In App Store Connect the Mac version is called {versions[0]}. Change it to {version} before you send it to App Review, or this build can't be chosen.")
            return tell("\n\n".join(notes))
        if time.time() > end:
            if not seen:
                raise Stop("Apple shows no sign of the upload after ten minutes. Look for an error in the log above, and in the email of the Apple account.")
            return tell(f"Selfkeeper {version} ({build}) is uploaded, and Apple is still going through it. It appears here, usually within an hour: {page}")
        time.sleep(20 * patience)


def main(command, folder, *rest):
    try:
        {"prepare": prepare, "issuer": issuer, "wait": wait}[command](Path(folder), *rest)
        return 0
    except Stop as stop:
        tell(str(stop))
    except Refused as refused:
        tell(explained(refused))
    return 1


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
