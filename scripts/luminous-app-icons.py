"""Restore the intact glass-logo icons without adding any dark border."""
import argparse
import re
from pathlib import Path
from PIL import Image, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument('--source', required=True, help='Pristine glass logo, before luminous rim')
args = parser.parse_args()
source = Image.open(args.source).convert('RGBA')
public = Path('public')
master = source.convert('RGB')

def icon(n, maskable=False):
    if not maskable:
        fitted = ImageOps.contain(master, (n, n), Image.Resampling.LANCZOS)
        canvas = Image.new('RGB', (n, n), master.getpixel((0, 0)))
        canvas.paste(fitted, ((n-fitted.width)//2, (n-fitted.height)//2))
        return canvas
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