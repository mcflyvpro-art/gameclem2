"""
Map toolkit: paints pixel-art maps from LPC sheets.

A map is made of
  - a ground image: terrain, paving, building facades, flat decals and shadows (drawn under everybody);
  - props: objects with height (trees, lamps, tables, parasols...) drawn as separate sprites and sorted
    by their base line, so characters walk behind or in front of them correctly;
  - a collision grid of 8 px cells (buildings, water, prop footprints);
  - spots (named places), warps (doors to other maps) and zones (named areas shown on entering).

Prop images are packed into one shared atlas: public/maps/props.png + props.json.
"""
import base64
import json
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'art-src')
PUB = os.path.join(ROOT, 'public', 'maps')
T = 32
CELL = 8
FONT_B = os.path.join(ART, 'fonts/PixelifySans-Bold.ttf')
FONT_M = os.path.join(ART, 'fonts/PixelifySans-Medium.ttf')

_sheets = {}


def sheet(name):
    """Loads art-src/lpc2/<name>.png (or art-src/lpc/<name>.png)."""
    if name not in _sheets:
        for d in ('lpc2', 'lpc'):
            p = os.path.join(ART, d, name + '.png')
            if os.path.exists(p):
                _sheets[name] = Image.open(p).convert('RGBA')
                break
        else:
            raise FileNotFoundError(name)
    return _sheets[name]


def crop(name, x, y, w, h):
    return sheet(name).crop((x, y, x + w, y + h))


def tl(name, c, r, w=1, h=1):
    """Crop in 32 px tiles."""
    return crop(name, c * T, r * T, w * T, h * T)


def trim(img):
    bb = img.getchannel('A').getbbox()
    return img.crop(bb) if bb else img


def obj(name, c, r, w=1, h=1):
    """A tile region trimmed to its visible pixels."""
    return trim(tl(name, c, r, w, h))


def flip(img):
    return img.transpose(Image.FLIP_LEFT_RIGHT)


def tint(img, color, k=0.55):
    """Recolours an image toward `color`, keeping its shading (for Provençal plaster, shutters...)."""
    img = img.convert('RGBA')
    px = img.load()
    out = Image.new('RGBA', img.size)
    po = out.load()
    cr, cg, cb = color
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            l = (r * 0.3 + g * 0.59 + b * 0.11) / 170.0
            tr, tg, tb = cr * l, cg * l, cb * l
            po[x, y] = (min(255, int(r + (tr - r) * k)), min(255, int(g + (tg - g) * k)), min(255, int(b + (tb - b) * k)), a)
    return out


def darken(img, k=0.75):
    img = img.convert('RGBA')
    r, g, b, a = img.split()
    f = lambda v: int(v * k)
    return Image.merge('RGBA', (r.point(f), g.point(f), b.point(f), a))


def shadow_of(img, alpha=90):
    """A flat dark silhouette of an image (for cast shadows)."""
    a = img.getchannel('A').point(lambda v: alpha if v > 40 else 0)
    s = Image.new('RGBA', img.size, (24, 16, 40, 0))
    s.putalpha(a)
    return s


