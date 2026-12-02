"""
Chapter 7 · Dix-huit bougies (24 January 2025):
  paris_gare: a big Paris station hall under its glass roof, the departures board, the platforms;
  nancy: a village twenty minutes from Nancy, under the snow, and the family house;
  fete: the party room, the long table, the cake, the board game.
"""
import math
import random
from PIL import Image, ImageDraw, ImageFont
from mapkit import T, Map, defprop, obj, trim, ellipse, lpc_block, crop, tint, FONT_B, flip
from facade import House, shade, stone_wall, plaster, sign_board, roof
import ground as G
from town import place_row, tree_shadow, crenels, abribus, bus_pole
from interiors import room, planks, square_tiles, carpet, wood_panels, bricks, tiles_wall, wall_frame
from places import rug, poster, internal_wall_h


def snow(w, h, rng):
    im = Image.new('RGBA', (w, h), (234, 240, 250, 255))
    px = im.load()
    for y in range(h):
        for x in range(w):
            r = rng.random()
            if r < 0.12:
                px[x, y] = (214, 224, 242, 255)
            elif r < 0.14:
                px[x, y] = (255, 255, 255, 255)
            elif r < 0.145:
                px[x, y] = (196, 210, 236, 255)
    return im


def snowy_roofs(m, x, base, houses, rng):
    """Snow on the roofs of a row of houses (tile x, facade line `base`): smooth, with a soft overhang."""
    d = ImageDraw.Draw(m.ground)
    X = x * T
    for h in houses:
        W = h.w * T
        top = base * T - h.height()
        rp = h.roof_px()
        for yy in range(rp - 4):
            band = (yy // 10) % 2
            c = (242, 246, 252) if not band else (232, 238, 248)
            d.line([X, top + yy, X + W - 1, top + yy], fill=c + (255,))
        # ridge highlight and the wavy overhang
        d.line([X, top, X + W - 1, top], fill=(255, 255, 255, 255), width=2)
        for xx in range(X, X + W, 2):
            wave = int(3 + 2 * math.sin(xx / 7.0) + rng.random())
            d.line([xx, top + rp - 6, xx, top + rp - 6 + wave], fill=(246, 250, 255, 255), width=2)
            d.point((xx, top + rp - 5 + wave), fill=(196, 210, 236, 255))
        # a few dark tile ends peeking out
        for xx in range(X + 4, X + W - 4, 16):
            d.rectangle([xx, top + rp - 12, xx + 3, top + rp - 9], fill=(150, 110, 100, 255))
        # icicles under the eaves
        for xx in range(X + 3, X + W - 3, 7):
            l = rng.randint(3, 9)
            d.line([xx, top + rp + 2, xx, top + rp + 2 + l], fill=(220, 236, 252, 255))
        X += W


def fir(lights=False):
    im = Image.new('RGBA', (64, 104), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k, (y, w) in enumerate(((8, 14), (26, 22), (44, 30), (62, 40))):
        d.polygon([(32, y - 10), (32 - w, y + 22), (32 + w, y + 22)], fill=(40, 86, 64, 255))
        d.polygon([(32, y - 6), (32 - w + 4, y + 18), (32 - 2, y + 18)], fill=(58, 112, 80, 255))
        d.line([(32 - w + 2, y + 21), (32 + w - 2, y + 21)], fill=(236, 244, 252, 255), width=3)
    d.rectangle([28, 84, 36, 103], fill=(96, 64, 44, 255))
    if lights:
        r = random.Random(3)
        for _ in range(26):
            x, y = r.randint(10, 54), r.randint(10, 80)
            if abs(x - 32) < (y + 4) * 0.45:
                d.rectangle([x, y, x + 2, y + 2], fill=r.choice([(255, 220, 90), (255, 120, 140), (140, 220, 255)]) + (255,))
        d.polygon([(32, 0), (35, 7), (29, 7)], fill=(255, 220, 90, 255))
    return im


def tgv():
    W, H = 340, 90
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([4, 82, W - 4, 88], fill=(30, 24, 30, 90))
    d.polygon([(2, 20), (W - 60, 14), (W - 4, 50), (W - 6, 76), (2, 76)], fill=(236, 238, 242, 255), outline=(60, 66, 80, 255))
    d.rectangle([2, 54, W - 10, 62], fill=(40, 60, 140, 255))
    d.rectangle([2, 62, W - 10, 66], fill=(200, 50, 60, 255))
    for x in range(14, W - 90, 26):
        d.rectangle([x, 26, x + 20, 40], fill=(60, 80, 110, 255))
    d.polygon([(W - 60, 22), (W - 30, 32), (W - 30, 40), (W - 60, 40)], fill=(60, 80, 110, 255))
    f = ImageFont.truetype(FONT_B, 11)
    d.text((16, 44), 'TGV · PARIS › NANCY', font=f, fill=(40, 60, 140, 255))
    for x in (40, 90, W - 120, W - 70):
        d.ellipse([x - 9, 72, x + 9, 90], fill=(36, 34, 40, 255))
    return im


def board():
    """The departures board, black with yellow letters."""
    im = Image.new('RGBA', (224, 84), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 223, 83], fill=(24, 24, 30, 255), outline=(90, 90, 100, 255), width=3)
    d.fontmode = '1'
    f = ImageFont.truetype(FONT_B, 10)
    rows = [('09:42', 'NANCY', 'A'), ('10:05', 'STRASBOURG', 'B'), ('10:12', 'METZ', 'C'), ('10:30', 'REIMS', 'A'), ('10:47', 'SALON', '??')]
    d.text((8, 4), 'DÉPARTS', font=f, fill=(255, 210, 80, 255))
    for i, (t, dest, q) in enumerate(rows):
        y = 18 + i * 12
        d.text((8, y), t, font=f, fill=(255, 210, 80, 255))
        d.text((52, y), dest, font=f, fill=(255, 210, 80, 255))
        d.text((196, y), q, font=f, fill=(255, 210, 80, 255))
    return im


def balloons():
    im = Image.new('RGBA', (40, 70), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for (x, y, c) in ((10, 10, (240, 110, 140)), (26, 6, (255, 210, 80)), (20, 22, (140, 200, 255))):
        d.ellipse([x - 8, y - 10, x + 8, y + 10], fill=c + (255,))
        d.ellipse([x - 4, y - 6, x - 1, y - 2], fill=(255, 255, 255, 180))
        d.line([x, y + 10, 20, 68], fill=(200, 200, 210, 255))
    return im


def party_table(w=176):
    im = Image.new('RGBA', (w, 70), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([4, 14, w - 5, 52], fill=(120, 80, 50, 255))
    d.rectangle([0, 6, w - 1, 46], fill=(250, 248, 242, 255), outline=(200, 196, 188, 255))
    for x in range(0, w, 8):
        d.pieslice([x, 40, x + 8, 50], 0, 180, fill=(250, 248, 242, 255))
    r = random.Random(w)
    for x in range(14, w - 14, 30):
        d.ellipse([x - 8, 10, x + 8, 20], fill=(255, 255, 255, 255), outline=(180, 180, 190, 255))
        d.ellipse([x - 8, 30, x + 8, 40], fill=(255, 255, 255, 255), outline=(180, 180, 190, 255))
        d.rectangle([x + 10, 8, x + 13, 16], fill=(200, 230, 250, 200))
        d.rectangle([x + 10, 28, x + 13, 36], fill=(200, 230, 250, 200))
    for x in (w // 3, 2 * w // 3):
        c = r.choice([(240, 140, 60), (200, 60, 90), (120, 180, 80)])
        d.rectangle([x - 3, 0, x + 3, 22], fill=c + (255,))
        d.rectangle([x - 1, -2, x + 1, 2], fill=(60, 60, 60, 255))
    for x in (8, w - 14):
        d.rectangle([x, 52, x + 5, 69], fill=(96, 64, 40, 255))
    return im


def cake():
    im = Image.new('RGBA', (64, 52), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 30, 62, 50], fill=(230, 230, 236, 255))
    d.rectangle([8, 18, 56, 40], fill=(120, 70, 40, 255))
    d.ellipse([8, 12, 56, 26], fill=(250, 230, 220, 255))
    d.ellipse([8, 34, 56, 46], fill=(120, 70, 40, 255))
    for i in range(18):
        a = i / 18 * math.pi * 2
        x, y = 32 + math.cos(a) * 20, 19 + math.sin(a) * 5
        d.line([x, y - 6, x, y], fill=(240, 180, 200, 255), width=2)
        d.point((x, y - 8), fill=(255, 210, 80, 255))
    return im


def build_props():
    defprop('fir', fir(), foot=(-8, -8, 8, 1))
    defprop('fir_lights', fir(True), foot=(-8, -8, 8, 1))
    defprop('tgv', tgv(), foot=(-168, -30, 168, 1))
    defprop('board', board(), anchor=(112, 120), foot=(-6, -6, 6, 1))
    defprop('balloons', balloons(), foot=(-6, -4, 6, 1))
    defprop('cake', cake(), foot=None)
    defprop('party_table', party_table(), foot=(-86, -40, 86, 1))
    pil = Image.new('RGBA', (26, 110), (0, 0, 0, 0))
    d = ImageDraw.Draw(pil)
    d.rectangle([7, 0, 18, 109], fill=(80, 90, 110, 255))
    d.rectangle([7, 0, 9, 109], fill=(120, 132, 150, 255))
    d.rectangle([2, 100, 23, 109], fill=(60, 66, 80, 255))
    defprop('pillar', pil, foot=(-11, -10, 11, 1))
    kiosk = Image.new('RGBA', (72, 70), (0, 0, 0, 0))
    d = ImageDraw.Draw(kiosk)
    d.rectangle([0, 10, 71, 69], fill=(200, 60, 60, 255), outline=(110, 30, 30, 255))
    d.rectangle([4, 24, 67, 50], fill=(240, 232, 214, 255))
    for x in range(8, 64, 8):
        d.rectangle([x, 28, x + 5, 46], fill=[(70, 120, 200), (230, 180, 60), (90, 170, 90), (220, 90, 90)][x // 8 % 4] + (255,))
    d.rectangle([0, 0, 71, 12], fill=(40, 40, 46, 255))
    d.fontmode = '1'
    d.text((10, 1), 'RELAY', font=ImageFont.truetype(FONT_B, 10), fill=(255, 255, 255, 255))
    defprop('kiosk', kiosk, foot=(-36, -18, 36, 1))


def paris_gare():
    rng = random.Random(71)
    m = Map('paris_gare', 26, 22, 'Paris · Gare de l\'Est', seed=71)
    W, H = m.w * T, m.h * T
    m.paste(G.flagstones(W, H, rng, (196, 192, 186), big=True), 0, 0)
    d = ImageDraw.Draw(m.ground)
    # glass roof seen from inside, iron arches
    for y in range(4 * T):
        t = y / (4 * T)
        d.line([0, y, W, y], fill=(int(150 + 40 * t), int(170 + 30 * t), int(190 + 20 * t), 255))
    for x in range(0, W, 48):
        d.line([x, 0, x, 4 * T], fill=(70, 76, 90, 255), width=3)
    for k in range(4):
        d.arc([-40 + k * W // 3, -60, W // 3 + 40 + k * W // 3, 4 * T + 40], 180, 360, fill=(60, 66, 80, 255), width=4)
    d.rectangle([0, 4 * T - 8, W, 4 * T], fill=(70, 76, 90, 255))
    m.block(0, 0, W, 4 * T)
    m.prop('board', 13 * T, 5.4 * T)
    m.spot('panneau', 13.0, 8.0)
    for x in (4, 9, 17, 22):
        m.prop_t('pillar', x, 9.4)
        m.prop_t('pillar', x, 15.4)
    m.prop_t('kiosk', 3.6, 6.8)
    m.prop_t('bench_back', 20.0, 7.0)
    m.prop_t('bench_back', 7.0, 12.6)
    m.prop_t('bin_green', 11.0, 12.4)
    # the platforms with two trains
    d.rectangle([0, 17 * T, W, 17 * T + 6], fill=(240, 220, 90, 255))
    m.paste(G.gravel(W, 5 * T - 6, rng, (104, 98, 92)), 0, 17 * T + 6)
    for y in (18 * T + 10, 20 * T + 20):
        for x in range(0, W, 12):
            d.rectangle([x, y - 6, x + 6, y + 10], fill=(96, 76, 60, 255))
        d.rectangle([0, y, W, y + 4], fill=(150, 150, 160, 255))
    m.prop('tgv', 13 * T, 21.4 * T)
    m.block(0, 17 * T + 4, W, H)
    m.spot('arrivee', 13.0, 16.4)
    m.spot('spawn', 13.0, 16.4)
    m.zone('Paris · Gare de l\'Est', 0, 4 * T, W, 13 * T)
    m.zone('Quai 4 · TGV en provenance d\'Avignon', 0, 15 * T, W, 3 * T)
    return m


def nancy():
    rng = random.Random(72)
    m = Map('nancy', 30, 26, 'Un village près de Nancy', seed=72)
    W, H = m.w * T, m.h * T
    m.paste(snow(W, H, rng), 0, 0)
    d = ImageDraw.Draw(m.ground)
    # the family house and its neighbours, roofs under the snow
    row = [House(5, floors=1, color='grey', shutters='grey', seed=701, roof_h=3, roof_color=(108, 108, 124)),
           House(9, floors=1, color='cream', shutters='red', seed=702, roof_h=3, roof_color=(120, 110, 120), door_kind='wood', balcony_floor=0),
           House(6, floors=1, color='stone', shutters='green', seed=703, roof_h=3, roof_color=(108, 108, 124))]
    doors = place_row(m, 2, 11, row, doors_open=(1,))
    snowy_roofs(m, 2, 11, row, rng)
    dx = doors[1][0]
    m.warp('maison', dx - 10, 11 * T - 12, 20, 12, to='fete', spawn='entry', dir='up')
    m.spot('out_fete', dx / T, 11.6)
    m.spot('porte', dx / T, 11.6)
    # the village street (snow-covered road), the church and the fir with lights
    d.rectangle([0, 14 * T, W, 18 * T], fill=(210, 216, 228, 255))
    for x in range(0, W, 20):
        d.line([x, 15 * T + 14, x + 10, 15 * T + 14], fill=(176, 184, 200, 255), width=2)
        d.line([x + 6, 16 * T + 20, x + 14, 16 * T + 20], fill=(176, 184, 200, 255), width=2)
    m.prop_t('fir_lights', 24.0, 13.4)
    m.spot('sapin', 24.0, 14.2)
    for (x, y) in ((1.0, 13.0), (27.8, 6.4), (2.4, 20.6), (26.6, 21.4), (19.0, 21.0)):
        m.prop_t('fir', x, y)
    for x in (6, 16):
        m.prop_t('lamp', x, 13.8)
    m.prop_t('car_grey_l', 8.6, 17.6)
    m.spot('voiture', 10.8, 18.4)
    m.spot('spawn', 10.8, 18.4)
    # snowman
    d.ellipse([20 * T, 18 * T, 20 * T + 26, 18 * T + 24], fill=(250, 252, 255, 255), outline=(200, 210, 230, 255))
    d.ellipse([20 * T + 4, 18 * T - 14, 20 * T + 22, 18 * T + 4], fill=(250, 252, 255, 255), outline=(200, 210, 230, 255))
    d.point((20 * T + 10, 18 * T - 7), fill=(30, 30, 30, 255))
    d.point((20 * T + 16, 18 * T - 7), fill=(30, 30, 30, 255))
    d.line([20 * T + 13, 18 * T - 4, 20 * T + 19, 18 * T - 3], fill=(240, 140, 40, 255), width=2)
    m.block(20 * T, 18 * T - 10, 20 * T + 26, 18 * T + 24)
    m.spot('bonhomme', 20.4, 19.4)
    m.block(0, H - 8, W, H)
    m.block(0, 0, W, 4)
    m.zone('Un village près de Nancy', 0, 0, W, H)
    return m


def fete():
    rng = random.Random(73)
    m = room('fete', 'La fête', 18, 13, lambda mm: planks(mm, 3, (170, 126, 86), 11),
             lambda w, h: plaster(w, h, (246, 232, 214), rng, False), rng, door_x=8, out='nancy', out_spot='out_fete', trim_color=(110, 80, 56))
    d = ImageDraw.Draw(m.ground)
    # garland across the wall: JOYEUX ANNIVERSAIRE CLEM
    letters = 'JOYEUX 18 ANS CLEM'
    f = ImageFont.truetype(FONT_B, 10)
    d.line([20, 18, 18 * T - 20, 18], fill=(120, 90, 60, 255))
    for i, ch in enumerate(letters):
        x = 30 + i * 30
        if ch == ' ':
            continue
        c = [(240, 110, 140), (255, 210, 80), (140, 200, 255), (150, 220, 150)][i % 4]
        d.polygon([(x - 10, 18), (x + 10, 18), (x, 42)], fill=c + (255,))
        d.fontmode = '1'
        d.text((x - 4, 20), ch, font=f, fill=(60, 40, 40, 255))
    wall_frame(m, 1.0 * T, 50, 36, 26, rng)
    wall_frame(m, 15.4 * T, 50, 36, 26, rng)
    for (x, y) in ((0.8, 4.2), (17.2, 4.2), (0.8, 11.6)):
        m.prop_t('balloons', x, y)
    # the long table and the cake
    m.prop_t('party_table', 7.5, 7.6)
    for x in (5.4, 7.0, 8.6):
        m.prop_t('chair_w', x, 5.6)
    m.prop('cake', 7.5 * T, 6.5 * T, solid=False, depth=40)
    m.spot('gateau', 7.5, 8.6)
    rug(m, 12.2, 8.6, 4.6, 2.8, (170, 60, 70), (230, 200, 120))
    m.prop_t('sofa', 14.5, 9.4)
    m.spot('canape', 14.5, 10.4)
    m.prop_t('table_small', 4.0, 11.0)
    m.spot('jeu', 4.0, 11.9)
    m.prop_t('plant_ficus', 17.2, 11.4)
    m.prop_t('clock_tall', 11.6, 3.6)
    m.spot('entry', 9.0, 11.7)
    return m


def build_all():
    build_props()
    return [paris_gare(), nancy(), fete()]
