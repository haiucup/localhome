"""Membuat 8 background dan ikon Localhome. Semua digambar dari kode, jadi bebas masalah lisensi.

Butuh Python dengan Pillow:  python3 scripts/make-images.py
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

PUBLIC = Path(__file__).resolve().parent.parent / "public"
W, H = 1920, 1080

# (langit atas, langit bawah, bukit jauh, bukit dekat, posisi x matahari/bulan, posisi y, warnanya)
SCENES = [
    ("#16213e", "#e07a5f", "#7a4b63", "#1b1b2f", 0.72, 0.52, "#ffd9a0"),
    ("#0b132b", "#3a506b", "#2b3f5c", "#0a1020", 0.24, 0.24, "#f1f5ff"),
    ("#1d4e6b", "#a8d5c2", "#5b9a94", "#12343b", 0.66, 0.34, "#fff6d6"),
    ("#2d1b4e", "#d16ba5", "#7d4588", "#1a1030", 0.34, 0.50, "#ffe3ec"),
    ("#123524", "#8fb996", "#4c7a5b", "#0c2118", 0.78, 0.28, "#fbffe0"),
    ("#3b1f2b", "#e8a87c", "#9c5a4f", "#24131b", 0.48, 0.54, "#fff0cf"),
    ("#0f2a43", "#6fa8c9", "#3f718f", "#0a1c2e", 0.18, 0.32, "#ffffff"),
    ("#1a1a2e", "#5c5470", "#433d5c", "#11111f", 0.82, 0.22, "#e9e4ff"),
]


def ridge(rng, base, height):
    """Garis bukit: jumlah beberapa gelombang sinus acak."""
    waves = [(n * rng.uniform(0.6, 1.3), rng.uniform(0, math.tau), n**1.35) for n in range(1, 7)]
    return [
        (x, (base - height * sum(math.sin(x / W * math.tau * f + p) / d for f, p, d in waves)) * H)
        for x in range(0, W + 8, 8)
    ]


def mix(a, b, amount):
    return Image.blend(Image.new("RGB", (1, 1), a), Image.new("RGB", (1, 1), b), amount).getpixel((0, 0))


def scene(index, spec):
    top, bottom, far, near, sun_x, sun_y, sun = spec
    rng = random.Random(index + 7)
    fade = Image.linear_gradient("L").resize((W, H), Image.Resampling.BICUBIC)
    image = Image.composite(Image.new("RGB", (W, H), bottom), Image.new("RGB", (W, H), top), fade)

    x, y = int(sun_x * W), int(sun_y * H)
    glow = Image.new("L", (W, H), 0)
    halo = Image.radial_gradient("L").resize((1500, 1500), Image.Resampling.BICUBIC)
    glow.paste(halo.point(lambda v: int(max(0, 1 - v / 175) ** 1.6 * 130)), (x - 750, y - 750))
    image.paste(sun, (0, 0), glow)

    # Bentuk digambar 2x lebih besar lalu diperkecil supaya tepinya halus.
    disc = Image.new("L", (W * 2, H * 2), 0)
    ImageDraw.Draw(disc).ellipse([2 * v for v in (x - 60, y - 60, x + 60, y + 60)], fill=255)
    image.paste(sun, (0, 0), disc.resize((W, H), Image.Resampling.LANCZOS))

    for layer in range(5):
        line = ridge(rng, 0.62 + layer * 0.085, 0.035 + layer * 0.004)
        hill = Image.new("L", (W * 2, H * 2), 0)
        points = [(px * 2, py * 2) for px, py in line] + [(W * 2 + 16, H * 2), (0, H * 2)]
        ImageDraw.Draw(hill).polygon(points, fill=255)
        image.paste(mix(far, near, layer / 4), (0, 0), hill.resize((W, H), Image.Resampling.LANCZOS))

    # Sedikit derau mencegah gradasi terlihat bergaris.
    noise = Image.effect_noise((W, H), 12).convert("RGB")
    return Image.blend(image, ImageChops.overlay(image, noise), 0.25)


def icon():
    size = 512
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((32, 32, 480, 480), 104, fill="#0f766e")
    draw.line([(132, 262), (256, 146), (380, 262)], fill="white", width=40, joint="curve")
    for x, y in ((132, 262), (256, 146), (380, 262)):
        draw.ellipse((x - 20, y - 20, x + 20, y + 20), fill="white")
    for x, color in ((196, "white"), (316, "#5eead4")):
        draw.ellipse((x - 34, 316, x + 34, 384), fill=color)
    return image.resize((128, 128), Image.Resampling.LANCZOS)


for number, spec in enumerate(SCENES, 1):
    path = PUBLIC / "backgrounds" / f"{number}.webp"
    scene(number, spec).save(path, quality=82, method=6)
    print(path.name, path.stat().st_size // 1024, "KB")
icon().save(PUBLIC / "icons" / "128.png", optimize=True)
