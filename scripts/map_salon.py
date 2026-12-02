"""
Paints the Salon map for chapter 1 from LPC tiles and writes:
  public/maps/salon/ground.png  (drawn under the characters)
  public/maps/salon/over.png    (roofs of trees and lamps, drawn over the characters)
  public/maps/salon/map.json    (walkable grid, doors, spots)
Run: python3 scripts/map_salon.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'art-src')
OUT = os.path.join(ROOT, 'public', 'maps', 'salon')
os.makedirs(OUT, exist_ok=True)

C = Image.open(os.path.join(SRC, 'lpc/city_outside.png')).convert('RGBA')
B = Image.open(os.path.join(SRC, 'lpc/base_out_atlas.png')).convert('RGBA')
D = Image.open(os.path.join(SRC, 'lpc/decorations_medieval.png')).convert('RGBA')
FL = Image.open(os.path.join(SRC, 'lpc/flowers.png')).convert('RGBA')
FONT_B = os.path.join(SRC, 'fonts/PixelifySans-Bold.ttf')

T = 32
W, H = 28, 46
ground = Image.new('RGBA', (W * T, H * T), (0, 0, 0, 255))
over = Image.new('RGBA', (W * T, H * T), (0, 0, 0, 0))
solid = [[0] * W for _ in range(H)]
spots = {}


def tile(sheet, c, r, w=1, h=1):
    return sheet.crop((c * T, r * T, (c + w) * T, (r + h) * T))


def warm(img, tint=(222, 200, 160), k=0.38):
    """Pull a tile toward Provençal limestone."""
    over_ = Image.new('RGBA', img.size, tint + (255,))
    mixed = Image.blend(img.convert('RGBA'), over_, k)
    mixed.putalpha(img.getchannel('A'))
    return mixed


def glass(img):
    """Turn the black shop openings into shop windows."""
    img = img.copy()
    p = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = p[x, y]
            if a and r < 20 and g < 20 and b < 20:
                light = 1 if (x - y) % 23 in (0, 1, 2) else 0
                p[x, y] = (150, 200, 222, 255) if light else (74, 108, 138, 255)
    return img


def px(sheet, x0, y0, x1, y1):
    return sheet.crop((x0, y0, x1, y1))


def put(layer, img, tx, ty):
    layer.alpha_composite(img, (int(round(tx * T)), int(round(ty * T))))


def put_px(layer, img, x, y):
    layer.alpha_composite(img, (int(x), int(y)))


def fill(layer, img, x0, y0, w, h):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            put(layer, img, x, y)


def block(x0, y0, w, h, v=1):
    for y in range(max(0, y0), min(H, y0 + h)):
        for x in range(max(0, x0), min(W, x0 + w)):
            solid[y][x] = v


def shade(x0, y0, w, h, a=60):
    """A soft shadow band on the ground (in pixels)."""
    sh = Image.new('RGBA', (w, h), (30, 20, 40, a))
    ground.alpha_composite(sh, (x0, y0))


def autotile(layer, sheet, c0, r0, x0, y0, w, h):
    """Fill a w x h area using a 3x3 block whose border tiles frame the area."""
    for j in range(h):
        rr = r0 + (0 if j == 0 else 2 if j == h - 1 else 1)
        for i in range(w):
            cc = c0 + (0 if i == 0 else 2 if i == w - 1 else 1)
            put(layer, tile(sheet, cc, rr), x0 + i, y0 + j)


def sign(text, x, y, w, color, ink=(255, 255, 255), size=15):
    """A painted shop sign, w tiles wide, top-left at tile (x, y)."""
    pw, ph = w * T - 8, 22
    img = Image.new('RGBA', (pw + 4, ph + 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    dark = tuple(max(0, v - 60) for v in color)
    d.rectangle([2, 4, pw + 1, ph + 3], fill=(20, 14, 20, 90))
    d.rectangle([0, 0, pw - 1, ph - 1], fill=dark)
    d.rectangle([1, 1, pw - 2, ph - 2], fill=color)
    d.line([2, 2, pw - 3, 2], fill=tuple(min(255, v + 40) for v in color))
    font = ImageFont.truetype(FONT_B, size)
    tw = d.textlength(text, font=font)
    d.text(((pw - tw) / 2, 2), text, font=font, fill=ink)
    put_px(ground, img, x * T + 4, y * T + 5)


def window(x, y, kind=0):
    put(ground, tile(C, 20, kind if kind < 3 else 0), x, y)


def building(x, y, w, roof_h, wall_h, wall='plaster', roof='red', door=None, windows=(), shopfront=()):
    roofs = {'red': (3, 4), 'slate': (0, 4)}
    walls = {'plaster': (9, 3), 'brick': (6, 3), 'yellow': (18, 6)}
    rc, rr = roofs[roof]
    autotile(ground, C, rc, rr, x, y, w, roof_h)
    wc, wr = walls[wall]
    autotile(ground, C, wc, wr, x, y + roof_h, w, wall_h)
    top = y + roof_h
    for (wx, wy, k) in windows:
        window(x + wx, top + wy, k)
    for (sx, sy) in shopfront:
        put(ground, glass(tile(C, 9, 6, 2, 1)), x + sx, top + sy)
    if door is not None:
        put(ground, tile(C, 21, 0, 2, 2), x + door, top + wall_h - 2)
    shade(x * T, (y + roof_h + wall_h) * T, w * T, 10, 55)
    block(x, y, w, roof_h + wall_h)


def tree(bx, by, kind='round'):
    """bx, by: tile coordinates of the trunk foot."""
    X, Y = bx * T, by * T
    trunk = px(B, 800, 608, 896, 672)
    put_px(ground, trunk, X - 48, Y - 64)
    if kind == 'round':
        canopy = px(B, 768, 384, 864, 480)
        put_px(over, canopy, X - 48, Y - 64 - 80)
    else:
        canopy = px(B, 768, 480, 864, 576)
        put_px(over, canopy, X - 48, Y - 64 - 80)
    block(int(bx) - 1, int(by) - 1, 2, 1)


def lamp(tx, ty):
    put(ground, tile(C, 21, 12), tx, ty)
    put(over, tile(C, 21, 10, 1, 2), tx, ty - 2)
    block(int(tx), int(ty), 1, 1)


def flowers(x0, y0, w, h, n, seed=1):
    import random
    rnd = random.Random(seed)
    cells = [(c, r) for r in range(FL.height // 32) for c in range(FL.width // 32)]
    for _ in range(n):
        c, r = rnd.choice(cells)
        f = tile(FL, c, r)
        put_px(ground, f, x0 * T + rnd.randint(0, w * T - 32), y0 * T + rnd.randint(0, h * T - 32))


# ------------------------------------------------------------------ ground
grass = tile(C, 4, 3)
cobble = warm(tile(C, 2, 1))
cobble2 = warm(tile(C, 4, 1))
fill(ground, grass, 0, 0, W, H)
for y in range(9, 43):
    for x in range(0, W):
        put(ground, cobble2 if (x * 7 + y * 3) % 11 == 0 else cobble, x, y)
# curbs along the building rows
for x in range(W):
    put(ground, warm(tile(C, 1, 3), k=0.25), x, 18)
    put(ground, warm(tile(C, 1, 3), k=0.25), x, 36)
# road at the bottom
road = Image.new('RGBA', (W * T, 3 * T), (88, 86, 98, 255))
d = ImageDraw.Draw(road)
for x in range(0, W * T, 48):
    d.rectangle([x, 46, x + 24, 49], fill=(236, 232, 220, 255))
d.rectangle([0, 0, W * T, 3], fill=(160, 156, 150, 255))
put_px(ground, road, 0, 43 * T)
block(0, 44, W, 2)

# ------------------------------------------------------------------ Empéri (north)
for x in range(2, 26):
    put(ground, tile(C, 14 + (x % 3), 9), x, 2)
    put(ground, tile(C, 14 + (x % 3), 10), x, 3)
    put(ground, tile(C, 14 + (x % 3), 10), x, 4)
    put(ground, tile(C, 14 + (x % 3), 11), x, 5)
for tx in (2, 24):
    for yy in range(1, 6):
        put(ground, tile(C, 14, 10 if yy < 5 else 11), tx, yy)
        put(ground, tile(C, 15, 10 if yy < 5 else 11), tx + 1, yy)
    put(ground, tile(C, 16, 6, 2, 3), tx, -1.2)
for tx in (11, 15):
    for yy in range(0, 6):
        put(ground, tile(C, 14, 10 if yy < 5 else 11), tx, yy)
        put(ground, tile(C, 15, 10 if yy < 5 else 11), tx + 1, yy)
    put(ground, tile(C, 14, 6, 2, 3), tx, -2.2)
put(ground, tile(C, 11, 12), 13.5, 2.6)
for bx in (6, 20):
    put(ground, tile(C, 20, 3, 1, 3), bx, 2)
put(ground, tile(C, 9, 6, 2, 1), 13, 5)
block(0, 0, W, 6)
for y, x0, w in ((6, 12, 4), (7, 12, 4), (8, 12, 4)):
    for x in range(x0, x0 + w):
        put(ground, tile(C, 1, 3), x, y)
flowers(0, 6, 11, 3, 14, seed=3)
flowers(17, 6, 11, 3, 14, seed=4)
tree(3, 8.6)
tree(24, 8.6)
tree(8.5, 8.2, 'pine')
tree(19.5, 8.2, 'pine')

# ------------------------------------------------------------------ north row: Columbus Café, house, Monoprix
building(0, 11, 9, 3, 4, 'plaster', 'red', door=4, windows=((1, 1, 0), (7, 1, 0), (1, 2, 1), (7, 2, 1)))
sign('Columbus Café', 2, 14, 5, (63, 143, 122))
building(9, 11, 5, 3, 4, 'plaster', 'slate', door=1.5, windows=((1, 0, 2), (3, 0, 2)))
building(15, 11, 13, 3, 4, 'plaster', 'red', door=6, shopfront=((1, 2), (3, 2), (8, 2), (10, 2)), windows=((1, 1, 0), (3, 1, 0), (9, 1, 0), (11, 1, 0)))
sign('Monoprix', 17, 14, 9, (214, 69, 69), size=16)
for x in (2, 6):
    put(ground, tile(C, 14, 12), x, 18.4)
put(ground, tile(C, 15, 12), 13.4, 18.3)

# ------------------------------------------------------------------ the square and the mossy fountain
fountain = px(D, 0, 512, 64, 576)
big = fountain.resize((128, 128), Image.NEAREST)
put_px(ground, big, 13 * T - 16 + 16, 21 * T - 16)
for (fx, fy) in ((12, 21), (16, 21), (12, 24), (16, 24)):
    put(ground, tile(C, 15, 12), fx, fy)
block(13, 22, 3, 2)
spots['fountain'] = [14.5, 23.8]
tree(3, 25)
tree(25, 25)
tree(8, 29.6)
tree(20, 29.6)
for (lx, ly) in ((9.5, 21), (19.5, 21), (6, 27), (22, 27)):
    lamp(lx, ly)

# ------------------------------------------------------------------ south row: cinema, Weldom, house
building(0, 29, 11, 3, 4, 'brick', 'slate', door=4.5, windows=((1, 1, 0), (9, 1, 0)))
sign('CINÉMA', 2.5, 32, 6, (52, 36, 60), ink=(255, 214, 110), size=16)
put(ground, tile(C, 5, 2), 2, 33.2)
put(ground, tile(C, 5, 2), 8, 33.2)
building(12, 29, 11, 3, 4, 'yellow', 'red', door=4.5, windows=((1, 1, 0), (9, 1, 0)), shopfront=((1, 2), (8, 2)))
sign('Weldom', 14.5, 32, 6, (46, 140, 70), size=16)
building(24, 29, 4, 3, 4, 'plaster', 'red', door=1, windows=((0, 0, 2), (3, 0, 2)))
put(ground, px(B, 672, 544, 736, 608), 22.6, 36.1)
put(ground, tile(D, 6, 19), 12.3, 36.0)
put(ground, tile(D, 7, 19), 11.6, 36.0)

# ------------------------------------------------------------------ bus stop
shelter = Image.new('RGBA', (5 * T, 3 * T), (0, 0, 0, 0))
d = ImageDraw.Draw(shelter)
d.rectangle([4, 6, 156, 20], fill=(70, 78, 98, 255))
d.rectangle([4, 6, 156, 8], fill=(120, 130, 150, 255))
d.rectangle([10, 20, 150, 78], fill=(170, 210, 230, 110))
for x in (30, 60):
    d.line([x, 26, x + 18, 64], fill=(255, 255, 255, 140), width=2)
d.rectangle([8, 20, 12, 92], fill=(70, 78, 98, 255))
d.rectangle([148, 20, 152, 92], fill=(70, 78, 98, 255))
d.rectangle([26, 70, 134, 76], fill=(150, 100, 62, 255))
d.rectangle([30, 76, 34, 86], fill=(90, 60, 40, 255))
d.rectangle([126, 76, 130, 86], fill=(90, 60, 40, 255))
put_px(ground, shelter, 17 * T, 37 * T)
block(17, 37, 5, 2)
pole = Image.new('RGBA', (T, 3 * T), (0, 0, 0, 0))
d = ImageDraw.Draw(pole)
d.rectangle([14, 20, 17, 94], fill=(110, 116, 132, 255))
d.rounded_rectangle([2, 2, 29, 24], 4, fill=(43, 90, 168, 255))
d.text((5, 4), 'BUS', font=ImageFont.truetype(FONT_B, 13), fill=(255, 255, 255))
put_px(ground, pole, 22.4 * T, 37.2 * T)
spots['bus'] = [19.5, 40.5]
fill(ground, grass, 0, 38, 7, 5)
fill(ground, grass, 24, 38, 4, 5)
flowers(0, 38, 7, 5, 9, seed=7)
flowers(24, 38, 4, 5, 5, seed=8)
tree(2.5, 42.2)
tree(26, 42.2, 'pine')

# ------------------------------------------------------------------ spots and doors (tile coordinates, feet position)
spots.update({
    'spawn': [19.5, 41.5],
    'monoprix': [21.5, 19.2],
    'columbus': [4.5, 18.9],
    'cinema': [5.5, 36.9],
    'weldom': [17.5, 36.9],
    'gate': [14, 8.6],
    'emperi_view': [14, 6.4],
})
doors = {
    'monoprix': [21, 17, 2, 1],
    'columbus': [4, 17, 2, 1],
    'cinema': [4, 35, 3, 1],
    'weldom': [16, 35, 3, 1],
    'gate': [13, 5, 2, 1],
}
# the stairs up to the castle gate are walkable
block(12, 6, 4, 3, 0)

ground.save(os.path.join(OUT, 'ground.png'), optimize=True)
over.save(os.path.join(OUT, 'over.png'), optimize=True)
json.dump({
    'tile': T, 'w': W, 'h': H,
    'solid': [''.join(str(v) for v in row) for row in solid],
    'spots': spots, 'doors': doors,
}, open(os.path.join(OUT, 'map.json'), 'w'), indent=1)
print('map written', ground.size)
