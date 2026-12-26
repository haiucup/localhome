"""Membuat logo kecil untuk tema terang dan gelap dari public/logo/Logo.png.

Butuh Python dengan Pillow:  python3 scripts/make-logo.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HEIGHT = 96

logo = Image.open(ROOT / "public/logo/Logo.png").convert("RGBA")
alpha = logo.getchannel("A")
logo = logo.crop(alpha.point(lambda a: 255 if a > 128 else 0).getbbox())

# "Local" berwarna biru tua dan tidak terbaca di kartu gelap, jadi diputihkan.
dark = Image.new("RGBA", logo.size, "white")
is_navy = logo.getchannel("B").point(lambda b: 255 if b < 150 else 0)
dark = Image.composite(dark, logo, is_navy)
dark.putalpha(logo.getchannel("A"))

size = (round(logo.width * HEIGHT / logo.height), HEIGHT)
for name, image in (("logo-light", logo), ("logo-dark", dark)):
    image.resize(size, Image.Resampling.LANCZOS).save(ROOT / f"src/assets/{name}.webp", quality=90)
print(size)
