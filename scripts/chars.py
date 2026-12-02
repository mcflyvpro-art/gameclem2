"""
Builds the character sprite sheets from the Liberated Pixel Cup (LPC) generator layers.

Usage: python3 scripts/chars.py /path/to/universal-lpc-spritesheet-character-generator

Each sheet is 576x512: rows 0-3 are the walk cycle (up, left, down, right; 9 frames of 64px),
rows 4-7 are the idle pose (2 frames). Layers are recoloured from the LPC base ramps.
Art: LPC contributors, CC-BY-SA / GPL (see public/sprites/CREDITS.txt).
"""
import json
import os
import sys
from PIL import Image

LPC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sprites')
os.makedirs(OUT, exist_ok=True)

def ramp(path, key):
    return json.load(open(os.path.join(LPC, 'palette_definitions', path)))[key]

BASE = {
    'body': ramp('body/body_ulpc.json', 'light'),
    'hair': ramp('hair/hair_ulpc.json', 'orange'),
    'cloth': ramp('cloth/cloth_ulpc.json', 'white'),
    'eye': ramp('eye/eye_ulpc.json', 'blue'),
}

# Softer ramps than the stock LPC ones, closer to the cozy palette of the game.
R = {
    'skin': BASE['body'],
    'skin_tan': ['#271920', '#7a3a30', '#b0704e', '#cf916a', '#e8b896', '#f3d6c2'],
    'blonde_clem': ['#3a2a18', '#6e5028', '#b08a45', '#dcbd6e', '#f2dc98', '#fff3c4'],
    'blond_sam': ['#33251a', '#6a4c2a', '#a07a3f', '#cfa85a', '#e9cc82', '#f8e4ad'],
    'brown_hair': ['#1a120e', '#3a241a', '#5a3826', '#7a4e34', '#94643f', '#b0804f'],
    'black_hair': ['#0e0c12', '#1a1720', '#28232f', '#38313f', '#4a4252', '#5e5566'],
    'grey_hair': ['#2e2a2c', '#5b5658', '#8a8486', '#b3adae', '#d2cdcd', '#eeeaea'],
    'ginger_hair': ['#2a120a', '#5a2410', '#94401a', '#c46428', '#e08a44', '#f4b070'],
    'pink_sweater': ['#2a1820', '#5a3346', '#9a5a72', '#d48ea4', '#f3b9c8', '#fde0e7'],
    'jeans': ['#151a2b', '#22304d', '#34507c', '#4f72a8', '#7598c9', '#a7c2e3'],
    'navy': ['#121426', '#1c2340', '#273560', '#34497f', '#4f679e', '#7088bb'],
    'linen': ['#3a2f22', '#6a5a42', '#a08c6c', '#c9b893', '#e2d5b6', '#f3ead6'],
    'leather': ramp('cloth/cloth_ulpc.json', 'leather'),
    'sneaker': ['#2a2a33', '#55566a', '#9a9aab', '#cfd0dc', '#ecedf3', '#ffffff'],
    'white': BASE['cloth'],
    'sage': ['#1a2420', '#2e4038', '#4a6a5a', '#6f947f', '#98b8a4', '#c7dccd'],
    'mustard': ['#2a2010', '#5a4418', '#8f6c22', '#c49a34', '#e3be5a', '#f5dc94'],
    'charcoal': ['#121214', '#1e1e24', '#2c2c34', '#3c3c46', '#50505c', '#686874'],
    'lilac': ['#22182c', '#3e2c52', '#62487e', '#8a6ca8', '#b39ccb', '#dacdea'],
    'eyes_brown': ['#232017', '#544c2e', '#7e4e20'],
    'eyes_sea': ['#1f3a3f', '#3f8a8f', '#6fd0c8'],
    'eyes_grey': ramp('eye/eye_ulpc.json', 'gray'),
}

