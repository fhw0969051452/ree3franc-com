"""Génère les icônes PWA v28 à partir du logo du menu (fond nacré, style iOS premium)."""
from PIL import Image, ImageDraw, ImageFilter

SRC = "scripts/assets/menu-logo-frame.jpg"
S = 2048
V = "v28"


def rr_mask(size, ratio=0.2237):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * ratio), fill=255)
    return m


def pearl_bg(size):
    img = Image.new("RGBA", (size, size), (249, 247, 243, 255))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        d.line([(0, y), (size, y)], fill=(int(252 - 18 * t), int(249 - 16 * t), int(244 - 20 * t), 255))
    return img


def inner_art(size, small=False):
    src = Image.open(SRC).convert("RGBA")
    side = int(size * (0.98 if small else 0.87))
    x = (size - side) // 2
    y = (size - side) // 2
    art = src.resize((side, side), Image.LANCZOS)
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (side + 140, side + 140), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((70, 90, side + 60, side + 80), radius=int(side * 0.2), fill=(48, 42, 38, 58))
    shadow = shadow.filter(ImageFilter.GaussianBlur(22))
    layer.paste(shadow, (x - 70, y - 70), shadow)
    layer.paste(art, (x, y), rr_mask(side, 0.205))
    return layer


def build_icon(out_size, alpha=True):
    canvas = pearl_bg(S)
    canvas.alpha_composite(inner_art(S, small=out_size <= 64))
    ring = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(ring).rounded_rectangle((26, 26, S - 26, S - 26), radius=int(S * 0.213), outline=(255, 255, 255, 225), width=max(3, int(S * 0.007)))
    canvas.alpha_composite(ring)
    gloss = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gloss)
    for y in range(int(S * 0.5)):
        gd.line([(0, y), (S, y)], fill=(255, 255, 255, int(55 * (1 - y / (S * 0.5)))))
    canvas.alpha_composite(gloss)
    if alpha:
        canvas.putalpha(rr_mask(S))
    else:
        canvas = canvas.convert("RGB")
    return canvas.resize((out_size, out_size), Image.LANCZOS)

for n in (16, 32, 48, 64, 96, 128, 192, 256, 384, 512, 1024):
    build_icon(n, alpha=True).save(f"public/central-app-{n}-{V}.png", optimize=True)
for n in (192, 512):
    build_icon(n, alpha=False).save(f"public/central-app-maskable-{n}-{V}.png", optimize=True)
build_icon(180, alpha=False).save(f"public/central-app-180-{V}.png", optimize=True)
build_icon(512, alpha=True).save("public/favicon.png", optimize=True)
print("icons v28 generated")
