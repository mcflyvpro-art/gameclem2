/**
 * Decors are written as SVG (vector, watercolour filters), then rasterised once
 * into canvases. Moving canvases is cheap on iPhone; re-filtering SVG every frame is not.
 */
import { NS } from './util';

export function svgDoc(w: number, h: number, pxW: number, pxH: number, inner: string) {
  return `<svg xmlns="${NS}" width="${Math.round(pxW)}" height="${Math.round(pxH)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${inner}</svg>`;
}

const MAX_SIDE = 4096;

export async function rasterize(inner: string, w: number, h: number, res: number): Promise<HTMLCanvasElement> {
  let r = res;
  if (w * r > MAX_SIDE) r = MAX_SIDE / w;
  if (h * r > MAX_SIDE) r = Math.min(r, MAX_SIDE / h);
  const pxW = Math.max(1, Math.round(w * r));
  const pxH = Math.max(1, Math.round(h * r));
  const img = new Image();
  img.decoding = 'async';
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgDoc(w, h, pxW, pxH, inner));
  try {
    await img.decode();
  } catch {
    await new Promise<void>((ok) => {
      img.onload = () => ok();
      img.onerror = () => ok();
    });
  }
  const c = document.createElement('canvas');
  c.width = pxW;
  c.height = pxH;
  const ctx = c.getContext('2d');
  if (ctx) {
    try {
      ctx.drawImage(img, 0, 0, pxW, pxH);
    } catch {
      /* a decor that fails to draw stays empty rather than crashing the game */
    }
  }
  return c;
}

/** Inline SVG element from markup, for things that animate (characters, UI art). */
export function svgEl(viewBox: string, inner: string, cls = '') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', viewBox);
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = inner;
  return s;
}