def hex2(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

def recolor(im, base, target):
    src = [hex2(c) for c in base]
    dst = [hex2(c) for c in target]
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            for i, (sr, sg, sb) in enumerate(src):
                if abs(r - sr) <= 2 and abs(g - sg) <= 2 and abs(b - sb) <= 2:
                    dr, dg, db = dst[min(i, len(dst) - 1)]
                    px[x, y] = (dr, dg, db, a)
                    break
    return im

def layer(path, anim, kind, target):
    f = os.path.join(LPC, 'spritesheets', path, anim + '.png')
    im = Image.open(f).convert('RGBA')
    return recolor(im, BASE[kind], R[target]) if target else im

def build(name, body, parts):
    """body: 'female' | 'male'; parts: list of (lpc path, palette kind, ramp name) drawn in order."""
    legs_body = 'thin' if body == 'female' else 'male'
    sheet = Image.new('RGBA', (576, 512), (0, 0, 0, 0))
    for anim, oy in (('walk', 0), ('idle', 256)):
        canvas = Image.new('RGBA', (576 if anim == 'walk' else 128, 256), (0, 0, 0, 0))
        for path, kind, target in parts:
            path = path.replace('{body}', body).replace('{legs}', legs_body)
            canvas.alpha_composite(layer(path, anim, kind, target))
        sheet.alpha_composite(canvas, (0, oy))
    sheet.save(os.path.join(OUT, name + '.png'))
    print('built', name)

def person(body, skin, hair_style, hair, eyes, top, top_color, pants, shoes):
    return [
        ('body/bodies/{body}', 'body', skin),
        ('feet/shoes/basic/{legs}', 'cloth', shoes),
        ('legs/pants/{legs}', 'cloth', pants),
        (f'torso/clothes/{top}/{top}/{{body}}', 'cloth', top_color),
        ('head/heads/human/{body}', 'body', skin),
        ('eyes/human/adult/default', 'eye', eyes),
        ('eyes/eyebrows/thin/adult', 'hair', hair),
        (f'hair/{hair_style}/adult', 'hair', hair),
    ]

CAST = {
    'clem': ('female', person('female', 'skin', 'long', 'blonde_clem', 'eyes_brown', 'longsleeve', 'pink_sweater', 'jeans', 'sneaker')),
    'sam': ('male', person('male', 'skin', 'parted', 'blond_sam', 'eyes_sea', 'longsleeve', 'navy', 'linen', 'leather')),
    # passers-by for the "who is Sam?" puzzle: each one breaks a different clue
    'p_curly': ('male', person('male', 'skin', 'curly_short', 'blond_sam', 'eyes_grey', 'longsleeve', 'navy', 'linen', 'leather')),
    'p_brown': ('male', person('male', 'skin_tan', 'parted', 'brown_hair', 'eyes_brown', 'longsleeve', 'navy', 'linen', 'sneaker')),
    'p_tee': ('male', person('male', 'skin', 'parted', 'blond_sam', 'eyes_sea', 'shortsleeve', 'white', 'linen', 'sneaker')),
    'p_dark': ('male', person('male', 'skin', 'buzzcut', 'blond_sam', 'eyes_grey', 'longsleeve', 'navy', 'charcoal', 'leather')),
    'p_girl': ('female', person('female', 'skin_tan', 'bob', 'black_hair', 'eyes_brown', 'longsleeve', 'lilac', 'jeans', 'sneaker')),
    'daron': ('male', person('male', 'skin', 'balding', 'grey_hair', 'eyes_grey', 'shortsleeve', 'sage', 'linen', 'leather')),
    'walker1': ('female', person('female', 'skin', 'bob', 'ginger_hair', 'eyes_sea', 'shortsleeve', 'mustard', 'jeans', 'sneaker')),
    'walker2': ('male', person('male', 'skin_tan', 'messy1', 'black_hair', 'eyes_brown', 'shortsleeve', 'sage', 'charcoal', 'sneaker')),
}

if __name__ == '__main__':
    for name, (body, parts) in CAST.items():
        build(name, body, parts)
