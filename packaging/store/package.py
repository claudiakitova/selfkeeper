#!/usr/bin/env python3
"""Lays out the Microsoft Store package from the app PyInstaller made: python packaging/store/package.py dist/Selfkeeper dist/store

It copies the app, draws the icons from toolkit/selfkeeper/icon.png and fills in AppxManifest.xml. On Windows,
.github/workflows/release.yml then packs the folder with Microsoft's makepri and makeappx. The Store signs it.

identity.json has test values until the app's name is reserved. Then its three values come from Partner Center →
the app → Product identity: Package/Identity/Name, Package/Identity/Publisher and PublisherDisplayName.
"""
import json
import shutil
import sys
import tomllib
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def store_version(version):
    """0.2.2 becomes 1.2.2.0. The Store takes no version that starts with 0 and keeps the fourth number for itself,
    so the first number is always one more than the app's own, and a newer app is always a newer package."""
    major, minor, patch = (int(part) for part in version.split("."))
    return f"{major + 1}.{minor}.{patch}.0"


def manifest(version, identity):
    text = (HERE / "AppxManifest.xml").read_text(encoding="utf-8")
    for word, value in {**identity, "version": store_version(version)}.items():
        text = text.replace("{" + word + "}", escape(value, {'"': "&quot;"}))
    return text


def icons(folder):
    from PIL import Image
    folder.mkdir(parents=True)
    icon = Image.open(ROOT / "toolkit" / "selfkeeper" / "icon.png").convert("RGBA")

    def draw(name, size):
        icon.resize((size, size), Image.LANCZOS).save(folder / name)

    for name, size in (("StoreLogo", 50), ("Square44x44Logo", 44), ("Square150x150Logo", 150)):
        draw(f"{name}.png", size)
        draw(f"{name}.scale-200.png", size * 2)
    for size in (16, 24, 32, 48, 256):  # the taskbar and the Start menu, without a colored plate behind the icon
        draw(f"Square44x44Logo.targetsize-{size}.png", size)
        draw(f"Square44x44Logo.targetsize-{size}_altform-unplated.png", size)
        draw(f"Square44x44Logo.targetsize-{size}_altform-lightunplated.png", size)


def lay_out(app, out):
    app, out = Path(app), Path(out)
    if not (app / "Selfkeeper.exe").is_file():
        sys.exit(f"There's no Selfkeeper.exe in {app}. Build the app first.")
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(app, out)
    icons(out / "Assets")
    version = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))["project"]["version"]
    identity = json.loads((HERE / "identity.json").read_text(encoding="utf-8"))
    (out / "AppxManifest.xml").write_text(manifest(version, identity), encoding="utf-8")


if __name__ == "__main__":
    lay_out(*sys.argv[1:3])