def ellipse(w, h, alpha=70, color=(24, 16, 40)):
    im = Image.new('RGBA', (w * 4, h * 4), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse([0, 0, w * 4 - 1, h * 4 - 1], fill=color + (alpha,))
    return im.resize((w, h), Image.LANCZOS)


# ---------------------------------------------------------------- props

class Prop:
    def __init__(self, name, img, anchor=None, foot=None, over=False, shadow=0):
        self.name = name
        self.img = img
        # anchor: point of the image standing on the ground (default: bottom centre, 2 px up)
        self.ax, self.ay = anchor if anchor else (img.width // 2, img.height - 2)
        # foot: solid rectangle relative to the anchor (x0, y0, x1, y1); None = walk-through
        self.foot = foot
        self.over = over
        self.shadow = shadow


PROPS = {}
USED = set()


def defprop(name, img, anchor=None, foot='auto', over=False, shadow=0):
    if foot == 'auto':
        w = img.width
        foot = (-int(w * 0.42), -10, int(w * 0.42), 2)
    PROPS[name] = Prop(name, img, anchor, foot, over, shadow)
    return PROPS[name]


# ---------------------------------------------------------------- terrain autotile (LPC 3x6 blocks)

def lpc_block(name, c, r):
    """Quarters (16 px) of an LPC terrain block whose top-left tile is (c, r)."""
    S = sheet(name)

    def q(tc, tr_, qx, qy):
        x = (c + tc) * T + qx * 16
        y = (r + tr_) * T + qy * 16
        return S.crop((x, y, x + 16, y + 16))

    b = {}
    # outer 3x3 at rows 2..4
    for qx in (0, 1):
        for qy in (0, 1):
            b[('fill', qx, qy)] = [q(1, 3, qx, qy)] + [q(i, 5, qx, qy) for i in range(3)]
    b['nw'] = q(0, 2, 0, 0)
    b['ne'] = q(2, 2, 1, 0)
    b['sw'] = q(0, 4, 0, 1)
    b['se'] = q(2, 4, 1, 1)
    b['n'] = [q(1, 2, 0, 0), q(1, 2, 1, 0)]
    b['s'] = [q(1, 4, 0, 1), q(1, 4, 1, 1)]
    b['w'] = [q(0, 3, 0, 0), q(0, 3, 0, 1)]
    b['e'] = [q(2, 3, 1, 0), q(2, 3, 1, 1)]
    # inner corners: 2x2 hole block at rows 0..1, cols 1..2
    b['inw'] = q(2, 1, 0, 0)
    b['ine'] = q(1, 1, 1, 0)
    b['isw'] = q(2, 0, 0, 1)
    b['ise'] = q(1, 0, 1, 1)
    return b


# ---------------------------------------------------------------- the map

class Map:
    def __init__(self, key, w, h, name='', seed=1, base=None):
        self.key, self.w, self.h, self.name = key, w, h, name
        self.ground = Image.new('RGBA', (w * T, h * T), (20, 16, 24, 255))
        self.cw, self.ch = w * T // CELL, h * T // CELL
        self.solid = bytearray(self.cw * self.ch)
        self.props = []
        self.spots = {}
        self.warps = []
        self.zones = []
        self.rng = random.Random(seed)
        self.meta = {}
        if base is not None:
            self.fill(base, 0, 0, w, h)

    # -------- ground painting
    def paste(self, img, x, y):
        self.ground.alpha_composite(img, (int(x), int(y)))

    def fill(self, tex, x, y, w, h):
        """Tile coords. tex: an image, a list of images (picked at random, first one most often) or fn(i, j)."""
        for j in range(y, y + h):
            for i in range(x, x + w):
                if callable(tex):
                    im = tex(i, j)
                elif isinstance(tex, list):
                    im = tex[0] if self.rng.random() < 0.7 else self.rng.choice(tex)
                else:
                    im = tex
                if im is not None:
                    self.ground.alpha_composite(im, (i * T, j * T))

    def terrain(self, block, cells):
        """Autotiles a set of (i, j) tiles with an lpc_block()."""
        cells = set(cells)
        has = lambda i, j: (i, j) in cells
        for (i, j) in cells:
            for qx in (0, 1):
                for qy in (0, 1):
                    dx = -1 if qx == 0 else 1
                    dy = -1 if qy == 0 else 1
                    hx, hy, hd = has(i + dx, j), has(i, j + dy), has(i + dx, j + dy)
                    side_h = 'w' if dx < 0 else 'e'
                    side_v = 'n' if dy < 0 else 's'
                    if not hx and not hy:
                        q = block[side_v + side_h]
                    elif not hy:
                        q = block[side_v][qx]
                    elif not hx:
                        q = block[side_h][qy]
                    elif not hd:
                        q = block['i' + side_v + side_h]
                    else:
                        v = block[('fill', qx, qy)]
                        q = v[0] if self.rng.random() < 0.75 else self.rng.choice(v)
                    self.ground.alpha_composite(q, (i * T + qx * 16, j * T + qy * 16))

    def rect_cells(self, x, y, w, h):
        return [(i, j) for j in range(y, y + h) for i in range(x, x + w)]

    def shade(self, x, y, w, h, alpha=60, blur=3):
        """A soft shadow (pixels) on the ground."""
        pad = blur * 3
        im = Image.new('RGBA', (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        ImageDraw.Draw(im).rectangle([pad, pad, pad + w - 1, pad + h - 1], fill=(24, 16, 40, alpha))
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur))
        self.ground.alpha_composite(im, (int(x - pad), int(y - pad)))

    def text(self, s, x, y, size=12, color=(255, 255, 255), font=FONT_B, shadow=True):
        d = ImageDraw.Draw(self.ground)
        f = ImageFont.truetype(font, size)
        if shadow:
            d.text((x + 1, y + 1), s, font=f, fill=(30, 20, 30, 160))
        d.text((x, y), s, font=f, fill=color)

    # -------- collisions (pixels)
    def block(self, x0, y0, x1, y1, v=1):
        for cy in range(max(0, int(y0) // CELL), min(self.ch, int(math.ceil(y1 / CELL)))):
            for cx in range(max(0, int(x0) // CELL), min(self.cw, int(math.ceil(x1 / CELL)))):
                self.solid[cy * self.cw + cx] = v

    def block_t(self, x, y, w, h, v=1):
        self.block(x * T, y * T, (x + w) * T, (y + h) * T, v)

    def is_solid(self, x, y):
        cx, cy = int(x) // CELL, int(y) // CELL
        if cx < 0 or cy < 0 or cx >= self.cw or cy >= self.ch:
            return True
        return self.solid[cy * self.cw + cx] == 1

    # -------- props
    def prop(self, name, x, y, solid=True, depth=0, fl=False):
        """Places a prop with its anchor at (x, y) pixels."""
        p = PROPS[name]
        USED.add(name)
        if p.shadow:
            sw = max(8, int(p.img.width * 0.8))
            self.paste(ellipse(sw, max(5, sw // 3), p.shadow), x - sw // 2, y - max(5, sw // 3) // 2)
        if solid and p.foot:
            fx0, fy0, fx1, fy1 = p.foot
            if fl:
                fx0, fx1 = -fx1, -fx0
            self.block(x + fx0, y + fy0, x + fx1, y + fy1)
        self.props.append([name, int(x), int(y), 1 if p.over else 0, int(depth), 1 if fl else 0])

    def prop_t(self, name, tx, ty, **k):
        self.prop(name, tx * T, ty * T, **k)

    def spot(self, name, tx, ty):
        self.spots[name] = [round(tx, 2), round(ty, 2)]

    def warp(self, wid, x, y, w, h, to, spawn, dir='down', label=None):
        """A door: entering the pixel rect sends the player to map `to` at spot `spawn`."""
        self.warps.append({'id': wid, 'rect': [int(x), int(y), int(w), int(h)], 'to': to, 'spawn': spawn, 'dir': dir, 'label': label})

    def zone(self, name, x, y, w, h):
        self.zones.append({'name': name, 'rect': [x, y, w, h]})

    # -------- output
    def save(self, quantize=False):
        out = os.path.join(PUB, self.key)
        os.makedirs(out, exist_ok=True)
        g = self.ground.convert('RGB')
        g.save(os.path.join(out, 'ground.png'), optimize=True)
        bits = bytearray((len(self.solid) + 7) // 8)
        for i, v in enumerate(self.solid):
            if v == 1:
                bits[i >> 3] |= 1 << (i & 7)
        self.props.sort(key=lambda p: (p[3], p[2]))
        data = {
            'key': self.key, 'name': self.name, 'w': self.w, 'h': self.h, 'cell': CELL,
            'solid': base64.b64encode(bytes(bits)).decode(),
            'props': self.props, 'spots': self.spots, 'warps': self.warps, 'zones': self.zones, **self.meta,
        }
        with open(os.path.join(out, 'map.json'), 'w') as f:
            json.dump(data, f, separators=(',', ':'))
        kb = os.path.getsize(os.path.join(out, 'ground.png')) // 1024
        print(f'{self.key}: {self.w}x{self.h} tiles, {len(self.props)} props, ground {kb} KB')

    def preview(self, path, scale=1, crop=None):
        """Full render with props, for checking the look."""
        im = self.ground.copy()
        for name, x, y, over, depth, fl in sorted(self.props, key=lambda p: (p[3], p[2] + p[4])):
            p = PROPS[name]
            img = flip(p.img) if fl else p.img
            ax = (p.img.width - p.ax) if fl else p.ax
            im.alpha_composite(img, (x - ax, y - p.ay))
        if crop:
            im = im.crop(crop)
        if scale != 1:
            im = im.resize((int(im.width * scale), int(im.height * scale)), Image.NEAREST if scale >= 1 else Image.LANCZOS)
        im.convert('RGB').save(path)


def pack_atlas():
    """Packs every prop used by the maps into public/maps/props.png + props.json (Phaser JSON hash)."""
    items = sorted((PROPS[n] for n in USED), key=lambda p: (-p.img.height, p.name))
    W = 1024
    while True:
        x = y = rowh = 0
        pos = {}
        for p in items:
            w, h = p.img.width + 2, p.img.height + 2
            if x + w > W:
                x, y, rowh = 0, y + rowh, 0
            pos[p.name] = (x + 1, y + 1)
            x += w
            rowh = max(rowh, h)
        H = y + rowh
        if H <= W or W >= 4096:
            break
        W *= 2
    H = 1 << (max(1, H) - 1).bit_length()
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    frames = {}
    for p in items:
        px, py = pos[p.name]
        atlas.alpha_composite(p.img, (px, py))
        frames[p.name] = {
            'frame': {'x': px, 'y': py, 'w': p.img.width, 'h': p.img.height},
            'rotated': False, 'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': p.img.width, 'h': p.img.height},
            'sourceSize': {'w': p.img.width, 'h': p.img.height},
            'anchor': {'x': p.ax / p.img.width, 'y': p.ay / p.img.height},
        }
    os.makedirs(PUB, exist_ok=True)
    atlas.save(os.path.join(PUB, 'props.png'), optimize=True)
    with open(os.path.join(PUB, 'props.json'), 'w') as f:
        json.dump({'frames': frames, 'meta': {'image': 'props.png', 'size': {'w': W, 'h': H}, 'scale': '1'}}, f, separators=(',', ':'))
    print(f'atlas: {len(items)} props, {W}x{H}, {os.path.getsize(os.path.join(PUB, "props.png")) // 1024} KB')
