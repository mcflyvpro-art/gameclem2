/**
 * Le coucher de soleil (chapter 3): sitting on the top step of the little lane, slide the sun down
 * and take the photo when the light is perfect. Pixel sky, dithered bands, the two of them from behind.
 */
import { sound } from '../engine/audio';
import { Mg, drawChar, PX_FONT, rect } from './kit';

const STOPS: [number, number[], number[], number[]][] = [
  [0.0, [120, 186, 230], [176, 214, 236], [236, 232, 206]],
  [0.45, [236, 160, 110], [250, 196, 140], [255, 228, 170]],
  [0.72, [200, 96, 130], [246, 132, 104], [255, 204, 120]],
  [1.0, [52, 56, 120], [130, 92, 146], [226, 140, 120]],
];

function sky(k: number) {
  for (let i = 1; i < STOPS.length; i++) {
    if (k <= STOPS[i][0]) {
      const a = STOPS[i - 1], b = STOPS[i];
      const t = (k - a[0]) / (b[0] - a[0]);
      return [1, 2, 3].map((j) => (a[j] as number[]).map((v, c) => Math.round(v + ((b[j] as number[])[c] - v) * t)));
    }
  }
  return [STOPS[3][1], STOPS[3][2], STOPS[3][3]];
}
const css = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;

export async function coucherGame(): Promise<{ stars: number; photo: string }> {
  const mg = new Mg({ title: 'Le coucher de soleil', cls: 'mg-gold', rule: 'Fais descendre le soleil du doigt. Quand la lumière est parfaite, prends la photo.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const target = 0.68 + Math.random() * 0.08;
  let k = 0.12, drag = false, shot = false;
  const horizon = H * 0.66;
  const btn = document.createElement('button');
  btn.className = 'big-b mg-photo';
  btn.textContent = 'Photo';
  mg.wrap.append(btn);
  mg.cv.addEventListener('pointerdown', () => (drag = true));
  window.addEventListener('pointerup', () => (drag = false));
  mg.cv.addEventListener('pointermove', (e) => {
    if (!drag || shot) return;
    const p = mg.pos(e);
    k = Math.max(0, Math.min(1, (p.y - H * 0.12) / (horizon - H * 0.08)));
  });
  const P = 4; // pixel size of the scene
  const draw = () => {
    const [a, b, c] = sky(k);
    // dithered sky bands
    for (let y = 0; y < horizon; y += P) {
      const t = y / horizon;
      const col = t < 0.55 ? a.map((v, i) => v + (b[i] - v) * (t / 0.55)) : b.map((v, i) => v + (c[i] - v) * ((t - 0.55) / 0.45));
      ctx.fillStyle = css(col.map(Math.round));
      ctx.fillRect(0, y, W, P);
      if ((y / P) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let x = (y / P) % 4 === 0 ? 0 : P; x < W; x += P * 2) ctx.fillRect(x, y, P, P);
      }
    }
    // the sun
    const sx = W * 0.58, sy = H * 0.12 + k * (horizon - H * 0.08);
    const r = 22;
    for (let yy = -r * 2; yy <= r * 2; yy += P)
      for (let xx = -r * 2; xx <= r * 2; xx += P) {
        const d = Math.hypot(xx, yy);
        if (sy + yy > horizon) continue;
        if (d < r) {
          ctx.fillStyle = k > 0.8 ? '#ffb070' : '#fff2c0';
          ctx.fillRect(sx + xx, sy + yy, P, P);
        } else if (d < r * 2 && ((xx + yy) / P) % 2 === 0) {
          ctx.fillStyle = `rgba(255,220,150,${0.35 * (1 - d / (r * 2))})`;
          ctx.fillRect(sx + xx, sy + yy, P, P);
        }
      }
    // hills, roofs of Salon, cypresses
    const hill = (base: number, amp: number, f: number, col: string) => {
      ctx.fillStyle = col;
      for (let x = 0; x < W; x += P) {
        const y = Math.round((base + Math.sin(x / f) * amp + Math.sin(x / (f * 0.27)) * amp * 0.3) / P) * P;
        ctx.fillRect(x, y, P, H - y);
      }
    };
    hill(horizon - 26, 9, 60, `rgb(${Math.round(110 - k * 40)},${Math.round(84 - k * 30)},${Math.round(128 - k * 20)})`);
    hill(horizon - 8, 6, 37, `rgb(${Math.round(84 - k * 30)},${Math.round(62 - k * 24)},${Math.round(100 - k * 20)})`);
    for (let x = 0; x < W; x += 16) {
      const hh = 8 + ((x * 7) % 13);
      rect(ctx, x, horizon - hh + 4, 14, hh, '#5a3a48');
      rect(ctx, x - 2, horizon - hh, 18, 4, '#8a4a40');
      if ((x * 13) % 5 === 0 && k > 0.6) rect(ctx, x + 5, horizon - hh + 8, 4, 4, '#ffd98a');
    }
    // the parapet and the steps
    rect(ctx, 0, horizon + 4, W, 16, '#b8a88c');
    rect(ctx, 0, horizon + 4, W, 4, '#d8c8a8');
    for (let i = 0; i < 4; i++) {
      rect(ctx, 0, horizon + 20 + i * 18, W, 16, i % 2 ? '#c8b89a' : '#bcac8e');
      rect(ctx, 0, horizon + 20 + i * 18, W, 3, '#dccdb0');
    }
    // the two of them, from behind, sitting on the top step
    drawChar(ctx, 'clem', 0, 4, W / 2 - 66, horizon - 34, 1.5);
    drawChar(ctx, 'sam', 0, 4, W / 2 - 24, horizon - 36, 1.5);
    // warm wash
    ctx.fillStyle = `rgba(255,150,80,${Math.max(0, 0.16 - Math.abs(k - target) * 0.4)})`;
    ctx.fillRect(0, 0, W, H);
    // light meter
    const q = Math.max(0, 1 - Math.abs(k - target) * 6);
    rect(ctx, 14, 12, W - 28, 14, '#1b1420');
    rect(ctx, 16, 14, (W - 32) * q, 10, q > 0.85 ? '#ffd34d' : '#ff9a6a');
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(10);
    ctx.fillText('Lumière', 20, 23);
  };
  await mg.intro();
  mg.say('Le soleil descend pile en face. Comme d\'habitude.');
  return new Promise((resolve) => {
    let photo = '';
    mg.done.then((s) => resolve({ stars: s, photo }));
    btn.addEventListener('click', () => {
      if (shot) return;
      shot = true;
      sound.sfx('open');
      const q = Math.max(0, 1 - Math.abs(k - target) * 6);
      const stars = q > 0.85 ? 3 : q > 0.55 ? 2 : 1;
      draw();
      photo = mg.cv.toDataURL('image/jpeg', 0.8);
      const flash = document.createElement('div');
      flash.className = 'mg-flash';
      mg.wrap.append(flash);
      setTimeout(() => flash.remove(), 500);
      btn.remove();
      setTimeout(() => mg.end(stars, stars === 3 ? 'La photo parfaite' : 'Jolie photo', stars === 3 ? 'Elle ira dans le carnet. Encadrée.' : 'Le soleil, lui, n\'attend personne.'), 600);
    });
    mg.loop(() => draw());
  });
}
