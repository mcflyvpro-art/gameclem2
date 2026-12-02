"""The prop library: every object with height that can be placed on a map (see mapkit.defprop)."""
from PIL import Image, ImageDraw
from mapkit import T, crop, defprop, ellipse, flip, obj, sheet, tint, trim, darken, shadow_of


def stack(*parts, gap=0):
    """Stacks images vertically, centred."""
    w = max(p.width for p in parts)
    h = sum(p.height for p in parts) + gap * (len(parts) - 1)
    im = Image.new('RGBA', (w, h))
    y = 0
    for p in parts:
        im.alpha_composite(p, ((w - p.width) // 2, y))
        y += p.height + gap
    return im


def side(*parts, gap=0):
    w = sum(p.width for p in parts) + gap * (len(parts) - 1)
    h = max(p.height for p in parts)
    im = Image.new('RGBA', (w, h))
    x = 0
    for p in parts:
        im.alpha_composite(p, (x, h - p.height))
        x += p.width + gap
    return im


def tree_img(canopy, trunk, overlap=34, shade=True):
    """A tree: canopy over a trunk; the anchor is the foot of the trunk."""
    W = max(canopy.width, trunk.width)
    H = canopy.height - overlap + trunk.height
    im = Image.new('RGBA', (W, H))
    im.alpha_composite(trunk, ((W - trunk.width) // 2, H - trunk.height))
    if shade:
        # the canopy darkens the top of the trunk
        sh = Image.new('RGBA', (trunk.width, 14), (20, 30, 10, 110))
        im.alpha_composite(sh, ((W - trunk.width) // 2, canopy.height - overlap))
    im.alpha_composite(canopy, ((W - canopy.width) // 2, 0))
    return im


def platane_trunk(h=70):
    """A pale mottled plane-tree trunk, typical of Provençal avenues."""
    tr = trim(crop('trunks', 96, 8, 32, 80))
    tr = tr.resize((tr.width, h), Image.NEAREST)
    tr = tint(tr, (205, 190, 160), 0.65)
    px = tr.load()
    import random
    r = random.Random(4)
    for _ in range(40):
        x, y = r.randrange(tr.width), r.randrange(h)
        if px[x, y][3]:
            c = r.choice([(222, 214, 186), (170, 160, 128), (140, 150, 120)])
            for dx in range(r.randint(1, 3)):
                if x + dx < tr.width and px[x + dx, y][3]:
                    px[x + dx, y] = c + (255,)
    return tr


def parasol(color_dome):
    dome = color_dome
    W = dome.width
    pole_h = 40
    im = Image.new('RGBA', (W, dome.height + pole_h - 8))
    d = ImageDraw.Draw(im)
    cx = W // 2
    d.rectangle([cx - 1, dome.height - 10, cx, im.height - 1], fill=(70, 60, 60, 255))
    d.point((cx - 1, dome.height - 10), fill=(120, 110, 100, 255))
    im.alpha_composite(dome, (0, 0))
    return im


def build():
    build_extra()
    build_bus()
    # ------------------------------------------------------------ trees and plants
    canopy_g = trim(crop('trees', 32, 0, 96, 96))
    canopy_o = trim(crop('trees', 288, 0, 96, 96))
    canopy_y = trim(crop('trees', 288, 160, 96, 96))
    canopy_s = trim(crop('trees', 32, 160, 96, 96))
    trunk = trim(crop('trunks', 96, 8, 32, 80))
    defprop('tree', tree_img(canopy_g, trunk), foot=(-8, -7, 8, 1), shadow=0)
    defprop('tree_summer', tree_img(canopy_s, trunk), foot=(-8, -7, 8, 1))
    defprop('tree_autumn', tree_img(canopy_o, trunk), foot=(-8, -7, 8, 1))
    defprop('platane', tree_img(tint(canopy_s, (150, 190, 90), 0.25), platane_trunk(), overlap=30), foot=(-8, -7, 8, 1))
    pine = sheet('pine')
    defprop('pine', trim(pine.crop((32, 0, 128, 160))), foot=(-8, -7, 8, 1))
    defprop('cypress', obj('vgarden', 1, 10, 1, 2), foot=(-12, -10, 12, 1))
    for i, n in enumerate(['pot_cube', 'pot_cypress', 'pot_tree', 'pot_ball', 'pot_bush']):
        defprop(n, obj('vgarden', i, 10, 1, 2), foot=(-12, -10, 12, 1))
    defprop('pot_red', obj('vgarden', 5, 11), foot=(-12, -10, 12, 1))
    defprop('pot_blue', obj('vgarden', 6, 11), foot=(-12, -10, 12, 1))
    defprop('pot_roses', obj('vgarden', 7, 10, 1, 2), foot=(-12, -10, 12, 1))
    defprop('pot_sun', obj('vgarden', 8, 11), foot=(-12, -10, 12, 1))
    defprop('pot_green', obj('vgarden', 9, 10, 1, 2), foot=(-12, -10, 12, 1))
    defprop('pot_olive', obj('vgarden', 10, 10, 1, 2), foot=(-12, -10, 12, 1))
    defprop('pot_small_a', obj('vgarden', 10, 12), foot=(-6, -6, 6, 1))
    defprop('pot_small_b', obj('vgarden', 11, 12), foot=(-6, -6, 6, 1))
    defprop('pot_small_c', obj('vgarden', 10, 13), foot=(-6, -6, 6, 1))
    defprop('pot_small_d', obj('vgarden', 11, 13), foot=(-6, -6, 6, 1))
    defprop('urn', obj('vgarden', 0, 8, 1, 2), foot=(-12, -10, 12, 1))
    defprop('urn_b', obj('vgarden', 1, 8, 1, 2), foot=(-12, -10, 12, 1))
    defprop('vase', obj('vgarden', 14, 11), foot=(-8, -6, 8, 1))
    defprop('birdbath', obj('vgarden', 15, 11), foot=(-6, -6, 6, 1))
    defprop('planter_long', obj('vgarden', 7, 14, 3, 2), foot=(-46, -22, 46, 1))
    defprop('planter_twin', obj('vgarden', 7, 16, 3, 2), foot=(-46, -22, 46, 1))
    defprop('planter_round', obj('vgarden', 5, 14, 2, 2), foot=(-28, -22, 28, 1))
    defprop('planter_fern', obj('vgarden', 5, 16, 2, 2), foot=(-28, -22, 28, 1))
    defprop('planter_hedge_v', obj('vgarden', 12, 14, 2, 3), foot=(-20, -60, 20, 1))
    defprop('planter_bloom_v', obj('vgarden', 14, 14, 2, 3), foot=(-20, -60, 20, 1))
    defprop('flowerbox_red', obj('vgarden', 1, 14, 1, 2), foot=(-14, -24, 14, 1))
    defprop('flowerbed_red', obj('vgarden', 2, 14, 2, 2), foot=(-30, -20, 30, 1))
    defprop('bush_round', obj('vgarden', 4, 12, 1, 2), foot=(-14, -12, 14, 1))
    defprop('bush_flowers', obj('vgarden', 2, 12, 2, 2), foot=(-28, -14, 28, 1))
    defprop('fern', obj('vgarden', 5, 16, 2, 2), foot=(-28, -20, 28, 1))
    defprop('palm_pot', obj('vgarden', 11, 13), foot=(-8, -6, 8, 1))
    for i, n in enumerate(['bushA_1', 'bushA_2', 'bushA_3', 'bushA_4']):
        defprop(n, obj('bushA', i, 1), foot=(-12, -8, 12, 1))
    for i, n in enumerate(['bushE_1', 'bushE_2', 'bushE_3']):
        defprop(n, trim(crop('bushE', i * 32, 0, 32, 32)), foot=(-12, -8, 12, 1))
    gf = sheet('garden_flowers')
    for i in range(10):
        defprop(f'flowers_{i}', trim(gf.crop((i * 32, 0, i * 32 + 32, 32))), foot=None)
        defprop(f'flower_{i}', trim(gf.crop((i * 32, 96, i * 32 + 32, 128))), foot=None)
    gt = sheet('grass_tall')
    for i in range(6):
        defprop(f'grass_{i}', trim(gt.crop((i * 32, 32, i * 32 + 32, 64))), foot=None)
    rk = sheet('rocks')
    defprop('rock_big', trim(rk.crop((0, 0, 64, 64))), foot=(-24, -14, 24, 1))
    defprop('rock_mid', trim(rk.crop((64, 0, 128, 48))), foot=(-18, -10, 18, 1))
    defprop('rock_small', trim(rk.crop((128, 32, 160, 64))), foot=(-8, -6, 8, 1))

    # ------------------------------------------------------------ street furniture
    defprop('lamp', trim(sheet('lamp_tall')), foot=(-5, -5, 5, 1))
    defprop('lamp_twin', trim(sheet('lamp_twin')), foot=(-5, -5, 5, 1))
    defprop('lamp_short', trim(sheet('lamp_short')), foot=(-5, -5, 5, 1))
    defprop('flag_fr', obj('vstreets', 5, 2, 1, 4), foot=(-5, -5, 5, 1))
    defprop('banners', obj('vstreets', 6, 0, 3, 8), foot=(-5, -5, 5, 1))
    defprop('bench', obj('vmarket', 1, 13, 2, 2), foot=(-28, -14, 28, 1))
    defprop('bench_back', obj('vmarket', 4, 13, 2, 1), foot=(-28, -12, 28, 1))
    defprop('bench_b', obj('vmarket', 7, 13, 2, 2), foot=(-28, -14, 28, 1))
    defprop('bench_side', obj('vmarket', 0, 15, 1, 2), foot=(-10, -40, 10, 1))
    defprop('postbox', tint(obj('vmarket', 3, 8, 1, 2), (250, 205, 40), 0.85), foot=(-7, -6, 7, 1))
    defprop('bin_iron', obj('vmarket', 2, 8, 1, 2), foot=(-10, -8, 10, 1))
    defprop('kiosk_cab', obj('vmarket', 1, 8, 1, 2), foot=(-12, -10, 12, 1))
    defprop('cart_flowers', obj('vmarket', 4, 11, 2, 2), foot=(-28, -16, 28, 1))
    defprop('cart_wood', obj('vmarket', 12, 11, 2, 2), foot=(-28, -16, 28, 1))
    defprop('chalkboard', obj('vmarket', 13, 17, 1, 2), foot=(-10, -6, 10, 1))
    defprop('chalkboard_b', obj('vmarket', 14, 17, 1, 2), foot=(-10, -6, 10, 1))
    defprop('table_round', obj('vmarket', 2, 17), foot=(-12, -8, 12, 1))
    defprop('table_cloth', obj('vmarket', 2, 18), foot=(-12, -8, 12, 1))
    defprop('table_pink', obj('vmarket', 2, 19), foot=(-12, -8, 12, 1))
    defprop('table_big', obj('vmarket', 5, 17, 3, 2), foot=(-36, -18, 36, 1))
    defprop('chair_iron_l', obj('vmarket', 14, 14), foot=(-8, -6, 8, 1))
    defprop('chair_iron_r', obj('vmarket', 15, 14), foot=(-8, -6, 8, 1))
    defprop('chair_iron_f', obj('vmarket', 12, 15), foot=(-8, -6, 8, 1))
    defprop('chair_iron_b', obj('vmarket', 13, 15), foot=(-8, -6, 8, 1))
    domes = {'white': 0, 'sky': 2, 'green': 4, 'gold': 6, 'red': 8, 'grey': 10}
    for n, c in domes.items():
        dome = obj('vmarket', c, 40, 2, 2)
        defprop(f'parasol_{n}', dome, anchor=(dome.width // 2, dome.height + 26), foot=None, over=True)
        defprop(f'parasol_pole', trim(Image.new('RGBA', (3, 30), (70, 60, 60, 255))), foot=(-2, -3, 2, 1))
    for n, c in {'white': 0, 'sky': 3, 'green': 6, 'tan': 9, 'red': 12}.items():
        defprop(f'tent_{n}', obj('vmarket', c, 20, 2, 2), anchor=None, foot=(-28, -12, 28, 1))
    defprop('stall', obj('vmarket', 0, 2, 4, 6), foot=(-60, -40, 60, 1))
    # modern street bits
    tb = sheet('ms_trash_bins')
    defprop('bin_green', trim(tb.crop((160, 0, 192, 64))), foot=(-8, -6, 8, 1))
    defprop('bin_orange', trim(tb.crop((96, 0, 128, 64))), foot=(-8, -6, 8, 1))
    tl_ = sheet('ms_traffic_lights')
    defprop('cone', trim(crop('ms_traffic_cones', 0, 0, 32, 32)), foot=(-6, -4, 6, 1))
    sp = sheet('ms_sign_poles')
    pole = trim(sp.crop((0, 0, 32, 128)))
    sb = sheet('ms_traffic_sign_base')

    def roadsign(c, r):
        face = trim(sb.crop((c * 32, r * 32, c * 32 + 32, r * 32 + 32)))
        im = Image.new('RGBA', (max(face.width, pole.width), face.height + 70))
        d = ImageDraw.Draw(im)
        cx = im.width // 2
        d.rectangle([cx - 1, face.height - 4, cx, im.height - 1], fill=(110, 116, 124, 255))
        d.line([cx - 1, face.height - 4, cx - 1, im.height - 1], fill=(160, 168, 176, 255))
        im.alpha_composite(face, ((im.width - face.width) // 2, 0))
        return im

    defprop('sign_noentry', roadsign(0, 3), foot=(-3, -3, 3, 1))
    defprop('sign_bus', roadsign(6, 3), foot=(-3, -3, 3, 1))
    defprop('sign_yield', roadsign(4, 1), foot=(-3, -3, 3, 1))
    defprop('bollard', trim(crop('vstreets', 4 * 32, 76 * 32, 32, 32)), foot=(-4, -4, 4, 1))
    defprop('bollard_b', trim(crop('vstreets', 3 * 32, 76 * 32, 32, 32)), foot=(-4, -4, 4, 1))
    defprop('clock_post', obj('vstreets', 7, 4, 1, 4), foot=(-4, -4, 4, 1))

    # ------------------------------------------------------------ garden structures
    defprop('gazebo', obj('vgarden', 10, 0, 3, 4), foot=(-44, -50, 44, 1))
    defprop('trellis_vine', obj('vgarden', 4, 8, 2, 2), foot=(-30, -6, 30, 1))
    defprop('fence_ring', obj('vgarden', 2, 18, 2, 2), foot=None)

    # cars (side views)
    cars = sheet('cars')
    car_boxes = {'car_red': (0, 0, 192, 100), 'car_orange': (390, 0, 580, 100), 'car_blue': (590, 0, 765, 100),
                 'car_yellow': (195, 352, 385, 452), 'car_green': (390, 352, 580, 452), 'car_olive': (590, 352, 765, 452),
                 'car_grey': (765, 700, 960, 800)}
    for n, b in car_boxes.items():
        im = trim(cars.crop(b))
        defprop(n, im, foot=(-im.width // 2 + 4, -26, im.width // 2 - 4, 1))
        defprop(n + '_l', flip(im), foot=(-im.width // 2 + 4, -26, im.width // 2 - 4, 1))


def parasol_img(color, w=60):
    """A café parasol seen from above at an angle: striped octagonal canopy, scalloped rim."""
    import math
    h = w // 2 + 6
    im = Image.new('RGBA', (w + 2, h + 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = w // 2 + 1, h // 2
    white = (246, 240, 228)
    n = 8
    pts = [(cx + math.cos(a) * w / 2, cy + math.sin(a) * (h / 2 - 2)) for a in [k * 2 * math.pi / n + math.pi / 8 for k in range(n)]]
    for k in range(n):
        a, b = pts[k], pts[(k + 1) % n]
        c = color if k % 2 == 0 else white
        mid = (a[1] + b[1]) / 2
        tone = 1.08 if mid < cy else 0.86
        d.polygon([(cx, cy - 6), a, b], fill=tuple(max(0, min(255, int(v * tone))) for v in c) + (255,))
    for k in range(n):
        a, b = pts[k], pts[(k + 1) % n]
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if my > cy - 4:
            c = color if k % 2 == 0 else white
            d.ellipse([mx - 5, my - 2, mx + 5, my + 4], fill=tuple(int(v * 0.8) for v in c) + (255,))
    d.line([pts[k] for k in range(n)] + [pts[0]], fill=(60, 44, 44, 120))
    d.ellipse([cx - 2, cy - 8, cx + 2, cy - 4], fill=(230, 226, 210, 255))
    return im


def bike_img(color, seed=0):
    im = Image.new('RGBA', (30, 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tyre = (40, 38, 44, 255)
    for x in (6, 23):
        d.ellipse([x - 6, 7, x + 6, 19], outline=tyre, width=2)
        d.point((x, 13), fill=(160, 160, 170, 255))
    c = color + (255,)
    d.line([6, 13, 13, 6, 22, 6, 23, 13], fill=c, width=2)
    d.line([13, 6, 15, 13, 6, 13], fill=c, width=2)
    d.line([15, 13, 22, 6], fill=c, width=1)
    d.rectangle([10, 3, 15, 4], fill=(40, 30, 30, 255))
    d.line([22, 6, 21, 2, 25, 2], fill=(60, 60, 66, 255), width=1)
    return im


def scooter_img(color):
    im = Image.new('RGBA', (34, 26), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    tyre = (34, 32, 38, 255)
    d.ellipse([1, 15, 11, 25], fill=tyre)
    d.ellipse([23, 15, 33, 25], fill=tyre)
    d.ellipse([4, 18, 8, 22], fill=(150, 150, 160, 255))
    d.ellipse([26, 18, 30, 22], fill=(150, 150, 160, 255))
    c = color + (255,)
    d.polygon([(4, 18), (10, 10), (22, 10), (24, 16), (30, 16), (26, 6), (24, 4), (27, 4), (31, 14)], fill=c)
    d.rounded_rectangle([8, 6, 22, 12], radius=3, fill=c)
    d.rectangle([9, 4, 18, 7], fill=(40, 34, 36, 255))
    d.line([25, 4, 23, 0, 28, 0], fill=(60, 60, 66, 255))
    return im


def laundry(w):
    """A clothes line hung between two facades, with washing."""
    im = Image.new('RGBA', (w, 34), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    import random
    r = random.Random(w)
    pts = [(x, 4 + int(6 * (1 - ((x - w / 2) / (w / 2)) ** 2))) for x in range(0, w, 4)] + [(w - 1, 4)]
    d.line(pts, fill=(230, 226, 214, 255), width=1)
    x = 10
    while x < w - 20:
        y = 4 + int(6 * (1 - ((x - w / 2) / (w / 2)) ** 2))
        c = r.choice([(230, 90, 90), (90, 140, 210), (250, 250, 244), (240, 200, 80), (140, 200, 150), (210, 150, 200)])
        kind = r.random()
        if kind < 0.4:
            d.rectangle([x, y, x + 12, y + 14], fill=c + (255,))
            d.rectangle([x - 3, y, x + 15, y + 4], fill=c + (255,))
        elif kind < 0.7:
            d.rectangle([x, y, x + 9, y + 18], fill=c + (255,))
            d.line([x + 4, y + 8, x + 4, y + 18], fill=(0, 0, 0, 60))
        else:
            d.rectangle([x, y, x + 16, y + 9], fill=c + (255,))
        d.line([x + 1, y + 1, x + 6, y + 1], fill=(255, 255, 255, 110))
        x += r.randint(18, 26)
    return im


def build_extra():
    for n, c in {'red': (196, 56, 52), 'green': (52, 130, 84), 'blue': (60, 110, 176), 'yellow': (226, 176, 52), 'white': (210, 206, 196), 'black': (50, 50, 58)}.items():
        p = parasol_img(c)
        defprop(f'umbrella_{n}', p, anchor=(p.width // 2, p.height + 24), foot=None, over=True)
    pole = Image.new('RGBA', (3, 34), (74, 64, 62, 255))
    defprop('umbrella_pole', pole, anchor=(1, 33), foot=(-2, -3, 2, 1))
    for i, c in enumerate([(200, 50, 50), (50, 110, 190), (60, 150, 80), (230, 180, 40), (40, 40, 46)]):
        defprop(f'bike_{i}', bike_img(c), foot=(-13, -4, 13, 1))
    for i, c in enumerate([(230, 230, 226), (190, 40, 40), (90, 170, 200)]):
        defprop(f'scooter_{i}', scooter_img(c), foot=(-15, -5, 15, 1))
    for w in (64, 96, 128):
        lw = laundry(w)
        defprop(f'laundry_{w}', lw, anchor=(lw.width // 2, lw.height + 70), foot=None, over=True)
    # market crates and produce
    for i, (c, r) in enumerate([(1, 49), (2, 49), (3, 49), (4, 49), (5, 49), (6, 49), (4, 51), (5, 51), (6, 51), (6, 50)]):
        defprop(f'crate_{i}', obj('vmarket', c, r), foot=(-12, -10, 12, 1))
    defprop('crates_stack', obj('vmarket', 0, 49, 1, 3), foot=(-12, -14, 12, 1))
    defprop('pallet_cans', obj('vmarket', 0, 56, 2, 2), foot=(-28, -18, 28, 1))
    defprop('pallet_bread', obj('vmarket', 2, 56, 2, 2), foot=(-28, -18, 28, 1))
    defprop('sacks', obj('vmarket', 11, 58, 2, 2), foot=(-24, -14, 24, 1))
    defprop('fridge_open', obj('vmarket', 11, 47, 2, 1), foot=(-28, -12, 28, 1))
    defprop('ice_box', obj('vmarket', 9, 49, 1, 1), foot=(-12, -10, 12, 1))
    # animated tiered fountain (3 frames)
    frames = [obj('vgarden', c, 47, 3, 3) for c in (0, 3, 6)]
    fw = max(f.width for f in frames)
    fh = max(f.height for f in frames)
    for i, f in enumerate(frames):
        im = Image.new('RGBA', (fw, fh))
        im.alpha_composite(f, ((fw - f.width) // 2, fh - f.height))
        defprop(f'fountain_tier#{i}', im, foot=(-40, -26, 40, 2))
    defprop('fountain_small', obj('vgarden', 0, 42, 1, 2), foot=(-10, -8, 10, 1))
    defprop('basin_round', obj('vgarden', 6, 36, 2, 2), foot=(-30, -20, 30, 1))


def bus_img():
    """The line 86 coach, side view (facing right)."""
    W, H = 236, 92
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body, dark, stripe = (240, 240, 236), (60, 66, 80), (40, 120, 200)
    d.rectangle([4, 82, W - 6, 88], fill=(30, 24, 30, 90))
    d.rounded_rectangle([2, 10, W - 3, 78], radius=8, fill=body + (255,), outline=dark + (255,))
    d.rectangle([4, 12, W - 5, 14], fill=(255, 255, 255, 255))
    # windows
    for x in range(14, W - 50, 30):
        d.rectangle([x, 20, x + 25, 44], fill=(70, 96, 120, 255), outline=dark + (255,))
        d.line([x + 3, 41, x + 12, 23], fill=(150, 190, 214, 255))
    # windscreen and destination display
    d.polygon([(W - 46, 18), (W - 8, 18), (W - 4, 56), (W - 46, 56)], fill=(80, 110, 136, 255), outline=dark + (255,))
    d.rectangle([W - 44, 12, W - 8, 19], fill=(20, 20, 24, 255))
    d.text((W - 42, 10), '86', fill=(255, 190, 60, 255))
    # door
    d.rectangle([W - 76, 22, W - 52, 74], fill=(90, 120, 140, 255), outline=dark + (255,))
    d.line([W - 64, 22, W - 64, 74], fill=dark + (255,))
    # stripe and number
    d.rectangle([4, 50, W - 5, 58], fill=stripe + (255,))
    d.rectangle([4, 58, W - 5, 60], fill=(250, 190, 40, 255))
    d.text((20, 61), 'LIGNE 86', fill=stripe + (255,))
    # wheels
    for x in (40, W - 96):
        d.ellipse([x - 15, 62, x + 15, 92], fill=(30, 28, 34, 255))
        d.ellipse([x - 7, 70, x + 7, 84], fill=(170, 170, 180, 255))
        d.arc([x - 19, 58, x + 19, 96], 180, 360, fill=dark + (255,), width=3)
    d.rectangle([W - 6, 64, W - 2, 70], fill=(255, 230, 140, 255))
    return im


def build_bus():
    b = bus_img()
    defprop('bus86', b, foot=None)
    defprop('bus86_l', flip(b), foot=None)
