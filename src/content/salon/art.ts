/** The watercolour sets for Salon-de-Provence. */
import { B, MoodP, MAT, layerDoc, sky, hills, emperi, horloge, cypress, roofline, roundTree, facade, platane, lamp, bench, bistro, fontaineMoussue, bush, flowers } from '../../art/kit';
import type { Layers } from '../../engine/place';
import { mix } from '../../engine/util';

const H = 900;
/** Where to draw on a parallax layer so a thing sits behind ground x `gx`. */
const L = (f: number) => (gx: number) => 210 + (gx - 210) * f;

function paving(b: B, W: number, y: number, col: string) {
  b.rect(-10, y, W + 20, H - y + 10, col);
  let d = '';
  for (let yy = y + 26, row = 0; yy < H; yy += 26 + row * 4, row++) {
    d += `M-10 ${yy} H${W + 10}`;
    for (let x = (row % 2) * 40; x < W; x += 80 + row * 10) d += `M${x} ${yy - 26 - row * 4} v${26 + row * 4}`;
  }
  b.add(`<path d="${d}" stroke="${b.dk(col, 0.12)}" stroke-width="1.4" opacity=".7"/>`);
}

function rays(b: B, x: number, y: number, n = 5, len = 900, spread = 0.5, angle = 2.4) {
  if (b.m.glow < 0.1) return;
  for (let i = 0; i < n; i++) {
    const a = angle + (i - n / 2) * (spread / n);
    const w = 40 + (i % 3) * 30;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    const nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
    b.glow += `<polygon points="${x},${y} ${(x2 + nx).toFixed(0)},${(y2 + ny).toFixed(0)} ${(x2 - nx).toFixed(0)},${(y2 - ny).toFixed(0)}" fill="url(#ray)" opacity=".5"/>`;
  }
}

function foliageTop(b: B, xs: number[], col = MAT.leaf2) {
  for (const x of xs) {
    for (let i = 0; i < 7; i++) {
      const cx = x - 110 + b.r() * 220, cy = -46 + b.r() * 60;
      b.add(`<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${(24 + b.r() * 30).toFixed(0)}" fill="${b.c(i % 3 ? col : MAT.leaf3)}" opacity=".95"/>`);
    }
    for (let i = 0; i < 5; i++)
      b.add(`<circle cx="${(x - 90 + b.r() * 180).toFixed(0)}" cy="${(b.r() * 30).toFixed(0)}" r="${(8 + b.r() * 10).toFixed(0)}" fill="${b.lt(MAT.leaf)}" opacity=".5"/>`);
  }
}

// ------------------------------------------------------------ Rue Gambetta

