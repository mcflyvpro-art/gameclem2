"""
Les ruelles (chapter 3): the old lanes of Salon behind the Montée.
  - la petite ruelle: a stone staircase between two houses that climbs to a little belvedere,
    with the whole sky in front: the sunset they watched after school;
  - Babylone: at the end of the lane, a hidden enclosure of hedges and trees, their secret place.
30 x 32 tiles. The way in and out is the east end of the bottom lane (to the Montée, in Salon).
"""
import math
import random
from PIL import Image, ImageDraw
from mapkit import T, Map, defprop, obj, trim, ellipse, lpc_block, crop
from facade import House, shade, stone_wall
import ground as G
from town import place_row, tree_shadow, crenels


def panorama(w, h, rng):
    """The view from the belvedere: an evening sky, the hills, the roofs of Salon far below."""
    im = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(im)
    top, mid, low = (86, 104, 168), (204, 140, 150), (250, 196, 128)
    for y in range(h):
        t = y / h
        c = tuple(int(top[i] + (mid[i] - top[i]) * min(1, t * 1.6)) for i in range(3)) if t < 0.62 else tuple(int(mid[i] + (low[i] - mid[i]) * ((t - 0.62) / 0.38)) for i in range(3))
        d.line([0, y, w, y], fill=c + (255,))
    # clouds
    for _ in range(6):
        cx, cy = rng.randrange(w), rng.randrange(10, h // 2)
        for k in range(5):
            d.ellipse([cx + k * 14 - 20, cy - 4 + (k % 2) * 3, cx + k * 14 + 10, cy + 6], fill=(250, 210, 200, 120))
    # the sun, low on the horizon
    sx, sy = int(w * 0.62), int(h * 0.8)
    for r, a in ((34, 60), (24, 120), (16, 255)):
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 226, 150, a))
    # hills
    pts = [(0, h)] + [(x, int(h * 0.74 + math.sin(x / 47) * 9 + math.sin(x / 13) * 3)) for x in range(0, w + 8, 8)] + [(w, h)]
    d.polygon(pts, fill=(118, 86, 128, 255))
    pts = [(0, h)] + [(x, int(h * 0.84 + math.sin(x / 29 + 2) * 5)) for x in range(0, w + 8, 8)] + [(w, h)]
    d.polygon(pts, fill=(92, 66, 104, 255))
    # roofs of Salon far below, and two cypresses
    for x in range(0, w, 12):
        if rng.random() < 0.7:
            hh = rng.randint(6, 14)
            d.rectangle([x, h - hh, x + 10, h], fill=(150, 96, 92, 255))
            d.polygon([(x - 1, h - hh), (x + 5, h - hh - 5), (x + 11, h - hh)], fill=(176, 92, 70, 255))
            if rng.random() < 0.3:
                d.point((x + 4, h - hh + 4), fill=(255, 220, 140, 255))
    for x in (int(w * 0.18), int(w * 0.83)):
        d.polygon([(x, h - 40), (x - 5, h - 4), (x + 5, h - 4)], fill=(40, 52, 40, 255))
    return im


