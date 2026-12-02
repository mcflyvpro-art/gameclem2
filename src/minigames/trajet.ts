/**
 * Le grand trajet (chapter 4): Avignon → the train → Salon → the 86, as a mountain-style platformer.
 * Sam runs by himself; tap to jump, swipe to dash (once in the air, back on the ground to recharge).
 * Falls are free: back to the last checkpoint. Croissants, a rose and a strawberry to grab on the way.
 */
import { sound } from '../engine/audio';
import { esc } from '../engine/util';
import { Mg, drawChar, PX_FONT, rect } from './kit';

type Grid = string[][];
const ROWS = 16;

function level(w: number) {
  return Array.from({ length: ROWS }, () => Array<string>(w).fill('.'));
}
const ground = (g: Grid, x0: number, x1: number, top = 12) => {
  for (let x = x0; x <= x1; x++) for (let y = top; y < ROWS; y++) g[y][x] = '#';
};
const plat = (g: Grid, x0: number, x1: number, y: number) => {
  for (let x = x0; x <= x1; x++) g[y][x] = '#';
};
const put = (g: Grid, x: number, y: number, c: string) => (g[y][x] = c);

interface Level { name: string; grid: Grid; pal: { bg: [string, string]; tile: string; edge: string; deco: string }; story: string }

function levels(): Level[] {
  // 1 · the platform in Avignon: jumps, cones, the train doors closing at the end
  const a = level(112);
  ground(a, 0, 13);
  ground(a, 17, 30);
  put(a, 23, 11, '^');
  ground(a, 31, 40, 11);
  put(a, 36, 9, 'o');
  plat(a, 44, 47, 9);
  ground(a, 51, 62);
  put(a, 45, 7, 'o');
  put(a, 56, 11, '^');
  put(a, 57, 11, '^');
  ground(a, 63, 70, 10);
  ground(a, 74, 82, 10);
  put(a, 78, 8, 'r');
  ground(a, 83, 111, 12);
  put(a, 90, 11, '^');
  put(a, 97, 10, 'o');
  put(a, 106, 11, 'E');
  // 2 · inside the train: suitcases, luggage racks, the gap between two coaches (jump then dash)
  const b = level(118);
  ground(b, 0, 117, 12);
  for (const [x, hgt] of [[12, 1], [20, 2], [33, 1], [34, 1], [48, 2], [49, 2]] as [number, number][]) for (let y = 12 - hgt; y < 12; y++) b[y][x] = '#';
  plat(b, 26, 30, 8);
  put(b, 28, 7, 'o');
  for (let x = 58; x <= 63; x++) for (let y = 12; y < ROWS; y++) b[y][x] = '.';
  put(b, 60, 9, 'f');
  for (let y = 8; y < 12; y++) b[y][74] = '#';
  for (let y = 8; y < 12; y++) b[y][75] = '#';
  put(b, 75, 6, 'o');
  plat(b, 84, 88, 9);
  put(b, 86, 8, 'o');
  for (let x = 92; x <= 96; x++) for (let y = 12; y < ROWS; y++) b[y][x] = '.';
  put(b, 104, 11, '^');
  put(b, 113, 11, 'E');
  // 3 · Salon: across the roads, over the bollards, the 86 is about to leave
  const c = level(124);
  ground(c, 0, 15);
  ground(c, 19, 34, 11);
  put(c, 26, 10, '^');
  put(c, 30, 9, 'o');
  ground(c, 35, 44, 12);
  ground(c, 50, 64, 12);
  put(c, 47, 9, 'o');
  for (const x of [54, 55, 60]) put(c, x, 11, '^');
  plat(c, 66, 70, 9);
  ground(c, 73, 84, 7);
  put(c, 78, 5, 'o');
  ground(c, 88, 123, 12);
  for (let y = 9; y < 12; y++) c[y][98] = '#';
  put(c, 108, 11, '^');
  put(c, 118, 11, 'E');
  return [
    { name: 'Quai A · Gare d\'Avignon', grid: a, pal: { bg: ['#1a1638', '#3a2a5a'], tile: '#2e2440', edge: '#9a7ad6', deco: '#f0d070' }, story: 'Les portes du TER se ferment dans une minute.' },
    { name: 'Dans le TER', grid: b, pal: { bg: ['#203048', '#4a5a78'], tile: '#3a2e2a', edge: '#d8a070', deco: '#bfe0ff' }, story: 'Entre deux wagons, il faut sauter. Et dasher.' },
    { name: 'Salon · Le 86 va partir', grid: c, pal: { bg: ['#3a1d3a', '#e08a6a'], tile: '#2a2a3a', edge: '#7fd0c0', deco: '#ffd34d' }, story: 'Le 86 est à l\'arrêt. Il ne l\'est jamais longtemps.' },
  ];
}

