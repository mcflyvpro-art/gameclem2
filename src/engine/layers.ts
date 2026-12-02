/**
 * A place is drawn as three layers: back (sky + far), mid, ground (ground + front).
 * Layers are baked to WebP at build time (npm run bake); the phone only decodes images.
 * When a baked image is missing (during development) the SVG is rasterised on the fly.
 */
import { MOODS } from '../art/kit';
import BAKED from '../baked.json';
import type { PlaceDef } from './place';
import { rasterize } from './raster';

export type LayerKey = 'back' | 'mid' | 'ground';

/** Parallax factor and pixels per world unit for each layer. */
export const LAYER_SPECS: { key: LayerKey; f: number; res: number }[] = [
  { key: 'back', f: 0.28, res: 0.7 },
  { key: 'mid', f: 0.6, res: 1 },
  { key: 'ground', f: 1, res: 1.6 },
];

export const bakedKey = (id: string, mood: string, layer: LayerKey) => `${id}-${mood}-${layer}`;
const bakedSet = new Set<string>(BAKED as string[]);

export function composeArt(def: PlaceDef, mood: string): Record<LayerKey, string | undefined> {
  const a = def.art(MOODS[mood] || MOODS.day, mood, def.w);
  return { back: a.sky + (a.far || ''), mid: a.mid, ground: a.ground + (a.front || '') };
}

export type LayerEl = HTMLCanvasElement | HTMLImageElement;

async function loadImg(url: string) {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
  } catch {
    await new Promise<void>((ok) => {
      img.onload = () => ok();
      img.onerror = () => ok();
    });
  }
  return img;
}

/** Build the three layer elements for a place and a mood. `maxRes` caps pixels per unit (screen scale × pixel ratio). */
export async function buildLayerEls(def: PlaceDef, mood: string, maxRes: number) {
  const out: { el: LayerEl; f: number; key: LayerKey }[] = [];
  let art: Record<LayerKey, string | undefined> | null = null;
  for (const spec of LAYER_SPECS) {
    const key = bakedKey(def.id, mood, spec.key);
    let el: LayerEl;
    if (bakedSet.has(key)) el = await loadImg(`baked/${key}.webp`);
    else {
      art ??= composeArt(def, mood);
      const doc = art[spec.key];
      if (!doc) continue;
      el = await rasterize(doc, def.w, 900, Math.min(spec.res, maxRes));
    }
    el.className = 'layer layer-' + spec.key;
    out.push({ el, f: spec.f, key: spec.key });
  }
  return out;
}

export function freeLayer(el: LayerEl) {
  if (el instanceof HTMLCanvasElement) {
    el.width = 0;
    el.height = 0;
  } else el.removeAttribute('src');
  el.remove();
}
