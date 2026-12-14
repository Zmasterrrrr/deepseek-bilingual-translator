from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(parents=True, exist_ok=True)
FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"
SIZES = (16, 32, 48, 128)
SCALE = 4


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def make_icon(size):
    S = size * SCALE
    # Diagonal blue gradient with a soft inner glow.
    c1 = (27, 45, 140)
    c2 = (67, 96, 255)
    c3 = (140, 166, 255)
    grad = Image.new("RGBA", (S, S))
    px = grad.load()
    for y in range(S):
        for x in range(S):
            t = (x / max(1, S - 1) * 0.58 + y / max(1, S - 1) * 0.42)
            if t < 0.58:
                color = lerp(c1, c2, t / 0.58)
            else:
                color = lerp(c2, c3, (t - 0.58) / 0.42)
            # Gentle top-left light.
            glow = max(0.0, 1.0 - math.hypot(x - S * 0.22, y - S * 0.16) / (S * 0.58)) ** 2
            color = lerp(color, (255, 255, 255), glow * 0.12)
            px[x, y] = (*color, 255)

    # Rounded-square mask.
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    radius = round(S * 0.235)
    md.rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=255)
    icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    icon.paste(grad, (0, 0), mask)

    # Subtle decorative ring at lower right.
    deco = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    dd.ellipse((S * 0.58, S * 0.58, S * 1.18, S * 1.18), outline=(255, 255, 255, 30), width=max(2, round(S * 0.022)))
    dd.ellipse((S * 0.72, S * 0.72, S * 1.16, S * 1.16), fill=(255, 255, 255, 13))
    icon = Image.alpha_composite(icon, Image.composite(deco, Image.new("RGBA", (S, S), (0, 0, 0, 0)), mask))

    # Crisp hairline inner border.
    border = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(border)
    inset = max(1, round(S * 0.022))
    bd.rounded_rectangle((inset, inset, S - 1 - inset, S - 1 - inset), radius=max(1, radius - inset), outline=(255, 255, 255, 46), width=max(1, round(S * 0.012)))
    icon = Image.alpha_composite(icon, border)

    draw = ImageDraw.Draw(icon)
    font = ImageFont.truetype(FONT_BOLD, round(S * 0.60))
    glyph = "译"
    # Use the glyph's real bounding box so optical centering works at every size.
    bbox = draw.textbbox((0, 0), glyph, font=font)
    gw, gh = bbox[2] - bbox[0], bbox[3] - bbox[1]
    gx = (S - gw) / 2 - bbox[0]
    gy = (S - gh) / 2 - bbox[1] - S * 0.025

    # Soft depth behind the glyph.
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    offset = max(2, round(S * 0.035))
    sd.text((gx + offset * 0.45, gy + offset), glyph, font=font, fill=(8, 18, 74, 75))
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(1, S * 0.022)))
    icon = Image.alpha_composite(icon, Image.composite(shadow, Image.new("RGBA", (S, S), (0, 0, 0, 0)), mask))
    draw = ImageDraw.Draw(icon)
    draw.text((gx, gy), glyph, font=font, fill=(255, 255, 255, 255))

    # A small "flash" sparkle at the upper right.
    cx, cy, r = S * 0.80, S * 0.205, S * 0.075
    points = []
    for i in range(8):
        angle = -math.pi / 2 + i * math.pi / 4
        radius = r if i % 2 == 0 else r * 0.34
        points.append((cx + math.cos(angle) * radius, cy + math.sin(angle) * radius))
    draw.polygon(points, fill=(227, 237, 255, 248))

    return icon.resize((size, size), Image.Resampling.LANCZOS)


for size in SIZES:
    img = make_icon(size)
    img.save(OUT / f"icon{size}.png", optimize=True)
    print(f"wrote icon{size}.png")

