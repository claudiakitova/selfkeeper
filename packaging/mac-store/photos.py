"""Two made-up photos for the probe: the same picture as .jpg and .heic, taken sideways like an iPhone does, with a day and a
place in Lisbon. Runs on a Mac (sips makes the .heic). python packaging/mac-store/photos.py FOLDER"""
import subprocess
import sys
from pathlib import Path

from PIL import Image

folder = Path(sys.argv[1])
folder.mkdir(parents=True, exist_ok=True)
picture = Image.new("RGB", (640, 480), (200, 60, 50))
picture.paste((40, 90, 200), (0, 0, 320, 240))
picture.paste((40, 160, 80), (320, 240, 640, 480))
exif = Image.Exif()
exif[0x0112] = 6  # turned: the picture is shown 480 wide and 640 high
exif.get_ifd(0x8769)[36867] = "2023:07:15 12:30:00"
gps = exif.get_ifd(0x8825)
gps[1], gps[2], gps[3], gps[4] = "N", (38.0, 42.0, 36.0), "W", (9.0, 8.0, 24.0)
picture.save(folder / "turned.jpg", quality=95, exif=exif)
subprocess.run(["sips", "-s", "format", "heic", str(folder / "turned.jpg"), "--out", str(folder / "turned.heic")], check=True, capture_output=True)
