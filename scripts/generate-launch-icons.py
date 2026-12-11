"""Generate app icons and colorful, framed iOS launch images from the glass logo."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True, help="Pristine square glass-logo image")
parser.add_argument("--source-is-tile", action="store_true", help="Source is already cropped to the square logo")
parser.add_argument("--launch-only", action="store_true", help="Generate iOS launch images without rewriting app icons")
args = parser.parse_args()

public = Path("public")
source = Image.open(args.source).convert("RGB")
if args.source_is_tile:
    tile = source
else:
    side = min(source.size)
    margin = round(side * 0.12)
    left = (source.width - side) // 2 + margin
    top = (source.height - side) // 2 + margin
    tile = source.crop((left, top, left + side - 2 * margin, top + side - 2 * margin))


def save_icon(path: Path, size: int) -> None:
    tile.resize((size, size), Image.Resampling.LANCZOS).save(path, optimize=True)


if not args.launch_only:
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


def launch_background(width: int, height: int) -> Image.Image:
    colors = ((255, 217, 194), (255, 194, 220), (201, 245, 228))
    gradient = Image.new("RGB", (1, 256))
    draw = ImageDraw.Draw(gradient)
    for y in range(256):
        progress = y / 255
        start, end, amount = (
            (colors[0], colors[1], progress / 0.45)
            if progress < 0.45
            else (colors[1], colors[2], (progress - 0.45) / 0.55)
        )
        draw.point(
            (0, y),
            fill=tuple(round(a + (b - a) * amount) for a, b in zip(start, end)),
        )

    size = (96, 160)
    background = gradient.resize(size, Image.Resampling.BICUBIC).convert("RGBA")
    glows = Image.new("RGBA", size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glows)
    for center, color in (
        ((10, 25), (255, 79, 160, 110)),
        ((86, 35), (255, 154, 60, 105)),
        ((20, 145), (22, 214, 160, 105)),
        ((84, 125), (139, 92, 246, 100)),
    ):
        glow_draw.ellipse(
            (center[0] - 75, center[1] - 75, center[0] + 75, center[1] + 75),
            fill=color,
        )
    glows = glows.filter(ImageFilter.GaussianBlur(24)).resize(
        (width, height), Image.Resampling.BICUBIC
    )
    background = background.resize((width, height), Image.Resampling.BICUBIC)
    return Image.alpha_composite(background, glows)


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
    padding = round(logo_size * 0.045)
    frame_size = logo_size + padding * 2
    frame = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle(
        (0, 0, frame_size - 1, frame_size - 1),
        radius=round(frame_size * 0.27),
        fill=(0, 0, 0, 235),
        outline=(255, 255, 255, 220),
        width=max(4, round(logo_size * 0.012)),
    )
    frame.alpha_composite(logo, (padding, padding))
    canvas = launch_background(width, height)
    canvas.alpha_composite(
        frame,
        ((width - frame_size) // 2, (height - frame_size) // 2),
    )
    canvas.convert("RGB").save(
        public / f"ios-launch-{width}x{height}-v3.png", optimize=True
    )

print("Generated colorful, black-framed v3 iOS launch images.")