export function artGambetta(m: MoodP, mood: string, W: number): Layers {
  const night = mood === 'night';
  const bs = new B(m, 11);
  sky(bs, W, H, { sunX: L(0.05)(1250), sunY: 150, sunR: 30, clouds: 6, stars: night });

  const bf = new B(m, 12);
  const F = L(0.28);
  hills(bf, 900, 330, 50, mix('#c9d3bd', m.haze, 0.45), 3);
  emperi(bf, F(380), 335, 0.9);
  cypress(bf, F(40), 335, 120);
  cypress(bf, F(700), 335, 110);
  horloge(bf, F(1150), 380, 1);

  const bm = new B(m, 13);
  const M = L(0.6);
  roofline(bm, 1150, 330, mix('#f0d2b0', m.haze, 0.3), 5);
  roundTree(bm, M(300), 330, 0.8, mix(MAT.leaf, m.haze, 0.25));
  roundTree(bm, M(1300), 330, 0.7, mix(MAT.leaf, m.haze, 0.25));

  const bg = new B(m, 14);
  paving(bg, W, 700, MAT.pave);
  facade(bg, -10, 712, 190, 470, { wall: '#efc1b0', door: true, floors: 3 });
  facade(bg, 180, 712, 290, 450, { wall: '#f6e6c8', shop: { text: 'Columbus Café', color: '#3f8f7a', awning: '#3f8f7a' }, floors: 2, balcony: true });
  facade(bg, 470, 712, 100, 485, { wall: '#f2d4a4', door: true, floors: 3 });
  facade(bg, 570, 712, 430, 460, { wall: '#f5c7a9', shop: { text: 'Monoprix', color: '#d9534f' }, floors: 2 });
  facade(bg, 1000, 712, 170, 495, { wall: '#f7dc9e', door: true, balcony: true });
  facade(bg, 1170, 704, 340, 430, { wall: '#ead7bd', floors: 3, door: true });
  bistro(bg, 240, 726);
  bistro(bg, 395, 728, '#d98f6f');
  lamp(bg, 545, 728);
  lamp(bg, 1135, 728);
  bench(bg, 965, 732);
  platane(bg, 120, 732, 0.95);
  platane(bg, 1060, 732, 1);
  platane(bg, 1470, 728, 0.9);
  fontaineMoussue(bg, 1310, 744);
  if (m.glow < 0.4) rays(bg, 1400, -40, 6, 1100, 0.7, 2.3);

  const bfr = new B(m, 15);
  const Fr = L(1.16);
  foliageTop(bfr, [Fr(260), Fr(820), Fr(1380)]);
  bfr.rect(Fr(700) - 22, 856, 44, 50, '#c77a55', 6);
  for (let i = 0; i < 14; i++) bfr.add(`<path d="M${Fr(700) - 16 + i * 2.4} 858 q${(i - 7) * 1.6} -30 ${(i - 7) * 3} -46" stroke="${bfr.c('#9d86c9')}" stroke-width="3" fill="none" stroke-linecap="round"/>`);

  return { sky: layerDoc(bs, W, H), far: layerDoc(bf, W, H, 2), mid: layerDoc(bm, W, H, 2), ground: layerDoc(bg, W, H, 3), front: layerDoc(bfr, W, H, 3) };
}

// ------------------------------------------------------------ Arrêt Hôpital

