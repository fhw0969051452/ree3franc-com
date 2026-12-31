"""Derive install icons and compatibility favicons from the intact original logo."""
import argparse
from pathlib import Path
from PIL import Image, ImageOps

def save_icon(image, path, **options):
    temporary = path.with_name(f"{path.stem}.tmp{path.suffix}")
    image.save(temporary, **options)
    temporary.replace(path)

parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True, help="Original branding image, never an AI cut-out")
parser.add_argument("--version", help="Generate one version instead of the legacy v29/v28 pair")
parser.add_argument("--compat-version", action="append", default=[], help="Also update a legacy versioned URL")
parser.add_argument("--update-apple-touch-icon", action="store_true", help="Refresh the unversioned iOS icon")
args = parser.parse_args()
source = Image.open(args.source).convert("RGB")
public = Path("public")

def icon(size):
    # Contain the complete source, preserving proportions and its native background.
    fitted = ImageOps.contain(source, (size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (size, size), source.getpixel((0, 0)))
    canvas.paste(fitted, ((size-fitted.width)//2, (size-fitted.height)//2))
    return canvas

def maskable_icon(size):
    inner_size = round(size * 0.8)
    inner = icon(inner_size)
    canvas = Image.new("RGB", (size, size), source.getpixel((0, 0)))
    canvas.paste(inner, ((size-inner_size)//2, (size-inner_size)//2))
    return canvas

versions = ("v29", "v28") if args.version is None else (args.version, *args.compat_version)
for size in (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024):
    for version in versions:
        save_icon(icon(size), public / f"central-app-{size}-{version}.png", optimize=True)
for size in (192, 512):
    for version in versions:
        save_icon(maskable_icon(size), public / f"central-app-maskable-{size}-{version}.png", optimize=True)

if args.version is None:
    save_icon(icon(64), public / "favicon.png", optimize=True)
    save_icon(icon(64), public / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    save_icon(source, public / "trailer-card-logo.jpg", quality=95)
    for name, size in (("favicon-16x16.png",16), ("favicon-32x32.png",32)):
        save_icon(icon(size), public / name, optimize=True)
if args.version is None or args.update_apple_touch_icon:
    save_icon(icon(180), public / "apple-touch-icon.png", optimize=True)
print("Original intact logo: versioned and compatible icons generated")
