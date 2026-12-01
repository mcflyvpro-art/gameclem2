/**
 * Kawaii people drawn in SVG. Feet at (0,0), about 150 units tall.
 * Parts carry classes so the actor code can animate them (legs, arms, head, eyes).
 */
import { mix } from '../engine/util';

export type Mood = 'happy' | 'laugh' | 'love' | 'surprised' | 'smug' | 'shy' | 'sad';
export type HairStyle = 'long' | 'taper' | 'short' | 'bun' | 'curly' | 'daron' | 'bob' | 'ponytail';
export type TopStyle = 'sweater' | 'collar' | 'tee' | 'hoodie' | 'polo' | 'tank' | 'jacket';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  eye: string;
  top: string;
  topStyle: TopStyle;
  bottom: string;
  bottomStyle?: 'pants' | 'shorts' | 'skirt';
  shoe: string;
  shoeStripe?: boolean;
  cap?: string;
  glasses?: boolean;
  mustache?: boolean;
  bag?: string;
  lashes?: boolean;
  phone?: boolean;
  scale?: number;
}

const INK = '#3a2a33';
const sh = (c: string, t = 0.18) => mix(c, INK, t);

export const CLEM: Look = {
  skin: '#ffe2d0',
  hair: '#f3d48e',
  hairStyle: 'long',
  eye: '#6b4128',
  top: '#f7c3cf',
  topStyle: 'sweater',
  bottom: '#86a6d4',
  shoe: '#c9d8c4',
  shoeStripe: true,
  lashes: true,
};

export const SAM: Look = {
  skin: '#ffdcc6',
  hair: '#ecc978',
  hairStyle: 'taper',
  eye: '#45a3a6',
  top: '#5d7499',
  topStyle: 'collar',
  bottom: '#ece2cc',
  shoe: '#7c4f35',
};

