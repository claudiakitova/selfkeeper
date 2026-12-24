"""The desktop behind the App Store pictures: warm paper with the rings of the app's icon, very faint. Drawn here, so it's ours.

    python packaging/mac-store/tools/backdrop.py backdrop.png [width height]    # needs Pillow and numpy
"""
import sys

import numpy
from PIL import Image

TOP, BOTTOM = (222, 200, 172), (176, 122, 96)  # sand to clay, between the page's paper and its red


def draw(width=2880, height=1800):
    y, x = numpy.mgrid[0:height, 0:width].astype(numpy.float32)
    down = (0.35 * x / width + 0.65 * y / height)[..., None]
    picture = numpy.array(TOP, numpy.float32) * (1 - down) + numpy.array(BOTTOM, numpy.float32) * down
    unit = width / 1440
    dx, dy = x / unit - 1130, y / unit - 560
    around = numpy.arctan2(dy, dx)
    ring = numpy.hypot(dx, dy) * (1 + 0.012 * numpy.sin(3 * around + 0.6) + 0.007 * numpy.sin(5 * around + 2))  # trees aren't round
    step = 46
    away = numpy.abs((ring + step / 2) % step - step / 2)
    number = numpy.round(ring / step)
    line = numpy.clip(1.6 + 0.9 * numpy.sin(number * 1.7) - away + 0.5, 0, 1) * (number > 0)
    picture += (255 - picture) * (line * 0.10)[..., None]
    picture += numpy.random.default_rng(1).uniform(-0.5, 0.5, picture.shape)  # hides the steps between the shades
    return Image.fromarray(picture.round().clip(0, 255).astype(numpy.uint8))


if __name__ == "__main__":
    size = [int(value) for value in sys.argv[2:4]] or [2880, 1800]
    draw(*size).save(sys.argv[1])
