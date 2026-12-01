/**
 * Watercolour scenery kit. Every prop writes SVG into a Builder `b`.
 * Colours go through b.c() so the same street can be drawn at noon, golden hour, in the rain or at night.
 */
import { mix, rng } from '../engine/util';

export interface MoodP {
  sky: [string, string, string];
  sun: string;
  tint: string;
  tintA: number;
  glow: number;
  haze: string;
  shade: string;
  light: string;
}

export const MOODS: Record<string, MoodP> = {
  day: { sky: ['#b9def0', '#e3f0ee', '#fff4e0'], sun: '#fff3c9', tint: '#ffffff', tintA: 0, glow: 0, haze: '#f4eee4', shade: '#6d6a8c', light: '#fffaf0' },
  golden: { sky: ['#ffc99a', '#ffe0b8', '#fff2d8'], sun: '#ffd884', tint: '#ffb26a', tintA: 0.1, glow: 0.15, haze: '#ffe3c2', shade: '#8a5a6e', light: '#fff1cf' },
  sunset: { sky: ['#e88c9a', '#ffaf85', '#ffe0a0'], sun: '#ffd07a', tint: '#ff8f6a', tintA: 0.2, glow: 0.45, haze: '#ffc6a0', shade: '#7a4a6e', light: '#ffd9a8' },
  grey: { sky: ['#a9b2c7', '#c7cdda', '#e2e3ea'], sun: '#eef0f6', tint: '#8f9ab8', tintA: 0.16, glow: 0.1, haze: '#d5d9e3', shade: '#5c6380', light: '#f3f4f8' },
  rain: { sky: ['#727d97', '#929bb2', '#b6bccb'], sun: '#cfd4e0', tint: '#5a6789', tintA: 0.3, glow: 0.65, haze: '#a9b0c3', shade: '#3e4766', light: '#dde2ee' },
  dusk: { sky: ['#7c7cb8', '#c398c0', '#f6b8a6'], sun: '#ffc48a', tint: '#7365a8', tintA: 0.24, glow: 0.75, haze: '#c9a9c8', shade: '#463d6e', light: '#ffd3b3' },
  babylone: { sky: ['#8a7cc6', '#e6a6c2', '#ffd8ae'], sun: '#ffe3a6', tint: '#ffb877', tintA: 0.08, glow: 0.55, haze: '#d9b3c9', shade: '#5a4a7a', light: '#fff0d0' },
  night: { sky: ['#1b2140', '#2b3360', '#48508a'], sun: '#f4f1d8', tint: '#262d66', tintA: 0.55, glow: 1, haze: '#3c4378', shade: '#141834', light: '#9fa8d8' },
};

export const MAT = {
  walls: ['#f2d4a4', '#f5c7a9', '#f6e6c8', '#efc1b0', '#f7dc9e', '#ead7bd', '#f3cfb6'],
  shutters: ['#86b8ac', '#8fb2d4', '#a9c48b', '#7fa5b8', '#c7a2c9', '#9cc3c0'],
  roof: '#d9835f',
  stone: '#e8dcc4',
  stoneDk: '#cdbd9f',
  pave: '#eadfcd',
  road: '#a7a2a8',
  leaf: '#8fc99c',
  leaf2: '#6fae86',
  leaf3: '#5a9a7a',
  trunk: '#c8b997',
  glass: '#b8d2e0',
  iron: '#4b4552',
  ink: '#3a2a33',
  geranium: '#f0646f',
  wood: '#a7774f',
};

