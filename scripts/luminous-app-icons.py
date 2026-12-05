"""Bake the shop's luminous rim into icons from a pristine glass-logo source."""
import argparse
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument('--source', required=True, help='Pristine glass logo, before luminous rim')
args = parser.parse_args()
source = Image.open(args.source).convert('RGBA')
public = Path('public')
size = 1024
canvas = Image.new('RGBA', (size, size), (14, 24, 32, 255))
for color, inset, radius in [((124, 58, 237, 160), 32, 34), ((45, 212, 191, 220), 46, 18)]:
    glow = Image.new('RGBA', (size, size))
    ImageDraw.Draw(glow).rounded_rectangle((inset, inset, size-inset-1, size-inset-1), radius=238, outline=color, width=20)
    canvas = Image.alpha_composite(canvas, glow.filter(ImageFilter.GaussianBlur(radius)))
tile = ImageOps.contain(source, (912, 912), Image.Resampling.LANCZOS)
mask = Image.new('L', tile.size)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, tile.width-1, tile.height-1), radius=220, fill=255)
canvas.paste(tile, ((size-tile.width)//2, (size-tile.height)//2), mask)
draw = ImageDraw.Draw(canvas)
draw.rounded_rectangle((55, 55, 968, 968), radius=222, outline=(255, 255, 255, 235), width=5)
master = canvas.convert('RGB')

def icon(n, maskable=False):
    if not maskable:
        return master.resize((n, n), Image.Resampling.LANCZOS)
    padded = Image.new('RGB', (n, n), master.getpixel((0, 0)))
    inner = master.resize((round(n*.8),)*2, Image.Resampling.LANCZOS)
    padded.paste(inner, ((n-inner.width)//2,)*2)
    return padded

targets = set(public.glob('central-app-*.png')) | set(public.glob('ree3franc-*icon*.png'))
targets |= set(public.glob('favicon*.png')) | set(public.glob('favicon*.ico'))
targets |= {public/'apple-touch-icon.png'}
targets |= set((public/'icons').glob('favicon-*.png')) | {(public/'icons')/'apple-touch-icon.png', (public/'icons')/'favicon.ico'}
for n in (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024):
    targets.add(public/f'central-app-{n}-v32.png')
for n in (192, 512):
    targets.add(public/f'central-app-maskable-{n}-v32.png')
for path in sorted(targets):
    if path.exists():
        with Image.open(path) as previous:
            n = previous.width
    else:
        match = re.search(r'(\d+)-v32', path.name)
        if not match:
            continue
        n = int(match.group(1))
    output = icon(n, 'maskable' in path.name)
    if path.suffix == '.ico':
        icon(64).save(path, sizes=[(16,16), (32,32), (48,48), (64,64)])
    else:
        output.save(path, optimize=True)
print(f'{len(targets)} install and compatibility icons updated')