export function artHopital(m: MoodP, mood: string, W: number): Layers {
  const wet = mood === 'rain';
  const bs = new B(m, 21);
  sky(bs, W, H, wet || mood === 'grey' ? { clouds: 12 } : { sunX: L(0.05)(1000), sunY: 170, sunR: 30, clouds: 8 });

  const bf = new B(m, 22);
  const F = L(0.28);
  hills(bf, 900, 390, 90, mix('#b9b4cf', m.haze, 0.4), 7);
  bf.rect(F(900) - 140, 330, 280, 80, mix('#f5f3ef', m.haze, 0.3));
  for (let i = 0; i < 10; i++) bf.rect(F(900) - 128 + i * 26, 348, 14, 14, mix(MAT.glass, m.haze, 0.3), 2);
  bf.add(`<text x="${F(900)}" y="324" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="13" fill="${bf.c('#6d7f9a')}">HÔPITAL</text>`);
  cypress(bf, F(500), 400, 110);
  cypress(bf, F(1250), 400, 90);

  const bm = new B(m, 23);
  const M = L(0.6);
  roundTree(bm, M(260), 610, 1.1);
  const lx = M(400), lw = M(1050) - M(400);
  bm.rect(lx, 400, lw, 210, '#efe2c8');
  bm.rect(lx - 8, 388, lw + 16, 16, MAT.roof, 2);
  for (let f = 0; f < 2; f++)
    for (let i = 0; i < 9; i++) {
      const wx = lx + 22 + i * ((lw - 44) / 9);
      bm.rect(wx, 418 + f * 92, 22, 58, MAT.glass, 2);
      if (m.glow > 0.4 && (i + f) % 3 === 0) bm.light(wx + 11, 447 + f * 92, 40);
    }
  const mx = lx + lw / 2;
  bm.paint(`M${mx - 34} 610 v-70 a34 34 0 0 1 68 0 v70z`, '#d8c7a6');
  bm.rect(mx - 90, 502, 180, 26, '#fbf7ef', 4);
  bm.add(`<text x="${mx}" y="520" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="13" letter-spacing="1" fill="${bm.c('#5b4a6b')}">LYCÉE VIALA LACOSTE</text>`);
  let fence = '';
  for (let x = lx - 30; x < lx + lw + 30; x += 9) fence += `M${x} 612 v-40`;
  bm.add(`<path d="${fence}M${lx - 30} 580 H${lx + lw + 30}" stroke="${bm.c(MAT.iron)}" stroke-width="2"/>`);
  roundTree(bm, M(1180), 612, 1);

  const bg = new B(m, 24);
  bg.rect(-10, 590, W + 20, 120, '#a29ea8');
  let dash = '';
  for (let x = 0; x < W; x += 90) dash += `M${x} 650 h46`;
  bg.add(`<path d="${dash}" stroke="${bg.c('#f4f1ea')}" stroke-width="5"/>`);
  bg.rect(-10, 702, W + 20, 10, '#d9d2c5');
  paving(bg, W, 712, '#e6dccd');
  const puddles: [number, number, number][] = wet
    ? [[160, 800, 70], [420, 860, 90], [700, 790, 60], [980, 840, 110], [1200, 780, 50]]
    : [[980, 840, 60]];
  for (const [x, y, r] of puddles) {
    bg.add(`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.18}" fill="${m.sky[1]}" opacity=".75"/><ellipse cx="${x - r * 0.2}" cy="${y - 2}" rx="${r * 0.5}" ry="${r * 0.06}" fill="#fff" opacity=".35"/>`);
  }
  roundTree(bg, 140, 724, 1.15);
  lamp(bg, 330, 724);
  // advertising panel with the poster
  bg.rect(452, 500, 96, 222, '#4b5566', 6);
  bg.rect(462, 512, 76, 186, '#fff6f1', 3);
  bg.add(`<circle cx="500" cy="580" r="24" fill="${bg.c('#ffffff')}" stroke="${bg.c('#e9c9cf')}" stroke-width="3"/><path d="M500 604 v50" stroke="${bg.c(MAT.leaf2)}" stroke-width="4"/><path d="M500 630 q-16 -8 -22 4 q12 6 22 -4z" fill="${bg.c(MAT.leaf)}"/><path d="M488 580 q12 -14 24 0 q-12 10 -24 0z" fill="${bg.c('#f3dde1')}"/>`);
  bg.add(`<text x="500" y="676" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="13" fill="${bg.c('#8a5a6e')}">Salon · printemps</text>`);
  // bus shelter
  bg.add(`<path d="M572 730 V520 M842 730 V510" stroke="${bg.c('#4b5566')}" stroke-width="7"/>`);
  bg.add(`<rect x="578" y="530" width="258" height="190" fill="${bg.c(MAT.glass)}" opacity=".42" stroke="${bg.dk(MAT.glass)}" stroke-width="2"/>`);
  bg.add(`<path d="M600 540 l60 120 M680 540 l40 80" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>`);
  bg.paint(`M552 522 L866 500 L866 516 L552 538Z`, '#5a6478');
  bg.rect(612, 672, 196, 12, MAT.wood, 3);
  bg.add(`<path d="M628 684 v40 M792 684 v40" stroke="${bg.c('#4b5566')}" stroke-width="5"/>`);
  // the stop sign
  bg.add(`<path d="M900 744 V452" stroke="${bg.c('#6b7488')}" stroke-width="8"/>`);
  bg.rect(842, 440, 128, 48, '#2b5aa8', 10);
  bg.add(`<text x="906" y="472" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="24" fill="#ffffff">Hôpital</text>`);
  bg.rect(872, 494, 56, 26, '#f3c26b', 13);
  bg.add(`<text x="900" y="513" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="16" fill="${bg.c('#3a2a33')}">86</text>`);
  bg.rect(1040, 690, 36, 44, '#7c9a7a', 6);
  roundTree(bg, 1200, 724, 1.05);
  if (wet) {
    for (let i = 0; i < 30; i++)
      bg.add(`<path d="M${(bg.r() * W).toFixed(0)} ${(720 + bg.r() * 170).toFixed(0)} h${(10 + bg.r() * 30).toFixed(0)}" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`);
  }

  const bfr = new B(m, 25);
  const Fr = L(1.16);
  for (let i = 0; i < 8; i++) bfr.add(`<circle cx="${(-40 + bfr.r() * 170).toFixed(0)}" cy="${(830 + bfr.r() * 90).toFixed(0)}" r="${(40 + bfr.r() * 40).toFixed(0)}" fill="${bfr.c(i % 2 ? MAT.leaf2 : MAT.leaf3)}"/>`);
  foliageTop(bfr, [Fr(1250)], MAT.leaf2);

  return { sky: layerDoc(bs, W, H), far: layerDoc(bf, W, H, 2), mid: layerDoc(bm, W, H, 2), ground: layerDoc(bg, W, H, 3), front: layerDoc(bfr, W, H, 3) };
}