export class B {
  s = '';
  glow = '';
  r: () => number;
  constructor(public m: MoodP, seed = 7) {
    this.r = rng(seed);
  }
  /** Colour seen under this mood's light. */
  c(hex: string) {
    return this.m.tintA ? mix(hex, this.m.tint, this.m.tintA) : hex;
  }
  /** Darker pigment edge for a fill. */
  dk(hex: string, t = 0.28) {
    return mix(this.c(hex), MAT.ink, t);
  }
  lt(hex: string, t = 0.35) {
    return mix(this.c(hex), '#ffffff', t);
  }
  add(s: string) {
    this.s += s;
    return this;
  }
  /** A painted shape: fill + soft darker edge. */
  paint(d: string, fill: string, extra = '') {
    this.s += `<path d="${d}" fill="${this.c(fill)}" stroke="${this.dk(fill)}" stroke-width="1.8" stroke-opacity=".45" stroke-linejoin="round" ${extra}/>`;
  }
  rect(x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') {
    this.s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${this.c(fill)}" stroke="${this.dk(fill)}" stroke-width="1.6" stroke-opacity=".4" ${extra}/>`;
  }
  blot(x: number, y: number, rx: number, ry: number, fill: string, op = 0.2) {
    this.s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${this.c(fill)}" opacity="${op}"/>`;
  }
  /** Warm light that only shows at dusk/night/rain (windows, lamps). */
  light(x: number, y: number, r: number, color = '#ffcf7a') {
    if (this.m.glow <= 0.05) return;
    this.glow += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#glow)" opacity="${(this.m.glow * 0.9).toFixed(2)}"/>`;
    this.glow += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.18).toFixed(1)}" fill="${color}" opacity="${this.m.glow.toFixed(2)}"/>`;
  }
}

/** Shared filters and gradients for one layer document. */
export function defs(m: MoodP, w: number, h: number, wobble = 3) {
  return `<defs>
<filter id="wc" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse">
<feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="3" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="${wobble}" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="1" seed="8" result="g"/>
<feColorMatrix in="g" type="matrix" values="0.16 0 0 0 0.86 0.16 0 0 0 0.86 0.16 0 0 0 0.86 0 0 0 0 1" result="gm"/>
<feComposite in="d" in2="gm" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/>
</filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="soft4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
<radialGradient id="glow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb867" stop-opacity=".35"/><stop offset="1" stop-color="#ffb867" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="${m.sun}" stop-opacity=".9"/><stop offset=".35" stop-color="${m.sun}" stop-opacity=".35"/><stop offset="1" stop-color="${m.sun}" stop-opacity="0"/></radialGradient>
<linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.sky[0]}"/><stop offset=".55" stop-color="${m.sky[1]}"/><stop offset="1" stop-color="${m.sky[2]}"/></linearGradient>
<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.light}" stop-opacity=".45"/><stop offset="1" stop-color="${m.light}" stop-opacity="0"/></linearGradient>
</defs>`;
}

/** Wrap a layer: watercolour wobble on painted things, glows on top. */
export function layerDoc(b: B, w: number, h: number, wobble = 3) {
  return defs(b.m, w, h, wobble) + `<g filter="url(#wc)">${b.s}</g>` + b.glow;
}

// ---------------------------------------------------------------- sky

export function sky(b: B, w: number, h: number, o: { sunX?: number; sunY?: number; sunR?: number; clouds?: number; stars?: boolean } = {}) {
  const m = b.m;
  b.glow += `<rect width="${w}" height="${h}" fill="url(#skyg)"/>`;
  if (o.stars) {
    for (let i = 0; i < 90; i++)
      b.glow += `<circle cx="${(b.r() * w).toFixed(0)}" cy="${(b.r() * h * 0.6).toFixed(0)}" r="${(0.6 + b.r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + b.r() * 0.6).toFixed(2)}"/>`;
  }
  if (o.sunX !== undefined) {
    const r = o.sunR ?? 40;
    b.glow += `<circle cx="${o.sunX}" cy="${o.sunY}" r="${r * 5}" fill="url(#halo)"/><circle cx="${o.sunX}" cy="${o.sunY}" r="${r}" fill="${m.sun}"/>`;
  }
  let cl = '';
  for (let i = 0; i < (o.clouds ?? 6); i++) {
    const x = b.r() * w, y = 40 + b.r() * h * 0.3, s = 0.6 + b.r();
    cl += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})"><ellipse rx="110" ry="22" fill="${m.light}" opacity=".7"/><ellipse cx="-30" cy="-14" rx="50" ry="24" fill="${m.light}" opacity=".6"/><ellipse cx="35" cy="-10" rx="60" ry="22" fill="${m.light}" opacity=".55"/></g>`;
  }
  b.glow += `<g filter="url(#soft4)">${cl}</g>`;
}

// ---------------------------------------------------------------- buildings

export interface FacadeOpts {
  wall?: string;
  shutter?: string;
  floors?: number;
  shop?: { text: string; color: string; ink?: string; awning?: string; glass?: boolean };
  door?: boolean;
  balcony?: boolean;
  pots?: boolean;
}