function leg(o: Look, side: -1 | 1) {
  const x = side * 7.5;
  const b = o.bottom;
  let s = '';
  if (o.bottomStyle === 'shorts') {
    s += `<rect x="${x - 4}" y="-30" width="8" height="24" rx="4" fill="${o.skin}" stroke="${sh(o.skin)}" stroke-width="1.2"/>`;
    s += `<rect x="${x - 6}" y="-48" width="12" height="20" rx="5" fill="${b}" stroke="${sh(b)}" stroke-width="1.3"/>`;
  } else if (o.bottomStyle === 'skirt') {
    s += `<rect x="${x - 4}" y="-40" width="8" height="34" rx="4" fill="${o.skin}" stroke="${sh(o.skin)}" stroke-width="1.2"/>`;
  } else {
    s += `<rect x="${x - 5.6}" y="-48" width="11.2" height="42" rx="5" fill="${b}" stroke="${sh(b)}" stroke-width="1.3"/>`;
    s += `<path d="M${x + side * 1.5} -40 v26" stroke="${sh(b, 0.1)}" stroke-width="1"/>`;
  }
  s += `<rect x="${x - 7.5}" y="-10" width="15" height="10" rx="4.5" fill="${o.shoe}" stroke="${sh(o.shoe, 0.28)}" stroke-width="1.3"/>`;
  s += `<rect x="${x - 7.5}" y="-2.5" width="15" height="2.5" rx="1.2" fill="#fbf7f2"/>`;
  if (o.shoeStripe) s += `<path d="M${x - 4} -8 l3 5 M${x} -8 l3 5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
  return `<g class="leg${side < 0 ? 'L' : 'R'}">${s}</g>`;
}

function torso(o: Look) {
  const t = o.top;
  const st = `stroke="${sh(t)}" stroke-width="1.3" stroke-linejoin="round"`;
  let s = `<rect x="-5" y="-96" width="10" height="10" rx="3" fill="${sh(o.skin, 0.08)}"/>`;
  if (o.bottomStyle === 'skirt')
    s += `<path d="M-19 -50 L-24 -30 Q0 -24 24 -30 L19 -50Z" fill="${o.bottom}" stroke="${sh(o.bottom)}" stroke-width="1.3"/>`;
  if (o.topStyle === 'tank') {
    s += `<path d="M-14 -86 Q0 -80 14 -86 L18 -48 Q0 -43 -18 -48Z" fill="${t}" ${st}/>`;
    s += `<path d="M-12 -86 v-4 M12 -86 v-4" stroke="${t}" stroke-width="3"/>`;
    return s;
  }
  s += `<path d="M-16 -88 Q0 -93 16 -88 Q20 -70 20 -48 Q0 -43 -20 -48 Q-20 -70 -16 -88Z" fill="${t}" ${st}/>`;
  if (o.topStyle === 'sweater' || o.topStyle === 'collar' || o.topStyle === 'hoodie')
    s += `<path d="M-20 -52 Q0 -47 20 -52 L20 -48 Q0 -43 -20 -48Z" fill="${sh(t, 0.12)}"/>`;
  if (o.topStyle === 'collar') {
    s += `<path d="M-19 -48 Q0 -43 19 -48 L19 -44 Q0 -39 -19 -44Z" fill="#fbfaf7" stroke="#e4e1dc" stroke-width="1"/>`;
    s += `<path d="M-8.5 -92 L-1 -91 L-3.5 -82Z M8.5 -92 L1 -91 L3.5 -82Z" fill="#fbfaf7" stroke="#e1ddd7" stroke-width="1" stroke-linejoin="round"/>`;
  }
  if (o.topStyle === 'polo') s += `<path d="M-7 -91 L0 -85 L7 -91 L4 -93 L0 -89 L-4 -93Z" fill="${sh(t, 0.1)}"/>`;
  if (o.topStyle === 'hoodie')
    s += `<path d="M-13 -92 Q0 -80 13 -92" fill="none" stroke="${sh(t, 0.2)}" stroke-width="4" stroke-linecap="round"/><path d="M-3 -85 v10 M3 -85 v10" stroke="#fff" stroke-width="1.2"/>`;
  if (o.topStyle === 'jacket') s += `<path d="M0 -90 V-46" stroke="${sh(t, 0.25)}" stroke-width="1.4"/>`;
  if (o.bag) s += `<path d="M-14 -88 L16 -52" stroke="${sh(o.bag, 0.2)}" stroke-width="2.4"/><rect x="10" y="-58" width="14" height="12" rx="3" fill="${o.bag}" stroke="${sh(o.bag)}" stroke-width="1.2"/>`;
  return s;
}

function arm(o: Look, side: -1 | 1) {
  const x = side * 17;
  const shortSleeve = o.topStyle === 'tee' || o.topStyle === 'polo' || o.topStyle === 'tank';
  let s = '';
  if (o.topStyle === 'tank') {
    s += `<rect x="${x - 3.6}" y="-86" width="7.2" height="32" rx="3.6" fill="${o.skin}" stroke="${sh(o.skin)}" stroke-width="1.2"/>`;
  } else if (shortSleeve) {
    s += `<rect x="${x - 3.6}" y="-78" width="7.2" height="24" rx="3.6" fill="${o.skin}" stroke="${sh(o.skin)}" stroke-width="1.2"/>`;
    s += `<rect x="${x - 5}" y="-88" width="10" height="14" rx="4.5" fill="${o.top}" stroke="${sh(o.top)}" stroke-width="1.3"/>`;
  } else {
    s += `<rect x="${x - 4.6}" y="-88" width="9.2" height="34" rx="4.6" fill="${o.top}" stroke="${sh(o.top)}" stroke-width="1.3"/>`;
    if (o.topStyle === 'collar') s += `<rect x="${x - 4.4}" y="-57" width="8.8" height="3" rx="1.5" fill="#fbfaf7"/>`;
  }
  s += `<circle cx="${x}" cy="-52" r="5" fill="${o.skin}" stroke="${sh(o.skin)}" stroke-width="1.2"/>`;
  if (o.phone && side === 1)
    s += `<rect x="${x - 3}" y="-63" width="10" height="16" rx="2.4" fill="#2c2a38"/><rect x="${x - 1.6}" y="-61.4" width="7.2" height="12" rx="1.2" fill="#a8d8ff"/>`;
  return `<g class="arm${side < 0 ? 'L' : 'R'}">${s}</g>`;
}

function hairBack(o: Look) {
  const c = o.hair;
  const st = `stroke="${sh(c, 0.22)}" stroke-width="1.3"`;
  switch (o.hairStyle) {
    case 'long':
      return `<path d="M-30 -118 C-35 -90 -33 -66 -22 -57 Q0 -53 22 -57 C33 -66 35 -90 30 -118Z" fill="${sh(c, 0.06)}" ${st}/>`;
    case 'bob':
      return `<path d="M-31 -118 C-34 -100 -33 -90 -26 -84 Q0 -80 26 -84 C33 -90 34 -100 31 -118Z" fill="${sh(c, 0.06)}" ${st}/>`;
    case 'ponytail':
      return `<path d="M22 -130 C40 -126 42 -100 34 -84 C32 -100 30 -112 20 -118Z" fill="${sh(c, 0.06)}" ${st}/>`;
    default:
      return '';
  }
}

function hairFront(o: Look) {
  const c = o.hair;
  const st = `stroke="${sh(c, 0.22)}" stroke-width="1.3" stroke-linejoin="round"`;
  const hl = mix(c, '#ffffff', 0.45);
  let s = '';
  switch (o.hairStyle) {
    case 'long':
    case 'bob':
    case 'ponytail':
    case 'bun':
      s += `<path d="M-31 -110 C-33 -140 -16 -147 0 -147 C16 -147 33 -140 31 -110 C27 -121 20 -127 12 -128 C7 -121 -3 -119 -11 -126 C-19 -123 -27 -118 -31 -110Z" fill="${c}" ${st}/>`;
      if (o.hairStyle !== 'bun' && o.hairStyle !== 'ponytail')
        s += `<path d="M-31 -112 C-34 -96 -32 -84 -26 -76 C-25 -88 -25 -100 -24 -110Z M31 -112 C34 -96 32 -84 26 -76 C25 -88 25 -100 24 -110Z" fill="${c}" ${st}/>`;
      if (o.hairStyle === 'bun') s += `<circle cx="0" cy="-150" r="10" fill="${c}" ${st}/>`;
      break;
    case 'taper':
      s += `<path d="M-29 -111 C-31 -140 -14 -150 2 -149 C20 -149 31 -138 29 -113 C27 -122 24 -128 18 -131 C10 -128 2 -134 -6 -131 C-14 -131 -24 -124 -29 -111Z" fill="${c}" ${st}/>`;
      s += `<path d="M-29 -111 L-29.5 -101 C-28 -106 -27 -110 -26 -115Z M29 -113 L29.5 -101 C28 -106 27 -111 26 -116Z" fill="${sh(c, 0.1)}"/>`;
      break;
    case 'short':
      s += `<path d="M-29 -112 C-30 -138 -14 -146 0 -146 C16 -146 30 -138 29 -112 C24 -124 14 -128 0 -127 C-14 -128 -24 -124 -29 -112Z" fill="${c}" ${st}/>`;
      break;
    case 'curly':
      for (const [x, y, r] of [[-24, -124, 9], [-14, -136, 10], [0, -140, 10], [14, -136, 10], [24, -124, 9], [-28, -112, 7], [28, -112, 7]])
        s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${st}/>`;
      break;
    case 'daron':
      s += `<path d="M-29 -104 C-31 -118 -28 -124 -22 -126 C-24 -116 -25 -110 -25 -102Z M29 -104 C31 -118 28 -124 22 -126 C24 -116 25 -110 25 -102Z" fill="${c}" ${st}/>`;
      s += `<path d="M-10 -138 Q0 -142 10 -138" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" fill="none"/>`;
      return s;
  }
  s += `<path d="M-16 -139 Q-2 -144 12 -140" stroke="${hl}" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return s;
}

function face(o: Look, mood: Mood) {
  const e = o.eye;
  let s = '';
  const brow = (dy: number) =>
    `<path d="M-15.5 ${-122 + dy} Q-11 ${-124.5 + dy} -6.5 ${-122.5 + dy} M6.5 ${-122.5 + dy} Q11 ${-124.5 + dy} 15.5 ${-122 + dy}" stroke="${sh(o.hair, 0.4)}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  const openEye = (x: number, ry = 5.6, rx = 4.4) =>
    `<ellipse cx="${x}" cy="-108" rx="${rx}" ry="${ry}" fill="${sh(e, 0.25)}"/><ellipse cx="${x}" cy="-107" rx="${rx - 1}" ry="${ry - 1.6}" fill="${e}"/><circle cx="${x - 1.5}" cy="-110.2" r="1.9" fill="#fff"/><circle cx="${x + 1.5}" cy="-105.4" r=".9" fill="#fff"/>` +
    (o.lashes ? `<path d="M${x + (x < 0 ? -4 : 4)} -111.5 l${x < 0 ? -2.6 : 2.6} -2" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>` : '');
  const blushA = mood === 'love' || mood === 'shy' ? 0.8 : 0.45;
  s += `<ellipse cx="-18.5" cy="-99" rx="5.8" ry="3.2" fill="#ff8ea4" opacity="${blushA}"/><ellipse cx="18.5" cy="-99" rx="5.8" ry="3.2" fill="#ff8ea4" opacity="${blushA}"/>`;
  s += `<ellipse cx="0" cy="-102.5" rx="1.3" ry=".9" fill="${sh(o.skin, 0.18)}"/>`;
  s += '<g class="eyes">';
  switch (mood) {
    case 'laugh':
      s += `<path d="M-15 -106 Q-11 -112 -7 -106 M7 -106 Q11 -112 15 -106" stroke="${INK}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
      break;
    case 'love':
      s += `<path d="M-15 -109 Q-11 -104.5 -7 -109 M7 -109 Q11 -104.5 15 -109" stroke="${INK}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
      break;
    case 'surprised':
      s += openEye(-11, 6.4, 5.2) + openEye(11, 6.4, 5.2);
      break;
    case 'smug':
      s += `<path d="M-15 -107.5 Q-11 -110 -7 -107.5" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` + openEye(11);
      break;
    case 'sad':
      s += openEye(-11, 5, 4.2) + openEye(11, 5, 4.2);
      break;
    default:
      s += openEye(-11) + openEye(11);
  }
  s += '</g>';
  s += brow(mood === 'surprised' ? -3 : mood === 'sad' ? 1 : 0);
  const mouthInk = '#7a2e3c';
  switch (mood) {
    case 'laugh':
      s += `<path d="M-6.5 -98 Q0 -86 6.5 -98Z" fill="${mouthInk}"/><ellipse cx="0" cy="-92.6" rx="3" ry="1.8" fill="#ff8fa3"/>`;
      break;
    case 'surprised':
      s += `<ellipse cx="0" cy="-95.5" rx="2.8" ry="3.4" fill="${mouthInk}"/>`;
      break;
    case 'smug':
      s += `<path d="M-3.5 -96.5 Q2 -94 6.5 -98.5" stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
      break;
    case 'sad':
      s += `<path d="M-4 -95 Q0 -98 4 -95" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      break;
    default:
      s += `<path d="M-4.8 -97.5 Q0 -92.6 4.8 -97.5" stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  }
  if (o.mustache) s += `<path d="M-9 -99 Q-4 -103 0 -100 Q4 -103 9 -99 Q4 -97 0 -98.5 Q-4 -97 -9 -99Z" fill="${sh(o.hair, 0.1)}"/>`;
  if (o.glasses)
    s += `<g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="-11" cy="-108" r="7.5"/><circle cx="11" cy="-108" r="7.5"/><path d="M-3.5 -109 Q0 -111 3.5 -109"/></g>`;
  return s;
}

function cap(o: Look) {
  if (!o.cap) return '';
  const c = o.cap;
  return `<path d="M-30 -118 C-30 -146 30 -146 30 -118Z" fill="${c}" stroke="${sh(c, 0.25)}" stroke-width="1.3"/><path d="M-31 -119 Q0 -108 31 -119 Q0 -112 -31 -119Z" fill="${sh(c, 0.15)}"/><circle cx="0" cy="-142" r="2" fill="${sh(c, 0.3)}"/>`;
}

export function head(o: Look, mood: Mood) {
  return (
    hairBack(o) +
    `<circle cx="0" cy="-114" r="29" fill="${o.skin}" stroke="${sh(o.skin, 0.2)}" stroke-width="1.3"/>` +
    (o.hairStyle === 'taper' || o.hairStyle === 'short' || o.hairStyle === 'daron' || o.hairStyle === 'curly'
      ? `<circle cx="-28.5" cy="-108" r="5" fill="${o.skin}" stroke="${sh(o.skin, 0.2)}" stroke-width="1.2"/><circle cx="28.5" cy="-108" r="5" fill="${o.skin}" stroke="${sh(o.skin, 0.2)}" stroke-width="1.2"/>`
      : '') +
    face(o, mood) +
    hairFront(o) +
    cap(o)
  );
}

/** Whole body, ready to animate. */
export function person(o: Look, mood: Mood = 'happy') {
  return (
    `<ellipse class="shadow" cx="0" cy="0" rx="24" ry="5.5" fill="${INK}" opacity=".16"/>` +
    `<g class="flip"><g class="body">` +
    leg(o, -1) +
    leg(o, 1) +
    arm(o, -1) +
    torso(o) +
    arm(o, 1) +
    `<g class="head">${head(o, mood)}</g>` +
    `</g></g>`
  );
}

/** Head and shoulders for dialogue portraits. */
export function portrait(o: Look, mood: Mood = 'happy') {
  return `<svg viewBox="-44 -158 88 92" xmlns="http://www.w3.org/2000/svg"><g>${torso(o)}${head(o, mood)}</g></svg>`;
}
