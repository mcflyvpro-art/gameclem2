"""Builds every map of the game and the shared props atlas. Run: python3 scripts/build_maps.py"""
import random
import sys
import mapkit
import props
import salon
import interiors
import ruelles
import places
import places7

PREVIEW = sys.argv[1] if len(sys.argv) > 1 else None

props.build()
maps = [salon.build(), ruelles.build()] + interiors.build_all(random.Random(3)) + places.build_all() + places7.build_all()
for m in maps:
    m.save()
    if PREVIEW:
        m.preview(f'{PREVIEW}/{m.key}.png', 0.5 if m.key == 'salon' else 1)
mapkit.USED.update({'bus86', 'bus86_l', 'car_blue_l', 'car_yellow_l', 'car_grey_l', 'car_red', 'car_green', 'car_olive'})
mapkit.pack_atlas()
props.bus_img().save(mapkit.os.path.join(mapkit.ROOT, 'public', 'sprites', 'bus86.png'))