export function facade(b: B, x: number, base: number, w: number, hgt: number, o: FacadeOpts = {}) {
  const wall = o.wall ?? MAT.walls[Math.floor(b.r() * MAT.walls.length)];
  const sh = o.shutter ?? MAT.shutters[Math.floor(b.r() * MAT.shutters.length)];
  const top = base - hgt;
  b.rect(x, top, w, hgt, wall);
  for (let i = 0; i < 5; i++)
    b.blot(x + b.r() * w, top + b.r() * hgt, 20 + b.r() * 40, 14 + b.r() * 30, i % 2 ? '#ffffff' : MAT.stoneDk, 0.16);
  // roof edge + génoise (rows of tile ends, very Provençal)
  b.rect(x - 10, top - 16, w + 20, 14, MAT.roof, 2);
  let gen = '';
  for (let gx = x - 6; gx < x + w + 6; gx += 11) gen += `<path d="M${gx} ${top - 2} q5.5 7 11 0" fill="${b.c('#c87452')}"/>`;
  for (let gx = x; gx < x + w; gx += 11) gen += `<path d="M${gx} ${top + 4} q5.5 6 11 0" fill="${b.c('#e9b08f')}"/>`;
  b.add(gen);
  const floors = o.floors ?? 3;
  const shopH = o.shop || o.door ? 120 : 0;
  const fh = (hgt - shopH - 30) / floors;
  const cols = Math.max(1, Math.floor(w / 78));
  const gap = w / cols;
  for (let f = 0; f < floors; f++) {
    const wy = top + 26 + f * fh;
    for (let k = 0; k < cols; k++) {
      const wx = x + gap * k + gap / 2;
      const ww = Math.min(30, gap * 0.4), wh = Math.min(54, fh * 0.7);
      const closed = b.r() < 0.25;
      b.rect(wx - ww / 2, wy, ww, wh, closed ? sh : MAT.glass, 2);
      if (!closed) {
        b.add(`<path d="M${wx} ${wy} v${wh} M${wx - ww / 2} ${wy + wh * 0.45} h${ww}" stroke="${b.lt(wall, 0.4)}" stroke-width="2"/>`);
        b.add(`<path d="M${wx - ww / 2 + 3} ${wy + 4} l${ww * 0.35} ${wh * 0.3}" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`);
        b.rect(wx - ww / 2 - ww * 0.55, wy, ww * 0.5, wh, sh, 1);
        b.rect(wx + ww / 2 + ww * 0.05, wy, ww * 0.5, wh, sh, 1);
        if (b.m.glow > 0.3 && b.r() < 0.55) b.light(wx, wy + wh / 2, 46);
      } else {
        let sl = '';
        for (let sy = wy + 6; sy < wy + wh; sy += 6) sl += `M${wx - ww / 2 + 2} ${sy} h${ww - 4}`;
        b.add(`<path d="${sl}" stroke="${b.dk(sh, 0.2)}" stroke-width="1.2"/>`);
      }
      b.rect(wx - ww / 2 - 4, wy + wh, ww + 8, 5, MAT.stone, 1);
      if ((o.pots ?? true) && b.r() < 0.45) {
        b.add(`<rect x="${wx - 10}" y="${wy + wh - 8}" width="20" height="9" rx="2" fill="${b.c('#c77a55')}"/>`);
        for (let p = 0; p < 4; p++)
          b.add(`<circle cx="${(wx - 8 + p * 5.5).toFixed(1)}" cy="${(wy + wh - 11 - b.r() * 3).toFixed(1)}" r="3.4" fill="${b.c(p % 2 ? MAT.geranium : '#ff8f8f')}"/>`);
        b.add(`<path d="M${wx - 9} ${wy + wh - 9} q9 -6 18 0" stroke="${b.c(MAT.leaf2)}" stroke-width="3" fill="none"/>`);
      }
      if (o.balcony && f === 0) {
        let rail = `M${wx - ww / 2 - 12} ${wy + wh + 5} v-18 h${ww + 24} v18`;
        for (let rx = wx - ww / 2 - 8; rx < wx + ww / 2 + 12; rx += 5) rail += `M${rx} ${wy + wh - 13} v18`;
        b.add(`<path d="${rail}" fill="none" stroke="${b.c(MAT.iron)}" stroke-width="1.5"/>`);
      }
    }
  }
  if (o.shop) {
    const s = o.shop;
    const sy = base - shopH;
    b.rect(x + 10, sy + 34, w - 20, shopH - 34, s.glass === false ? wall : MAT.glass, 3);
    b.add(`<path d="M${x + 18} ${sy + 44} l40 60 M${x + 60} ${sy + 44} l30 45" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>`);
    b.rect(x + w / 2 - 22, sy + 50, 44, shopH - 50, '#d8e6ee', 2);
    b.add(`<path d="M${x + w / 2} ${sy + 50} v${shopH - 50}" stroke="${b.dk('#d8e6ee')}" stroke-width="1.5"/>`);
    b.rect(x + 6, sy, w - 12, 30, s.color, 4);
    b.add(`<text x="${x + w / 2}" y="${sy + 21}" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="600" font-size="19" fill="${s.ink ?? '#fff'}">${s.text}</text>`);
    if (s.awning) {
      let aw = '';
      const ax = x + 12, aw2 = w - 24;
      const n = Math.floor(aw2 / 22);
      for (let i = 0; i < n; i++) {
        const sx = ax + (aw2 / n) * i;
        aw += `<path d="M${sx} ${sy + 32} h${aw2 / n} v22 q${-aw2 / n / 2} 10 ${-aw2 / n} 0z" fill="${b.c(i % 2 ? '#fffaf2' : s.awning)}"/>`;
      }
      b.add(aw);
    }
    if (b.m.glow > 0.3) b.light(x + w / 2, sy + 80, 90);
  } else if (o.door) {
    const dx = x + w / 2;
    b.paint(`M${dx - 26} ${base} v-70 a26 26 0 0 1 52 0 v70z`, MAT.stone);
    b.paint(`M${dx - 19} ${base} v-66 a19 19 0 0 1 38 0 v66z`, MAT.wood);
    b.add(`<path d="M${dx} ${base - 84} v84" stroke="${b.dk(MAT.wood)}" stroke-width="1.5"/><circle cx="${dx + 8}" cy="${base - 36}" r="2" fill="${b.c('#e2c26f')}"/>`);
  }
  b.rect(x - 2, base - 8, w + 4, 8, MAT.stoneDk);
}