// ------------------------------------------------------------ La ruelle

export function artRuelle(m: MoodP, mood: string, W: number): Layers {
  const bs = new B(m, 31);
  sky(bs, W, H, { sunX: L(0.05)(1010), sunY: 590, sunR: 52, clouds: 5, stars: mood === 'night' });

  const bf = new B(m, 32);
  hills(bf, 900, 650, 60, mix('#b4839c', m.haze, 0.35), 11);
  roofline(bf, 900, 690, mix('#c98f8f', m.haze, 0.35), 8);

  const bm = new B(m, 33);
  const M = L(0.6);
  roofline(bm, 1100, 700, mix('#d9a08a', m.haze, 0.2), 9);
  cypress(bm, M(1050), 700, 150, mix(MAT.leaf3, m.haze, 0.3));
  for (let i = 0; i < 6; i++) bm.light(M(940) + i * 40, 640 + (i % 2) * 20, 30);

  const bg = new B(m, 34);
  bg.rect(-10, 712, W + 20, 200, '#d9c7ad');
  let cob = '';
  for (let y = 722; y < H; y += 16)
    for (let x = ((y / 16) % 2) * 14; x < W; x += 28 + (x % 7)) cob += `<rect x="${x}" y="${y}" width="${22 + (x % 5)}" height="11" rx="5" fill="${bg.c(x % 3 ? '#cdb99c' : '#e2d2b9')}"/>`;
  bg.add(cob);
  facade(bg, -10, 716, 220, 600, { wall: '#e9cfa8', door: true, floors: 4 });
  facade(bg, 210, 716, 190, 640, { wall: '#efc1b0', floors: 4 });
  // the wall and the little stairs
  bg.rect(400, 170, 300, 546, '#e3cfae');
  for (let y = 190; y < 700; y += 30)
    for (let x = 400 + ((y / 30) % 2) * 22; x < 700; x += 44) bg.add(`<rect x="${x}" y="${y}" width="40" height="26" rx="4" fill="${bg.c('#dcc5a2')}" opacity=".7"/>`);
  bg.paint(`M404 584 v-96 a30 30 0 0 1 60 0 v96z`, MAT.wood);
  for (let i = 0; i < 6; i++) {
    const top = 716 - 22 * (i + 1), w = 270 - 40 * i;
    bg.rect(430, top, w, 22 * (i + 1), '#e9dcc4', 2);
    bg.add(`<path d="M430 ${top + 1} h${w}" stroke="${bg.lt('#fff')}" stroke-width="3"/>`);
  }
  bg.rect(640, 650, 26, 22, '#c77a55', 4);
  bg.add(`<circle cx="646" cy="644" r="7" fill="${bg.c(MAT.geranium)}"/><circle cx="660" cy="640" r="7" fill="${bg.c('#ff9a8f')}"/>`);
  bg.add(`<path d="M440 330 h18 v28 h-18z" fill="${bg.c('#fff1d2')}" stroke="${bg.c(MAT.iron)}" stroke-width="3"/>`);
  bg.light(449, 344, 90);
  facade(bg, 700, 716, 210, 620, { wall: '#f2d4a4', door: true, floors: 4 });
  // laundry
  bg.add(`<path d="M60 300 Q210 330 380 296" stroke="${bg.c('#7c6f6a')}" stroke-width="1.6" fill="none"/>`);
  const cl = ['#f7a8b8', '#9cc3e8', '#fff8ee', '#f3cf72', '#a9d6b5'];
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 48, y = 310 + Math.sin(i) * 4;
    bg.rect(x, y, 30, 34 + (i % 2) * 10, cl[i % cl.length], 3);
  }
  // opening on the sunset
  bg.rect(905, 676, 200, 42, MAT.stone, 3);
  for (const x of [925, 990, 1060]) {
    bg.rect(x, 650, 26, 26, '#c77a55', 4);
    bg.add(`<circle cx="${x + 7}" cy="646" r="8" fill="${bg.c('#f58fae')}"/><circle cx="${x + 19}" cy="642" r="8" fill="${bg.c('#ffd0dc')}"/>`);
  }
  // Babylone hedge and old gate
  bush(bg, 1100, 735, 170, 230, MAT.leaf3);
  bush(bg, 1080, 720, 200, 150, MAT.leaf2);
  let gate = '';
  for (let x = 1150; x < 1215; x += 10) gate += `M${x} 720 V600`;
  bg.add(`<path d="${gate}M1146 600 H1218 M1146 650 H1218" stroke="${bg.c('#5a5050')}" stroke-width="3" opacity=".75"/>`);
  bush(bg, 1120, 735, 130, 90, MAT.leaf2);
  rays(bg, 1010, 600, 6, 1000, 0.9, 3.25);

  const bfr = new B(m, 35);
  for (let i = 0; i < 26; i++) {
    const x = -40 + bfr.r() * 330, y = -30 + bfr.r() * 170;
    bfr.add(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(16 + bfr.r() * 26).toFixed(0)}" fill="${bfr.c(i % 3 ? MAT.leaf2 : MAT.leaf3)}"/>`);
  }
  flowers(bfr, -20, 300, -10, 150, 60, ['#e8559a', '#f27fb6', '#ffb3d1']);

  return { sky: layerDoc(bs, W, H), far: layerDoc(bf, W, H, 2), mid: layerDoc(bm, W, H, 2), ground: layerDoc(bg, W, H, 3), front: layerDoc(bfr, W, H, 3) };
}

