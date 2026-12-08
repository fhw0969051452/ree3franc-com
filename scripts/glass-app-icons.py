"""Lay a clear domed glass bulb over the intact v30 logo tile (logo kept whole, no recolouring)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
pub = Path("public")
base = Image.open(pub / "central-app-1024-v33.png").convert("RGBA").resize((1024, 1024), Image.LANCZOS)
S = 1024
def layer(): return Image.new("RGBA", (S, S), (0, 0, 0, 0))
def blur(im, r): return im.filter(ImageFilter.GaussianBlur(r))
out = base.copy()
# inner edge shading: darker rim + light rim makes the face read as convex glass
edge = layer(); d = ImageDraw.Draw(edge)
for i in range(60):
    a = int(70 * (1 - i / 60) ** 2)
    d.rounded_rectangle([i, i, S - 1 - i, S - 1 - i], radius=230 - i, outline=(10, 30, 40, a), width=1)
out = Image.alpha_composite(out, blur(edge, 6))
rim = layer(); d = ImageDraw.Draw(rim)
d.rounded_rectangle([14, 14, S - 15, S - 15], radius=220, outline=(255, 255, 255, 210), width=10)
out = Image.alpha_composite(out, blur(rim, 4))
# big top gloss arc
gl = layer(); d = ImageDraw.Draw(gl)
d.ellipse([-120, -620, S + 120, 470], fill=(255, 255, 255, 120))
mask = layer(); ImageDraw.Draw(mask).rounded_rectangle([40, 40, S - 41, S - 41], radius=200, fill=(255, 255, 255, 255))
gl.putalpha(ImageChops.multiply(gl.getchannel("A"), mask.getchannel("A")))
grad = Image.linear_gradient("L").resize((S, S)).point(lambda v: 255 - v)
gl.putalpha(ImageChops.multiply(gl.getchannel("A"), grad))
out = Image.alpha_composite(out, blur(gl, 8))
# specular end caps and bottom reflection
sp = layer(); d = ImageDraw.Draw(sp)
d.ellipse([80, 90, 330, 190], fill=(255, 255, 255, 200))
d.ellipse([160, S - 120, S - 160, S - 60], fill=(255, 255, 255, 90))
out = Image.alpha_composite(out, blur(sp, 18))
out = out.convert("RGB")
for size in (16, 32, 48, 64, 96, 128, 180, 192, 256, 384, 512, 1024):
    out.resize((size, size), Image.LANCZOS).save(pub / f"central-app-{size}-v31.png", optimize=True)
# maskable keeps padding: shrink onto the tile's own corner colour
for size in (192, 512):
    c = Image.new("RGB", (size, size), out.getpixel((4, S // 2)))
    inner = out.resize((int(size * .8),) * 2, Image.LANCZOS)
    c.paste(inner, ((size - inner.width) // 2,) * 2)
    c.save(pub / f"central-app-maskable-{size}-v31.png", optimize=True)
out.resize((180, 180), Image.LANCZOS).save(pub / "apple-touch-icon.png", optimize=True)
out.resize((64, 64), Image.LANCZOS).save(pub / "favicon.png", optimize=True)
out.resize((64, 64), Image.LANCZOS).save(pub / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
for n, s in (("favicon-16x16.png", 16), ("favicon-32x32.png", 32)):
    out.resize((s, s), Image.LANCZOS).save(pub / n, optimize=True)
print("v31 glass icons written")
