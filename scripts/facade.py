"""
Provençal facades painted pixel by pixel, dressed with LPC windows and doors:
coloured lime plaster, Roman 'canal' roof tiles, the génoise under the eaves, painted shutters,
flower boxes, wrought-iron balconies, striped awnings and shop signs.
"""
import random
from PIL import Image, ImageDraw, ImageFont
from mapkit import FONT_B, FONT_M, T, crop, obj, sheet, tint, trim, darken

PLASTER = {
    'ochre': (226, 178, 110), 'sand': (232, 206, 160), 'rose': (226, 160, 138), 'cream': (238, 226, 198),
    'yellow': (238, 206, 120), 'salmon': (222, 144, 108), 'stone': (204, 196, 178), 'white': (240, 236, 226),
    'terra': (196, 118, 84), 'grey': (186, 184, 176),
}
SHUTTER = {
    'green': (92, 138, 104), 'blue': (98, 136, 172), 'lavender': (138, 128, 176), 'sage': (140, 160, 126),
    'teal': (70, 128, 128), 'wood': (132, 92, 62), 'grey': (140, 146, 150), 'red': (160, 70, 60),
}


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


# ------------------------------------------------------------ surfaces

def plaster(w, h, color, rng, stains=True):
    """Lime plaster with soft grain, a few cracks and rain stains."""
    im = Image.new('RGBA', (w, h), color + (255,))
    px = im.load()
    for y in range(h):
        for x in range(w):
            n = rng.random()
            if n < 0.08:
                px[x, y] = shade(color, 0.94) + (255,)
            elif n < 0.12:
                px[x, y] = shade(color, 1.04) + (255,)
    if stains:
        for _ in range(max(1, w // 40)):
            sx, sw = rng.randrange(w), rng.randint(6, 18)
            sy = rng.randrange(max(1, h // 3))
            for y in range(sy, min(h, sy + rng.randint(20, 60))):
                for x in range(sx, min(w, sx + sw)):
                    if rng.random() < 0.5:
                        px[x, y] = shade(px[x, y][:3], 0.96) + (255,)
        for _ in range(w // 70):
            x, y = rng.randrange(4, max(5, w - 4)), rng.randrange(4, max(5, h - 10))
            for k in range(rng.randint(4, 9)):
                if 0 <= x < w and 0 <= y < h:
                    px[x, y] = shade(color, 0.78) + (255,)
                x += rng.choice((-1, 0, 1))
                y += 1
    return im


def stone_wall(w, h, rng, base=(178, 168, 148)):
    """Dressed limestone blocks (château, old walls, plinths)."""
    im = Image.new('RGBA', (w, h), shade(base, 0.7) + (255,))
    d = ImageDraw.Draw(im)
    y = 0
    row = 0
    while y < h:
        bh = 10 if row % 2 == 0 else 9
        x = -(rng.randint(0, 14) if row % 2 else 0)
        while x < w:
            bw = rng.randint(14, 24)
            c = shade(base, rng.uniform(0.9, 1.08))
            d.rectangle([x + 1, y + 1, x + bw - 1, y + bh - 1], fill=c + (255,))
            d.line([x + 1, y + 1, x + bw - 2, y + 1], fill=shade(c, 1.12) + (255,))
            d.line([x + bw - 1, y + 2, x + bw - 1, y + bh - 1], fill=shade(c, 0.82) + (255,))
            x += bw
        y += bh
        row += 1
    return im


def roof(w, h, rng, base=(176, 82, 56), ridge=True):
    """Roman canal tiles seen from the street: ribs running down the slope, staggered joints."""
    im = Image.new('RGBA', (w, h), shade(base, 0.55) + (255,))
    px = im.load()
    rib = [0.62, 0.86, 1.0, 1.12, 1.08, 0.94, 0.74, 0.52]
    col = 0
    for x0 in range(0, w, 8):
        off = rng.randint(0, 11)
        tiles = {}
        for y in range(h):
            seg = (y + off) // 12
            if seg not in tiles:
                r = rng.random()
                tone = rng.uniform(0.9, 1.08)
                if r < 0.08:
                    tone *= 0.82  # aged tile
                hue = (0, 0, 0) if rng.random() < 0.85 else (12, -6, -10)
                tiles[seg] = (tone, hue)
            tone, hue = tiles[seg]
            yy = (y + off) % 12
            for i in range(8):
                x = x0 + i
                if x >= w:
                    break
                k = rib[i] * tone
                if yy == 11:
                    k *= 0.55  # joint shadow
                elif yy == 0:
                    k *= 1.12  # lip highlight
                c = shade((base[0] + hue[0], base[1] + hue[1], base[2] + hue[2]), k)
                px[x, y] = c + (255,)
        col += 1
    d = ImageDraw.Draw(im)
    # verges and a little moss
    for _ in range(w // 30):
        mx, my = rng.randrange(w), rng.randrange(h)
        for k in range(rng.randint(3, 8)):
            x, y = mx + rng.randint(-3, 3), my + rng.randint(-2, 2)
            if 0 <= x < w and 0 <= y < h:
                px[x, y] = (118, 120, 70, 255)
    if ridge:
        for x0 in range(-4, w, 10):
            d.rounded_rectangle([x0, 0, x0 + 11, 6], radius=3, fill=shade(base, 0.95) + (255,))
            d.line([x0 + 2, 1, x0 + 8, 1], fill=shade(base, 1.25) + (255,))
            d.line([x0, 6, x0 + 11, 6], fill=shade(base, 0.5) + (255,))
    d.line([0, 0, 0, h - 1], fill=shade(base, 0.5) + (255,))
    d.line([w - 1, 0, w - 1, h - 1], fill=shade(base, 0.45) + (255,))
    return im


def genoise(w, wall, rows=2):
    """The Provençal génoise: rows of tile ends under the roof edge."""
    h = rows * 5 + 2
    im = Image.new('RGBA', (w, h), shade(wall, 0.82) + (255,))
    d = ImageDraw.Draw(im)
    for r in range(rows):
        y = r * 5
        off = 3 if r % 2 else 0
        for x in range(-6 + off, w, 7):
            d.ellipse([x, y, x + 6, y + 5], fill=(170, 84, 60, 255))
            d.ellipse([x + 2, y + 2, x + 4, y + 4], fill=(70, 34, 30, 255))
    d.rectangle([0, h - 2, w, h - 1], fill=shade(wall, 0.72) + (255,))
    return im


# ------------------------------------------------------------ openings

_cache = {}


def lpc(key, c, r, w=1, h=1, sheet_='windoors'):
    k = (sheet_, c, r, w, h)
    if k not in _cache:
        _cache[k] = obj(sheet_, c, r, w, h)
    return _cache[k]


WINDOWS = {
    'white': (4, 3, 1, 2), 'white_sq': (5, 3, 1, 2), 'wood': (4, 6, 1, 2), 'wood_b': (11, 6, 1, 2),
    'curtain_red': (10, 9, 1, 1), 'curtain_white': (11, 9, 1, 1), 'curtain_gold': (10, 11, 1, 1),
    'curtain_green': (12, 11, 1, 1), 'tall_white': (14, 9, 1, 1), 'grey': (12, 3, 1, 2),
}
DOORS = {
    'wood': (0, 16, 1, 2), 'wood_glass': (4, 16, 1, 2), 'arched': (6, 24, 1, 2), 'arched_b': (6, 26, 1, 2),
    'white': (18, 16, 1, 2), 'glass': (18, 24, 1, 2), 'open': (16, 20, 1, 2), 'open_wide': (16, 22, 2, 2),
    'french': (18, 26, 2, 2), 'green': (2, 24, 1, 2), 'planks': (14, 24, 1, 2),
}


def window(kind):
    c, r, w, h = WINDOWS[kind]
    return lpc('w', c, r, w, h)


def door(kind):
    c, r, w, h = DOORS[kind]
    return lpc('d', c, r, w, h)


def shutter(h, color, closed=False):
    """One painted wooden shutter with louvres, 9 px wide."""
    w = 9
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    dark, light = shade(color, 0.62), shade(color, 1.18)
    d.rectangle([0, 0, w - 1, h - 1], fill=color + (255,), outline=dark + (255,))
    for y in range(3, h - 2, 3):
        d.line([2, y, w - 3, y], fill=dark + (255,))
        d.line([2, y - 1, w - 3, y - 1], fill=light + (255,))
    d.line([1, 1, 1, h - 2], fill=light + (255,))
    return im


def flowerbox(w):
    fb = lpc('fb', 14, 2)
    if fb.width != w:
        fb = fb.resize((w, fb.height), Image.NEAREST)
    return fb


def balcony(w):
    """A small wrought-iron balcony rail."""
    h = 14
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    iron, hi = (46, 42, 52, 255), (98, 92, 108, 255)
    d.rectangle([0, h - 3, w - 1, h - 1], fill=(150, 140, 128, 255))
    d.line([0, h - 3, w - 1, h - 3], fill=(196, 188, 172, 255))
    d.line([0, 1, w - 1, 1], fill=iron)
    d.line([0, 0, w - 1, 0], fill=hi)
    for x in range(1, w - 1, 3):
        d.line([x, 1, x, h - 4], fill=iron)
    for x in range(4, w - 4, 9):
        d.ellipse([x - 3, 3, x + 3, 9], outline=iron)
    return im


def awning(w, color, rng=None, h=20):
    """A striped shop awning seen from the front, with a scalloped edge and its shadow."""
    im = Image.new('RGBA', (w + 4, h + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    white = (244, 238, 226)
    d.rectangle([2, h + 2, w + 1, h + 8], fill=(30, 20, 30, 70))
    for x in range(0, w + 4):
        stripe = color if (x // 7) % 2 == 0 else white
        for y in range(0, h):
            t = y / h
            k = 0.82 + 0.25 * t
            if y < 3:
                k = 0.7
            im.putpixel((x, y), shade(stripe, k) + (255,))
    for x in range(0, w + 4, 7):
        stripe = color if (x // 7) % 2 == 0 else white
        d.pieslice([x, h - 4, x + 6, h + 4], 0, 180, fill=shade(stripe, 1.02) + (255,))
    d.line([0, 0, w + 3, 0], fill=shade(color, 0.45) + (255,))
    return im


def sign_board(text, w, bg, ink=(255, 255, 255), size=14, font=FONT_B, frame=(60, 44, 40)):
    h = size + 10
    im = Image.new('RGBA', (w, h + 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 3, w - 1, h + 2], fill=(20, 14, 20, 80))
    d.rectangle([0, 0, w - 2, h - 1], fill=frame + (255,))
    d.rectangle([1, 1, w - 3, h - 2], fill=bg + (255,))
    d.line([2, 2, w - 4, 2], fill=shade(bg, 1.2) + (255,))
    d.fontmode = '1'
    f = ImageFont.truetype(font, size)
    tw = d.textlength(text, font=f)
    d.text(((w - 2 - tw) / 2 + 1, (h - size) / 2 - 2), text, font=f, fill=shade(bg, 0.5) + (255,))
    d.text(((w - 2 - tw) / 2, (h - size) / 2 - 3), text, font=f, fill=ink + (255,))
    return im


def letters(text, color, size=14, font=FONT_B, outline=(40, 28, 30)):
    """Painted letters straight on the plaster."""
    f = ImageFont.truetype(font, size)
    tmp = ImageDraw.Draw(Image.new('RGBA', (1, 1)))
    tw = int(tmp.textlength(text, font=f)) + 4
    im = Image.new('RGBA', (tw, size + 6), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    for dx, dy in ((1, 1), (0, 1), (1, 0)):
        d.text((1 + dx, dy), text, font=f, fill=outline + (200,))
    d.text((1, 0), text, font=f, fill=color + (255,))
    return im


def blade_sign(kind):
    """A small perpendicular sign (enseigne drapeau) on a bracket."""
    im = Image.new('RGBA', (22, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([0, 3, 8, 3], fill=(40, 36, 44, 255), width=2)
    if kind == 'pharma':
        d.rectangle([6, 4, 21, 19], fill=(40, 180, 90, 255), outline=(20, 90, 50, 255))
        d.rectangle([12, 6, 15, 17], fill=(230, 255, 230, 255))
        d.rectangle([8, 10, 19, 13], fill=(230, 255, 230, 255))
    elif kind == 'tabac':
        d.polygon([(8, 6), (21, 6), (19, 20), (10, 20)], fill=(190, 40, 40, 255), outline=(110, 20, 20, 255))
        d.text((10, 7), 'T', fill=(255, 230, 200, 255))
    else:
        icons = {'cafe': (6, 12), 'beer': (4, 12), 'book': (3, 13), 'fish': (6, 13), 'bag': (1, 12), 'pear': (2, 12)}
        d.rectangle([6, 4, 21, 19], fill=(236, 220, 178, 255), outline=(96, 66, 40, 255))
        ic = obj('vstreets', *icons.get(kind, (6, 12)))
        ic = ic.resize((min(14, ic.width), min(14, ic.height)), Image.NEAREST)
        im.alpha_composite(ic, (7 + (14 - ic.width) // 2, 5 + (14 - ic.height) // 2))
    return im


def shop_window(w, h, goods=None, rng=None, frame=(58, 46, 44)):
    """A glass shop window; goods (an image) are shown behind the glass."""
    im = Image.new('RGBA', (w, h), frame + (255,))
    d = ImageDraw.Draw(im)
    glass_top, glass_bot = (94, 128, 150), (60, 86, 110)
    for y in range(2, h - 2):
        c = mix(glass_top, glass_bot, y / h)
        d.line([2, y, w - 3, y], fill=c + (255,))
    if goods is not None:
        g = goods
        if g.width > w - 6:
            g = g.crop((0, 0, w - 6, g.height))
        gy = h - 3 - g.height
        im.alpha_composite(g, (3 + max(0, (w - 6 - g.width) // 2), max(2, gy)))
    for k in range(-h, w, 26):
        d.line([k + 2, h - 3, k + 2 + h // 2, 2], fill=(190, 220, 236, 120))
        d.line([k + 5, h - 3, k + 5 + h // 2, 2], fill=(190, 220, 236, 70))
    d.rectangle([0, 0, w - 1, h - 1], outline=frame + (255,))
    d.rectangle([0, h - 3, w - 1, h - 1], fill=shade(frame, 1.3) + (255,))
    return im


# ------------------------------------------------------------ the building

class House:
    """One house of a row. Width in tiles; floors above the ground floor."""

    def __init__(self, w, floors=2, color='ochre', shutters='green', roof_h=2, shop=None, door_kind='arched',
                 windows='white', balcony_floor=None, flowers=0.5, seed=0, roof_color=(176, 82, 56), wall=None,
                 door_at=None, plinth=True, closed=0.25, extra=None, fit=None):
        self.__dict__.update(locals())
        del self.__dict__['self']
        self.rng = random.Random(seed or (w * 131 + floors * 17 + hash(color) % 97))

    FLOOR = 56

    @property
    def GROUND(self):
        return 86 if self.shop else 64

    def height(self):
        if self.fit:
            return self.fit
        return self.roof_h * T + 12 + self.floors * self.FLOOR + self.GROUND

    def roof_px(self):
        if self.fit:
            return max(24, self.fit - (12 + self.floors * self.FLOOR + self.GROUND))
        return self.roof_h * T

    def paint(self):
        """Returns (image, doors) where doors are x offsets (px) of door centres."""
        rng = self.rng
        W = self.w * T
        H = self.height()
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        wall_rgb = PLASTER.get(self.color, self.color) if isinstance(self.color, str) else self.color
        roof_px = self.roof_px()
        H = roof_px + 12 + self.floors * self.FLOOR + self.GROUND
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        wall_top = roof_px + 12
        wall_h = H - wall_top
        if self.wall == 'stone':
            im.alpha_composite(stone_wall(W, wall_h + 12, rng), (0, roof_px))
        else:
            im.alpha_composite(plaster(W, wall_h + 12, wall_rgb, rng), (0, roof_px))
        im.alpha_composite(roof(W, roof_px, rng, self.roof_color), (0, 0))
        im.alpha_composite(genoise(W, wall_rgb if self.wall != 'stone' else (170, 160, 140)), (0, roof_px))
        d = ImageDraw.Draw(im)
        # eave shadow on the wall
        for y in range(4):
            d.line([0, roof_px + 12 + y, W - 1, roof_px + 12 + y], fill=(40, 24, 30, 60 - y * 14))
        sh = SHUTTER.get(self.shutters, self.shutters) if isinstance(self.shutters, str) else self.shutters
        # upper floors
        n_win = max(1, self.w // 2) if self.w >= 2 else 1
        xs = [int((i + 0.5) * W / n_win) for i in range(n_win)]
        for f in range(self.floors):
            fy = wall_top + f * self.FLOOR
            for i, cx in enumerate(xs):
                kind = self.windows if isinstance(self.windows, str) else rng.choice(self.windows)
                wi = window(kind)
                wx, wy = cx - wi.width // 2, fy + 8
                closed = rng.random() < self.closed
                im.alpha_composite(wi, (wx, wy))
                if closed:
                    s = shutter(wi.height, sh)
                    im.alpha_composite(s, (cx - 9, wy))
                    im.alpha_composite(s, (cx, wy))
                else:
                    s = shutter(wi.height, sh)
                    im.alpha_composite(s, (wx - 10, wy))
                    im.alpha_composite(s, (wx + wi.width + 1, wy))
                # sill
                d.rectangle([wx - 2, wy + wi.height, wx + wi.width + 1, wy + wi.height + 1], fill=(236, 228, 214, 255))
                d.line([wx - 2, wy + wi.height + 2, wx + wi.width + 1, wy + wi.height + 2], fill=(60, 40, 40, 90))
                if self.balcony_floor == f:
                    b = balcony(wi.width + 26)
                    im.alpha_composite(b, (cx - b.width // 2, wy + wi.height - 10))
                elif rng.random() < self.flowers and not closed:
                    fb = flowerbox(wi.width + 4)
                    im.alpha_composite(fb, (wx - 2, wy + wi.height - fb.height + 6))
        # ground floor
        gy = H - self.GROUND
        doors = []
        if self.plinth:
            d.rectangle([0, H - 8, W - 1, H - 1], fill=shade(wall_rgb, 0.72) + (255,))
            d.line([0, H - 8, W - 1, H - 8], fill=shade(wall_rgb, 0.85) + (255,))
        if self.shop:
            doors += self.paint_shop(im, gy)
        else:
            dk = door(self.door_kind)
            dx = self.door_at if self.door_at is not None else (W - dk.width) // 2
            im.alpha_composite(dk, (dx, H - dk.height))
            doors.append(dx + dk.width // 2)
            # a window on each side when there is room
            for cx in ([dx - 30, dx + dk.width + 30] if self.w >= 3 else []):
                if 8 < cx < W - 8:
                    wi = window('grey' if rng.random() < 0.5 else 'white_sq')
                    im.alpha_composite(wi, (cx - wi.width // 2, gy + 10))
        if rng.random() < 0.45:
            px_ = W - 5 if rng.random() < 0.5 else 2
            d.rectangle([px_, roof_px + 10, px_ + 2, H - 2], fill=(150, 150, 152, 255))
            d.line([px_, roof_px + 10, px_, H - 2], fill=(196, 196, 200, 255))
            for yy in range(roof_px + 30, H - 6, 40):
                d.line([px_ - 1, yy, px_ + 3, yy], fill=(100, 100, 104, 255))
        if not self.shop and rng.random() < 0.5 and doors:
            ln = obj('vstreets', 13, 17)
            lx = doors[0] + (20 if rng.random() < 0.5 else -20 - ln.width)
            if 0 < lx < W - ln.width:
                im.alpha_composite(ln, (lx, gy + 2))
        if not self.shop and doors and rng.random() < 0.6:
            x0 = doors[0] + 14
            if x0 < W - 10:
                d.rectangle([x0, H - 52, x0 + 7, H - 46], fill=(40, 70, 130, 255), outline=(230, 230, 230, 255))
        if self.extra:
            self.extra(im, d, W, H)
        return im, doors

    def paint_shop(self, im, gy):
        s = self.shop
        W = im.width
        H = im.height
        d = ImageDraw.Draw(im)
        frame = s.get('frame', (58, 46, 44))
        # shopfront panel
        d.rectangle([2, gy + 24, W - 3, H - 3], fill=shade(frame, 1.0) + (255,))
        dk = door(s.get('door', 'glass'))
        dx = s.get('door_x', (W - dk.width) // 2)
        # windows either side of the door
        for (x0, x1) in ((6, dx - 4), (dx + dk.width + 4, W - 6)):
            if x1 - x0 >= 14:
                goods = s.get('goods')
                g = goods(x1 - x0) if callable(goods) else None
                sw = shop_window(x1 - x0, 40, g, self.rng, frame)
                im.alpha_composite(sw, (x0, H - 46))
        im.alpha_composite(dk, (dx, H - dk.height))
        if s.get('name'):
            sb = sign_board(s['name'], min(W - 8, max(80, len(s['name']) * 9 + 22)), s.get('sign', (40, 70, 60)), s.get('ink', (255, 255, 255)), s.get('size', 13))
            im.alpha_composite(sb, ((W - sb.width) // 2, gy))
        if s.get('awning'):
            aw = awning(W - 8, s['awning'], h=14)
            im.alpha_composite(aw, (2, gy + 24))
        if s.get('blade'):
            im.alpha_composite(blade_sign(s['blade']), (W - 22, gy - 10))
        return [dx + dk.width // 2]


def row(houses, gap=0):
    """Paints a row of houses side by side; returns (image, [(door_x, house_index)], heights)."""
    imgs = [h.paint() for h in houses]
    W = sum(h.w for h in houses) * T
    H = max(i[0].height for i in imgs)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    x = 0
    doors = []
    for k, (h, (img, ds)) in enumerate(zip(houses, imgs)):
        out.alpha_composite(img, (x, H - img.height))
        for dxx in ds:
            doors.append((x + dxx, k))
        x += h.w * T
    # thin shadow between houses
    d = ImageDraw.Draw(out)
    x = 0
    for h in houses[:-1]:
        x += h.w * T
        d.line([x, 0, x, H], fill=(30, 20, 30, 40))
    return out, doors
