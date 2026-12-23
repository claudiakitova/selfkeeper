"""Irene's made-up life as the demo had it until August 2025 (tests/irene-2025.zip), for the tests that check exact answers.
The demo itself goes on (demo/make_demo.py adds months at its end), and these answers must not move with it."""
import atexit
import shutil
import tempfile
import zipfile
from pathlib import Path


def folder():
    """The exports, unpacked once for this run."""
    global _folder
    if _folder is None:
        _folder = Path(tempfile.mkdtemp(prefix="irene-2025-"))
        atexit.register(shutil.rmtree, _folder, ignore_errors=True)
        with zipfile.ZipFile(Path(__file__).resolve().parent / "irene-2025.zip") as archive:
            archive.extractall(_folder)
    return _folder


_folder = None
