# The Mac App Store version

Built by [`mac-store.yml`](../../.github/workflows/mac-store.yml) from the same code as the Mac download. Apple keeps store apps in a sandbox, so in it:

- The app opens only its own files, Downloads, and folders the person chooses. It remembers them (`toolkit/selfkeeper/macstore.py`).
- The page goes to a folder the person chooses once, because the app can't write next to the exports folder.
- iPhone backups, Messages and Contacts: the person opens the folder in a window. Calls from the Mac aren't copied.
- Google Gemini is left out, so the store version sends nothing to anyone.
- The face models come inside the app. A store app may not download parts of itself.
- iPhone photos are read by macOS, and OpenCV is built without video. The usual packages bring x264 and x265, whose license (GPL) doesn't fit the App Store.
- `no_private_calls.py` takes out calls in pywebview that Apple doesn't publish.

`probe.py`, `folders.py` and `photos.py` test it on GitHub's Mac. They aren't in the app.

`sign.sh` signs and packs it for Apple. The steps to the store are in [docs/mac-app-store.md](../../docs/mac-app-store.md), and the texts in [listing.md](listing.md).
