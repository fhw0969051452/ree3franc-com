"""Generate the v34 app icons and v2 iOS launch images from the glass-logo source."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw


parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True, help="Pristine square glass-logo image")
args = parser.parse_args()

public = Path("public")
source = Image.open(args.source).convert("RGB")
side = min(source.size)
margin = round(side * 0.12)
left = (source.width - side) // 2 + margin
top = (source.height - side) // 2 + margin
tile = source.crop((left, top, left + side - 2 * margin, top + side - 2 * margin))


def save_icon(path: Path, size: int) -> None:
    tile.resize((size, size), Image.Resampling.LANCZOS).save(path, optimize=True)


sizes = (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024)
for size in sizes:
    save_icon(public / f"central-app-{size}-v34.png", size)
for size in (192, 512):
    save_icon(public / f"central-app-maskable-{size}-v34.png", size)

# Keep legacy, unversioned paths current while older static pages are regenerated.
for name, size in (
    ("favicon.png", 64),
    ("apple-touch-icon.png", 180),
    ("favicon-16x16.png", 16),
    ("favicon-32x32.png", 32),
):
    save_icon(public / name, size)
for name, size in (
    ("favicon-16.png", 16),
    ("favicon-32.png", 32),
    ("favicon-180.png", 180),
    ("favicon-192.png", 192),
    ("favicon-512.png", 512),
    ("apple-touch-icon.png", 180),
):
    save_icon(public / "icons" / name, size)
for size in sizes:
    save_icon(public / f"ree3franc-icon-{size}.png", size)
for size in (180, 192, 512):
    save_icon(public / f"ree3franc-pwa-icon-{size}.png", size)
save_icon(public / "ree3franc-icon-maskable-512.png", 512)
for path in (public / "favicon.ico", public / "icons" / "favicon.ico"):
    tile.resize((64, 64), Image.Resampling.LANCZOS).save(
        path, sizes=[(16, 16), (32, 32), (48, 48), (64, 64)]
    )

launch_sizes = (
    (1320, 2868), (1206, 2622), (1290, 2796), (1179, 2556),
    (1284, 2778), (1170, 2532), (1125, 2436), (1242, 2688),
    (828, 1792), (750, 1334), (1242, 2208), (640, 1136),
)
for width, height in launch_sizes:
    logo_size = min(round(width * 0.72), round(height * 0.38))
    logo = tile.resize((logo_size, logo_size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (logo_size, logo_size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, logo_size - 1, logo_size - 1),
        radius=round(logo_size * 0.23),
        fill=255,
    )
    logo.putalpha(mask)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 255))
    canvas.alpha_composite(
        logo,
        ((width - logo_size) // 2, (height - logo_size) // 2),
    )
    canvas.convert("RGB").save(
        public / f"ios-launch-{width}x{height}-v2.png", optimize=True
    )

print("Generated v34 icons, compatible legacy icons, and black v2 iOS launch images.")