const CHEER = ['Une chute de plus. Elle vaut le coup.', 'Le 86 n\'attend personne. Sauf toi.', 'Quatre heures de trajet. Quinze minutes. Ça vaut le coup.', 'Debout. Elle t\'attend.', 'Même Celeste a eu des jours sans.'];

export async function trajetGame(): Promise<{ stars: number; deaths: number; croissants: number; rose: boolean; fraise: boolean }> {
  const mg = new Mg({ title: 'Le grand trajet', cls: 'mg-night', tall: 0.7, rule: 'Avignon, le train, puis le 86. Sam court tout seul. Touche l\'écran pour sauter. Glisse le doigt pour un dash dans la direction voulue (un seul par saut).' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const TS = Math.floor(H / ROWS);
  const LV = levels();
  let li = 0;
  let grid = LV[0].grid;
  let deaths = 0, croissants = 0, rose = false, fraise = false;
  const totalCroissants = LV.reduce((n, l) => n + l.grid.flat().filter((c) => c === 'o').length, 0);
  // the player
  const P = { x: 2 * TS, y: 11 * TS, vx: 0, vy: 0, w: TS * 0.6, h: TS * 1.4, ground: false, coyote: 0, dash: 0, canDash: true, dx: 0, dy: 0, face: 0, frame: 0 };
  let check = { x: 2 * TS, y: 11 * TS };
  let camX = 0, t = 0, banner = 2.2, dead = 0, won = false;
  const dust: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  const solid = (cx: number, cy: number) => {
    if (cx < 0) return true;
    if (cy < 0) return false;
    const row = grid[cy];
    if (!row) return false;
    return row[cx] === '#';
  };
  const hits = (x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / TS); cy <= Math.floor((y + h - 1) / TS); cy++)
      for (let cx = Math.floor(x / TS); cx <= Math.floor((x + w - 1) / TS); cx++) if (solid(cx, cy)) return true;
    return false;
  };
  const reset = (lv = false) => {
    if (lv) check = { x: 2 * TS, y: 11 * TS - P.h };
    P.x = check.x;
    P.y = check.y;
    P.vx = P.vy = 0;
    P.dash = 0;
    P.canDash = true;
  };
  reset(true);

  let sx = 0, sy = 0, down = false, dashed = false;
  mg.cv.addEventListener('pointerdown', (e) => {
    const p = mg.pos(e);
    sx = p.x;
    sy = p.y;
    down = true;
    dashed = false;
    if (P.ground || P.coyote > 0) {
      P.vy = -470;
      P.ground = false;
      P.coyote = 0;
      sound.sfx('tap');
    }
  });
  mg.cv.addEventListener('pointermove', (e) => {
    if (!down || dashed || !P.canDash) return;
    const p = mg.pos(e);
    const dx = p.x - sx, dy = p.y - sy, d = Math.hypot(dx, dy);
    if (d > 26) {
      dashed = true;
      P.canDash = false;
      P.dash = 0.17;
      P.dx = dx / d;
      P.dy = dy / d;
      sound.sfx('whoosh');
      for (let i = 0; i < 10; i++) dust.push({ x: P.x + P.w / 2, y: P.y + P.h / 2, vx: (Math.random() - 0.5) * 80 - P.dx * 60, vy: (Math.random() - 0.5) * 80 - P.dy * 60, t: 0.4, c: '#bfe0ff' });
    }
  });
  const up = () => (down = false);
  mg.cv.addEventListener('pointerup', up);
  mg.cv.addEventListener('pointercancel', up);

  await mg.intro();
  mg.say(LV[0].story);

  const tileAt = (cx: number, cy: number) => grid[cy]?.[cx] ?? '.';
  const draw = () => {
    const L = LV[li];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, L.pal.bg[0]);
    g.addColorStop(1, L.pal.bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // parallax: stars or windows, then silhouettes
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97 - camX * 0.1) % (W + 20) + W + 20) % (W + 20) - 10;
      rect(ctx, x, (i * 53) % (H * 0.5), 2, 2, li === 1 ? '#bfe0ff44' : '#ffffff55');
    }
    ctx.fillStyle = li === 2 ? '#5a2a48' : '#241c3e';
    for (let x = -((camX * 0.3) % 120); x < W + 120; x += 120) {
      ctx.fillRect(x, H * 0.45, 70, H);
      ctx.fillRect(x + 76, H * 0.55, 40, H);
      if (li === 2) {
        ctx.fillStyle = '#8a4a40';
        ctx.fillRect(x - 4, H * 0.45 - 6, 78, 8);
        ctx.fillStyle = '#5a2a48';
      }
    }
    if (li === 1) {
      // train windows with the landscape flying by
      for (let x = -((camX * 0.6) % 160); x < W + 160; x += 160) {
        rect(ctx, x + 20, TS * 3, 110, TS * 4, '#8fc8e8');
        rect(ctx, x + 20, TS * 5 + ((t * 40) % 20), 110, TS * 2, '#6a9a5a');
        rect(ctx, x + 18, TS * 3 - 2, 114, 4, '#3a2e2a');
      }
    }
    // tiles
    const c0 = Math.floor(camX / TS), c1 = c0 + Math.ceil(W / TS) + 1;
    for (let cy = 0; cy < ROWS; cy++)
      for (let cx = c0; cx <= c1; cx++) {
        const ch = tileAt(cx, cy);
        const x = cx * TS - camX, y = cy * TS;
        if (ch === '#') {
          rect(ctx, x, y, TS, TS, L.pal.tile);
          if (tileAt(cx, cy - 1) !== '#') {
            rect(ctx, x, y, TS, 3, L.pal.edge);
            if ((cx * 7) % 3 === 0) rect(ctx, x + TS / 3, y - 3, 3, 3, L.pal.edge);
          }
          if (tileAt(cx - 1, cy) !== '#') rect(ctx, x, y, 2, TS, L.pal.edge + '99');
          if (tileAt(cx + 1, cy) !== '#') rect(ctx, x + TS - 2, y, 2, TS, L.pal.edge + '99');
          if ((cx * 13 + cy * 7) % 5 === 0) rect(ctx, x + TS / 2, y + TS / 2, 3, 3, '#ffffff14');
        } else if (ch === '^') {
          // a traffic cone: touch it and it's back to the checkpoint
          ctx.fillStyle = '#f08030';
          ctx.beginPath();
          ctx.moveTo(x + TS / 2, y + 4);
          ctx.lineTo(x + TS - 5, y + TS);
          ctx.lineTo(x + 5, y + TS);
          ctx.fill();
          rect(ctx, x + TS * 0.36, y + TS * 0.5, TS * 0.28, 3, '#ffffff');
        } else if (ch === 'o') {
          const b = Math.sin(t * 5 + cx) * 3;
          ctx.fillStyle = '#e8b050';
          ctx.beginPath();
          ctx.arc(x + TS / 2, y + TS / 2 + b, TS * 0.32, Math.PI * 0.15, Math.PI * 1.85);
          ctx.arc(x + TS / 2 + 4, y + TS / 2 + b, TS * 0.18, Math.PI * 1.7, Math.PI * 0.3, true);
          ctx.fill();
        } else if (ch === 'r' || ch === 'f') {
          const b = Math.sin(t * 4) * 3;
          ctx.fillStyle = ch === 'r' ? '#ffffff' : '#f0566e';
          ctx.beginPath();
          ctx.arc(x + TS / 2, y + TS / 2 + b, TS * 0.3, 0, Math.PI * 2);
          ctx.fill();
          rect(ctx, x + TS / 2 - 1, y + TS * 0.8 + b, 2, TS * 0.3, '#5fa86a');
          rect(ctx, x + TS / 2 - 5, y + TS * 0.15 + b, 10, 3, '#5fa86a');
        } else if (ch === 'E') {
          // the door: train or bus
          rect(ctx, x - TS, y - TS * 2, TS * 3, TS * 3, li === 2 ? '#e8e8e2' : '#d8dce2');
          rect(ctx, x - TS * 0.5, y - TS * 1.6, TS * 2, TS * 2.6, '#4a6a88');
          rect(ctx, x - TS, y - TS * 2 - 6, TS * 3, 6, li === 2 ? '#2878c8' : '#c83c3c');
          ctx.fillStyle = L.pal.deco;
          ctx.font = PX_FONT(12);
          ctx.fillText(li === 2 ? '86' : 'TER', x - TS * 0.4, y - TS * 2 + 12);
        }
      }
    // dust
    for (const d of dust) rect(ctx, d.x - camX, d.y, 3, 3, d.c);
    // Sam, running right
    const fr = P.ground ? 1 + (Math.floor(P.frame) % 8) : 2;
    if (!dead) drawChar(ctx, 'sam', fr, 3, P.x - camX + P.w / 2 - 24, P.y + P.h - 46, 0.75);
    if (!P.canDash && !dead) rect(ctx, P.x - camX + P.w / 2 - 3, P.y - 10, 6, 4, '#7fd0ff');
    // HUD
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(12);
    ctx.fillText(`${LV[li].name}`, 10, 18);
    ctx.fillText(`Chutes ${deaths} · Croissants ${croissants}/${totalCroissants}`, 10, H - 10);
    if (banner > 0) {
      ctx.fillStyle = `rgba(18,13,22,${Math.min(0.85, banner)})`;
      ctx.fillRect(0, H * 0.36, W, 46);
      ctx.fillStyle = `rgba(255,211,77,${Math.min(1, banner)})`;
      ctx.font = PX_FONT(18);
      const tw = ctx.measureText(LV[li].name).width;
      ctx.fillText(LV[li].name, (W - tw) / 2, H * 0.36 + 30);
    }
  };

  return new Promise((resolve) => {
    mg.done.then((stars) => resolve({ stars, deaths, croissants, rose, fraise }));
    mg.loop((dt) => {
      t += dt;
      banner = Math.max(0, banner - dt);
      for (const d of dust) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.t -= dt;
      }
      for (let i = dust.length - 1; i >= 0; i--) if (dust[i].t <= 0) dust.splice(i, 1);
      if (won) return draw();
      if (dead > 0) {
        dead -= dt;
        if (dead <= 0) reset();
        return draw();
      }
      // movement
      if (P.dash > 0) {
        P.dash -= dt;
        P.vx = P.dx * 430;
        P.vy = P.dy * 430;
        if (Math.random() < 0.6) dust.push({ x: P.x + P.w / 2, y: P.y + P.h / 2, vx: 0, vy: 0, t: 0.25, c: '#7fd0ff' });
        if (P.dash <= 0) {
          P.vx = 130;
          P.vy = Math.min(P.vy, 0) * 0.4;
        }
      } else {
        P.vx += (130 - P.vx) * Math.min(1, dt * 6);
        P.vy = Math.min(620, P.vy + 1400 * dt);
      }
      // x axis
      const nx = P.x + P.vx * dt;
      if (!hits(nx, P.y, P.w, P.h)) P.x = nx;
      else P.vx = 0;
      // y axis
      const ny = P.y + P.vy * dt;
      if (!hits(P.x, ny, P.w, P.h)) {
        P.y = ny;
        if (P.ground) P.coyote = 0.1;
        P.ground = false;
      } else {
        if (P.vy > 0) {
          if (!P.ground) for (let i = 0; i < 4; i++) dust.push({ x: P.x + P.w / 2, y: P.y + P.h, vx: (Math.random() - 0.5) * 60, vy: -20, t: 0.25, c: '#ffffff88' });
          P.ground = true;
          P.canDash = true;
          P.y = Math.floor((P.y + P.h + P.vy * dt) / TS) * TS - P.h;
        }
        P.vy = 0;
      }
      P.coyote = Math.max(0, P.coyote - dt);
      P.frame += dt * 12;
      // tiles touched: items, cones, the door
      for (let cy = Math.floor(P.y / TS); cy <= Math.floor((P.y + P.h - 1) / TS); cy++)
        for (let cx = Math.floor(P.x / TS); cx <= Math.floor((P.x + P.w - 1) / TS); cx++) {
          const ch = tileAt(cx, cy);
          if (ch === 'o') {
            grid[cy][cx] = '.';
            croissants++;
            sound.sfx('pick');
          } else if (ch === 'r') {
            grid[cy][cx] = '.';
            rose = true;
            sound.sfx('rose');
            mg.say('Une rose blanche, sur le quai. Pour elle.');
          } else if (ch === 'f') {
            grid[cy][cx] = '.';
            fraise = true;
            sound.sfx('success');
            mg.say('Une fraise ! Entre deux wagons. Logique.');
          } else if (ch === '^') {
            dead = 0.6;
          } else if (ch === 'E') {
            if (li < LV.length - 1) {
              li++;
              grid = LV[li].grid;
              banner = 2.2;
              reset(true);
              camX = 0;
              sound.sfx('success');
              mg.say(LV[li].story);
              return;
            }
            won = true;
            const stars = deaths <= 3 && croissants >= totalCroissants - 1 ? 3 : deaths <= 9 ? 2 : 1;
            const hours = 3 + Math.floor(deaths / 6);
            mg.end(stars, 'Arrivé !', `Trajet : ${hours} h ${String((deaths * 7) % 60).padStart(2, '0')}. Pour quinze minutes avec elle.`);
            return;
          }
        }
      if (P.y > H + 40) dead = 0.6;
      if (dead > 0) {
        deaths++;
        sound.sfx('error');
        mg.say(CHEER[deaths % CHEER.length]);
        for (let i = 0; i < 14; i++) dust.push({ x: P.x + P.w / 2, y: Math.min(P.y + P.h / 2, H - 10), vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, t: 0.5, c: '#ff9ab0' });
      }
      // checkpoints every 22 columns, on solid ground
      const col = Math.floor(P.x / TS);
      if (P.ground && col % 22 < 2 && col * TS > check.x) check = { x: col * TS, y: P.y };
      camX = Math.max(0, P.x - W * 0.3);
      draw();
    });
  });
}

export const _esc = esc;
