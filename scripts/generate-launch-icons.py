"""Generate rounded-square app icons and framed iOS launch images from the glass logo."""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True, help="Pristine square glass-logo image")
parser.add_argument("--source-is-tile", action="store_true", help="Source is already cropped to the square logo")
parser.add_argument("--launch-only", action="store_true", help="Generate iOS launch images without rewriting app icons")
parser.add_argument("--launch-version", default="v4", help="Version suffix for generated iOS launch images")
parser.add_argument("--launch-logo-output", type=Path, help="Optional path for a white-backed launch logo")
args = parser.parse_args()

public = Path("public")
source = Image.open(args.source).convert("RGB")
if args.source_is_tile:
    edge_trim = round(min(source.size) * 0.035)
    tile = source.crop(
        (edge_trim, edge_trim, source.width - edge_trim, source.height - edge_trim)
    )
else:
    side = min(source.size)
    margin = round(side * (0.15 if args.launch_only else 0.12))
    left = (source.width - side) // 2 + margin
    top = (source.height - side) // 2 + margin
    tile = source.crop((left, top, left + side - 2 * margin, top + side - 2 * margin))

launch_tile = tile
icon_tile = tile


def render_icon(size: int) -> Image.Image:
    icon = icon_tile.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, size - 1, size - 1),
        radius=round(size * 0.10),
        fill=255,
    )
    icon.putalpha(mask)
    return icon


def save_icon(path: Path, size: int) -> None:
    render_icon(size).save(path, optimize=True)

def save_maskable_icon(path: Path, size: int) -> None:
    padded = Image.new("RGB", (size, size), icon_tile.getpixel((0, 0)))
    inner_size = round(size * 0.8)
    inner = render_icon(inner_size)
    padded.paste(inner, ((size - inner_size) // 2,) * 2, inner)
    padded.save(path, optimize=True)


if not args.launch_only:
    sizes = (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024)
    for size in sizes:
        save_icon(public / f"central-app-{size}-v37.png", size)
    for size in (192, 512):
        save_maskable_icon(public / f"central-app-maskable-{size}-v37.png", size)

    for version in (28, 31, 32, 33, 35):
        for size in sizes:
            save_icon(public / f"central-app-{size}-v{version}.png", size)
        for size in (192, 512):
            save_maskable_icon(public / f"central-app-maskable-{size}-v{version}.png", size)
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
    save_maskable_icon(public / "ree3franc-icon-maskable-512.png", 512)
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
    colors = ((255, 255, 255), (254, 253, 255), (255, 255, 255))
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
        ((10, 25), (255, 133, 186, 24)),
        ((86, 35), (170, 190, 255, 22)),
        ((20, 145), (255, 201, 152, 20)),
        ((84, 125), (170, 239, 220, 18)),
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


if args.launch_logo_output:
    logo_size = 1024
    logo = launch_tile.resize((logo_size, logo_size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (logo_size, logo_size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, logo_size - 1, logo_size - 1),
        radius=round(logo_size * 0.30),
        fill=255,
    )
    logo.putalpha(mask)
    white_backing = Image.new("RGBA", (logo_size, logo_size), (255, 255, 255, 255))
    white_backing.alpha_composite(logo)
    args.launch_logo_output.parent.mkdir(parents=True, exist_ok=True)
    white_backing.convert("RGB").save(args.launch_logo_output, optimize=True)


for width, height in launch_sizes:
    logo_size = min(round(width * 0.82), round(height * 0.42))
    logo = launch_tile.resize((logo_size, logo_size), Image.Resampling.LANCZOS).convert("RGBA")
    mask = Image.new("L", (logo_size, logo_size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, logo_size - 1, logo_size - 1),
        radius=round(logo_size * 0.30),
        fill=255,
    )
    logo.putalpha(mask)
    canvas = launch_background(width, height)
    canvas.alpha_composite(
        logo,
        ((width - logo_size) // 2, (height - logo_size) // 2),
    )
    inset = max(12, round(min(width, height) * 0.02))
    bounds = (inset, inset, width - inset - 1, height - inset - 1)
    radius = max(18, round(min(width, height) * 0.06))
    draw = ImageDraw.Draw(canvas, "RGBA")
    draw.rounded_rectangle(
        bounds,
        radius=radius,
        outline=(255, 255, 255, 190),
        width=max(10, round(min(width, height) * 0.018)),
    )
    draw.rounded_rectangle(
        bounds,
        radius=radius,
        outline=(173, 194, 255, 125),
        width=max(6, round(min(width, height) * 0.009)),
    )
    draw.rounded_rectangle(
        bounds,
        radius=radius,
        outline=(255, 255, 255, 240),
        width=max(2, round(min(width, height) * 0.003)),
    )
    canvas.convert("RGB").save(
        public / f"ios-launch-{width}x{height}-{args.launch_version}.png", optimize=True
    )

if args.launch_only:
    print(f"Generated white glass {args.launch_version} iOS launch images.")
else:
    print(f"Generated v37 install icons and white glass {args.launch_version} iOS launch images.")
