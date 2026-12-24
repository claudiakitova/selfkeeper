# The Mac App Store version

Built by [`mac-store.yml`](../../.github/workflows/mac-store.yml) on GitHub's Macs, from the same code as the Mac download. Nobody needs a Mac to work on it. Apple keeps store apps in a sandbox, so in it:

- The app opens only its own files, Downloads, and folders the person chooses. It remembers them (`toolkit/selfkeeper/macstore.py`).
- The page goes to a folder the person chooses once, because the app can't write next to the exports folder.
- iPhone backups, Messages and Contacts: the person opens the folder in a window. Calls from the Mac aren't copied.
- Google Gemini is left out, so the store version sends nothing over the internet.
- The face models come inside the app. A store app may not download parts of itself.
- iPhone photos are read by macOS, and OpenCV is built without video. The usual packages bring x264 and x265, whose license (GPL) doesn't fit the App Store.
- Encrypted iPhone backups are opened with macOS's own encryption (`system_crypto/`). The app brings none, so Apple has no encryption question to ask.
- Calls in pywebview that Apple doesn't publish are taken out.

The steps to the store are in [docs/mac-app-store.md](../../docs/mac-app-store.md), and the texts in [listing.md](listing.md).

## What the files do

Only `system_crypto/` goes into the app.

| File | What it does |
|---|---|
| `build.sh` | Builds the app |
| `no_private_calls.py` | Before the build, takes the unpublished calls and the use of OpenSSL out of pywebview, and a word App Review looks for out of one Python file. Stops if one of them has changed |
| `system_crypto/` | Lets the backup reader use macOS's own encryption instead of pycryptodome |
| `entitlements.plist` | What the sandbox lets the app do |
| `probe.py`, `folders.py`, `photos.py` | Test what works in the sandbox, and that chosen folders stay open after a restart |
| `by_hand.py` | Uses the finished app like a person: clicks, chooses folders in the system's own windows, asks a question, quits, and opens it again |
| `pictures.py` | Takes the App Store pictures, with a made-up life |
| `hands.py` | The eyes and hands of those two |
| `check_app.py` | Looks for what Apple is known to refuse |
| `apple.py` | Gets the certificates and the profile from Apple. Never revokes one |
| `sign.sh` | Signs and packs the app. Without certificates it's a rehearsal |
| `upload.sh` | Runs `apple.py` and `sign.sh`, asks Apple to check the app, and sends it |

GitHub's Macs have Apple's privacy protection turned off, so an app there can read Messages without being allowed to. That's why someone tries it on their own Mac, through TestFlight, before it's released.
