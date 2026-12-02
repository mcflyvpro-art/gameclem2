"""Helpers to dress a town map: rows of houses with doors, tree lines, terraces, the château, the clock tower."""
import math
import random
from PIL import Image, ImageDraw
from mapkit import T, PROPS, defprop, obj, trim, flip, ellipse, crop
from facade import House, row, stone_wall, plaster, roof, shade, window, door, PLASTER, sign_board, letters
import ground as G


def place_row(m, x, base, houses, doors_open=()):
    """Paints a row of houses whose facades stand on tile line `base`; returns door positions (px)."""
    img, doors = row(houses)
    X, B = x * T, base * T
    m.paste(img, X, B - img.height)
    hx = X
    for h in houses:
        m.block(hx, B - h.height() + 6, hx + h.w * T, B)
        hx += h.w * T
    # contact shadow at the foot of the facades and on their east side
    m.shade(X, B, img.width, 3, 70, 1)
    out = []
    for dx, k in doors:
        out.append((X + dx, B, k))
    for i in doors_open:
        dx = out[i][0]
        m.block(dx - 9, B - 10, dx + 9, B, 0)
    return out


def tree_line(m, name, x0, x1, y, step, jitter=0, skip=()):
    rng = m.rng
    x = x0
    while x <= x1:
        if not any(a <= x <= b for a, b in skip):
            m.prop_t(name, x + (rng.uniform(-jitter, jitter) if jitter else 0), y)
            tree_shadow(m, x * T, y * T)
        x += step


def tree_shadow(m, x, y, w=80):
    m.paste(ellipse(w, w // 3, 60), x - w // 2 + 10, y - w // 6 - 4)


def terrace(m, x, y, color='white', tables=2, rng=None, chairs=True):
    """Café terrace: parasols over little tables with chairs (tile coords of the first table)."""
    rng = rng or m.rng
    for i in range(tables):
        tx = (x + i * 2.4) * T
        ty = y * T
        m.prop('table_round', tx, ty)
        if chairs:
            m.prop('chair_iron_l', tx - 16, ty + 2, solid=False)
            m.prop('chair_iron_r', tx + 16, ty + 2, solid=False)
        m.prop('umbrella_pole', tx, ty - 1, solid=False)
        m.prop(f'umbrella_{color}', tx, ty + 1)
        m.paste(ellipse(58, 18, 45), tx - 29 + 8, ty - 4)


# ------------------------------------------------------------ the Château de l'Empéri

def tower_img(w, h, rng, base=(196, 184, 160)):
    """A round tower: stone texture shaded like a cylinder, with a crenellated top."""
    im = stone_wall(w, h, rng, base)
    px = im.load()
    for x in range(w):
        a = (x / (w - 1)) * math.pi
        k = 0.62 + 0.5 * math.sin(a) - 0.12 * (x / w)
        for y in range(h):
            r, g, b, al = px[x, y]
            px[x, y] = (min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)), al)
    return im