def steps(w, h, rng, base=(204, 192, 168)):
    """A stone staircase climbing north (steps every 14 px)."""
    im = Image.new('RGBA', (w, h), shade(base, 0.6) + (255,))
    d = ImageDraw.Draw(im)
    for k, y in enumerate(range(0, h, 14)):
        c = shade(base, 0.9 + 0.1 * ((k % 3) / 2))
        d.rectangle([0, y, w - 1, y + 12], fill=c + (255,))
        d.line([0, y, w - 1, y], fill=shade(c, 1.15) + (255,))
        d.line([0, y + 12, w - 1, y + 12], fill=shade(c, 0.6) + (255,))
        for _ in range(w // 10):
            x = rng.randrange(w)
            d.point((x, y + rng.randint(2, 10)), fill=shade(c, 0.85) + (255,))
        if rng.random() < 0.4:
            x = rng.randrange(w - 6)
            d.line([x, y + 11, x + 6, y + 11], fill=(96, 130, 70, 255))
    return im


def build():
    rng = random.Random(23)
    m = Map('ruelles', 30, 32, 'Les ruelles', seed=23)
    W, H = m.w * T, m.h * T
    m.paste(G.calade(W, H, rng), 0, 0)
    d = ImageDraw.Draw(m.ground)

    # ---- the sky and the belvedere
    m.paste(panorama(21 * T, 5 * T, rng), 0, 0)
    m.block(0, 0, 21 * T, 5 * T + 10)
    wall = stone_wall(21 * T, 14, rng, (188, 176, 152))
    m.paste(wall, 0, 5 * T - 4)
    m.paste(crenels(21 * T, rng, (196, 184, 160), 6), 0, 5 * T - 14) if False else None
    m.paste(G.flagstones(14 * T, 4 * T, rng, (214, 202, 178)), 3 * T, 5 * T + 10)
    m.zone('Le belvédère', 3 * T, 5 * T, 14 * T, 4 * T)
    m.spot('belvedere', 10.5, 7.2)
    m.spot('marche_clem', 10.0, 9.6)
    m.spot('marche_sam', 11.1, 9.6)
    for x in (4.0, 16.5):
        m.prop_t('pot_cypress', x, 6.4)
    m.prop_t('lamp', 3.6, 8.6)
    m.prop_t('bench_back', 7.0, 6.0)

    # ---- the little staircase between two houses (x 8..13, y 9..17)
    m.paste(steps(5 * T, 8 * T, rng), 8 * T, 9 * T)
    m.zone('La petite ruelle', 8 * T, 9 * T, 5 * T, 8 * T)
    m.spot('escalier', 10.5, 12.5)
    left = [House(4, floors=1, color='ochre', shutters='green', seed=301, fit=236), House(4, floors=1, color='rose', shutters='blue', seed=302, fit=232)]
    right = [House(4, floors=1, color='cream', shutters='lavender', seed=303, fit=236), House(4, floors=1, color='yellow', shutters='teal', seed=304, fit=232)]
    place_row(m, 0, 17, left)
    place_row(m, 13, 17, right)
    for (x, y, n) in ((8.4, 10.6, 'pot_red'), (12.6, 12.0, 'pot_small_a'), (8.4, 14.8, 'pot_small_c'), (12.6, 16.4, 'pot_blue')):
        m.prop_t(n, x, y)
    # ivy on the left wall of the staircase
    for _ in range(80):
        x, y = 8 * T + rng.randint(0, 6), 9 * T + rng.randint(0, 8 * T)
        d.ellipse([x - 2, y - 2, x + 3, y + 2], fill=rng.choice([(70, 110, 60), (90, 140, 70)]) + (255,))

    # ---- Babylone (x 21..30, y 1..16): a hidden enclosure of hedges and trees
    bx0, by0, bx1, by1 = 21, 0, 30, 16
    grass = lpc_block('terrain', 6, 7)
    m.terrain(lpc_block('terrain', 0, 7), m.rect_cells(bx0, by0, bx1 - bx0, by1 - by0))
    m.zone('Babylone', bx0 * T, by0 * T, (bx1 - bx0) * T, (by1 - by0) * T)
    # hedge ring
    hedge = ['bushE_1', 'bushE_2', 'bushE_3', 'bush_round']
    for x in range(bx0, bx1):
        m.prop_t(rng.choice(hedge), x + 0.5, by0 + 0.9)
        if not (24 <= x <= 26):
            m.prop_t(rng.choice(hedge), x + 0.5, by1 - 0.1)
    for y in range(by0 + 1, by1):
        m.prop_t(rng.choice(hedge), bx0 + 0.5, y + 0.6)
        m.prop_t(rng.choice(hedge), bx1 - 0.5, y + 0.6)
    m.block(bx0 * T, by0 * T, bx1 * T, (by0 + 1) * T)
    m.block(bx0 * T, by0 * T, (bx0 + 1) * T, by1 * T)
    m.block((bx1 - 1) * T, by0 * T, bx1 * T, by1 * T)
    m.block(bx0 * T, (by1 - 1) * T + 8, 24 * T, by1 * T)
    m.block(27 * T, (by1 - 1) * T + 8, bx1 * T, by1 * T)
    # inside: the big tree, a stone bench, wild flowers, two smaller trees
    m.prop_t('tree_summer', 25.5, 6.6)
    tree_shadow(m, 25.5 * T, 6.6 * T, 110)
    m.spot('arbre', 25.5, 7.4)
    for (x, y) in ((22.8, 3.4), (28.2, 4.0)):
        m.prop_t('tree', x, y)
        tree_shadow(m, x * T, y * T, 80)
    m.prop_t('bench', 25.5, 11.0)
    m.spot('banc', 25.5, 11.6)
    m.spot('babylone', 25.5, 13.6)
    m.spot('babylone_in', 25.5, 15.2)
    for i in range(26):
        x, y = rng.uniform(22.2, 28.8), rng.uniform(8.4, 14.6)
        if 24.6 < x < 26.4 and 10.2 < y < 11.8:
            continue
        m.prop_t(f'grass_{rng.randrange(6)}', x, y, solid=False)
    m.spot('fleurs', 23.4, 12.0)

    # ---- the lower lane (y 17..20)
    m.zone('Ruelle des Arcades', 0, 17 * T, 21 * T, 3 * T)
    for (x, n) in ((2.2, 'planter_round'), (15.6, 'crates_stack'), (4.4, 'pot_roses')):
        m.prop_t(n, x, 19.4)
    m.prop_t('lamp_short', 21.6, 17.6)

    # ---- row B (facades on y 27), two lanes through it (x 5..7 and x 19..21)
    rowa = [House(5, floors=1, color='salmon', shutters='sage', seed=311, fit=224)]
    rowb = [House(4, floors=1, color='white', shutters='blue', seed=312, fit=228), House(4, floors=1, color='ochre', shutters='green', seed=313, fit=220),
            House(4, floors=1, color='rose', shutters='grey', seed=314, fit=228)]
    rowc = [House(5, floors=1, color='sand', shutters='lavender', seed=315, fit=224), House(4, floors=1, color='yellow', shutters='blue', seed=316, fit=220)]
    place_row(m, 0, 27, rowa)
    place_row(m, 7, 27, rowb)
    place_row(m, 21, 27, rowc)
    for (x, y, n) in ((5.4, 23.0, 'pot_green'), (19.4, 24.4, 'crate_4'), (20.6, 21.2, 'pot_small_b'), (6.6, 25.8, 'sacks')):
        m.prop_t(n, x, y)

    # ---- the bottom lane (y 27..30) and the way back to the Montée
    m.zone('Ruelle du Four', 0, 27 * T, W, 3 * T)
    for (x, n) in ((3.0, 'planter_long'), (12.0, 'cart_wood'), (16.6, 'pot_ball'), (24.4, 'crates_stack')):
        m.prop_t(n, x, 29.5)
    m.paste(stone_wall(W, 2 * T, rng, (170, 160, 140)), 0, 30 * T)
    m.block(0, 30 * T, W, H)
    m.warp('salon', W - 10, 27 * T, 10, 3 * T, to='salon', spawn='from_ruelles', dir='right')
    m.spot('from_salon', 28.4, 28.6)
    m.spot('spawn', 28.4, 28.6)
    m.meta['music'] = 'babylone'
    return m


if __name__ == '__main__':
    import props
    props.build()
    mm = build()
    mm.save()
    mm.preview('/tmp/claude-0/-home-user-gameclem2/4716b711-b5c4-5ff3-af6d-80f74c279882/scratchpad/view/ruelles.png', 1)
