"""Generate circular search/site favicons without changing PWA or app icons."""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public" / "launch-glass-logo-v46.webp"
PUBLIC = ROOT / "public"
VERSION = "v47"
LEGACY_VERSIONS = ("v46", "v45", "v43", "v42", "v41", "v40", "v39", "v38")
SIZES = (16, 32, 48, 64, 192, 512)
SUPERSAMPLE = 4
ICON_SCALE = 1.0
CIRCLE_BACKGROUND = (255, 255, 255, 255)


def save_image(image: Image.Image, path: Path, **options) -> None:
    temporary = path.with_name(f"{path.stem}.tmp{path.suffix}")
    image.save(temporary, **options)
    temporary.replace(path)


def circular_icon(size: int) -> Image.Image:
    high_size = size * SUPERSAMPLE
    content_size = round(high_size * ICON_SCALE)
    fitted = ImageOps.fit(
        Image.open(SOURCE).convert("RGBA"),
        (content_size, content_size),
        method=Image.Resampling.LANCZOS,
    )
    icon = Image.new("RGBA", (high_size, high_size), CIRCLE_BACKGROUND)
    icon.alpha_composite(fitted, ((high_size - content_size) // 2, (high_size - content_size) // 2))
    mask = Image.new("L", (high_size, high_size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, high_size - 1, high_size - 1), fill=255)
    icon.putalpha(ImageChops.multiply(icon.getchannel("A"), mask))
    return icon.resize((size, size), Image.Resampling.LANCZOS)


def save_icon(path: Path, size: int) -> None:
    save_image(circular_icon(size), path, optimize=True)


for version in (*LEGACY_VERSIONS, VERSION):
    for size in SIZES:
        save_icon(PUBLIC / f"site-favicon-{size}-{version}.png", size)

for size in (16, 32):
    save_icon(PUBLIC / f"favicon-{size}x{size}.png", size)
save_icon(PUBLIC / "favicon.png", 64)

ico = circular_icon(64)
for path in (
    PUBLIC / "favicon.ico",
    *(PUBLIC / f"site-favicon-{version}.ico" for version in (*LEGACY_VERSIONS, VERSION)),
):
    save_image(ico, path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