/** Plane tree, the tree of every Provençal street. */
export function platane(b: B, x: number, base: number, s = 1) {
  const t = MAT.trunk;
  b.add(`<ellipse cx="${x}" cy="${base + 4}" rx="${70 * s}" ry="${10 * s}" fill="${b.m.shade}" opacity=".18"/>`);
  b.paint(`M${x - 13 * s} ${base} C${x - 10 * s} ${base - 120 * s} ${x - 16 * s} ${base - 200 * s} ${x - 40 * s} ${base - 260 * s} L${x - 28 * s} ${base - 266 * s} C${x - 8 * s} ${base - 220 * s} ${x} ${base - 200 * s} ${x + 4 * s} ${base - 240 * s} C${x + 10 * s} ${base - 270 * s} ${x + 30 * s} ${base - 280 * s} ${x + 46 * s} ${base - 290 * s} L${x + 50 * s} ${base - 280 * s} C${x + 26 * s} ${base - 250 * s} ${x + 14 * s} ${base - 170 * s} ${x + 14 * s} ${base}Z`, t);
  for (let i = 0; i < 9; i++)
    b.blot(x - 8 * s + b.r() * 18 * s, base - b.r() * 200 * s, 5 + b.r() * 6, 4 + b.r() * 8, i % 2 ? '#efe7cf' : '#9d8d6c', 0.6);
  const cy = base - 300 * s;
  const blobs: [number, number, number, string][] = [
    [-70, 30, 70, MAT.leaf2], [60, 34, 74, MAT.leaf3], [-10, -10, 92, MAT.leaf], [-90, -20, 56, MAT.leaf], [90, -14, 60, MAT.leaf2], [10, 50, 70, MAT.leaf3], [-40, -60, 60, MAT.leaf], [40, -54, 64, MAT.leaf],
  ];
  for (const [dx, dy, r, c] of blobs)
    b.add(`<circle cx="${(x + dx * s).toFixed(1)}" cy="${(cy + dy * s).toFixed(1)}" r="${(r * s).toFixed(1)}" fill="${b.c(c)}" opacity=".93"/>`);
  for (let i = 0; i < 14; i++)
    b.add(`<circle cx="${(x - 80 * s + b.r() * 120 * s).toFixed(1)}" cy="${(cy - 70 * s + b.r() * 70 * s).toFixed(1)}" r="${(10 + b.r() * 16) * s}" fill="${b.lt(MAT.leaf, 0.3)}" opacity=".45"/>`);
}

