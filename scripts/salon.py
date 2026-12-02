"""
Salon-de-Provence, the hub of the game (56 x 80 tiles).

North to south:
  the Château de l'Empéri on its rock, with the esplanade (the view over the town) and the Place des Centuries;
  the old town: the Tour de l'Horloge over its passage, rue de l'Horloge, the Place Crousillat and the Fontaine Moussue;
  the Cours Carnot: plane trees, café terraces, the Monoprix, the Columbus Café and the stop of the line 86;
  rue Curie: the cinema, Weldom, the sushi bar;
  the park with its bandstand, the canal de Craponne, the villas and the hospital with its own bus stop.
"""
import random
from PIL import Image, ImageDraw
from mapkit import T, Map, defprop, obj, trim, ellipse, lpc_block, crop, flip, tint
from facade import House, PLASTER, shade, sign_board, letters, stone_wall, plaster, window, door, awning, shop_window
import ground as G
from town import place_row, tree_line, tree_shadow, terrace, chateau, clock_tower, fountain_moussue, abribus, bus_pole, crenels


def goods_bread(w):
    im = Image.new('RGBA', (w, 22), (0, 0, 0, 0))
    b = crop('bread', 0, 0, 128, 64)
    for x in range(0, w, 30):
        im.alpha_composite(trim(b.crop(((x // 30 % 4) * 32, 0, (x // 30 % 4) * 32 + 32, 32))).resize((26, 18)), (x, 2))
    return im


def goods_shelves(w, seed=1):
    """Supermarket shelves glimpsed through the glass."""
    rng = random.Random(seed)
    im = Image.new('RGBA', (w, 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for y in (4, 16):
        d.rectangle([0, y + 9, w, y + 10], fill=(200, 200, 205, 255))
        x = 1
        while x < w - 4:
            c = rng.choice([(220, 60, 60), (240, 200, 60), (70, 140, 210), (90, 180, 90), (240, 240, 240), (230, 120, 40)])
            bw = rng.randint(3, 5)
            d.rectangle([x, y + rng.randint(1, 3), x + bw - 1, y + 8], fill=c + (255,))
            x += bw + 1
    return im


def goods_tools(w):
    im = Image.new('RGBA', (w, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x in range(2, w - 8, 12):
        d.line([x + 4, 2, x + 4, 22], fill=(120, 80, 50, 255), width=2)
        d.rectangle([x, 2, x + 8, 7], fill=(150, 156, 166, 255))
    return im


def goods_posters(w):
    im = Image.new('RGBA', (w, 34), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cols = [(200, 60, 70), (60, 90, 170), (230, 170, 50), (40, 140, 120)]
    for i, x in enumerate(range(2, w - 18, 24)):
        c = cols[i % 4]
        d.rectangle([x, 1, x + 18, 32], fill=c + (255,), outline=(240, 230, 210, 255))
        d.ellipse([x + 5, 6, x + 13, 14], fill=(250, 230, 200, 255))
        d.rectangle([x + 3, 22, x + 15, 24], fill=(250, 240, 220, 255))
    return im


def goods_sushi(w):
    im = Image.new('RGBA', (w, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x in range(2, w - 10, 12):
        d.ellipse([x, 8, x + 9, 17], fill=(30, 40, 30, 255))
        d.ellipse([x + 2, 9, x + 7, 14], fill=(250, 250, 245, 255))
        d.point((x + 4, 11), fill=(240, 120, 80, 255))
    return im


def goods_flowers(w):
    im = Image.new('RGBA', (w, 30), (0, 0, 0, 0))
    for x in range(0, w - 20, 22):
        f = obj('vgarden', 5 + (x // 22) % 4, 11)
        im.alpha_composite(f.resize((20, int(f.height * 20 / f.width))), (x, 30 - int(f.height * 20 / f.width)))
    return im


def build():
    rng = random.Random(7)
    m = Map('salon', 56, 80, 'Salon-de-Provence', seed=7)
    W, H = m.w * T, m.h * T

    grass = lpc_block('terrain', 0, 7)
    dry = lpc_block('terrain', 3, 7)
    dirt = lpc_block('terrain', 9, 7)

    # ------------------------------------------------------------ base paving everywhere
    m.paste(G.flagstones(W, H, rng), 0, 0)

    # ============================================================ BAND A: the Empéri and the Place des Centuries
    # the rock: dry grass, stones and pines around the château
    m.terrain(dry, m.rect_cells(0, 0, 31, 17))
    m.paste(stone_wall(29 * T, 3 * T, rng, (160, 150, 132)), 0, 13 * T)
    # ivy on the retaining wall
    d = ImageDraw.Draw(m.ground)
    for _ in range(160):
        x, y = rng.randrange(0, 29 * T), rng.randrange(13 * T, 16 * T)
        if rng.random() < 0.5:
            c = rng.choice([(60, 100, 50), (80, 130, 60), (46, 80, 44)])
            d.ellipse([x - 3, y - 2, x + 3, y + 3], fill=c + (255,))
    m.shade(0, 16 * T, 29 * T, 6, 90, 2)
    m.block_t(0, 13, 29, 3)
    # esplanade in front of the château
    m.paste(G.flagstones(23 * T, 3 * T, rng, (214, 204, 180), big=True), 4 * T, 10 * T)
    m.paste(crenels(23 * T, rng, (190, 180, 156), 8), 4 * T, 13 * T - 6)
    # the grand stairs down to the town
    sx, sw = 14 * T, 4 * T
    for k in range(10):
        y = 13 * T + k * 13
        c = shade((206, 196, 172), 1.0 - k * 0.012)
        d.rectangle([sx, y, sx + sw - 1, y + 12], fill=c + (255,))
        d.line([sx, y, sx + sw - 1, y], fill=shade(c, 1.12) + (255,))
        d.line([sx, y + 12, sx + sw - 1, y + 12], fill=shade(c, 0.66) + (255,))
    d.rectangle([sx - 6, 13 * T, sx - 1, 17 * T], fill=(150, 140, 124, 255))
    d.rectangle([sx + sw, 13 * T, sx + sw + 5, 17 * T], fill=(150, 140, 124, 255))
    m.block(0, 13 * T, sx - 2, 16 * T + 8, 1)
    m.block(sx, 13 * T - 4, sx + sw, 17 * T, 0)
    m.block(sx + sw + 2, 13 * T, 29 * T, 16 * T + 8, 1)
    # parapet of the esplanade (low wall), open on the stairs and on the ramp to the east
    m.block(4 * T, 13 * T - 6, sx, 13 * T + 2)
    m.block(sx + sw, 13 * T - 6, 27 * T, 13 * T + 2)
    # the château
    ch = chateau(23 * T, 10 * T, rng)
    m.paste(ch, 4 * T, 0)
    m.block(4 * T, 0, 27 * T, 10 * T - 2)
    m.prop('flag_fr', 15.5 * T, 1.2 * T, solid=False)
    m.spot('emperi_gate', 15.5, 10.6)
    m.spot('view', 9.5, 12.2)
    m.spot('view_sam', 10.6, 12.3)
    # benches and a telescope on the esplanade
    m.prop_t('bench_back', 8, 13.3)
    m.prop_t('bench_back', 22, 13.3)
    m.prop_t('lamp', 6, 10.9)
    m.prop_t('lamp', 25, 10.9)
    m.prop_t('pot_cypress', 12.4, 10.8)
    m.prop_t('pot_cypress', 18.6, 10.8)
    # ramp from the esplanade east to the square
    m.paste(G.calade(5 * T, 3 * T, rng), 27 * T, 10 * T)
    for y in (0.6, 3.2, 6.0, 8.6):
        m.prop_t('pine', 1.6, y + 1.5)
        tree_shadow(m, 1.6 * T, (y + 1.5) * T)
    for (x, y) in ((28.2, 2.5), (29.5, 6.4), (28.0, 9.0)):
        m.prop_t('pine', x, y)
        tree_shadow(m, x * T, y * T)
    for (x, y, n) in ((3.0, 11.6, 'rock_big'), (1.2, 12.4, 'rock_mid'), (27.5, 12.8, 'rock_mid'), (29.7, 14.6, 'rock_small'),
                      (2.6, 9.8, 'bushE_2'), (28.8, 11.6, 'bushE_1'), (30.2, 4.5, 'rock_small')):
        m.prop_t(n, x, y)
    for i in range(30):
        x, y = rng.uniform(0.4, 30.5), rng.uniform(0.5, 12.8)
        if 4 <= x <= 27 and y <= 13.2:
            continue
        m.prop_t(f'grass_{rng.randrange(6)}', x, y, solid=False)

    # Place des Centuries: pale gravel, plane trees, parking, the boulodrome, the bandstand
    px0 = 31
    m.paste(G.gravel((56 - px0) * T, 16 * T, rng), px0 * T, 0)
    m.shade(px0 * T, 0, 4, 16 * T, 60, 2)
    # parking bays along the north
    for k in range(6):
        x = (px0 + 1 + k * 4) * T
        d.line([x, 6, x, 2 * T + 20], fill=(250, 250, 250, 200), width=2)
    for k, car in enumerate(['car_blue', 'car_red_l', 'car_yellow', 'car_grey_l', 'car_green']):
        if k == 2:
            continue
        m.prop(car, (px0 + 3 + k * 4.8) * T, 3.5 * T)
    for x in range(px0 + 2, 56, 4):
        for y in (6.0, 10.4):
            if 38 <= x <= 43 and y > 9:
                continue
            if y < 7 and 41 <= x <= 51:
                continue
            m.prop_t('platane', x, y)
            tree_shadow(m, x * T, y * T, 90)
    # boulodrome (pétanque)
    bx, by = 45, 11
    d.rectangle([bx * T, by * T, (bx + 10) * T, (by + 4) * T], fill=(204, 180, 140, 255))
    d.rectangle([bx * T, by * T, (bx + 10) * T, (by + 4) * T], outline=(120, 86, 56, 255), width=3)
    m.spot('petanque', bx + 3, by + 2)
    for k in range(5):
        d.ellipse([(bx + 4 + k * 0.6) * T, (by + 1.6 + (k % 2) * 0.5) * T, (bx + 4 + k * 0.6) * T + 5, (by + 1.6 + (k % 2) * 0.5) * T + 5], fill=(160, 166, 176, 255))
    d.ellipse([(bx + 6.2) * T, (by + 2) * T, (bx + 6.2) * T + 3, (by + 2) * T + 3], fill=(230, 180, 60, 255))
    m.prop_t('bench', bx + 1, by - 0.3)
    m.prop_t('bench', bx + 8, by - 0.3)
    # bandstand (kiosque à musique)
    m.prop_t('gazebo', 40.5, 13.6)
    m.spot('kiosque', 40.5, 14.4)
    m.prop_t('bench_side', 37.3, 12.6)
    for x in (34, 52):
        m.prop_t('lamp_twin', x, 15.2)
    m.prop_t('bin_green', 44.2, 15.2)
    m.prop_t('fountain_s', 35.5, 9.0) if False else None
    m.zone('Place des Centuries', px0 * T, 0, (56 - px0) * T, 16 * T)
    m.zone('Château de l\'Empéri', 0, 0, px0 * T, 16 * T)

    # ============================================================ the Montée (pebble lane under the rock)
    m.paste(G.calade(W, 3 * T, rng), 0, 16 * T)
    m.shade(0, 16 * T, W, 4, 70, 1)
    # the way into the old lanes (west end of the Montée): a dark stone gate
    gate = stone_wall(2 * T, 5 * T, rng, (176, 166, 146))
    gd = ImageDraw.Draw(gate)
    gd.rectangle([0, 2 * T, 40, 5 * T], fill=(40, 32, 36, 255))
    gd.pieslice([-40, 2 * T - 30, 40, 2 * T + 30], 270, 90, fill=(40, 32, 36, 255))
    m.paste(gate, 0, 14 * T)
    m.block(0, 14 * T, 2 * T, 16 * T)
    m.block(0, 19 * T, 2 * T, 19 * T + 8)
    m.warp('ruelles', 0, 16 * T, 10, 3 * T, to='ruelles', spawn='from_salon', dir='left')
    m.spot('from_ruelles', 1.6, 17.6)
    m.zone('Vers les ruelles', 0, 15 * T, 3 * T, 4 * T)
    m.paste(G.gravel((56 - px0) * T, 6, rng, (180, 164, 130)), px0 * T, 16 * T - 3)

    # ============================================================ ROW 1 (facades on y = 27)
    def H_(w, **k):
        return House(w, **k)

    left1a = [
        H_(3, floors=2, color='ochre', shutters='green', seed=11, fit=250),
        H_(2, floors=2, color='rose', shutters='blue', seed=12, fit=250, windows='curtain_white'),
        H_(4, floors=2, color='cream', shutters='lavender', seed=13, fit=262, balcony_floor=0,
           shop={'name': 'Maison de Nostradamus', 'sign': (70, 50, 90), 'size': 11, 'door': 'arched', 'awning': None}),
    ]
    left1b = [
        H_(3, floors=2, color='yellow', shutters='teal', seed=14, fit=250),
        H_(2, floors=2, color='salmon', shutters='sage', seed=15, fit=250, door_kind='wood'),
        H_(3, floors=2, color='sand', shutters='blue', seed=16, fit=262,
           shop={'name': 'Librairie', 'sign': (40, 70, 110), 'awning': (60, 90, 150), 'goods': goods_posters}),
        H_(2, floors=2, color='stone', shutters='green', seed=17, fit=250, door_kind='arched_b'),
        H_(3, floors=2, color='rose', shutters='grey', seed=18, fit=262,
           shop={'name': 'Glacier', 'sign': (220, 120, 150), 'awning': (240, 160, 190), 'goods': goods_bread}),
    ]
    d1 = place_row(m, 0, 27, left1a, doors_open=(2,)) + place_row(m, 11, 27, left1b, doors_open=(2, 4))
    m.paste(G.calade(2 * T, 8 * T, rng), 9 * T, 19 * T)
    m.shade(9 * T, 19 * T, 10, 8 * T, 70, 3)
    m.zone('Passage du Bourg-Neuf', 9 * T, 19 * T, 2 * T, 8 * T)
    m.spot('ruelle', 10, 23)
    # the clock tower (x 24..28)
    ct = clock_tower(rng)
    ctx = 24 * T
    cty = 27 * T - ct.height
    lower = ct.crop((0, ct.height - 84, ct.width, ct.height))
    upper = ct.crop((0, 0, ct.width, ct.height - 84))
    m.paste(lower, ctx, 27 * T - 84)
    defprop('clock_tower_top', upper, anchor=(upper.width // 2, upper.height), foot=None, over=True)
    m.prop('clock_tower_top', ctx + 64, 27 * T - 84)
    m.block(ctx, 27 * T - 84, ctx + 30, 27 * T)
    m.block(ctx + 98, 27 * T - 84, ctx + 128, 27 * T)
    m.block(ctx, 19 * T, ctx + 128, 27 * T - 84)
    m.spot('horloge', 26, 27.6)
    right1a = [
        H_(3, floors=2, color='white', shutters='blue', seed=21, fit=262,
           shop={'name': 'Le Grand Café', 'sign': (120, 40, 40), 'awning': (180, 50, 50), 'door': 'french', 'blade': 'cafe', 'goods': goods_bread}),
        H_(3, floors=2, color='ochre', shutters='lavender', seed=22, fit=250, windows='curtain_red'),
        H_(2, floors=2, color='terra', shutters='green', seed=23, fit=250),
        H_(4, floors=2, color='yellow', shutters='blue', seed=24, fit=262,
           shop={'name': 'Pizzeria Nonna', 'sign': (40, 110, 60), 'awning': (40, 140, 70), 'door': 'french', 'blade': 'pear'}),
        H_(3, floors=2, color='cream', shutters='teal', seed=25, fit=250, balcony_floor=1),
        H_(3, floors=2, color='rose', shutters='sage', seed=26, fit=250, door_kind='green'),
    ]
    right1b = [
        H_(4, floors=2, color='salmon', shutters='blue', seed=28, fit=262,
           shop={'name': 'Crêperie', 'sign': (60, 80, 140), 'awning': (70, 110, 200), 'blade': 'bag'}),
        H_(4, floors=2, color='ochre', shutters='green', seed=29, fit=250),
    ]
    d1r = place_row(m, 28, 27, right1a, doors_open=(0, 3)) + place_row(m, 48, 27, right1b, doors_open=(0,))
    m.paste(G.calade(2 * T, 8 * T, rng), 46 * T, 19 * T)
    m.shade(46 * T, 19 * T, 10, 8 * T, 70, 3)
    m.zone('Vieille ville', 0, 16 * T, W, 14 * T)

    # ============================================================ rue de l'Horloge (y 27..30) and the Place Crousillat (x 22..38, y 30..40)
    m.paste(G.flagstones(W, 3 * T, rng, (214, 204, 182)), 0, 27 * T)
    sq0, sq1 = 22, 38
    m.paste(G.flagstones((sq1 - sq0) * T, 10 * T, rng, (220, 208, 184), big=True), sq0 * T, 30 * T)
    # a ring of darker stones around the fountain
    fx, fy = 30 * T, 35 * T
    d.ellipse([fx - 96, fy - 60, fx + 96, fy + 44], outline=(170, 160, 140, 255), width=6)
    fm = fountain_moussue()
    defprop('fontaine_moussue', fm, anchor=(fm.width // 2, fm.height - 6), foot=(-58, -40, 58, 2))
    m.prop('fontaine_moussue', fx, fy + 10)
    m.spot('fontaine', 30, 36.9)
    m.zone('Place Crousillat · Fontaine Moussue', sq0 * T, 27 * T, (sq1 - sq0) * T, 13 * T)
    # café terraces on the square (in front of the Grand Café and the pizzeria)
    terrace(m, 28.8, 29.9, 'red', 2)
    terrace(m, 37.2, 29.9, 'green', 2)
    terrace(m, 23.2, 33.5, 'white', 1)
    terrace(m, 23.2, 37.0, 'white', 1)
    m.prop_t('platane', 35.8, 37.6)
    tree_shadow(m, 35.8 * T, 37.6 * T, 90)
    m.prop_t('bench', 33.5, 33.0)
    m.prop_t('lamp', 26.5, 32.0)
    m.prop_t('lamp', 33.6, 38.9)
    m.prop_t('chalkboard', 30.2, 28.8)
    m.prop_t('chalkboard_b', 41.2, 28.8)
    m.prop_t('pot_olive', 34.4, 28.6) if False else None
    m.prop_t('pot_roses', 27.8, 28.7)
    m.prop_t('pot_roses', 32.3, 28.7)
    m.prop_t('cart_flowers', 25.2, 39.3)
    m.spot('fleuriste', 25.2, 39.8)

    # ============================================================ ROW 2 (facades on y = 40, along the Cours)
    left2 = [
        H_(3, floors=3, color='cream', shutters='green', seed=31, fit=310,
           shop={'name': 'Pharmacie', 'sign': (30, 140, 80), 'awning': None, 'blade': 'pharma', 'door': 'glass'}),
        H_(3, floors=3, color='ochre', shutters='blue', seed=32, fit=300),
        H_(4, floors=3, color='rose', shutters='sage', seed=33, fit=310,
           shop={'name': 'Boulangerie', 'sign': (120, 66, 40), 'awning': (196, 70, 60), 'goods': goods_bread}),
        H_(2, floors=3, color='yellow', shutters='lavender', seed=34, fit=300),
        H_(4, floors=3, color='white', shutters='teal', seed=35, fit=310,
           shop={'name': 'Sushi Sakura', 'sign': (30, 30, 36), 'ink': (240, 90, 90), 'awning': (40, 40, 48), 'goods': goods_sushi}),
        H_(3, floors=3, color='salmon', shutters='green', seed=36, fit=300, balcony_floor=1),
        H_(3, floors=3, color='sand', shutters='grey', seed=37, fit=310,
           shop={'name': 'Tabac Presse', 'sign': (150, 40, 40), 'blade': 'tabac', 'goods': goods_posters}),
    ]
    d2 = place_row(m, 0, 40, left2, doors_open=(0, 2, 4, 6))
    right2 = [
        H_(9, floors=3, color='white', shutters='grey', seed=41, fit=316, closed=0.6,
           shop={'name': 'monoprix', 'sign': (222, 40, 50), 'size': 15, 'awning': None, 'door': 'open_wide', 'goods': lambda w: goods_shelves(w, 2), 'frame': (60, 60, 66)}),
        H_(5, floors=3, color='rose', shutters='green', seed=42, fit=310,
           shop={'name': 'Columbus Café', 'sign': (40, 70, 56), 'awning': (60, 120, 86), 'door': 'french', 'blade': 'cafe', 'goods': goods_bread}),
        H_(4, floors=3, color='ochre', shutters='blue', seed=43, fit=300),
    ]
    d2r = place_row(m, 38, 40, right2, doors_open=(0, 1))
    m.spot('monoprix', 42.5, 41.1)

    # ============================================================ the Cours Carnot (y 40..48)
    m.paste(G.flagstones(W, 2 * T, rng, (206, 198, 180)), 0, 40 * T)
    m.paste(G.asphalt(W, 4 * T, rng), 0, 42 * T)
    m.paste(G.flagstones(W, 2 * T, rng, (206, 198, 180)), 0, 46 * T)
    m.paste(G.kerb_h(W, rng), 0, 42 * T - 4)
    m.paste(G.kerb_h(W, rng), 0, 46 * T - 2)
    m.paste(G.dashes(W), 0, 44 * T - 1)
    for cx in (24, 44):
        m.paste(G.crosswalk(2 * T + 8, 4 * T - 8, vertical=False), cx * T - 4, 42 * T + 4)
        m.paste(G.crosswalk(2 * T, 4 * T - 8), cx * T, 42 * T + 4) if False else None
    # parked cars, and the plane trees along both sidewalks
    skip_n = tuple((dx / T - 2.2, dx / T + 2.2) for dx, _, _ in d2 + d2r) + ((22, 38),)
    tree_line(m, 'platane', 2, 55, 41.75, 5, skip=skip_n)
    tree_line(m, 'platane', 3, 55, 47.8, 5, skip=((19, 29), (42, 47)))
    for x in (8.5, 20.5, 48.5):
        m.prop_t('lamp_twin', x, 41.9)
    m.prop_t('postbox', 12.6, 41.5)
    m.prop_t('bin_green', 18.2, 41.6)
    m.prop_t('bench', 16, 47.9) if False else None
    # Columbus terrace
    terrace(m, 48.6, 41.4, 'green', 2, chairs=True)
    m.prop_t('chalkboard', 51.0, 40.9)
    # the line 86 stop
    ab = abribus()
    defprop('abribus', ab, anchor=(ab.width // 2, ab.height - 2), foot=(-60, -30, 60, -24))
    m.prop('abribus', 26 * T, 47.9 * T)
    bp = bus_pole('86')
    defprop('bus_pole', bp, anchor=(13, bp.height - 1), foot=(-3, -3, 3, 1))
    m.prop('bus_pole', 23.6 * T, 47.6 * T)
    m.spot('bus', 29.0, 46.8)
    m.spot('bus_arrive', 30.0, 46.7)
    m.zone('Cours Carnot', 0, 40 * T, W, 8 * T)

    # ============================================================ ROW 3 (backs on the Cours, facades on y = 57)
    def roofs_only(x, w):
        pass

    row3a = [
        H_(8, floors=2, color='stone', shutters='grey', seed=51, fit=288, closed=0.9,
           shop={'name': 'Cineplanet', 'sign': (40, 30, 60), 'ink': (255, 210, 80), 'size': 15, 'awning': None, 'door': 'open_wide', 'goods': goods_posters, 'frame': (40, 30, 50)}),
        H_(2, floors=2, color='ochre', shutters='green', seed=52, fit=280),
        H_(7, floors=2, color='cream', shutters='green', seed=53, fit=288, closed=0.7,
           shop={'name': 'Weldom', 'sign': (40, 150, 70), 'size': 15, 'awning': None, 'door': 'open_wide', 'goods': goods_tools, 'frame': (50, 60, 50)}),
        H_(3, floors=2, color='rose', shutters='blue', seed=54, fit=280),
    ]
    row3b = [
        H_(3, floors=2, color='yellow', shutters='teal', seed=55, fit=288,
           shop={'name': 'Kebab', 'sign': (200, 110, 30), 'awning': (220, 140, 40)}),
        H_(3, floors=2, color='sand', shutters='lavender', seed=56, fit=280),
        H_(4, floors=2, color='salmon', shutters='green', seed=57, fit=288,
           shop={'name': 'Fleuriste', 'sign': (200, 90, 130), 'awning': (120, 170, 90), 'goods': goods_flowers}),
        H_(3, floors=2, color='white', shutters='blue', seed=58, fit=280),
        H_(4, floors=2, color='ochre', shutters='sage', seed=59, fit=280, balcony_floor=0),
        H_(3, floors=2, color='cream', shutters='green', seed=60, fit=280),
    ]
    row3c = [
        H_(4, floors=2, color='rose', shutters='grey', seed=61, fit=288,
           shop={'name': 'Coiffure', 'sign': (60, 60, 80), 'awning': (90, 90, 120)}),
        H_(3, floors=2, color='yellow', shutters='blue', seed=62, fit=280),
        H_(3, floors=2, color='terra', shutters='green', seed=63, fit=280),
    ]
    d3 = place_row(m, 0, 57, row3a, doors_open=(0, 2)) + place_row(m, 23, 57, row3b, doors_open=(0, 2)) + place_row(m, 46, 57, row3c)
    for ax in (20, 43):
        m.paste(G.calade(3 * T, 9 * T, rng), ax * T, 48 * T)
        m.shade(ax * T, 48 * T, 12, 9 * T, 70, 3)
        m.prop_t('lamp_short', ax + 0.4, 52.6)
    m.zone('Passage des Arcades', 20 * T, 48 * T, 3 * T, 9 * T)
    m.spot('cinema', d3[0][0] / T, 57.6)
    m.spot('weldom', d3[2][0] / T, 57.6)
    m.zone('Rue Pierre et Marie Curie', 0, 57 * T, W, 3 * T)

    # rue Curie
    m.paste(G.flagstones(W, 3 * T, rng, (210, 200, 178)), 0, 57 * T)
    m.shade(0, 57 * T, W, 3, 70, 1)
    for x in (6, 18, 30, 42, 52):
        m.prop_t('lamp', x, 59.6)
    for x in (12.5, 36.5):
        m.prop_t('bench_back', x, 59.8)
    m.prop_t('bin_iron', 24.4, 59.5)

    # ============================================================ SOUTH: villas, the park, the canal, the hospital
    m.terrain(grass, m.rect_cells(0, 60, 56, 20))
    # park paths
    m.paste(G.gravel(3 * T, 20 * T, rng), 26 * T, 60 * T)
    m.paste(G.gravel(30 * T, 2 * T, rng), 12 * T, 67 * T)
    m.shade(26 * T, 60 * T, 3, 20 * T, 40, 1)
    # canal de Craponne (y 74..76) with a footbridge
    m.paste(stone_wall(W, 10, rng, (180, 170, 150)), 0, 74 * T - 10)
    m.paste(G.water(W, 2 * T, rng), 0, 74 * T)
    m.paste(stone_wall(W, 8, rng, (160, 150, 130)), 0, 76 * T)
    m.block(0, 74 * T - 6, W, 76 * T + 8)
    bx0 = 26 * T
    d.rectangle([bx0 - 4, 74 * T - 14, bx0 + 3 * T + 4, 76 * T + 10], fill=(150, 110, 70, 255))
    for yy in range(74 * T - 12, 76 * T + 10, 6):
        d.line([bx0, yy, bx0 + 3 * T, yy], fill=(120, 84, 52, 255))
    d.line([bx0 - 4, 74 * T - 14, bx0 - 4, 76 * T + 10], fill=(80, 56, 40, 255), width=3)
    d.line([bx0 + 3 * T + 4, 74 * T - 14, bx0 + 3 * T + 4, 76 * T + 10], fill=(80, 56, 40, 255), width=3)
    m.block(bx0, 74 * T - 10, bx0 + 3 * T, 76 * T + 10, 0)
    m.zone('Canal de Craponne', 0, 73 * T, W, 4 * T)
    m.spot('canal', 27.5, 73.2)
    # the park
    m.zone('Le parc', 12 * T, 60 * T, 30 * T, 13 * T)
    m.prop_t('gazebo', 20, 65.2)
    m.prop_t('bench', 16.4, 66.9)
    m.prop_t('bench', 23.6, 66.9)
    for (x, y) in ((14, 63), (33, 62.6), (37.5, 66), (31.5, 71.6), (14.5, 71.8), (21, 71.6), (40, 71.4)):
        m.prop_t('tree_summer' if (x + y) % 2 else 'tree', x, y)
        tree_shadow(m, x * T, y * T, 90)
    # pond
    pond = [(i, j) for j in range(61, 66) for i in range(32, 39) if not ((i in (32, 38)) and (j in (61, 65)))]
    m.terrain(lpc_block('terrain', 3, 13), pond) if False else None
    m.paste(G.water(6 * T, 4 * T, rng, (70, 130, 150)), 32 * T + 16, 61 * T + 16)
    d.rounded_rectangle([32 * T + 12, 61 * T + 12, 38 * T + 20, 65 * T + 20], radius=26, outline=(170, 160, 140, 255), width=6)
    m.block(32 * T + 12, 61 * T + 12, 38 * T + 20, 65 * T + 18)
    m.spot('pond', 35, 66.4)
    for k in range(12):
        m.prop_t(f'flowers_{k % 10}', 13 + (k % 6) * 0.9, 69.2 + (k // 6) * 0.8, solid=False)
    for k in range(10):
        m.prop_t(f'flowers_{(k + 4) % 10}', 30 + (k % 5) * 0.9, 69.2 + (k // 5) * 0.8, solid=False)
    m.prop_t('lamp', 25.6, 62)
    m.prop_t('lamp', 29.4, 70)

    # villas on the west, behind hedges
    villas = [
        H_(5, floors=1, color='cream', shutters='blue', seed=71, roof_h=3, door_kind='white'),
        H_(5, floors=1, color='rose', shutters='green', seed=72, roof_h=3, door_kind='wood_glass'),
    ]
    place_row(m, 1, 66, villas[:1])
    place_row(m, 1, 73, villas[1:])
    for (x, y) in ((0.6, 61.5), (7.4, 61.5), (7.4, 67.8), (0.6, 67.8)):
        m.prop_t('cypress', x, y)
    m.prop_t('pot_olive', 6.6, 66.5) if False else None
    for x in range(1, 7):
        m.prop_t('bushE_1', x + 0.5, 60.6)
    # the lycée Viala Lacoste, right in front of the Hôpital stop
    lyc = House(12, floors=2, color='cream', shutters='blue', seed=81, fit=236, closed=0.1, windows='white', balcony_floor=0,
                shop={'name': 'Lycée Viala Lacoste', 'sign': (40, 60, 110), 'size': 12, 'awning': None, 'door': 'open_wide', 'frame': (70, 74, 90)})
    dh = place_row(m, 43, 69, [lyc], doors_open=())
    m.prop('flag_fr', 45 * T, 64.2 * T, solid=False)
    m.prop('flag_fr', 53 * T, 64.2 * T, solid=False)
    m.spot('lycee', dh[0][0] / T, 69.6)
    m.paste(G.asphalt(13 * T, 5 * T, rng), 43 * T, 69 * T)
    m.paste(G.kerb_h(13 * T, rng), 43 * T, 69 * T)
    ab2 = abribus()
    m.prop('abribus', 47 * T, 72.6 * T)
    m.prop('bus_pole', 44.6 * T, 72.3 * T)
    m.spot('hopital', 50.0, 72.5)
    m.spot('abri_clem', 46.6, 72.8)
    m.spot('abri_sam', 47.6, 72.8)
    m.spot('rue_hopital', 52.0, 70.4)
    m.zone('Arrêt Hôpital', 43 * T, 66 * T, 13 * T, 8 * T)
    m.prop('car_grey_l', 52.5 * T, 71.2 * T)

    def link(door_, key, wide=False):
        dx, B, _ = door_
        hw = 28 if wide else 11
        m.block(dx - hw, B - 16, dx + hw, B, 0)
        m.warp(key, dx - hw + 2, B - 12, hw * 2 - 4, 12, to=key, spawn='entry', dir='up')
        m.spot('out_' + key, dx / T, B / T + 0.6)
        m.spot('door_' + key, dx / T, B / T + 0.2)
    link(d2r[0], 'monoprix', True)
    link(d2r[1], 'columbus', True)
    link(d3[0], 'cinema', True)
    link(d3[2], 'weldom', True)
    link(d2[2], 'boulangerie')
    link(d2[4], 'sushi')
    dress(m, rng, d, d1, d1r, d2, d2r, d3)
    # map edges are solid
    m.block(0, H - 8, W, H)
    m.block(0, 0, W, 6)

    # spawn spots
    m.spot('spawn', 26.5, 46.6)
    m.meta['music'] = 'salon'
    return m



def dress(m, rng, d, d1, d1r, d2, d2r, d3):
    """Second pass: everything that makes the streets feel lived in."""
    from props import laundry
    # ---- the market on the Place des Centuries (Saturday market)
    stalls = [(42.0, 5.4, 'red'), (45.5, 5.4, 'white'), (49.0, 5.4, 'green'), (52.5, 5.4, 'tan')]
    for k, (x, y, c) in enumerate(stalls):
        m.prop_t(f'tent_{c}', x, y)
        for j in range(3):
            m.prop_t(f'crate_{(k * 3 + j) % 10}', x - 0.8 + j * 0.8, y + 0.95)
    m.spot('marche', 47, 7.6)
    m.prop_t('crates_stack', 54.4, 6.3)
    m.prop_t('sacks', 40.2, 6.4)
    m.prop_t('cart_wood', 33.2, 13.8)
    m.prop_t('fountain_tier#0', 47.5, 15.4)
    m.spot('fontaine_centuries', 47.5, 16.3)
    for x in (44.5, 50.5):
        m.prop_t('bench_back', x, 15.6)
    m.prop_t('postbox', 31.8, 15.2)
    # ---- the Montée: lamps along the rock wall, a few pots
    for x in (3, 11, 21, 31, 41, 51):
        m.prop_t('lamp_short', x, 17.0)
    for x in (6.4, 19.5, 36.4, 47.2):
        m.prop_t('pot_small_' + 'abcd'[int(x) % 4], x, 18.9)
    # ---- rue de l'Horloge and the old town: pots by the doors, bikes, a scooter, laundry on the facades
    for (dx, by, k) in d1 + d1r:
        if rng.random() < 0.55:
            side = 1 if rng.random() < 0.5 else -1
            m.prop(rng.choice(['pot_small_a', 'pot_small_b', 'pot_small_c', 'pot_small_d', 'pot_red', 'pot_blue']), dx + side * 22, by + 10)
    for (x, n) in ((4.2, 'bike_1'), (12.6, 'bike_3'), (19.4, 'scooter_1'), (44.8, 'bike_0'), (52.6, 'scooter_0')):
        m.prop_t(n, x, 27.8)
    for (x, y, w) in ((1.2, 21.6, 96), (8.3, 20.4, 64), (16.5, 21.8, 64), (31.4, 21.4, 96), (45.2, 20.6, 64)):
        m.paste(laundry(w), x * T, y * T)
    for (x, y, w) in ((2.3, 33.0, 64), (11.2, 32.2, 96), (49.6, 32.0, 64)):
        m.paste(laundry(w), x * T, y * T)
    # ---- the Place Crousillat: plane trees, benches, planters, a street musician spot
    for (x, y) in ((24.5, 31.2), (36.2, 31.6), (24.8, 38.6)):
        m.prop_t('platane', x, y)
        from town import tree_shadow
        tree_shadow(m, x * T, y * T, 90)
    m.prop_t('bench', 27.2, 33.2)
    m.prop_t('planter_round', 33.2, 36.6)
    m.prop_t('planter_round', 26.8, 36.6)
    m.spot('musicien', 31.8, 31.4)
    m.prop_t('bike_2', 37.0, 39.4)
    # ---- the Cours: bikes rack, scooters, bins, bollards, a newspaper board
    for k in range(4):
        m.prop_t(f'bike_{k}', 30.6 + k * 0.75, 47.4)
    m.prop_t('scooter_2', 34.4, 47.4)
    m.prop_t('bin_orange', 21.6, 47.4)
    for x in range(1, 56, 3):
        if 22 <= x <= 29 or 42 <= x <= 47:
            continue
        m.prop_t('bollard', x + 0.5, 42.0)
    m.prop_t('chalkboard', 14.9, 40.9)
    m.prop_t('crate_4', 9.3, 40.6)
    m.prop_t('crate_5', 10.1, 40.6)
    m.prop_t('pot_olive', 37.6, 40.5) if False else None
    # ---- rue Curie: posters for the cinema, flower buckets, a scooter
    m.prop_t('chalkboard_b', 1.4, 57.9)
    for j in range(4):
        m.prop_t(['pot_red', 'pot_blue', 'pot_roses', 'pot_sun'][j], 24.5 + j * 0.7, 57.7)
    m.prop_t('scooter_0', 31.5, 58.6)
    m.prop_t('bike_4', 16.6, 58.6)
    # ---- the park: hedges, flower beds, more trees, a fountain, rocks
    for (x, y) in ((17.2, 61.4), (22.8, 61.4)):
        m.prop_t('planter_long', x, y)
    m.prop_t('fountain_tier#0', 20, 70.6)
    m.spot('fontaine_parc', 20, 71.4)
    for (x, y) in ((13, 61.6), (24.8, 64.1), (30.5, 63.2), (40.6, 63.4), (30.2, 66.4), (41.2, 70.0), (23.6, 72.8), (12.8, 66.8)):
        m.prop_t(rng.choice(['bushA_1', 'bushA_2', 'bush_round', 'bushE_2']), x, y)
    for (x, y) in ((39.6, 61.2), (11.2, 72.4), (16.6, 72.6), (36.2, 72.6)):
        m.prop_t(rng.choice(['tree', 'tree_summer']), x, y)
        from town import tree_shadow
        tree_shadow(m, x * T, y * T, 90)
    for i in range(40):
        x, y = rng.uniform(12.5, 41.5), rng.uniform(60.6, 72.8)
        if 25.6 <= x <= 29.4 or 66.6 <= y <= 69.4:
            continue
        m.prop_t(f'grass_{rng.randrange(6)}', x, y, solid=False)
    for i in range(14):
        x, y = rng.uniform(31, 40), rng.uniform(65.8, 66.6)
        m.prop_t(f'flower_{rng.randrange(10)}', x, y, solid=False)
    # ---- villas: hedges, a pool, cypresses
    for x in range(0, 12):
        m.prop_t('bushE_1', x + 0.5, 60.7)
    d.rectangle([6.6 * 32, 68.4 * 32, 11 * 32, 71.2 * 32], fill=(236, 232, 220, 255))
    d.rectangle([6.8 * 32, 68.6 * 32, 10.8 * 32, 71.0 * 32], fill=(80, 170, 210, 255))
    for k in range(18):
        x0 = 7 * 32 + rng.randrange(0, 120)
        y0 = 68.8 * 32 + rng.randrange(0, 70)
        d.line([x0, y0, x0 + rng.randint(3, 8), y0], fill=(170, 225, 245, 255))
    m.block(6.6 * 32, 68.4 * 32, 11 * 32, 71.2 * 32)
    m.spot('piscine', 8.8, 71.8)
    for (x, y) in ((11.4, 61.6), (11.4, 64.6), (11.4, 67.6), (6.3, 66.8)):
        m.prop_t('cypress', x, y)
    # ---- under the canal
    for x in (2, 7, 13, 33, 39, 46, 52):
        m.prop_t(rng.choice(['tree', 'tree_summer', 'pine']), x + rng.uniform(-0.5, 0.5), 79.2)
    for i in range(20):
        m.prop_t(f'grass_{rng.randrange(6)}', rng.uniform(0.5, 55.5), rng.uniform(77.2, 78.6), solid=False)


if __name__ == '__main__':
    import props
    props.build()
    mm = build()
    mm.save()
    mm.preview('/tmp/claude-0/-home-user-gameclem2/4716b711-b5c4-5ff3-af6d-80f74c279882/scratchpad/view/salon_full.png', 0.5)
