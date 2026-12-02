/** A full-screen illustration that slowly breathes, for story moments. */
import { CLEM, SAM, person, Look, Mood } from '../art/people';
import { rasterize } from '../engine/raster';
import { Screen, stage } from '../engine/stage';
import { dpr, h } from '../engine/util';

export class Cinematic implements Screen {
  el = h('div', 'screen cine');
  constructor(private svg: string, private w = 600, private hgt = 1000) {}
  async enter() {
    const scale = Math.max(stage.w / this.w, stage.h / this.hgt);
    const c = await rasterize(this.svg, this.w, this.hgt, scale * Math.min(dpr(), 1.5));
    c.className = 'cine-img';
    c.style.width = this.w * scale + 'px';
    c.style.height = this.hgt * scale + 'px';
    this.el.append(c);
  }
  leave() {
    const c = this.el.querySelector('canvas');
    if (c) {
      c.width = 0;
      c.height = 0;
    }
  }
}

const fig = (o: Look, x: number, y: number, k: number, mood: Mood = 'happy', flip = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${person(o, mood)}</g>`;

/** Sam's room at night, phone glowing. */
export function bedroomSvg() {
  let stars = '';
  for (let i = 0; i < 26; i++) stars += `<circle cx="${70 + ((i * 41) % 230)}" cy="${130 + ((i * 29) % 190)}" r="${1 + (i % 3) * 0.5}" fill="#fff" opacity=".8"/>`;
  return `<defs><linearGradient id="bw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f5a"/><stop offset="1" stop-color="#3f3a6a"/></linearGradient>
<radialGradient id="pg"><stop offset="0" stop-color="#bfe3ff" stop-opacity=".75"/><stop offset="1" stop-color="#bfe3ff" stop-opacity="0"/></radialGradient></defs>
<rect width="600" height="1000" fill="url(#bw)"/>
<rect x="50" y="110" width="270" height="240" rx="12" fill="#1a1f42" stroke="#5a5a8a" stroke-width="8"/>${stars}
<circle cx="250" cy="180" r="30" fill="#fff6dc"/><path d="M185 110 v240 M50 230 h270" stroke="#5a5a8a" stroke-width="6"/>
<rect x="390" y="140" width="150" height="190" rx="8" fill="#353a6c"/><rect x="404" y="156" width="122" height="78" rx="4" fill="#4a4f86"/>
<rect x="0" y="760" width="600" height="240" fill="#2c2a52"/>
<path d="M40 790 h520 v120 h-520z" fill="#5a63a8"/><path d="M40 790 q260 -50 520 0 v40 q-260 -40 -520 0z" fill="#7d86c8"/>
<rect x="60" y="740" width="150" height="56" rx="20" fill="#e8e4f4"/>
<circle cx="372" cy="640" r="160" fill="url(#pg)"/>
${fig(SAM, 360, 830, 1.9, 'smug')}
<rect x="380" y="690" width="22" height="34" rx="5" fill="#2c2a38"/><rect x="383" y="693" width="16" height="26" rx="3" fill="#bfe3ff"/>`;
}

/** Split screen: Martinique morning on the left, Salon night on the right. */
export function splitSvg() {
  return `<defs><linearGradient id="mq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd8f0"/><stop offset=".6" stop-color="#d8f3f0"/><stop offset="1" stop-color="#fff2d6"/></linearGradient>
<linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2140"/><stop offset="1" stop-color="#3e3a72"/></linearGradient>
<clipPath id="left"><path d="M0 0 H360 L240 1000 H0Z"/></clipPath><clipPath id="right"><path d="M360 0 H600 V1000 H240Z"/></clipPath></defs>
<g clip-path="url(#left)">
<rect width="600" height="1000" fill="url(#mq)"/><circle cx="120" cy="170" r="46" fill="#fff4c4"/>
<rect y="620" width="600" height="140" fill="#3fbfc6"/><path d="M0 640 q50 -8 100 0 t100 0 t100 0 t100 0" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none"/>
<rect y="740" width="600" height="260" fill="#f6dfb0"/>
<path d="M70 760 C80 640 90 560 120 480" stroke="#9a7a55" stroke-width="12" fill="none"/>
<g fill="#5fae6a"><path d="M120 480 q-80 -10 -120 40 q70 -30 120 -40z"/><path d="M120 480 q70 -40 130 0 q-70 -20 -130 0z"/><path d="M120 480 q-30 -70 -90 -80 q60 20 90 80z"/><path d="M120 480 q40 -60 100 -60 q-60 10 -100 60z"/></g>
${fig(CLEM, 170, 900, 1.6, 'laugh')}
</g>
<g clip-path="url(#right)">
<rect width="600" height="1000" fill="url(#sn)"/><circle cx="500" cy="160" r="30" fill="#fff6dc"/>
${Array.from({ length: 20 }, (_, i) => `<circle cx="${300 + ((i * 37) % 300)}" cy="${80 + ((i * 53) % 400)}" r="1.4" fill="#fff" opacity=".8"/>`).join('')}
<rect x="240" y="800" width="400" height="200" fill="#2c2a52"/>
${fig(SAM, 470, 900, 1.6, 'surprised')}
<text x="430" y="420" font-family="Fredoka, sans-serif" font-size="34" fill="#fff" opacity=".85">2h47</text>
</g>
<path d="M360 0 L240 1000" stroke="#fff" stroke-width="6"/>`;
}