export function roundTree(b: B, x: number, base: number, s = 1, col = MAT.leaf) {
  b.add(`<ellipse cx="${x}" cy="${base + 3}" rx="${44 * s}" ry="${7 * s}" fill="${b.m.shade}" opacity=".18"/>`);
  b.rect(x - 7 * s, base - 90 * s, 14 * s, 90 * s, MAT.trunk, 5);
  for (const [dx, dy, r] of [[-30, -110, 42], [30, -112, 44], [0, -150, 52], [-10, -100, 40], [20, -90, 34]] as const)
    b.add(`<circle cx="${x + dx * s}" cy="${base + dy * s}" r="${r * s}" fill="${b.c(r > 45 ? col : mix(col, MAT.leaf3, 0.4))}" opacity=".94"/>`);
  b.add(`<circle cx="${x - 14 * s}" cy="${base - 168 * s}" r="${18 * s}" fill="${b.lt(col)}" opacity=".5"/>`);
}

export function cypress(b: B, x: number, base: number, hgt: number, col = MAT.leaf3) {
  b.paint(`M${x} ${base - hgt} C${x + 16} ${base - hgt * 0.7} ${x + 18} ${base - hgt * 0.2} ${x + 10} ${base} L${x - 10} ${base} C${x - 18} ${base - hgt * 0.2} ${x - 16} ${base - hgt * 0.7} ${x} ${base - hgt}Z`, col);
}

export function bush(b: B, x: number, base: number, w: number, hgt: number, col = MAT.leaf2) {
  const n = Math.max(3, Math.floor(w / 26));
  for (let i = 0; i < n; i++) {
    const cx = x + (w / n) * (i + 0.5), r = hgt * (0.45 + b.r() * 0.3);
    b.add(`<circle cx="${cx.toFixed(1)}" cy="${(base - r * 0.8).toFixed(1)}" r="${r.toFixed(1)}" fill="${b.c(i % 2 ? col : mix(col, MAT.leaf3, 0.35))}"/>`);
  }
  for (let i = 0; i < n; i++)
    b.add(`<circle cx="${(x + b.r() * w).toFixed(1)}" cy="${(base - hgt * (0.7 + b.r() * 0.4)).toFixed(1)}" r="${(6 + b.r() * 8).toFixed(1)}" fill="${b.lt(col, 0.3)}" opacity=".5"/>`);
}

export function lamp(b: B, x: number, base: number, s = 1) {
  b.add(`<path d="M${x} ${base} V${base - 190 * s} q0 -14 14 -14 h14" stroke="${b.c(MAT.iron)}" stroke-width="${5 * s}" fill="none"/><rect x="${x - 6 * s}" y="${base - 12 * s}" width="${12 * s}" height="${12 * s}" fill="${b.c(MAT.iron)}"/>`);
  b.add(`<path d="M${x + 20 * s} ${base - 204 * s} l-8 6 v18 h22 v-18z" fill="${b.c('#fff4d6')}" stroke="${b.c(MAT.iron)}" stroke-width="2.5"/>`);
  b.light(x + 23 * s, base - 192 * s, 120 * s);
}

export function bench(b: B, x: number, base: number) {
  b.add(`<ellipse cx="${x}" cy="${base + 3}" rx="62" ry="6" fill="${b.m.shade}" opacity=".18"/>`);
  b.add(`<path d="M${x - 50} ${base} v-30 M${x + 50} ${base} v-30 M${x - 46} ${base - 32} v-30 M${x + 46} ${base - 32} v-30" stroke="${b.c(MAT.iron)}" stroke-width="4"/>`);
  for (const yy of [-32, -48, -60]) b.rect(x - 58, base + yy, 116, 7, MAT.wood, 2);
}

export function bistro(b: B, x: number, base: number, col = '#86b8ac') {
  b.add(`<ellipse cx="${x}" cy="${base + 3}" rx="44" ry="5" fill="${b.m.shade}" opacity=".16"/>`);
  b.add(`<path d="M${x} ${base} v-44 M${x - 12} ${base} h24" stroke="${b.c(MAT.iron)}" stroke-width="3"/>`);
  b.add(`<ellipse cx="${x}" cy="${base - 46}" rx="24" ry="6" fill="${b.c('#f4f1ea')}" stroke="${b.dk('#f4f1ea')}" stroke-width="1.5"/>`);
  for (const d of [-1, 1]) {
    const cx = x + d * 40;
    b.add(`<path d="M${cx - 9} ${base} l3 -30 h12 l3 30 M${cx - 8} ${base - 30} v-28" stroke="${b.c(col)}" stroke-width="3" fill="none"/>`);
  }
}

