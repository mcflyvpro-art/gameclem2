"""
The places outside Salon, reached by the line 86:
  chapter 4: Avignon (the boarding school, the station, the ramparts), the internat bedroom,
             Pélissanne (Clem's family house and garden) and the inside of the house;
  chapter 5: Mallemort (Sam's mother's house and its pool), the inside with Sam's bedroom,
             Mérindol (Sam's father's street) and la cabane.
"""
import math
import random
from PIL import Image, ImageDraw, ImageFont
from mapkit import T, Map, defprop, obj, trim, ellipse, lpc_block, crop, tint, FONT_B, flip
from facade import House, shade, stone_wall, plaster, sign_board, roof, window
import ground as G
from town import place_row, tree_shadow, crenels, abribus, bus_pole, tower_img
from interiors import room, planks, square_tiles, carpet, wood_panels, bricks, tiles_wall, wall_frame, menu_board


# ------------------------------------------------------------ painted pieces

def pool(m, x, y, w, h, rng, float_=True):
    """A swimming pool (tile coords) with its white coping, ladder and a pink float."""
    X, Y, Wp, Hp = x * T, y * T, w * T, h * T
    d = ImageDraw.Draw(m.ground)
    d.rectangle([X - 8, Y - 8, X + Wp + 7, Y + Hp + 7], fill=(236, 232, 220, 255))
    d.rectangle([X - 8, Y - 8, X + Wp + 7, Y - 5], fill=(250, 248, 240, 255))
    water = G.water(Wp, Hp, rng, (70, 170, 210))
    wd = ImageDraw.Draw(water)
    wd.rectangle([0, 0, Wp - 1, 6], fill=(50, 130, 170, 255))
    for k in range(Wp * Hp // 260):
        px_, py_ = rng.randrange(Wp), rng.randrange(8, Hp)
        wd.line([px_, py_, px_ + rng.randint(4, 10), py_], fill=(170, 230, 250, 255))
    m.paste(water, X, Y)
    # ladder
    d.rectangle([X + Wp - 20, Y - 10, X + Wp - 18, Y + 18], fill=(200, 204, 210, 255))
    d.rectangle([X + Wp - 10, Y - 10, X + Wp - 8, Y + 18], fill=(200, 204, 210, 255))
    for yy in (Y + 2, Y + 10):
        d.line([X + Wp - 18, yy, X + Wp - 10, yy], fill=(200, 204, 210, 255), width=2)
    if float_:
        fx, fy = X + Wp // 3, Y + Hp // 2
        d.ellipse([fx - 14, fy - 9, fx + 14, fy + 9], fill=(250, 130, 170, 255))
        d.ellipse([fx - 6, fy - 4, fx + 6, fy + 4], fill=(70, 170, 210, 255))
        d.arc([fx - 12, fy - 8, fx + 10, fy + 2], 200, 320, fill=(255, 200, 220, 255), width=2)
    m.block(X - 4, Y - 4, X + Wp + 4, Y + Hp + 4)


def lavender(m, x, y, w, rows, rng):
    """Rows of lavender bushes: purple mounds on a strip of dry earth."""
    d = ImageDraw.Draw(m.ground)
    for r in range(rows):
        yy = int((y + r * 1.0) * T)
        d.rectangle([x * T, yy + 10, (x + w) * T, yy + 24], fill=(150, 120, 86, 255))
        for k in range(int(w * T / 14)):
            cx = x * T + 7 + k * 14 + rng.randint(-1, 1)
            cy = yy + 14
            d.ellipse([cx - 8, cy - 9, cx + 8, cy + 7], fill=(96, 120, 70, 255))
            d.ellipse([cx - 7, cy - 11, cx + 7, cy + 3], fill=(124, 98, 176, 255))
            for j in range(10):
                d.point((cx + rng.randint(-6, 6), cy - 10 + rng.randint(0, 10)), fill=rng.choice([(170, 140, 220), (196, 170, 240), (100, 80, 150)]) + (255,))
            d.line([cx - 6, cy + 7, cx + 6, cy + 7], fill=(80, 60, 50, 120))
        m.block(x * T, yy + 6, (x + w) * T, yy + 22)


def lounger():
    im = Image.new('RGBA', (52, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(2, 14), (14, 4), (50, 6), (50, 18), (2, 22)], fill=(240, 240, 236, 255), outline=(150, 150, 160, 255))
    for x in range(16, 50, 6):
        d.line([x, 6, x, 18], fill=(90, 160, 200, 255), width=2)
    d.line([4, 22, 4, 25], fill=(120, 120, 130, 255))
    d.line([48, 18, 48, 25], fill=(120, 120, 130, 255))
    return im


def basket_hoop():
    im = Image.new('RGBA', (36, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([16, 30, 19, 95], fill=(90, 96, 110, 255))
    d.rectangle([2, 0, 33, 22], fill=(240, 240, 240, 255), outline=(80, 80, 90, 255))
    d.rectangle([11, 8, 24, 18], outline=(220, 70, 60, 255))
    d.ellipse([9, 20, 26, 26], outline=(240, 110, 40, 255), width=2)
    for x in range(11, 26, 3):
        d.line([x, 25, x + 1, 34], fill=(240, 240, 240, 200))
    return im


def train():
    """A regional train coach, side view (TER colours)."""
    W, H = 300, 92
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([4, 84, W - 4, 90], fill=(30, 24, 30, 90))
    d.rounded_rectangle([2, 8, W - 3, 78], radius=10, fill=(232, 234, 238, 255), outline=(60, 66, 80, 255))
    d.rectangle([2, 54, W - 3, 66], fill=(160, 170, 180, 255))
    d.rectangle([2, 50, W - 3, 54], fill=(40, 120, 200, 255))
    for x in range(14, W - 30, 34):
        d.rounded_rectangle([x, 20, x + 28, 42], radius=3, fill=(70, 96, 120, 255), outline=(60, 66, 80, 255))
        d.line([x + 4, 38, x + 14, 24], fill=(150, 190, 214, 255))
    d.rectangle([W // 2 - 14, 18, W // 2 + 14, 76], fill=(220, 70, 60, 255), outline=(60, 66, 80, 255))
    d.line([W // 2, 18, W // 2, 76], fill=(60, 66, 80, 255))
    d.rectangle([W // 2 - 10, 24, W // 2 + 10, 40], fill=(90, 120, 140, 255))
    f = ImageFont.truetype(FONT_B, 12)
    d.text((20, 58), 'TER  Avignon › Salon', font=f, fill=(255, 255, 255, 255))
    for x in (40, 80, W - 80, W - 40):
        d.ellipse([x - 10, 72, x + 10, 92], fill=(36, 34, 40, 255))
        d.ellipse([x - 4, 78, x + 4, 86], fill=(160, 160, 170, 255))
    return im


def palace(w, h, rng):
    """A backdrop for Avignon: sky, then the Palais des Papes, massive and pale, with its towers."""
    im = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        d.line([0, y, w, y], fill=(int(120 + 80 * t), int(170 + 50 * t), int(220 + 20 * t), 255))
    for _ in range(5):
        cx, cy = rng.randrange(w), rng.randrange(6, h // 3)
        for k in range(5):
            d.ellipse([cx + k * 16 - 30, cy - 5 + (k % 2) * 3, cx + k * 16 + 4, cy + 7], fill=(250, 250, 255, 200))
    # the palace: a long pale mass, two big towers, battlements, gothic arches
    base = (224, 210, 178)
    x0, x1 = int(w * 0.18), int(w * 0.82)
    body = stone_wall(x1 - x0, h - 40, rng, base)
    im.alpha_composite(body, (x0, 40))
    for tx, tw, th in ((x0 - 20, 70, h - 10), (int(w * 0.55), 80, h + 10), (x1 - 40, 60, h - 20)):
        t = stone_wall(tw, th, rng, shade(base, 0.96))
        im.alpha_composite(t, (tx, h - th))
        im.alpha_composite(crenels(tw, rng, base, 8), (tx, h - th - 8))
    im.alpha_composite(crenels(x1 - x0, rng, base, 8), (x0, 32))
    for k in range(9):
        ax = x0 + 30 + k * ((x1 - x0 - 60) // 8)
        d.rectangle([ax - 7, 80, ax + 7, h - 10], fill=shade(base, 0.8) + (255,))
        d.pieslice([ax - 7, 72, ax + 7, 88], 180, 360, fill=shade(base, 0.8) + (255,))
    # the golden Virgin on the cathedral next door
    d.rectangle([int(w * 0.1), 20, int(w * 0.1) + 22, h], fill=shade(base, 0.92) + (255,))
    d.ellipse([int(w * 0.1) + 6, 6, int(w * 0.1) + 16, 18], fill=(240, 200, 80, 255))
    return im


def internal_wall_h(m, x0, x1, y, trim=(70, 52, 44), face=(214, 204, 186), gaps=()):
    """A wall inside a house, running east-west at tile row y, seen from the south (top + a short face)."""
    d = ImageDraw.Draw(m.ground)
    for x in range(x0, x1):
        if any(a <= x < b for a, b in gaps):
            continue
        d.rectangle([x * T, y * T - 8, (x + 1) * T - 1, y * T - 1], fill=trim + (255,))
        d.rectangle([x * T, y * T, (x + 1) * T - 1, y * T + 22], fill=face + (255,))
        d.line([x * T, y * T + 22, (x + 1) * T - 1, y * T + 22], fill=shade(trim, 0.9) + (255,))
        m.block(x * T, y * T - 8, (x + 1) * T, y * T + 20)


def internal_wall_v(m, x, y0, y1, trim=(70, 52, 44), gaps=()):
    d = ImageDraw.Draw(m.ground)
    for y in range(y0, y1):
        if any(a <= y < b for a, b in gaps):
            continue
        d.rectangle([x * T - 4, y * T, x * T + 4, (y + 1) * T - 1], fill=trim + (255,))
        m.block(x * T - 4, y * T, x * T + 4, (y + 1) * T)


def rug(m, x, y, w, h, c1, c2):
    d = ImageDraw.Draw(m.ground)
    X, Y, W_, H_ = int(x * T), int(y * T), int(w * T), int(h * T)
    d.rectangle([X, Y, X + W_, Y + H_], fill=c1 + (255,))
    d.rectangle([X + 4, Y + 4, X + W_ - 4, Y + H_ - 4], outline=c2 + (255,), width=2)
    for k in range(X + 10, X + W_ - 10, 12):
        d.point((k, Y + H_ // 2), fill=c2 + (255,))


def window_moon(m, x, y):
    d = ImageDraw.Draw(m.ground)
    X, Y = int(x * T), int(y * T)
    d.rectangle([X, Y, X + 46, Y + 40], fill=(70, 52, 44, 255))
    d.rectangle([X + 4, Y + 4, X + 42, Y + 36], fill=(26, 34, 70, 255))
    d.ellipse([X + 26, Y + 8, X + 36, Y + 18], fill=(250, 240, 200, 255))
    d.ellipse([X + 29, Y + 7, X + 39, Y + 17], fill=(26, 34, 70, 255))
    for (sx, sy) in ((10, 12), (16, 26), (34, 28)):
        d.point((X + sx, Y + sy), fill=(255, 255, 255, 255))
    d.line([X + 23, Y + 4, X + 23, Y + 36], fill=(70, 52, 44, 255), width=2)


def poster(m, x, y, c, text=''):
    d = ImageDraw.Draw(m.ground)
    X, Y = int(x * T), int(y * T)
    d.rectangle([X, Y, X + 24, Y + 32], fill=c + (255,), outline=(250, 246, 236, 255))
    d.ellipse([X + 7, Y + 6, X + 17, Y + 16], fill=(255, 236, 200, 255))
    if text:
        d.fontmode = '1'
        d.text((X + 3, Y + 20), text, font=ImageFont.truetype(FONT_B, 8), fill=(255, 255, 255, 255))


def build_props():
    defprop('lounger', lounger(), foot=(-24, -10, 24, 1))
    defprop('basket', basket_hoop(), foot=(-4, -4, 4, 1))
    tr = train()
    defprop('train', tr, foot=(-148, -30, 148, 1))
    defprop('tv', obj('office_tv', 3, 0, 3, 2), foot=(-40, -10, 40, 1))
    defprop('tv_off', obj('office_tv', 0, 0, 3, 2), foot=(-40, -10, 40, 1))
    defprop('bed', obj('furniture', 13, 13, 1, 2), foot=(-15, -46, 15, 1))
    defprop('bed_b', obj('furniture', 15, 13, 1, 2), foot=(-15, -46, 15, 1))
    defprop('bed_big', obj('furniture', 14, 13, 1, 2), foot=(-15, -46, 15, 1))
    defprop('wardrobe', obj('furniture', 7, 2, 2, 2), foot=(-30, -20, 30, 1))
    defprop('dresser', obj('furniture', 14, 2, 1, 2), foot=(-14, -16, 14, 1))
    defprop('desk', obj('furniture', 4, 10, 2, 3), foot=(-30, -24, 30, 1))
    defprop('clock_tall', obj('furniture', 8, 23, 1, 3), foot=(-10, -8, 10, 1))
    defprop('olive', tree_olive(), foot=(-8, -7, 8, 1))
    # bunk bed: two beds stacked with a ladder
    b = obj('furniture', 13, 13, 1, 2)
    bunk = Image.new('RGBA', (b.width + 8, b.height + 40))
    bunk.alpha_composite(b, (4, 40))
    bunk.alpha_composite(b, (4, 0))
    bd = ImageDraw.Draw(bunk)
    for x in (2, b.width + 5):
        bd.rectangle([x, 4, x + 2, bunk.height - 2], fill=(90, 60, 40, 255))
    for y in range(20, bunk.height - 8, 8):
        bd.line([b.width + 3, y, b.width + 7, y], fill=(110, 76, 50, 255), width=2)
    defprop('bunk', bunk, foot=(-18, -50, 18, 1))
    # lockers
    lk = Image.new('RGBA', (60, 60))
    ld = ImageDraw.Draw(lk)
    for k in range(3):
        ld.rectangle([k * 20, 0, k * 20 + 19, 59], fill=(150, 160, 176, 255), outline=(90, 96, 110, 255))
        for y in range(6, 18, 3):
            ld.line([k * 20 + 5, y, k * 20 + 14, y], fill=(110, 120, 136, 255))
        ld.rectangle([k * 20 + 14, 30, k * 20 + 16, 36], fill=(80, 84, 96, 255))
    defprop('lockers', lk, foot=(-30, -12, 30, 1))


def tree_olive():
    from props import tree_img
    canopy = tint(trim(crop('trees', 32, 160, 96, 96)), (160, 176, 140), 0.55)
    canopy = canopy.resize((canopy.width * 3 // 4, canopy.height * 3 // 4), Image.NEAREST)
    trunk = trim(crop('trunks', 96, 8, 32, 80))
    trunk = tint(trunk.resize((trunk.width, 46), Image.NEAREST), (120, 110, 96), 0.4)
    return tree_img(canopy, trunk, overlap=22)


# ------------------------------------------------------------ chapter 4

def pelissanne():
    rng = random.Random(41)
    m = Map('pelissanne', 30, 26, 'Pélissanne · chez Clem', seed=41)
    W, H = m.w * T, m.h * T
    m.terrain(lpc_block('terrain', 0, 7), m.rect_cells(0, 0, 30, 22))
    d = ImageDraw.Draw(m.ground)
    # the villa
    villa = [House(10, floors=1, color='cream', shutters='blue', seed=401, roof_h=3, door_kind='wood_glass', balcony_floor=0),
             House(4, floors=1, color='sand', shutters='blue', seed=402, roof_h=2, door_kind='planks')]
    doors = place_row(m, 10, 10, villa, doors_open=(0,))
    dx = doors[0][0]
    m.warp('maison', dx - 10, 10 * T - 12, 20, 12, to='maison_clem', spawn='entry', dir='up')
    m.spot('out_maison', dx / T, 10.6)
    m.spot('porte', dx / T, 10.3)
    # terrace, gravel path to the gate, driveway
    m.paste(G.flagstones(12 * T, 2 * T + 16, rng, (222, 208, 182)), 9 * T, 10 * T)
    m.paste(G.gravel(2 * T, 9 * T, rng), int(dx) - T, 12 * T + 16)
    m.paste(G.gravel(5 * T, 12 * T, rng), 24 * T, 10 * T)
    m.prop_t('table_round', 13.0, 11.6)
    m.prop_t('umbrella_pole', 13.0, 11.6, solid=False)
    m.prop_t('umbrella_white', 13.0, 11.65)
    for (x, n) in ((12.3, 'chair_iron_l'), (13.7, 'chair_iron_r')):
        m.prop_t(n, x, 11.7, solid=False)
    m.prop_t('pot_tree', 9.6, 11.4)
    m.prop_t('pot_tree', 20.4, 11.4)
    m.prop_t('car_grey_l', 26.6, 13.6)
    m.prop_t('car_blue', 26.4, 18.0)
    # the pool and the loungers
    pool(m, 2, 12, 6, 4, rng)
    m.prop_t('lounger', 3.4, 18.2)
    m.prop_t('lounger', 5.8, 18.2)
    m.spot('piscine', 5.0, 17.2)
    # olive trees and lavender
    for (x, y) in ((17.6, 14.6), (22.0, 15.2), (20.2, 19.6), (10.4, 19.8)):
        m.prop_t('olive', x, y)
        tree_shadow(m, x * T, y * T, 70)
    lavender(m, 12, 15, 5, 4, rng)
    for y in range(1, 22, 3):
        m.prop_t('cypress', 0.6, y + 1.2)
    for x in range(1, 9, 2):
        m.prop_t('pot_cypress', x + 0.5, 10.6) if x in (1, 7) else None
    # garden wall and gate, the street, the bus stop
    wall = stone_wall(W, 22, rng, (206, 192, 166))
    m.paste(wall, 0, 22 * T - 22)
    m.block(0, 22 * T - 22, 13 * T, 22 * T)
    m.block(16 * T, 22 * T - 22, W, 22 * T)
    d.rectangle([13 * T, 22 * T - 22, 16 * T, 22 * T], fill=(120, 124, 132, 255))
    for x in range(13 * T + 4, 16 * T, 8):
        d.line([x, 22 * T - 20, x, 22 * T - 2], fill=(60, 60, 70, 255), width=2)
    d.rectangle([13 * T, 22 * T - 24, 16 * T, 22 * T - 20], fill=(70, 70, 80, 255))
    m.block(13 * T, 22 * T - 22, 16 * T, 22 * T - 12, 0)
    m.spot('portail', 14.5, 21.4)
    m.paste(G.asphalt(W, 4 * T, rng), 0, 22 * T)
    m.paste(G.kerb_h(W, rng), 0, 22 * T)
    m.paste(G.dashes(W), 0, 24 * T)
    m.prop('abribus', 5 * T, 25.4 * T)
    m.prop('bus_pole', 2.6 * T, 25.2 * T)
    m.spot('arret', 7.6, 24.2)
    m.spot('bus', 7.6, 24.2)
    m.block(0, H - 8, W, H)
    m.zone('Pélissanne · chez Clem', 0, 0, W, 22 * T)
    m.zone('Pélissanne · arrêt du 86', 0, 22 * T, W, 4 * T)
    m.spot('jardin', 15.0, 13.4)
    m.spot('spawn', 7.6, 24.2)
    return m


def maison_clem():
    rng = random.Random(42)
    m = room('maison_clem', 'Chez Clem', 20, 16, lambda mm: planks(mm, 3, (196, 160, 116), 7),
             lambda w, h: plaster(w, h, (238, 228, 208), rng, False), rng, door_x=9, out='pelissanne', out_spot='out_maison', trim_color=(110, 86, 64))
    d = ImageDraw.Draw(m.ground)
    # Clem's room (x 0..8, y 3..9): a wall on its right and on its bottom (door at x 3..5)
    square_tiles_room = None
    rug(m, 1.4, 5.2, 4.4, 2.6, (230, 180, 196), (250, 220, 230))
    internal_wall_v(m, 8, 3, 9)
    internal_wall_h(m, 0, 8, 9, gaps=((3, 5),), face=(238, 228, 208))
    m.prop_t('bed_b', 1.6, 6.4)
    m.prop_t('wardrobe', 6.4, 4.4)
    m.prop_t('desk', 6.4, 8.4) if False else None
    m.prop_t('pot_small_d', 4.2, 3.6)
    poster(m, 2.2, 0.8, (200, 90, 130), 'O.R.')
    poster(m, 4.0, 0.8, (60, 90, 160), 'BB')
    m.spot('chambre', 3.6, 6.0)
    m.zone('La chambre de Clem', 0, 3 * T, 8 * T, 6 * T)
    # living room (x 8..20, y 3..9): TV, sofa, bookcase
    rug(m, 11.0, 5.0, 6.0, 3.0, (200, 196, 180), (150, 140, 120))
    m.prop_t('tv', 14.0, 3.6)
    m.prop_t('sofa_b', 14.0, 7.6)
    m.prop_t('bookcase', 10.0, 3.4)
    m.prop_t('plant_ficus', 18.8, 4.0)
    m.prop_t('clock_tall', 18.6, 8.6)
    m.spot('canape', 13.2, 8.2)
    m.zone('Le salon', 8 * T, 3 * T, 12 * T, 6 * T)
    # kitchen and dining room (y 10..16)
    internal_wall_h(m, 0, 8, 10, face=(214, 232, 228)) if False else None
    for (x, n) in ((1.0, 'counter_sink'), (2.0, 'counter_stove')):
        m.prop_t(n, x, 11.6)
    m.prop_t('counter_3', 4.5, 11.6)
    m.prop_t('table_dining', 13.0, 14.0)
    m.spot('table', 11.2, 13.6)
    m.prop_t('pot_small_a', 18.6, 14.8)
    m.zone('La cuisine', 0, 10 * T, 20 * T, 6 * T)
    m.spot('entry', 10.0, 14.7)
    return m


def avignon():
    rng = random.Random(43)
    m = Map('avignon', 34, 38, 'Avignon', seed=43)
    W, H = m.w * T, m.h * T
    m.paste(G.flagstones(W, H, rng, (210, 200, 180)), 0, 0)
    d = ImageDraw.Draw(m.ground)
    # the palace behind the ramparts
    m.paste(palace(W, 5 * T, rng), 0, 0)
    wall = stone_wall(W, 4 * T, rng, (200, 186, 156))
    m.paste(wall, 0, 5 * T)
    m.paste(crenels(W, rng, (206, 192, 162), 12), 0, 5 * T - 12)
    gx = 15 * T
    d.rectangle([gx, 6 * T, gx + 4 * T, 9 * T], fill=(46, 36, 40, 255))
    d.pieslice([gx, 5 * T, gx + 4 * T, 7 * T], 180, 360, fill=(46, 36, 40, 255))
    m.block(0, 0, W, 9 * T)
    m.zone('Les remparts · Avignon', 0, 5 * T, W, 4 * T)
    # boulevard along the walls
    m.paste(G.asphalt(W, 3 * T, rng), 0, 9 * T)
    m.paste(G.kerb_h(W, rng), 0, 12 * T - 2)
    m.paste(G.dashes(W), 0, 10 * T + 14)
    for x in range(2, 34, 5):
        m.prop_t('platane', x, 13.4)
        tree_shadow(m, x * T, 13.4 * T, 80)
    # the lycée and its boarding school
    lyc = [House(9, floors=2, color='stone', shutters='grey', seed=431, fit=270, closed=0.2, windows='grey',
                 shop={'name': 'Lycée pro · Internat', 'sign': (50, 70, 110), 'size': 12, 'awning': None, 'door': 'open_wide', 'frame': (70, 74, 90)}),
           House(6, floors=2, color='cream', shutters='grey', seed=432, fit=262, closed=0.3, windows='grey')]
    dl = place_row(m, 1, 22, lyc, doors_open=())
    dx = dl[0][0]
    m.block(dx - 26, 22 * T - 16, dx + 26, 22 * T, 0)
    m.warp('internat', dx - 24, 22 * T - 12, 48, 12, to='internat', spawn='entry', dir='up')
    m.spot('out_internat', dx / T, 22.6)
    m.spot('lycee', dx / T, 22.6)
    # courtyard: basketball, benches, a tree
    m.paste(G.asphalt(17 * T, 7 * T, rng, (120, 122, 128)), 17 * T, 15 * T)
    d.rectangle([18 * T, 16 * T, 32 * T, 21 * T], outline=(240, 240, 240, 255), width=2)
    d.ellipse([23 * T, 17 * T, 27 * T, 20 * T], outline=(240, 240, 240, 255), width=2)
    m.prop_t('basket', 31.4, 18.8)
    m.prop_t('bench_side', 17.6, 17.4)
    m.prop_t('bin_green', 17.6, 20.6)
    m.zone('La cour du lycée', 17 * T, 15 * T, 17 * T, 7 * T)
    m.spot('cour', 24.0, 18.6)
    # the street to the station
    m.paste(G.flagstones(W, 3 * T, rng, (214, 204, 186)), 0, 22 * T)
    for x in (4, 12, 22, 30):
        m.prop_t('lamp', x, 24.6)
    # the station
    gare = House(14, floors=1, color='stone', shutters='grey', seed=433, fit=230, closed=0.0, windows='white', wall='stone',
                 shop={'name': 'Gare d\'Avignon Centre', 'sign': (40, 50, 80), 'size': 12, 'awning': None, 'door': 'open_wide', 'frame': (60, 60, 70)})
    gare.roof_color = (130, 130, 140)
    dg = place_row(m, 10, 32, [gare], doors_open=())
    gx = dg[0][0]
    m.block(gx - 26, 32 * T - 16, gx + 26, 32 * T, 0)
    m.warp('quai', gx - 24, 32 * T - 12, 48, 12, to='avignon', spawn='quai', dir='down')
    m.spot('gare', gx / T, 32.6)
    m.spot('gare_in', gx / T, 25.4)
    m.prop_t('car_yellow', 5.0, 30.6)
    m.prop_t('car_yellow_l', 28.6, 30.6)
    m.zone('Gare d\'Avignon Centre', 0, 25 * T, W, 7 * T)
    # the platform and the train
    m.paste(G.flagstones(W, 2 * T, rng, (180, 176, 168)), 0, 32 * T)
    d.rectangle([0, 34 * T, W, 34 * T + 6], fill=(240, 220, 90, 255))
    m.paste(G.gravel(W, 4 * T - 6, rng, (110, 104, 96)), 0, 34 * T + 6)
    for y in (35 * T + 8, 36 * T + 20):
        d.rectangle([0, y, W, y + 4], fill=(150, 150, 160, 255))
    for x in range(0, W, 12):
        d.rectangle([x, 35 * T, x + 6, 37 * T + 10], fill=(96, 76, 60, 255))
        d.rectangle([0, 35 * T + 8, W, 35 * T + 12], fill=(150, 150, 160, 255))
    m.block(0, 34 * T + 4, W, H)
    m.prop('train', 17 * T, 36.6 * T)
    m.spot('quai', 9.0, 33.2)
    m.spot('train', 17.0, 33.4)
    m.zone('Quai A · TER pour Salon', 0, 32 * T, W, 6 * T)
    m.spot('spawn', dx / T, 22.6)
    m.spot('bus', 9.0, 33.2)
    return m


def internat():
    rng = random.Random(44)
    m = room('internat', 'Internat · chambre 12', 12, 10, lambda mm: carpet(mm, 3, (70, 80, 104)),
             lambda w, h: plaster(w, h, (196, 210, 200), rng, False), rng, door_x=5, out='avignon', out_spot='out_internat', trim_color=(70, 76, 90))
    window_moon(m, 5.2, 0.9)
    poster(m, 1.2, 1.0, (40, 40, 50), 'DISIZ')
    poster(m, 9.6, 1.0, (180, 60, 60), 'FILM')
    m.prop_t('bunk', 1.4, 5.0)
    m.prop_t('bunk', 10.6, 5.0)
    m.prop_t('bed', 1.4, 8.4)
    m.prop_t('lockers', 8.6, 8.8)
    m.prop_t('desk', 5.2, 4.6) if False else None
    m.spot('lit', 2.6, 8.6)
    m.spot('entry', 6.0, 8.7)
    return m


# ------------------------------------------------------------ chapter 5

def mallemort():
    rng = random.Random(51)
    m = Map('mallemort', 30, 26, 'Mallemort · chez la mère de Sam', seed=51)
    W, H = m.w * T, m.h * T
    m.terrain(lpc_block('terrain', 0, 7), m.rect_cells(0, 0, 30, 22))
    d = ImageDraw.Draw(m.ground)
    house = [House(8, floors=2, color='salmon', shutters='green', seed=501, roof_h=2, door_kind='wood_glass', balcony_floor=0),
             House(4, floors=1, color='ochre', shutters='green', seed=502, roof_h=2, door_kind='planks')]
    dm = place_row(m, 3, 9, house, doors_open=(0,))
    dx = dm[0][0]
    m.warp('maison', dx - 10, 9 * T - 12, 20, 12, to='maison_maman', spawn='entry', dir='up')
    m.spot('out_maison', dx / T, 9.6)
    m.paste(G.flagstones(12 * T, 2 * T, rng, (214, 196, 170)), 3 * T, 9 * T)
    # the big pool in the middle of the garden
    pool(m, 8, 12, 9, 5, rng)
    m.spot('piscine', 12.5, 18.0)
    m.spot('plongeoir', 12.5, 11.4)
    for x in (9.0, 11.6, 14.2):
        m.prop_t('lounger', x, 19.0)
    m.prop_t('table_round', 21.0, 11.0)
    m.prop_t('umbrella_pole', 21.0, 11.0, solid=False)
    m.prop_t('umbrella_yellow', 21.0, 11.05)
    for (x, y) in ((24.6, 4.2), (27.6, 9.6), (2.0, 14.4), (25.4, 17.0)):
        m.prop_t(rng.choice(['pine', 'olive', 'tree']), x, y)
        tree_shadow(m, x * T, y * T, 80)
    for x in range(17, 29, 3):
        m.prop_t('bushA_' + str(1 + x % 4), x + 0.5, 21.2)
    m.prop_t('bin_green', 1.2, 21.0)
    m.spot('jardin', 20.0, 15.0)
    m.spot('balle', 22.0, 16.0)
    # wall, gate, street, bus stop
    wall = stone_wall(W, 22, rng, (200, 180, 150))
    m.paste(wall, 0, 22 * T - 22)
    m.block(0, 22 * T - 22, 13 * T, 22 * T)
    m.block(16 * T, 22 * T - 22, W, 22 * T)
    d.rectangle([13 * T, 22 * T - 22, 16 * T, 22 * T], fill=(140, 110, 80, 255))
    m.block(13 * T, 22 * T - 22, 16 * T, 22 * T - 12, 0)
    m.paste(G.asphalt(W, 4 * T, rng), 0, 22 * T)
    m.paste(G.kerb_h(W, rng), 0, 22 * T)
    m.prop('abribus', 24 * T, 25.4 * T)
    m.prop('bus_pole', 21.6 * T, 25.2 * T)
    m.spot('arret', 26.6, 24.2)
    m.spot('bus', 26.6, 24.2)
    m.spot('portail', 14.5, 21.4)
    m.spot('spawn', 26.6, 24.2)
    m.block(0, H - 8, W, H)
    m.zone('Mallemort · chez la mère de Sam', 0, 0, W, 22 * T)
    m.zone('Mallemort · arrêt du 86', 0, 22 * T, W, 4 * T)
    return m


def maison_maman():
    rng = random.Random(52)
    m = room('maison_maman', 'Chez la mère de Sam', 18, 14, lambda mm: square_tiles(mm, 3, (226, 210, 186), 32, (214, 196, 170)),
             lambda w, h: plaster(w, h, (240, 230, 214), rng, False), rng, door_x=8, out='mallemort', out_spot='out_maison', trim_color=(120, 90, 64))
    # Sam's bedroom (x 9..18, y 3..9)
    internal_wall_v(m, 9, 3, 9)
    internal_wall_h(m, 9, 18, 9, gaps=((12, 14),), face=(240, 230, 214))
    rug(m, 11.0, 5.4, 4.4, 2.4, (60, 90, 140), (180, 200, 230))
    m.prop_t('bed_big', 16.6, 6.4)
    m.prop_t('tv', 13.0, 3.6)
    poster(m, 10.0, 0.9, (40, 40, 50), 'WHIP')
    poster(m, 16.4, 0.9, (200, 160, 40), 'LLL')
    m.spot('lit_sam', 15.6, 7.6)
    m.spot('tele', 13.0, 7.4)
    m.zone('La chambre de Sam', 9 * T, 3 * T, 9 * T, 6 * T)
    # living room and kitchen (left and bottom)
    m.prop_t('sofa', 4.0, 6.4)
    m.prop_t('table_small', 4.0, 5.0) if False else None
    m.prop_t('bookcase', 1.6, 3.4)
    m.prop_t('plant_palm', 7.6, 4.2)
    for (x, n) in ((1.0, 'counter_sink'), (2.0, 'counter_stove')):
        m.prop_t(n, x, 11.4)
    m.prop_t('counter_3', 4.5, 11.4)
    m.prop_t('table_dining', 13.0, 12.0)
    m.spot('salon', 4.0, 7.4)
    m.spot('cuisine', 3.0, 12.4)
    m.zone('Le salon', 0, 3 * T, 9 * T, 6 * T)
    m.spot('entry', 9.0, 12.7)
    return m


def merindol():
    rng = random.Random(53)
    m = room('merindol', 'Mérindol · chez le père de Sam', 14, 11, lambda mm: planks(mm, 3, (150, 112, 78), 9),
             lambda w, h: wood_panels(w, h, (156, 118, 84)), rng, door_x=6, out='mallemort', out_spot='arret', trim_color=(80, 56, 40))
    # la cabane: the bed with blankets and cushions, fairy lights above
    d = ImageDraw.Draw(m.ground)
    rug(m, 2.0, 5.6, 5.0, 3.0, (230, 214, 190), (200, 170, 140))
    for k in range(18):
        x = 2.0 * T + k * 9
        d.ellipse([x, 2.4 * T + (k % 2) * 3, x + 4, 2.4 * T + 4 + (k % 2) * 3], fill=[(255, 220, 120), (255, 170, 190), (170, 220, 255)][k % 3] + (255,))
    d.line([2.0 * T, 2.45 * T, 2.0 * T + 17 * 9, 2.45 * T], fill=(80, 60, 50, 255))
    m.prop_t('bed_big', 4.5, 6.2)
    m.spot('cabane', 4.5, 8.0)
    m.prop_t('tv_off', 10.5, 3.6)
    m.prop_t('sofa_b', 10.5, 7.4)
    m.prop_t('plant_ficus', 13.0, 4.0)
    m.prop_t('dresser', 1.0, 3.6)
    m.zone('La cabane', 1 * T, 3 * T, 7 * T, 6 * T)
    m.spot('entry', 7.0, 9.7)
    return m


def build_all():
    build_props()
    return [pelissanne(), maison_clem(), avignon(), internat(), mallemort(), maison_maman(), merindol()]
