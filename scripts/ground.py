"""Ground textures painted at pixel level: limestone flagstones, pebble 'calade', gravel, asphalt, kerbs."""
import random
from PIL import Image, ImageDraw
from facade import shade, mix


def flagstones(w, h, rng, base=(206, 196, 174), big=False):
    """Large pale limestone slabs, staggered, with worn edges."""
    im = Image.new('RGBA', (w, h), shade(base, 0.74) + (255,))
    d = ImageDraw.Draw(im)
    rh = 16 if not big else 24
    y = 0
    while y < h:
        x = -rng.randint(0, 20)
        while x < w:
            bw = rng.choice((16, 24, 24, 32)) if not big else rng.choice((24, 32, 40))
            c = shade(base, rng.uniform(0.93, 1.05))
            d.rectangle([x + 1, y + 1, x + bw - 1, y + rh - 1], fill=c + (255,))
            d.line([x + 1, y + 1, x + bw - 2, y + 1], fill=shade(c, 1.06) + (255,))
            d.line([x + 1, y + rh - 1, x + bw - 1, y + rh - 1], fill=shade(c, 0.9) + (255,))
            # speckles
            for _ in range(bw * rh // 40):
                px, py = x + rng.randint(2, bw - 2), y + rng.randint(2, rh - 2)
                if 0 <= px < w and 0 <= py < h:
                    im.putpixel((px, py), shade(c, rng.choice((0.9, 1.07))) + (255,))
            x += bw
        y += rh
    return im


def calade(w, h, rng, base=(176, 166, 150)):
    """River-pebble paving of old Provençal lanes."""
    im = Image.new('RGBA', (w, h), shade(base, 0.62) + (255,))
    d = ImageDraw.Draw(im)
    for y in range(-4, h, 6):
        off = rng.randint(0, 6)
        x = -off
        while x < w:
            pw, ph = rng.randint(5, 9), rng.randint(4, 6)
            c = shade(mix(base, (200, 186, 160), rng.random() * 0.5), rng.uniform(0.85, 1.1))
            d.ellipse([x, y, x + pw, y + ph], fill=c + (255,))
            d.point((x + 2, y + 1), fill=shade(c, 1.2) + (255,))
            x += pw + 1
    return im


def gravel(w, h, rng, base=(214, 196, 158)):
    im = Image.new('RGBA', (w, h), base + (255,))
    px = im.load()
    for y in range(h):
        for x in range(w):
            r = rng.random()
            if r < 0.18:
                px[x, y] = shade(base, rng.choice((0.86, 0.9, 1.06))) + (255,)
            elif r < 0.2:
                px[x, y] = (238, 230, 210, 255)
    return im


def asphalt(w, h, rng, base=(92, 94, 100)):
    im = Image.new('RGBA', (w, h), base + (255,))
    px = im.load()
    for y in range(h):
        for x in range(w):
            r = rng.random()
            if r < 0.25:
                px[x, y] = shade(base, rng.choice((0.9, 0.95, 1.08))) + (255,)
    d = ImageDraw.Draw(im)
    for _ in range(w * h // 9000):
        x, y = rng.randrange(w), rng.randrange(h)
        for k in range(rng.randint(5, 14)):
            nx, ny = x + rng.choice((-1, 0, 1)), y + rng.choice((-1, 0, 1))
            d.line([x, y, nx, ny], fill=shade(base, 0.7) + (255,))
            x, y = nx, ny
    return im


def kerb_h(w, rng, top=True, base=(214, 206, 190)):
    """A horizontal kerb strip 6 px tall (sidewalk edge seen from above)."""
    im = Image.new('RGBA', (w, 6), base + (255,))
    d = ImageDraw.Draw(im)
    d.line([0, 0, w, 0], fill=shade(base, 1.08) + (255,))
    d.line([0, 4, w, 4], fill=shade(base, 0.7) + (255,))
    d.line([0, 5, w, 5], fill=(40, 34, 40, 255))
    for x in range(0, w, 24):
        d.line([x, 0, x, 3], fill=shade(base, 0.8) + (255,))
    return im


def kerb_v(h, rng, base=(214, 206, 190)):
    im = Image.new('RGBA', (6, h), base + (255,))
    d = ImageDraw.Draw(im)
    d.line([0, 0, 0, h], fill=shade(base, 1.08) + (255,))
    d.line([4, 0, 4, h], fill=shade(base, 0.7) + (255,))
    d.line([5, 0, 5, h], fill=(40, 34, 40, 255))
    for y in range(0, h, 24):
        d.line([0, y, 3, y], fill=shade(base, 0.8) + (255,))
    return im


def crosswalk(w, h, vertical=True):
    """Zebra stripes on asphalt (vertical=True: the road runs left-right)."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if vertical:
        for x in range(2, w, 12):
            d.rectangle([x, 2, x + 6, h - 3], fill=(232, 232, 226, 235))
    else:
        for y in range(2, h, 12):
            d.rectangle([2, y, w - 3, y + 6], fill=(232, 232, 226, 235))
    return im


def dashes(w, horizontal=True, color=(236, 230, 210)):
    im = Image.new('RGBA', (w, 3) if horizontal else (3, w), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k in range(0, w, 32):
        if horizontal:
            d.rectangle([k, 0, k + 15, 2], fill=color + (230,))
        else:
            d.rectangle([0, k, 2, k + 15], fill=color + (230,))
    return im


def water(w, h, rng, base=(64, 118, 150)):
    im = Image.new('RGBA', (w, h), base + (255,))
    d = ImageDraw.Draw(im)
    for _ in range(w * h // 300):
        x, y = rng.randrange(w), rng.randrange(h)
        l = rng.randint(4, 12)
        d.line([x, y, x + l, y], fill=shade(base, 1.25) + (255,))
    for _ in range(w * h // 500):
        x, y = rng.randrange(w), rng.randrange(h)
        d.line([x, y, x + rng.randint(3, 8), y], fill=shade(base, 0.85) + (255,))
    return im