/** The mossy fountain of Salon: a dome of moss weeping water. */
export function fontaineMoussue(b: B, x: number, base: number) {
  b.add(`<ellipse cx="${x}" cy="${base + 6}" rx="160" ry="18" fill="${b.m.shade}" opacity=".2"/>`);
  b.paint(`M${x - 150} ${base} v-30 q150 -30 300 0 v30 q-150 22 -300 0z`, MAT.stone);
  b.add(`<ellipse cx="${x}" cy="${base - 30}" rx="150" ry="16" fill="${b.c('#9fc6d8')}"/>`);
  const moss = ['#5f9a64', '#76ad6c', '#8cbf72', '#4f8a5a', '#a0c97c'];
  for (let i = 0; i < 46; i++) {
    const a = b.r() * Math.PI;
    const rr = b.r();
    const cx = x + Math.cos(a) * 100 * rr * (b.r() < 0.5 ? -1 : 1);
    const cy = base - 40 - Math.sin(a) * 150 * (0.4 + rr * 0.6);
    b.add(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(18 + b.r() * 22).toFixed(1)}" fill="${b.c(moss[i % moss.length])}"/>`);
  }
  for (let i = 0; i < 9; i++) {
    const cx = x - 90 + b.r() * 180;
    b.add(`<path d="M${cx.toFixed(1)} ${base - 60 - b.r() * 60} q${(b.r() - 0.5) * 10} 30 0 ${30 + b.r() * 20}" stroke="${b.c('#d7eef6')}" stroke-width="2" fill="none" opacity=".8"/>`);
  }
  for (let i = 0; i < 12; i++)
    b.add(`<circle cx="${(x - 100 + b.r() * 200).toFixed(1)}" cy="${(base - 150 - b.r() * 60).toFixed(1)}" r="${(4 + b.r() * 7).toFixed(1)}" fill="${b.lt('#a0c97c', 0.35)}" opacity=".7"/>`);
}

/** Tour de l'Horloge with its wrought-iron bell cage. */
export function horloge(b: B, x: number, base: number, s = 1) {
  const w = 74 * s, hgt = 260 * s;
  b.rect(x - w / 2, base - hgt, w, hgt, MAT.stone, 2);
  for (let i = 0; i < 10; i++) b.add(`<path d="M${x - w / 2} ${base - i * 26 * s} h${w}" stroke="${b.dk(MAT.stone, 0.15)}" stroke-width="1"/>`);
  b.paint(`M${x - 20 * s} ${base} v-50 a20 20 0 0 1 ${40 * s} 0 v50z`, '#8b8195');
  b.add(`<circle cx="${x}" cy="${base - hgt + 60 * s}" r="${20 * s}" fill="${b.c('#fffaf0')}" stroke="${b.dk(MAT.stone)}" stroke-width="2"/><path d="M${x} ${base - hgt + 60 * s} v-13 M${x} ${base - hgt + 60 * s} l9 5" stroke="${b.c(MAT.ink)}" stroke-width="2.2" stroke-linecap="round"/>`);
  b.rect(x - w / 2 - 6, base - hgt - 10, w + 12, 12, MAT.stoneDk, 2);
  const cy = base - hgt - 10;
  let cage = `M${x - 30 * s} ${cy} C${x - 30 * s} ${cy - 70 * s} ${x + 30 * s} ${cy - 70 * s} ${x + 30 * s} ${cy} M${x - 15 * s} ${cy} C${x - 14 * s} ${cy - 55 * s} ${x + 14 * s} ${cy - 55 * s} ${x + 15 * s} ${cy} M${x} ${cy} V${cy - 74 * s}`;
  cage += `M${x - 26 * s} ${cy - 26 * s} h${52 * s}`;
  b.add(`<path d="${cage}" stroke="${b.c(MAT.iron)}" stroke-width="2.4" fill="none"/>`);
  b.add(`<path d="M${x - 10 * s} ${cy - 18 * s} q10 -26 20 0z" fill="${b.c('#caa45a')}"/><circle cx="${x}" cy="${cy - 78 * s}" r="${3 * s}" fill="${b.c(MAT.iron)}"/>`);
}

