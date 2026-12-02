"""
Interiors you can walk into from Salon: the Monoprix, the Columbus Café, the cinema lobby, Weldom,
the boulangerie and the sushi bar. Each room has a wall face on top, a floor, furniture props and a door
at the bottom that leads back to the street.
"""
import random
from PIL import Image, ImageDraw, ImageFont
from mapkit import T, Map, defprop, obj, trim, crop, tl, ellipse, sheet, FONT_B
from facade import shade, plaster, stone_wall, sign_board, letters, window
import ground as G


# ------------------------------------------------------------ textures

def floor_tex(c, r, w=2, h=2):
    """A repeating floor pattern from floors.png (a w x h tile block)."""
    blk = tl('floors', c, r, w, h)
    return blk


def tile_fill(m, blk, x, y, w, h):
    for j in range(y, y + h):
        for i in range(x, x + w):
            bx = (i % (blk.width // T)) * T
            by = (j % (blk.height // T)) * T
            m.paste(blk.crop((bx, by, bx + T, by + T)), i * T, j * T)


def planks(m, y0, base=(150, 104, 66), seed=1):
    rng = random.Random(seed)
    W, H = m.w * T, m.h * T
    im = Image.new('RGBA', (W, H - y0 * T), shade(base, 0.6) + (255,))
    d = ImageDraw.Draw(im)
    for row, y in enumerate(range(0, im.height, 10)):
        x = -rng.randint(0, 60)
        while x < W:
            l = rng.randint(50, 110)
            c = shade(base, rng.uniform(0.88, 1.08))
            d.rectangle([x + 1, y + 1, x + l - 1, y + 9], fill=c + (255,))
            d.line([x + 1, y + 1, x + l - 2, y + 1], fill=shade(c, 1.12) + (255,))
            for _ in range(3):
                gx = x + rng.randint(3, max(4, l - 3))
                d.line([gx, y + 4, gx + rng.randint(4, 12), y + 4], fill=shade(c, 0.92) + (255,))
            x += l
    m.paste(im, 0, y0 * T)


def square_tiles(m, y0, base=(226, 226, 222), size=32, alt=None):
    W, H = m.w * T, m.h * T
    im = Image.new('RGBA', (W, H - y0 * T), shade(base, 0.82) + (255,))
    d = ImageDraw.Draw(im)
    for j, y in enumerate(range(0, im.height, size)):
        for i, x in enumerate(range(0, W, size)):
            c = alt if (alt and (i + j) % 2) else base
            d.rectangle([x + 1, y + 1, x + size - 1, y + size - 1], fill=c + (255,))
            d.line([x + 1, y + 1, x + size - 2, y + 1], fill=shade(c, 1.05) + (255,))
            d.line([x + 3, y + 5, x + 9, y + 3], fill=shade(c, 1.08) + (255,))
    m.paste(im, 0, y0 * T)


def carpet(m, y0, base=(120, 30, 44)):
    W, H = m.w * T, m.h * T
    im = Image.new('RGBA', (W, H - y0 * T), base + (255,))
    d = ImageDraw.Draw(im)
    for y in range(4, im.height, 12):
        for x in range(4 + (y // 12 % 2) * 6, W, 12):
            d.point((x, y), fill=shade(base, 1.3) + (255,))
    m.paste(im, 0, y0 * T)


def wood_panels(w, h, base=(120, 80, 52)):
    im = Image.new('RGBA', (w, h), base + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, w, 16):
        d.line([x, 0, x, h], fill=shade(base, 0.7) + (255,))
        d.line([x + 1, 0, x + 1, h], fill=shade(base, 1.12) + (255,))
    d.line([0, 0, w, 0], fill=shade(base, 1.25) + (255,))
    return im


def bricks(w, h, rng, base=(168, 92, 70)):
    im = Image.new('RGBA', (w, h), (196, 180, 160, 255))
    d = ImageDraw.Draw(im)
    for row, y in enumerate(range(0, h, 8)):
        off = 0 if row % 2 == 0 else 10
        for x in range(-off, w, 20):
            c = shade(base, rng.uniform(0.86, 1.08))
            d.rectangle([x + 1, y + 1, x + 18, y + 6], fill=c + (255,))
            d.line([x + 1, y + 1, x + 18, y + 1], fill=shade(c, 1.15) + (255,))
    return im


def tiles_wall(w, h, base=(236, 236, 230)):
    im = Image.new('RGBA', (w, h), base + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, w, 12):
        d.line([x, 0, x, h], fill=shade(base, 0.85) + (255,))
    for y in range(0, h, 12):
        d.line([0, y, w, y], fill=shade(base, 0.85) + (255,))
    return im


def room(key, name, w, h, floor, wall_img_fn, rng, door_x=None, door_w=2, wall_h=3, trim_color=(70, 52, 44), out='salon', out_spot=None):
    """Paints the shell of a room. Returns the map; the floor starts at tile row wall_h."""
    m = Map(key, w, h, name, seed=hash(key) % 1000)
    m.ground.paste((14, 10, 16, 255), (0, 0, w * T, h * T))
    W, H = w * T, h * T
    # floor
    if isinstance(floor, Image.Image):
        tile_fill(m, floor, 0, wall_h, w, h - wall_h)
    else:
        floor(m)
    # back wall
    wall = wall_img_fn(W, wall_h * T - 8)
    m.paste(wall, 0, 8)
    d = ImageDraw.Draw(m.ground)
    d.rectangle([0, 0, W - 1, 7], fill=shade(trim_color, 0.8) + (255,))
    d.line([0, 7, W - 1, 7], fill=shade(trim_color, 1.3) + (255,))
    # skirting board
    d.rectangle([0, wall_h * T - 6, W - 1, wall_h * T - 1], fill=trim_color + (255,))
    d.line([0, wall_h * T - 6, W - 1, wall_h * T - 6], fill=shade(trim_color, 1.3) + (255,))
    m.shade(0, wall_h * T, W, 6, 70, 2)
    # side and bottom wall tops
    d.rectangle([0, 0, 7, H - 1], fill=trim_color + (255,))
    d.rectangle([W - 8, 0, W - 1, H - 1], fill=trim_color + (255,))
    d.rectangle([0, H - 10, W - 1, H - 1], fill=trim_color + (255,))
    d.line([8, 8, 8, H - 11], fill=(20, 14, 20, 120))
    m.block(0, 0, W, wall_h * T - 4)
    m.block(0, 0, 10, H)
    m.block(W - 10, 0, W, H)
    m.block(0, H - 10, W, H)
    # the door at the bottom
    dx = door_x if door_x is not None else (w - door_w) // 2
    d.rectangle([dx * T, H - 10, (dx + door_w) * T - 1, H - 1], fill=(30, 24, 28, 255))
    mat = Image.new('RGBA', (door_w * T - 12, 18), (150, 60, 50, 255))
    md = ImageDraw.Draw(mat)
    md.rectangle([1, 1, mat.width - 2, 16], outline=(200, 120, 90, 255))
    m.paste(mat, dx * T + 6, H - 30)
    m.block(dx * T, H - 10, (dx + door_w) * T, H, 0)
    m.warp('exit', dx * T, H - 6, door_w * T, 6, to=out, spawn=out_spot or ('out_' + key), dir='down')
    m.spot('entry', dx + door_w / 2, h - 1.3)
    m.meta['interior'] = True
    return m


def wall_poster(m, x, y, w, h, color, title=None):
    d = ImageDraw.Draw(m.ground)
    d.rectangle([x, y, x + w, y + h], fill=(240, 232, 214, 255))
    d.rectangle([x + 2, y + 2, x + w - 2, y + h - 2], fill=color + (255,))
    d.ellipse([x + w // 2 - 6, y + 6, x + w // 2 + 6, y + 18], fill=(250, 226, 190, 255))
    d.rectangle([x + 4, y + h - 10, x + w - 4, y + h - 7], fill=(250, 240, 220, 255))


def wall_frame(m, x, y, w, h, rng):
    d = ImageDraw.Draw(m.ground)
    d.rectangle([x, y, x + w, y + h], fill=(90, 62, 40, 255))
    sky = rng.choice([(140, 190, 230), (240, 190, 140), (190, 220, 170)])
    d.rectangle([x + 3, y + 3, x + w - 3, y + h - 3], fill=sky + (255,))
    d.polygon([(x + 3, y + h - 3), (x + w // 3, y + h // 2), (x + w // 2, y + h - 6), (x + w - 3, y + h // 3), (x + w - 3, y + h - 3)], fill=(110, 150, 90, 255))


def menu_board(m, x, y, lines):
    im = Image.new('RGBA', (70, 52), (40, 44, 40, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 69, 51], outline=(120, 86, 56, 255), width=3)
    d.fontmode = '1'
    f = ImageFont.truetype(FONT_B, 8)
    for i, t in enumerate(lines):
        d.text((6, 5 + i * 10), t, font=f, fill=(236, 236, 226, 255))
    m.paste(im, x, y)


# ------------------------------------------------------------ interior props (procedural)

def gondola(w_tiles=3, seed=1, kind='food'):
    """A supermarket shelf seen from the front, full of products."""
    rng = random.Random(seed)
    W, H = w_tiles * T, 70
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], fill=(206, 208, 212, 255), outline=(120, 124, 132, 255))
    d.rectangle([0, 0, W - 1, 3], fill=(236, 70, 70, 255) if kind == 'food' else (60, 150, 80, 255))
    for row, y in enumerate((6, 22, 38, 54)):
        d.rectangle([2, y + 13, W - 3, y + 14], fill=(150, 154, 162, 255))
        x = 3
        while x < W - 6:
            if kind == 'food':
                c = rng.choice([(220, 60, 60), (240, 200, 60), (70, 140, 210), (90, 180, 90), (245, 245, 240), (230, 120, 40), (160, 90, 60), (200, 80, 160)])
            else:
                c = rng.choice([(150, 156, 166), (90, 90, 96), (200, 120, 40), (60, 120, 200), (210, 60, 40), (240, 220, 80)])
            bw = rng.randint(3, 6)
            top = y + rng.randint(1, 5)
            d.rectangle([x, top, x + bw - 1, y + 12], fill=c + (255,))
            d.line([x, top, x + bw - 1, top], fill=shade(c, 1.25) + (255,))
            x += bw + 1
    return im


def fridge_wall(w_tiles=3, seed=2):
    rng = random.Random(seed)
    W, H = w_tiles * T, 78
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], fill=(220, 226, 232, 255), outline=(110, 120, 130, 255))
    for k in range(w_tiles):
        x0 = k * T + 2
        d.rectangle([x0, 4, x0 + T - 5, H - 6], fill=(150, 200, 225, 255), outline=(170, 180, 190, 255))
        for y in range(10, H - 10, 14):
            d.line([x0 + 1, y + 9, x0 + T - 6, y + 9], fill=(230, 240, 245, 255))
            x = x0 + 2
            while x < x0 + T - 8:
                c = rng.choice([(250, 250, 250), (240, 220, 120), (230, 90, 90), (120, 200, 120), (250, 170, 80)])
                d.rectangle([x, y + 2, x + 3, y + 8], fill=c + (255,))
                x += 5
        d.line([x0 + T - 8, 20, x0 + T - 8, 40], fill=(120, 130, 140, 255), width=2)
    return im


def checkout():
    im = Image.new('RGBA', (80, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 14, 79, 43], fill=(200, 60, 64, 255), outline=(120, 30, 40, 255))
    d.rectangle([0, 6, 79, 16], fill=(60, 60, 66, 255))
    d.line([0, 6, 79, 6], fill=(120, 120, 130, 255))
    d.rectangle([56, 0, 74, 10], fill=(40, 40, 46, 255), outline=(20, 20, 24, 255))
    d.rectangle([58, 2, 72, 7], fill=(120, 220, 160, 255))
    return im


def glass_counter(w, goods, seed=3):
    """A pastry counter: wooden base, glass case with goods inside."""
    rng = random.Random(seed)
    W, H = w, 50
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 22, W - 1, H - 1], fill=(130, 86, 56, 255), outline=(80, 52, 34, 255))
    for x in range(6, W - 6, 16):
        d.rectangle([x, 28, x + 11, H - 6], outline=(100, 66, 44, 255))
    d.rectangle([0, 2, W - 1, 22], fill=(190, 226, 236, 150), outline=(150, 170, 180, 255))
    x = 4
    while x < W - 18:
        g = goods[rng.randrange(len(goods))]
        im.alpha_composite(g, (x, 20 - g.height))
        x += g.width + 2
    d.line([2, 4, W - 3, 4], fill=(240, 250, 255, 200))
    return im


def popcorn_machine():
    im = Image.new('RGBA', (34, 62), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([2, 36, 31, 61], fill=(200, 40, 40, 255), outline=(120, 20, 30, 255))
    d.rectangle([4, 8, 29, 36], fill=(250, 240, 200, 120), outline=(140, 30, 30, 255))
    rng = random.Random(5)
    for _ in range(70):
        x, y = rng.randint(6, 27), rng.randint(20, 34)
        d.point((x, y), fill=(250, 230, 150, 255))
    d.rectangle([0, 2, 33, 9], fill=(220, 50, 50, 255))
    d.text((7, 1), 'POP', fill=(255, 240, 160, 255))
    return im


def pegboard(w_tiles=3):
    W, H = w_tiles * T, 56
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], fill=(196, 160, 110, 255), outline=(120, 90, 60, 255))
    for y in range(4, H, 6):
        for x in range(4, W, 6):
            d.point((x, y), fill=(140, 110, 76, 255))
    rng = random.Random(w_tiles)
    for x in range(6, W - 10, 12):
        kind = rng.random()
        if kind < 0.33:
            d.line([x + 3, 8, x + 3, 30], fill=(120, 80, 50, 255), width=2)
            d.rectangle([x, 6, x + 7, 11], fill=(150, 156, 166, 255))
        elif kind < 0.66:
            d.line([x, 34, x + 8, 50], fill=(220, 60, 40, 255), width=3)
            d.line([x + 6, 34, x + 3, 40], fill=(180, 180, 190, 255), width=2)
        else:
            d.ellipse([x, 12, x + 9, 21], outline=(80, 80, 90, 255), width=2)
            d.rectangle([x + 2, 36, x + 7, 50], fill=rng.choice([(60, 120, 200), (240, 200, 60), (90, 170, 90)]) + (255,))
    return im


def paint_cans():
    im = Image.new('RGBA', (60, 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cols = [(200, 60, 60), (60, 120, 200), (240, 200, 60), (90, 170, 90), (240, 240, 236)]
    for i in range(5):
        x = 2 + i * 11
        y = 10 if i % 2 else 14
        c = cols[i]
        d.rectangle([x, y, x + 9, 29], fill=(170, 176, 186, 255), outline=(100, 104, 112, 255))
        d.rectangle([x + 1, y + 5, x + 8, y + 11], fill=c + (255,))
    return im


def sushi_bar(w_tiles):
    W, H = w_tiles * T, 46
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 14, W - 1, H - 1], fill=(60, 44, 36, 255), outline=(30, 20, 18, 255))
    d.rectangle([0, 6, W - 1, 16], fill=(214, 186, 140, 255), outline=(150, 120, 80, 255))
    rng = random.Random(8)
    for x in range(6, W - 12, 14):
        d.ellipse([x, 2, x + 10, 10], fill=(250, 250, 250, 255), outline=(60, 60, 60, 255))
        c = rng.choice([(240, 120, 90), (240, 180, 160), (90, 140, 60), (250, 210, 80)])
        d.ellipse([x + 3, 4, x + 7, 8], fill=c + (255,))
    for x in range(8, W - 8, 24):
        d.rectangle([x, 22, x + 14, 40], outline=(90, 70, 50, 255))
    return im


def lantern_jp(color=(220, 60, 50)):
    im = Image.new('RGBA', (16, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([8, 0, 8, 4], fill=(40, 30, 30, 255))
    d.rectangle([4, 4, 11, 6], fill=(40, 30, 30, 255))
    d.ellipse([1, 5, 14, 22], fill=color + (255,))
    for y in (9, 13, 17):
        d.line([2, y, 13, y], fill=shade(color, 0.7) + (255,))
    d.rectangle([4, 21, 11, 23], fill=(40, 30, 30, 255))
    return im


def coffee_machine():
    im = Image.new('RGBA', (34, 34), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([2, 4, 31, 31], fill=(170, 176, 186, 255), outline=(80, 84, 92, 255))
    d.rectangle([5, 8, 28, 14], fill=(60, 64, 72, 255))
    for x in (9, 21):
        d.rectangle([x, 16, x + 4, 20], fill=(40, 40, 46, 255))
        d.rectangle([x - 1, 24, x + 5, 29], fill=(250, 250, 250, 255))
    d.rectangle([2, 0, 31, 4], fill=(110, 116, 126, 255))
    return im


def build_props():
    bread = sheet('bread')
    pastries = [trim(bread.crop((x, y, x + 32, y + 32))) for x in range(0, 256, 32) for y in (0, 32)]
    pastries = [p for p in pastries if p.width > 4][:10]
    pastries = [p.resize((max(6, p.width * 2 // 3), max(6, p.height * 2 // 3))) for p in pastries]
    cakes = [trim(crop('cakes', x, 0, 32, 32)) for x in (0, 32, 64)]
    defprop('gondola_food', gondola(3, 1), foot=(-48, -24, 48, 1))
    defprop('gondola_food_b', gondola(3, 7), foot=(-48, -24, 48, 1))
    defprop('gondola_tools', gondola(3, 4, 'tools'), foot=(-48, -24, 48, 1))
    defprop('fridge_wall', fridge_wall(3), foot=(-48, -24, 48, 1))
    defprop('checkout', checkout(), foot=(-40, -20, 40, 1))
    defprop('counter_pastry', glass_counter(96, pastries), foot=(-48, -20, 48, 1))
    defprop('counter_cakes', glass_counter(96, cakes + pastries[:3], 4), foot=(-48, -20, 48, 1))
    defprop('popcorn', popcorn_machine(), foot=(-16, -14, 16, 1))
    defprop('pegboard', pegboard(3), foot=(-48, -10, 48, 1))
    defprop('paint_cans', paint_cans(), foot=(-30, -12, 30, 1))
    defprop('sushi_bar', sushi_bar(5), foot=(-80, -20, 80, 1))
    defprop('lantern_red', lantern_jp(), anchor=(8, 70), foot=None, over=True)
    defprop('coffee_machine', coffee_machine(), foot=None)
    defprop('cart', trim(sheet('office_cart')), foot=(-10, -8, 10, 1))
    defprop('cooler', trim(crop('office_cooler', 0, 0, 32, 64)), foot=(-10, -8, 10, 1))
    # wooden furniture
    defprop('counter_3', obj('furniture', 3, 0, 3, 2), foot=(-48, -30, 48, 1))
    defprop('counter_sink', obj('furniture', 6, 0, 1, 2), foot=(-16, -30, 16, 1))
    defprop('counter_stove', obj('furniture', 7, 0, 1, 2), foot=(-16, -30, 16, 1))
    defprop('bookcase', obj('furniture', 11, 4, 2, 2), foot=(-30, -16, 30, 1))
    defprop('dish_shelf', obj('furniture', 13, 4, 1, 3), foot=(-14, -16, 14, 1))
    defprop('table_dining', obj('furniture', 4, 5, 3, 3), foot=(-44, -50, 44, 1))
    defprop('table_round_w', obj('furniture', 7, 7, 2, 2), foot=(-30, -26, 30, 1))
    defprop('chair_w', obj('furniture', 9, 7, 1, 2), foot=(-8, -8, 8, 1))
    defprop('stool', obj('furniture', 14, 7), foot=(-8, -6, 8, 1))
    defprop('stool_b', obj('furniture', 15, 7), foot=(-8, -6, 8, 1))
    defprop('table_small', obj('furniture', 13, 7, 1, 2), foot=(-14, -12, 14, 1))
    defprop('sofa', obj('furniture', 0, 14, 2, 1), foot=(-30, -14, 30, 1))
    defprop('sofa_b', obj('furniture', 2, 14, 2, 1), foot=(-30, -14, 30, 1))
    defprop('armchair', obj('furniture', 12, 15), foot=(-12, -10, 12, 1))
    defprop('armchair_b', obj('furniture', 13, 15), foot=(-12, -10, 12, 1))
    defprop('plant_palm', obj('city_inside', 10, 3, 1, 2), foot=(-10, -8, 10, 1))
    defprop('plant_ficus', obj('city_inside', 11, 3, 1, 2), foot=(-10, -8, 10, 1))
    defprop('piano', obj('city_inside', 14, 5, 3, 3), foot=(-44, -40, 44, 1))
    defprop('rope', obj('vstreets', 0, 53, 2, 2), foot=(-30, -6, 30, 1))


# ------------------------------------------------------------ the rooms

def monoprix(rng):
    floor = lambda m: square_tiles(m, 3, (232, 232, 228), 32, (220, 222, 224))
    m = room('monoprix', 'Monoprix', 16, 13, floor, lambda w, h: tiles_wall(w, h, (238, 236, 232)), rng, door_x=7, trim_color=(190, 50, 56))
    d = ImageDraw.Draw(m.ground)
    m.paste(sign_board('monoprix', 110, (222, 40, 50), size=15), 8 * T - 55, 20)
    for x, y in ((2.2, 2.9), (5.2, 2.9), (10.8, 2.9), (13.8, 2.9)):
        m.prop_t('fridge_wall', x, y)
    for x in (2.6, 6.4):
        for y in (6.2, 9.0):
            m.prop_t('gondola_food' if (x + y) % 2 else 'gondola_food_b', x, y)
    for x, y in ((11.6, 6.4), (14.0, 6.4)):
        m.prop_t('crates_stack', x, y)
    for k in range(4):
        m.prop_t(f'crate_{k}', 10.6 + k * 0.9, 8.4)
        m.prop_t(f'crate_{k + 4}', 10.6 + k * 0.9, 9.3)
    m.prop_t('checkout', 12.3, 11.4)
    m.prop_t('cart', 4.4, 11.6)
    m.prop_t('cart', 5.0, 11.7)
    m.spot('caisse', 12.3, 12.1)
    m.spot('rayon', 6.0, 7.6)
    return m


def columbus(rng):
    floor = lambda m: planks(m, 3, (156, 110, 70), 2)
    m = room('columbus', 'Columbus Café', 14, 11, floor, lambda w, h: bricks(w, h, rng), rng, door_x=6, trim_color=(60, 44, 36))
    m.paste(sign_board('Columbus Café', 130, (40, 70, 56), size=13), 7 * T - 65, 14)
    menu_board(m, 2 * T, 22, ['CAPPUCCINO', 'LATTE', 'MUFFIN', 'COOKIE'])
    menu_board(m, 10 * T, 22, ['SMOOTHIE', 'CHOCOLAT', 'BAGEL', 'THÉ'])
    m.prop_t('counter_cakes', 4.6, 4.4)
    m.prop_t('counter_3', 8.4, 4.4)
    m.prop('coffee_machine', 8.4 * T, 3.5 * T)
    m.spot('comptoir', 6.5, 5.2)
    for (x, y) in ((2.0, 7.0), (5.2, 7.6)):
        m.prop_t('table_small', x, y)
        m.prop_t('armchair', x - 0.8, y + 0.1)
        m.prop_t('armchair_b', x + 0.8, y + 0.1)
    m.prop_t('sofa', 11.4, 9.6)
    m.prop_t('table_small', 11.4, 8.2)
    m.prop_t('plant_ficus', 1.0, 9.6)
    m.prop_t('plant_palm', 13.0, 4.5)
    m.prop_t('bookcase', 12.4, 3.0) if False else None
    m.spot('table', 2.0, 8.0)
    return m


def cinema(rng):
    floor = lambda m: carpet(m, 3)
    m = room('cinema', 'Cineplanet', 14, 11, floor, lambda w, h: wood_panels(w, h, (90, 30, 40)), rng, door_x=6, trim_color=(50, 20, 30))
    for k, c in enumerate([(200, 60, 70), (60, 90, 170), (230, 170, 50), (40, 140, 120)]):
        wall_poster(m, (1.2 + k * 3.2) * T, 20, 34, 52, c)
    m.paste(sign_board('SALLE 1', 80, (30, 20, 30), (255, 210, 80), 12), 10 * T, 70)
    m.prop_t('counter_3', 3.0, 5.0)
    m.prop_t('popcorn', 1.2, 5.0)
    m.prop_t('rope', 9.0, 6.4)
    m.prop_t('rope', 12.0, 6.4)
    m.spot('guichet', 3.0, 5.8)
    m.spot('salle', 11.0, 3.4)
    m.warp('salle', 10 * T, 2 * T + 8, 2 * T, 14, to='cinema', spawn='salle', dir='down', label='salle')
    m.block(10 * T, 2 * T, 12 * T, 3 * T - 4, 0)
    d = ImageDraw.Draw(m.ground)
    d.rectangle([10 * T, 22, 12 * T, 3 * T - 6], fill=(20, 10, 16, 255))
    d.rectangle([10 * T + 2, 24, 11 * T - 2, 3 * T - 6], fill=(140, 30, 40, 255))
    d.rectangle([11 * T + 2, 24, 12 * T - 2, 3 * T - 6], fill=(140, 30, 40, 255))
    m.prop_t('plant_palm', 13.0, 9.4)
    m.prop_t('bench_back', 6.0, 9.6) if False else None
    return m


def weldom(rng):
    floor = lambda m: square_tiles(m, 3, (178, 180, 176), 48)
    m = room('weldom', 'Weldom', 15, 12, floor, lambda w, h: plaster(w, h, (226, 230, 220), rng, False), rng, door_x=6, trim_color=(40, 120, 60))
    m.paste(sign_board('Weldom', 100, (40, 150, 70), size=14), 7 * T - 40, 14)
    for x in (2.0, 5.2, 9.8, 13.0):
        m.prop_t('pegboard', x, 3.0)
    for x, y in ((2.6, 6.4), (6.6, 6.4), (2.6, 9.2), (10.6, 6.4)):
        m.prop_t('gondola_tools', x, y)
    m.prop_t('paint_cans', 11.2, 9.4)
    m.prop_t('paint_cans', 13.0, 9.6)
    m.prop_t('checkout', 11.8, 10.8) if False else None
    m.spot('rayon', 6.6, 7.6)
    return m


def boulangerie(rng):
    floor = floor_tex(4, 52)
    m = room('boulangerie', 'Boulangerie', 11, 9, floor, lambda w, h: plaster(w, h, (240, 226, 196), rng, False), rng, door_x=4, trim_color=(120, 70, 44))
    m.prop_t('counter_pastry', 3.0, 4.6)
    m.prop_t('counter_pastry', 7.6, 4.6)
    m.spot('comptoir', 5.4, 5.4)
    m.prop_t('sacks', 9.6, 7.6)
    m.prop_t('plant_ficus', 1.0, 7.6)
    return m


def sushi(rng):
    floor = lambda m: planks(m, 3, (110, 76, 50), 5)
    m = room('sushi', 'Sushi Sakura', 13, 10, floor, lambda w, h: wood_panels(w, h, (170, 130, 86)), rng, door_x=5, trim_color=(40, 30, 28))
    m.prop_t('sushi_bar', 6.5, 4.6)
    for k in range(5):
        m.prop_t('stool', 4.6 + k * 0.95, 5.5)
    for x in (2.5, 6.5, 10.5):
        m.prop_t('lantern_red', x, 6.4)
    m.prop_t('plant_palm', 1.0, 8.4)
    m.prop_t('table_small', 10.6, 7.8)
    m.prop_t('stool', 9.8, 8.1)
    m.prop_t('stool_b', 11.4, 8.1)
    m.spot('comptoir', 6.5, 6.4)
    return m


def build_all(rng):
    build_props()
    return [monoprix(rng), columbus(rng), cinema(rng), weldom(rng), boulangerie(rng), sushi(rng)]
