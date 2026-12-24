"""Is there text in this picture of the screen?"""
from PIL import Image


def dark_pixels(file):
    """How many dark pixels are where a page's text would be; 0 when that part of the picture is dark as a whole (no window there)."""
    image = Image.open(file).convert("L")
    wide, high = image.size
    shades = image.crop((int(wide * .06), int(high * .12), int(wide * .94), int(high * .88))).histogram()
    dark = sum(shades[:110])
    return 0 if dark > sum(shades) / 2 else dark