/** Château de l'Empéri on its rock. */
export function emperi(b: B, x: number, base: number, s = 1) {
  b.paint(`M${x - 260 * s} ${base} C${x - 220 * s} ${base - 60 * s} ${x - 120 * s} ${base - 90 * s} ${x - 40 * s} ${base - 96 * s} C${x + 80 * s} ${base - 100 * s} ${x + 200 * s} ${base - 70 * s} ${x + 270 * s} ${base}Z`, '#c9b99a');
  const wall = '#e6d5b4';
  b.rect(x - 180 * s, base - 200 * s, 340 * s, 110 * s, wall);
  b.rect(x - 60 * s, base - 300 * s, 110 * s, 210 * s, wall);
  b.rect(x + 120 * s, base - 240 * s, 60 * s, 150 * s, wall);
  b.rect(x - 220 * s, base - 230 * s, 56 * s, 140 * s, wall);
  const cren = (cx: number, cy: number, w: number) => {
    let d = '';
    for (let i = 0; i < w; i += 14 * s) d += `M${cx + i} ${cy} v-10 h${8 * s} v10`;
    b.add(`<path d="${d}" fill="${b.c(wall)}" stroke="${b.dk(wall)}" stroke-width="1.4"/>`);
  };
  cren(x - 180 * s, base - 200 * s, 340 * s);
  cren(x - 60 * s, base - 300 * s, 110 * s);
  cren(x + 120 * s, base - 240 * s, 60 * s);
  cren(x - 220 * s, base - 230 * s, 56 * s);
  for (const [wx, wy] of [[-20, -270], [10, -270], [-20, -230], [150, -210], [-192, -200], [-120, -160], [-60, -150], [60, -160], [110, -150]])
    b.rect(x + wx * s, base + wy * s, 7 * s, 16 * s, '#8c7f86', 3);
  for (let i = 0; i < 8; i++) b.blot(x - 160 * s + b.r() * 320 * s, base - 120 * s - b.r() * 160 * s, 20 * s, 12 * s, '#fff', 0.18);
}

export function hills(b: B, w: number, y: number, amp: number, col: string, seed = 1) {
  const r = rng(seed);
  let d = `M0 ${y}`;
  for (let x = 0; x <= w; x += 120) d += ` Q${x + 60} ${y - amp * (0.4 + r())} ${x + 120} ${y - amp * r() * 0.5}`;
  d += ` V900 H0Z`;
  b.paint(d, col);
}

export function roofline(b: B, w: number, base: number, col: string, seed = 4) {
  const r = rng(seed);
  let x = -20;
  while (x < w) {
    const bw = 70 + r() * 110, bh = 50 + r() * 90;
    b.add(`<rect x="${x.toFixed(0)}" y="${(base - bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${(bh + 40).toFixed(0)}" fill="${b.c(mix(col, '#ffffff', r() * 0.25))}"/>`);
    b.add(`<path d="M${(x - 6).toFixed(0)} ${(base - bh).toFixed(0)} l${(bw / 2 + 6).toFixed(0)} -18 l${(bw / 2 + 6).toFixed(0)} 18z" fill="${b.c(mix(MAT.roof, col, 0.45))}"/>`);
    x += bw + r() * 10;
  }
}

export function bushyGround(b: B, w: number, y: number, col: string) {
  b.paint(`M-10 ${y} C${w * 0.25} ${y - 10} ${w * 0.6} ${y + 8} ${w + 10} ${y - 4} V910 H-10Z`, col);
}

export function flowers(b: B, x0: number, x1: number, y0: number, y1: number, n: number, cols = ['#ff8fa3', '#fff3f6', '#ffd27a', '#c9a7ec']) {
  for (let i = 0; i < n; i++) {
    const x = x0 + b.r() * (x1 - x0), y = y0 + b.r() * (y1 - y0);
    b.add(`<path d="M${x.toFixed(1)} ${y.toFixed(1)} v10" stroke="${b.c(MAT.leaf2)}" stroke-width="1.5"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2.6 + b.r() * 2).toFixed(1)}" fill="${b.c(cols[i % cols.length])}"/>`);
  }
}
