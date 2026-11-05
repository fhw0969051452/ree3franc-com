"""Derive install icons and compatibility favicons from the intact original logo."""
import argparse
from pathlib import Path
from PIL import Image, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True, help="Original branding image, never an AI cut-out")
args = parser.parse_args()
source = Image.open(args.source).convert("RGB")
public = Path("public")

def icon(size):
    # Contain the complete source, preserving proportions and its native background.
    fitted = ImageOps.contain(source, (size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (size, size), source.getpixel((0, 0)))
    canvas.paste(fitted, ((size-fitted.width)//2, (size-fitted.height)//2))
    return canvas

for size in (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024):
    for version in ("v29", "v28"):
        icon(size).save(public / f"central-app-{size}-{version}.png", optimize=True)
for size in (192, 512):
    for version in ("v29", "v28"):
        icon(size).save(public / f"central-app-maskable-{size}-{version}.png", optimize=True)
icon(64).save(public / "favicon.png", optimize=True)
icon(64).save(public / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
source.save(public / "trailer-card-logo.jpg", quality=95)
for name, size in (("apple-touch-icon.png", 180), ("favicon-16x16.png",16), ("favicon-32x32.png",32)):
    icon(size).save(public / name, optimize=True)
print("Original intact logo: versioned and compatible icons generated")
