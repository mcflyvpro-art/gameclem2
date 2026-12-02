"""Cuts shop items out of the LPC sheets into public/sprites/items.png (48px cells) + items.json."""
import json
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'art-src', 'lpc')
C = Image.open(os.path.join(SRC, 'city_outside.png')).convert('RGBA')
B = Image.open(os.path.join(SRC, 'base_out_atlas.png')).convert('RGBA')
D = Image.open(os.path.join(SRC, 'decorations_medieval.png')).convert('RGBA')
T = 32
# id: (sheet, col, row, w, h)
ITEMS = {
    'echelle': (B, 9, 4, 1, 3),
    'seau': (D, 2, 14, 1, 1),
    'pelle': (D, 6, 18, 1, 2),
    'rateau': (D, 7, 18, 1, 2),
    'horloge': (C, 11, 12, 1, 1),
    'plante': (C, 15, 12, 1, 1),
    'pot': (C, 14, 12, 1, 1),
    'lanterne': (C, 22, 10, 1, 1),
    'fenetre': (C, 20, 0, 1, 1),
    'porte': (C, 21, 0, 2, 2),
    'banniere': (C, 5, 2, 1, 1),
    'statue': (C, 17, 4, 1, 2),
    'puits': (C, 21, 7, 2, 3),
    'brasero': (C, 16, 12, 1, 1),
    'charrette': (D, 6, 16, 2, 2),
    'seau_eau': (D, 3, 14, 1, 1),
}
CELL = 48
sheet = Image.new('RGBA', (CELL * len(ITEMS), CELL), (0, 0, 0, 0))
for i, (k, (src, c, r, w, h)) in enumerate(ITEMS.items()):
    im = src.crop((c * T, r * T, (c + w) * T, (r + h) * T))
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    s = min((CELL - 4) / im.width, (CELL - 4) / im.height)
    s = 1 if s >= 1 else s
    if s < 1:
        im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.NEAREST)
    sheet.alpha_composite(im, (i * CELL + (CELL - im.width) // 2, (CELL - im.height) // 2))
out = os.path.join(ROOT, 'public', 'sprites')
sheet.save(os.path.join(out, 'items.png'))
json.dump(list(ITEMS.keys()), open(os.path.join(ROOT, 'src', 'game', 'items.json'), 'w'))
print('items', len(ITEMS))
