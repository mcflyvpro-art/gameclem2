/** Paints every place, in every mood, layer by layer, and hands back WebP images. */
import { SALON } from './content/salon/places';
import { bakedKey, composeArt, LAYER_SPECS } from './engine/layers';
import type { PlaceDef } from './engine/place';
import { rasterize } from './engine/raster';

const PLACES: PlaceDef[] = Object.values(SALON);
const out: { key: string; data: string }[] = [];
const w = window as unknown as { __bake?: typeof out; __bakeErr?: string };

(async () => {
  for (const def of PLACES)
    for (const mood of def.moods) {
      const art = composeArt(def, mood);
      for (const spec of LAYER_SPECS) {
        const doc = art[spec.key];
        if (!doc) continue;
        const c = await rasterize(doc, def.w, 900, spec.res);
        out.push({ key: bakedKey(def.id, mood, spec.key), data: c.toDataURL('image/webp', 0.82) });
      }
    }
  w.__bake = out;
})().catch((e) => (w.__bakeErr = String(e)));