def crenels(w, rng, base=(196, 184, 160), h=14):
    im = Image.new('RGBA', (w, h + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x in range(0, w, 16):
        c = shade(base, rng.uniform(0.95, 1.05))
        d.rectangle([x, 0, x + 9, h], fill=c + (255,))
        d.line([x, 0, x + 9, 0], fill=shade(c, 1.15) + (255,))
        d.line([x + 9, 1, x + 9, h], fill=shade(c, 0.7) + (255,))
    d.rectangle([0, h, w - 1, h + 7], fill=shade(base, 0.9) + (255,))
    d.line([0, h + 7, w - 1, h + 7], fill=shade(base, 0.6) + (255,))
    return im


def chateau(w, h, rng):
    """The Empéri: a long limestone keep with two round towers, a gate and arrow slits."""
    base = (200, 188, 162)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    tw = 96
    body_top = 40
    body = stone_wall(w - tw, h - body_top, rng, base)
    im.alpha_composite(body, (tw // 2, body_top))
    im.alpha_composite(crenels(w - tw, rng, base), (tw // 2, body_top - 14))
    # a slate-roofed hall behind the battlements
    hall = roof(w - tw - 120, 46, rng, (112, 112, 126))
    im.alpha_composite(hall, (tw // 2 + 60, 0))
    im.alpha_composite(crenels(w - tw - 120, rng, base, 10), (tw // 2 + 60, 40))
    for tx in (0, w - tw):
        t = tower_img(tw, h - 10, rng, base)
        im.alpha_composite(t, (tx, 10))
        im.alpha_composite(crenels(tw, rng, base), (tx, 0))
        d = ImageDraw.Draw(im)
        for k, yy in enumerate(range(70, h - 60, 70)):
            cx = tx + tw // 2
            d.rectangle([cx - 2, yy, cx + 2, yy + 16], fill=(40, 30, 36, 255))
    d = ImageDraw.Draw(im)
    # arrow slits and windows on the keep
    for k in range(6):
        cx = tw // 2 + 60 + k * ((w - tw - 120) // 5)
        d.rectangle([cx - 2, body_top + 40, cx + 2, body_top + 58], fill=(40, 30, 36, 255))
        if k % 2 == 0:
            d.rectangle([cx - 8, body_top + 110, cx + 8, body_top + 134], fill=(52, 40, 44, 255))
            d.pieslice([cx - 8, body_top + 102, cx + 8, body_top + 118], 180, 360, fill=(52, 40, 44, 255))
    # the gate
    gx, gw, gh = w // 2, 64, 80
    d.rectangle([gx - gw // 2 - 8, h - gh - 12, gx + gw // 2 + 8, h], fill=shade(base, 0.78) + (255,))
    d.pieslice([gx - gw // 2 - 8, h - gh - 44, gx + gw // 2 + 8, h - gh + 20], 180, 360, fill=shade(base, 0.78) + (255,))
    d.rectangle([gx - gw // 2, h - gh, gx + gw // 2, h], fill=(30, 22, 26, 255))
    d.pieslice([gx - gw // 2, h - gh - 32, gx + gw // 2, h - gh + 32], 180, 360, fill=(30, 22, 26, 255))
    for k in range(-gw // 2 + 6, gw // 2, 8):
        d.line([gx + k, h - gh - 20, gx + k, h - 40], fill=(70, 60, 60, 255))
    for yy in range(h - gh - 10, h - 40, 8):
        d.line([gx - gw // 2 + 4, yy, gx + gw // 2 - 4, yy], fill=(70, 60, 60, 255))
    return im


def clock_tower(rng):
    """The Tour de l'Horloge: a tall limestone tower over an arched passage, with a clock and an iron bell cage."""
    W, H = 128, 400
    base = (214, 200, 170)
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    body = stone_wall(W - 16, H - 70, rng, base)
    im.alpha_composite(body, (8, 70))
    d = ImageDraw.Draw(im)
    # cornices
    for yy in (70, 180, 290):
        d.rectangle([4, yy, W - 5, yy + 6], fill=shade(base, 1.06) + (255,))
        d.line([4, yy + 6, W - 5, yy + 6], fill=shade(base, 0.6) + (255,))
    # wrought-iron campanile with a bell
    iron = (44, 40, 52, 255)
    d.rectangle([20, 54, W - 21, 70], fill=shade(base, 0.9) + (255,))
    for x in range(24, W - 24, 8):
        d.line([x, 30, x, 54], fill=iron)
    d.arc([22, 0, W - 23, 64], 180, 360, fill=iron, width=2)
    d.line([W // 2, 0, W // 2, 8], fill=iron, width=2)
    d.ellipse([W // 2 - 10, 26, W // 2 + 10, 48], fill=(170, 130, 60, 255), outline=(100, 70, 30, 255))
    # the clock
    cx, cy, r = W // 2, 130, 26
    d.ellipse([cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4], fill=shade(base, 0.7) + (255,))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(242, 238, 226, 255), outline=(40, 34, 40, 255), width=2)
    for k in range(12):
        a = k * math.pi / 6
        d.line([cx + math.cos(a) * (r - 5), cy + math.sin(a) * (r - 5), cx + math.cos(a) * (r - 2), cy + math.sin(a) * (r - 2)], fill=(40, 34, 40, 255), width=2)
    d.line([cx, cy, cx + 12, cy - 9], fill=(30, 24, 30, 255), width=2)
    d.line([cx, cy, cx - 3, cy - 18], fill=(30, 24, 30, 255), width=2)
    # windows
    for yy in (210, 240):
        d.rectangle([cx - 6, yy, cx + 6, yy + 20], fill=(52, 40, 46, 255))
    # the arch (passage)
    aw, ah = 64, 72
    d.rectangle([cx - aw // 2 - 6, H - ah - 6, cx + aw // 2 + 6, H], fill=shade(base, 0.85) + (255,))
    d.pieslice([cx - aw // 2 - 6, H - ah - 38, cx + aw // 2 + 6, H - ah + 26], 180, 360, fill=shade(base, 0.85) + (255,))
    d.rectangle([cx - aw // 2, H - ah, cx + aw // 2, H], fill=(58, 48, 52, 255))
    d.pieslice([cx - aw // 2, H - ah - 32, cx + aw // 2, H - ah + 32], 180, 360, fill=(58, 48, 52, 255))
    # light at the end of the passage
    d.rectangle([cx - aw // 2 + 8, H - 26, cx + aw // 2 - 8, H], fill=(196, 180, 150, 255))
    return im


def fountain_moussue():
    """The Fontaine Moussue: a stone basin around a column swallowed by moss and ferns."""
    W, H = 128, 120
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rng = random.Random(9)
    # basin
    d.ellipse([4, 54, W - 5, H - 3], fill=(150, 140, 124, 255))
    d.ellipse([8, 56, W - 9, H - 9], fill=(196, 186, 164, 255))
    d.ellipse([14, 62, W - 15, H - 15], fill=(70, 120, 140, 255))
    for _ in range(40):
        x, y = rng.randint(24, W - 24), rng.randint(70, H - 22)
        d.line([x, y, x + rng.randint(2, 6), y], fill=(130, 180, 196, 255))
    # moss mound with the hidden column
    mx, my = W // 2, 56
    for _ in range(260):
        a = rng.uniform(0, math.pi * 2)
        rr = rng.uniform(0, 1) ** 0.6
        x = mx + math.cos(a) * rr * 30
        y = my + math.sin(a) * rr * 34 - 16
        c = rng.choice([(62, 104, 52), (84, 132, 60), (110, 156, 70), (48, 86, 46), (130, 170, 80)])
        d.ellipse([x - 4, y - 4, x + 4, y + 3], fill=c + (255,))
    for _ in range(30):
        x, y = mx + rng.randint(-26, 26), my + rng.randint(-46, 10)
        d.point((x, y), fill=(170, 210, 110, 255))
    # water drops from the moss
    for k in (-14, 0, 14):
        d.line([mx + k, my + 14, mx + k, my + 22], fill=(150, 200, 220, 255))
    return im


def abribus(name='86'):
    """A glass bus shelter with the line number."""
    W, H = 128, 96
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([2, 0, W - 3, 14], fill=(70, 80, 92, 255))
    d.line([2, 14, W - 3, 14], fill=(40, 46, 56, 255))
    d.line([2, 1, W - 3, 1], fill=(130, 140, 152, 255))
    for x in (4, W - 8):
        d.rectangle([x, 14, x + 3, H - 1], fill=(90, 98, 110, 255))
    d.rectangle([8, 16, W - 9, H - 10], fill=(150, 196, 214, 110))
    for k in range(-H, W, 24):
        d.line([k + 10, H - 12, k + 10 + 40, 18], fill=(220, 240, 250, 90))
    d.rectangle([16, 58, W - 17, 64], fill=(110, 80, 60, 255))
    d.rectangle([18, 64, 20, 76], fill=(60, 60, 70, 255))
    d.rectangle([W - 21, 64, W - 19, 76], fill=(60, 60, 70, 255))
    # map poster
    d.rectangle([W - 40, 22, W - 14, 50], fill=(240, 236, 220, 255), outline=(60, 60, 70, 255))
    d.line([W - 36, 30, W - 18, 44], fill=(200, 60, 60, 255), width=2)
    return im


def bus_pole(num='86'):
    im = Image.new('RGBA', (26, 92), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([12, 20, 14, 91], fill=(110, 116, 124, 255))
    d.rectangle([1, 0, 24, 24], fill=(40, 120, 200, 255), outline=(20, 60, 120, 255))
    d.fontmode = '1'
    from PIL import ImageFont
    from mapkit import FONT_B
    f = ImageFont.truetype(FONT_B, 13)
    d.text((4, 3), num, font=f, fill=(255, 255, 255, 255))
    return im
