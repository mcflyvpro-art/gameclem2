/**
 * La cabane (chapter 5): build the perfect hut on Sam's bed at his father's, block by block,
 * like in Minecraft: pick a block in the hotbar, tap a cell of the outline. Pillows, blankets,
 * fairy lights, doudous. It must be full, it must be cosy, it must have at least one doudou.
 */
import { sound } from '../engine/audio';
import { Mg, PX_FONT, rect } from './kit';

const COLS = 9, ROWSN = 7;
// the outline of the hut: a little house shape on the bed (1 = must be filled)
const SHAPE = [
  '....1....',
  '...111...',
  '..11111..',
  '.1111111.',
  '.1111111.',
  '.1111111.',
  '111111111',
];
interface Block { id: string; name: string; c: string; d: string; pattern: 'stripes' | 'dots' | 'check' | 'lights' | 'plush' | 'plain' }
const BLOCKS: Block[] = [
  { id: 'coussin', name: 'Coussin', c: '#e8b4c8', d: '#c88aa4', pattern: 'plain' },
  { id: 'plaid', name: 'Plaid', c: '#c8a070', d: '#8a6a44', pattern: 'check' },
  { id: 'couette', name: 'Couette', c: '#f4f0e8', d: '#cfc6b4', pattern: 'stripes' },
  { id: 'drap', name: 'Drap', c: '#a8c8e8', d: '#7898c0', pattern: 'dots' },
  { id: 'guirlande', name: 'Guirlande', c: '#3a3050', d: '#ffd34d', pattern: 'lights' },
  { id: 'doudou', name: 'Doudou', c: '#f0e0c8', d: '#8a6a50', pattern: 'plush' },
];

function drawBlock(ctx: CanvasRenderingContext2D, b: Block, x: number, y: number, s: number, t = 0) {
  rect(ctx, x, y, s, s, b.c);
  const p = Math.max(2, Math.floor(s / 8));
  if (b.pattern === 'stripes') for (let i = 0; i < s; i += p * 3) rect(ctx, x, y + i, s, p, b.d);
  if (b.pattern === 'check') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) rect(ctx, x + i * p, y + j * p, p, p, b.d);
  if (b.pattern === 'dots') for (let i = 1; i < 8; i += 3) for (let j = 1; j < 8; j += 3) rect(ctx, x + i * p, y + j * p, p, p, b.d);
  if (b.pattern === 'lights') {
    rect(ctx, x, y + s / 2 - 1, s, 2, '#6a5a40');
    const cols = ['#ffd34d', '#ff8fab', '#8fd0ff'];
    for (let i = 0; i < 3; i++) rect(ctx, x + p + i * p * 3, y + s / 2 + (i % 2 ? -p : p) - p / 2, p * 1.5, p * 1.5, cols[(i + Math.floor(t * 3)) % 3]);
  }
  if (b.pattern === 'plush') {
    rect(ctx, x + p, y + p * 2, s - p * 2, s - p * 3, '#e8d4b8');
    rect(ctx, x + p, y + p, p * 2, p * 2, '#e8d4b8');
    rect(ctx, x + s - p * 3, y + p, p * 2, p * 2, '#e8d4b8');
    rect(ctx, x + p * 3, y + p * 4, p, p, '#2a1a33');
    rect(ctx, x + s - p * 4, y + p * 4, p, p, '#2a1a33');
    rect(ctx, x + s / 2 - p / 2, y + p * 5, p, p, '#c86a6a');
  }
  // block bevel
  rect(ctx, x, y, s, 2, '#ffffff55');
  rect(ctx, x, y + s - 2, s, 2, '#00000044');
}

export async function cabaneGame(): Promise<number> {
  const mg = new Mg({ title: 'Construire la cabane', cls: 'mg-night', rule: 'Choisis un bloc en bas, puis touche une case du contour pour le poser. Remplis toute la cabane, avec au moins un doudou et une guirlande.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const S = Math.floor(Math.min((W - 20) / COLS, (H - 110) / ROWSN));
  const gx = Math.floor((W - S * COLS) / 2), gy = 30;
  const hot = Math.floor(Math.min(46, (W - 20) / BLOCKS.length));
  const hx = Math.floor((W - hot * BLOCKS.length) / 2), hy = H - hot - 14;
  const cells: (Block | null)[][] = SHAPE.map((r) => [...r].map(() => null));
  let sel = 0, t = 0, placed = 0, over = false;
  mg.cv.addEventListener('pointerdown', (e) => {
    if (over) return;
    const p = mg.pos(e);
    if (p.y >= hy) {
      const i = Math.floor((p.x - hx) / hot);
      if (i >= 0 && i < BLOCKS.length) {
        sel = i;
        sound.sfx('tap');
      }
      return;
    }
    const cx = Math.floor((p.x - gx) / S), cy = Math.floor((p.y - gy) / S);
    if (cy < 0 || cy >= ROWSN || cx < 0 || cx >= COLS || SHAPE[cy][cx] !== '1') return;
    const was = cells[cy][cx];
    cells[cy][cx] = was?.id === BLOCKS[sel].id ? null : BLOCKS[sel];
    if (!was) placed++;
    sound.sfx('blip');
    const flat = cells.flat();
    const full = SHAPE.every((r, y) => [...r].every((c, x) => c !== '1' || cells[y][x]));
    if (full && flat.some((b) => b?.id === 'doudou') && flat.some((b) => b?.id === 'guirlande')) {
      over = true;
      const kinds = new Set(flat.filter(Boolean).map((b) => b!.id)).size;
      const stars = kinds >= 5 ? 3 : kinds >= 3 ? 2 : 1;
      setTimeout(() => mg.end(stars, 'La cabane parfaite', `${kinds} sortes de blocs. Elle rejoindra le jardin. Interdiction d'y entrer sans enlever ses chaussures.`), 700);
    } else if (full) mg.say('Il manque un doudou ou une guirlande. Une cabane sans doudou, c\'est un abri.');
  });
  await mg.intro();
  mg.say('Le lit de Sam. Bientôt : la cabane.');
  mg.loop((dt) => {
    t += dt;
    rect(ctx, 0, 0, W, H, '#1c1628');
    // the bed under the hut
    rect(ctx, gx - 10, gy + S * ROWSN - 6, S * COLS + 20, 22, '#6a4a34');
    rect(ctx, gx - 10, gy + S * ROWSN - 6, S * COLS + 20, 6, '#8a6a4c');
    for (let y = 0; y < ROWSN; y++)
      for (let x = 0; x < COLS; x++) {
        if (SHAPE[y][x] !== '1') continue;
        const b = cells[y][x];
        if (b) drawBlock(ctx, b, gx + x * S, gy + y * S, S - 1, t);
        else {
          ctx.strokeStyle = `rgba(255,246,230,${0.25 + Math.sin(t * 3 + x + y) * 0.1})`;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(gx + x * S + 1, gy + y * S + 1, S - 3, S - 3);
          ctx.setLineDash([]);
        }
      }
    // hotbar
    rect(ctx, hx - 4, hy - 4, hot * BLOCKS.length + 8, hot + 8, '#2a2236');
    BLOCKS.forEach((b, i) => {
      rect(ctx, hx + i * hot, hy, hot - 2, hot - 2, '#5a5468');
      drawBlock(ctx, b, hx + i * hot + 5, hy + 5, hot - 12, t);
      if (i === sel) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeRect(hx + i * hot - 1, hy - 1, hot, hot);
      }
    });
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(13);
    ctx.fillText(BLOCKS[sel].name, hx, hy - 10);
    void placed;
  });
  return mg.done;
}
