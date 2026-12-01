export const NS = 'http://www.w3.org/2000/svg';

/** Deterministic pseudo-random generator, so decors look the same every time. */
export const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mix two #rrggbb colours: t=0 gives a, t=1 gives b. */
export function mix(a: string, b: string, t: number) {
  const x = hexRgb(a), y = hexRgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export const ease = {
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
  back: (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};

/** Run fn(t) every frame for `ms`, t going 0 → 1. */
export function tween(ms: number, fn: (t: number) => void, e: (t: number) => number = ease.inOut) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      fn(e(t));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

/** Escape text before it goes into innerHTML. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Resolve on the next tap anywhere inside `el`. */
export function nextTap(el: HTMLElement) {
  return new Promise<void>((r) => el.addEventListener('pointerup', () => r(), { once: true }));
}

export const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
