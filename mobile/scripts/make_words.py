"""Writes the small checker's word list (tokenizer.json) as the app reads it (src/core/wordpieces.ts): how many pieces, how likely each one
is, then the pieces, one a line.

    python scripts/make_words.py tokenizer.json assets/words.bin
"""

import json
import struct
import sys
from pathlib import Path

source, target = map(Path, sys.argv[1:3])
vocab = json.loads(source.read_text(encoding="utf-8"))["model"]["vocab"]
if any("\n" in piece for piece, _ in vocab):
    raise SystemExit("A piece with a line break in it: the list can't be written one a line.")
target.write_bytes(
    struct.pack("<I", len(vocab)) + struct.pack(f"<{len(vocab)}f", *(how for _, how in vocab)) + "\n".join(piece for piece, _ in vocab).encode("utf-8")
)
print(len(vocab), "pieces,", target.stat().st_size, "bytes")
