"""
Animal sheets for the game, from LPC animals (art-src/animals, CC-BY-SA / GPL):
  dogs (32 px frames): bianca and quino (white-beige Cursinu), tahaa (golden labrador)
  horse (64 px frames): Bianca, Clem's white mare
Output sheets have four rows (up, left, down, right), three walk frames and one idle frame per row.
"""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'art-src', 'animals')
OUT = os.path.join(ROOT, 'public', 'sprites')


def warm(im, tint, k):
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and r + g + b > 300:
                px[x, y] = (int(r + (tint[0] - r) * k), int(g + (tint[1] - g) * k), int(b + (tint[2] - b) * k), a)
    return im


def dog(col0, name, tint=None, k=0.0):
    src = Image.open(os.path.join(SRC, 'dogs.png')).convert('RGBA')
    f = lambda c, r: src.crop(((col0 + c) * 32, r * 32, (col0 + c + 1) * 32, (r + 1) * 32))
    rows = {0: 1, 1: 3, 2: 2, 3: 0}  # out row -> source row (up, left, down, right)
    idle = {0: (0, 1), 1: (3, 3), 2: (0, 4), 3: (3, 0)}
    out = Image.new('RGBA', (128, 128))
    for orow, srow in rows.items():
        for c in range(3):
            out.alpha_composite(f(c, srow), (c * 32, orow * 32))
        out.alpha_composite(f(*idle[orow]), (96, orow * 32))
    if tint:
        out = warm(out, tint, k)
    out.save(os.path.join(OUT, name + '.png'))
    print('built', name)


def horse():
    src = Image.open(os.path.join(SRC, 'horse_white.png')).convert('RGBA')
    out = Image.new('RGBA', (256, 256))
    for orow, srow in {0: 0, 1: 3, 2: 2, 3: 1}.items():
        for c in range(3):
            out.alpha_composite(src.crop((c * 64, srow * 64, c * 64 + 64, srow * 64 + 64)), (c * 64, orow * 64))
        out.alpha_composite(src.crop((0, srow * 64, 64, srow * 64 + 64)), (192, orow * 64))
    out.save(os.path.join(OUT, 'horse.png'))
    print('built horse')


if __name__ == '__main__':
    dog(0, 'bianca', (240, 226, 196), 0.35)
    dog(0, 'quino', (226, 196, 150), 0.55)
    dog(8, 'tahaa')
    horse()