// ------------------------------------------------------------ Babylone

export function artBabylone(m: MoodP, mood: string, W: number): Layers {
  const bs = new B(m, 41);
  sky(bs, W, H, { sunX: L(0.05)(900), sunY: 520, sunR: 36, clouds: 4, stars: true });

  const bf = new B(m, 42);
  const F = L(0.28);
  for (let i = 0; i < 9; i++) roundTree(bf, F(-100 + i * 150), 560, 1.3 + bf.r() * 0.4, mix(MAT.leaf3, m.haze, 0.45));
  cypress(bf, F(500), 560, 220, mix(MAT.leaf3, m.haze, 0.4));

  const bm = new B(m, 43);
  const M = L(0.6);
  for (let i = 0; i < 8; i++) bush(bm, M(-120 + i * 170), 680, 200, 170, mix(MAT.leaf3, m.haze, 0.28));
  roundTree(bm, M(760), 640, 1.6, mix(MAT.leaf2, m.haze, 0.15));

  const bg = new B(m, 44);
  bg.paint(`M-10 690 C${W * 0.3} 670 ${W * 0.6} 700 ${W + 10} 684 V910 H-10Z`, '#9fcd86');
  for (let i = 0; i < 120; i++) {
    const x = bg.r() * W, y = 700 + bg.r() * 200;
    bg.add(`<path d="M${x.toFixed(0)} ${y.toFixed(0)} q2 -8 4 0" stroke="${bg.c(i % 2 ? '#7fb06f' : '#c4dc98')}" stroke-width="1.6" fill="none"/>`);
  }
  bg.paint(`M300 910 C380 820 520 780 640 760 C700 752 760 760 820 770 L820 790 C700 780 560 800 470 910Z`, '#d9cfb0');
  // big tree of the initials
  bg.add(`<ellipse cx="320" cy="728" rx="120" ry="14" fill="${m.shade}" opacity=".2"/>`);
  bg.paint(`M290 730 C296 640 280 560 240 500 L262 494 C300 540 314 500 318 470 L338 472 C336 520 360 560 380 560 L384 580 C350 590 346 660 350 730Z`, '#9e8a6c');
  for (let i = 0; i < 8; i++) bg.blot(300 + bg.r() * 40, 560 + bg.r() * 160, 6, 9, '#c9b896', 0.6);
  for (const [dx, dy, r, c] of [[-100, 330, 78, MAT.leaf2], [60, 336, 84, MAT.leaf3], [-30, 270, 96, MAT.leaf], [-150, 280, 58, MAT.leaf], [110, 270, 64, MAT.leaf2], [-10, 200, 74, MAT.leaf]] as const)
    bg.add(`<circle cx="${320 + dx}" cy="${dy}" r="${r}" fill="${bg.c(c)}" opacity=".93"/>`);
  for (let i = 0; i < 22; i++) bg.add(`<circle cx="${(200 + bg.r() * 240).toFixed(0)}" cy="${(150 + bg.r() * 140).toFixed(0)}" r="${(8 + bg.r() * 14).toFixed(0)}" fill="${bg.lt(MAT.leaf, i % 2 ? 0.25 : 0.45)}" opacity=".5"/>`);
  for (let i = 0; i < 18; i++) bg.add(`<circle cx="${(220 + bg.r() * 200).toFixed(0)}" cy="${(250 + bg.r() * 140).toFixed(0)}" r="${(4 + bg.r() * 4).toFixed(0)}" fill="${bg.c(i % 3 ? '#ffd3de' : '#fff6f8')}" opacity=".9"/>`);
  // stone to sit on
  bg.paint(`M590 736 q-4 -40 30 -44 h100 q30 4 26 44z`, '#d6cdbd');
  bg.add(`<path d="M600 712 q60 -10 120 0" stroke="${bg.lt('#fff')}" stroke-width="3" fill="none"/>`);
  // the hedges that hide everything
  bush(bg, -40, 760, 190, 280, MAT.leaf3);
  bush(bg, -30, 800, 170, 150, MAT.leaf2);
  bush(bg, 870, 760, 190, 270, MAT.leaf3);
  bush(bg, 880, 800, 150, 150, MAT.leaf2);
  flowers(bg, -20, 140, 560, 760, 30, ['#ffd3de', '#fff6f8', '#ffb3c8']);
  flowers(bg, 870, 1010, 560, 760, 30, ['#ffd3de', '#fff6f8', '#ffb3c8']);
  flowers(bg, 120, 900, 720, 880, 90);
  rays(bg, 960, 200, 4, 800, 0.6, 2.5);

  const bfr = new B(m, 45);
  for (let i = 0; i < 30; i++) {
    const left = i % 2 === 0;
    const x = left ? -60 + bfr.r() * 140 : W - 80 + bfr.r() * 140 + (L(1.16)(W) - W);
    const y = -40 + bfr.r() * 400;
    bfr.add(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(26 + bfr.r() * 36).toFixed(0)}" fill="${bfr.c(i % 3 ? MAT.leaf3 : MAT.leaf2)}"/>`);
  }
  return { sky: layerDoc(bs, W, H), far: layerDoc(bf, W, H, 2), mid: layerDoc(bm, W, H, 2), ground: layerDoc(bg, W, H, 3), front: layerDoc(bfr, W, H, 3) };
}
