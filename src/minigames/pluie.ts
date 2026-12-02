/**
 * La pluie (chapter 2): under the bus shelter, the drops on the glass roof play a beat.
 * Tap the column when a drop reaches the edge of the roof.
 */
import { sound } from '../engine/audio';
import { Mg, drawChar, PX_FONT, rect } from './kit';

interface Note { t: number; lane: number; hit: number }

export async function pluieGame(): Promise<number> {
  const mg = new Mg({ title: 'La pluie', cls: 'mg-rain', rule: 'Les gouttes tombent sur le toit de l\'abribus et font une musique. Touche la bonne colonne quand une goutte arrive sur la ligne.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const lanes = 3;
  const lw = W / lanes;
  const hitY = H * 0.62;
  const fall = 1.25; // seconds from the top to the line
  const beat = 60 / 92;
  const notes: Note[] = [];
  let tt = 2.0;
  const pattern = [0, 1, 2, 1, 0, 2, 1, 1, 0, 1, 2, 2, 1, 0, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 2, 1, 0, 1];
  pattern.forEach((lane, i) => {
    notes.push({ t: tt, lane, hit: 0 });
    if (i % 7 === 6) notes.push({ t: tt, lane: (lane + 1) % 3, hit: 0 });
    tt += i % 4 === 3 ? beat * 1.5 : beat;
  });
  const total = notes.length;
  let score = 0, combo = 0, best = 0;
  let t = -0.5;
  const flash: { lane: number; t: number; ok: number }[] = [];
  const bg = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 200 + Math.random() * 200 }));

  mg.cv.addEventListener('pointerdown', (e) => {
    const p = mg.pos(e);
    const lane = Math.min(lanes - 1, Math.floor(p.x / lw));
    let bestN: Note | null = null, bd = 9;
    for (const n of notes) {
      if (n.hit || n.lane !== lane) continue;
      const d = Math.abs(n.t - t);
      if (d < bd) {
        bd = d;
        bestN = n;
      }
    }
    if (bestN && bd < 0.2) {
      bestN.hit = bd < 0.09 ? 2 : 1;
      score += bestN.hit;
      combo++;
      best = Math.max(best, combo);
      flash.push({ lane, t: 0, ok: bestN.hit });
      sound.sfx(bestN.hit === 2 ? 'blip' : 'tap');
      if (combo === 8) mg.say('Même la pluie est en rythme.');
    } else {
      combo = 0;
      flash.push({ lane, t: 0, ok: 0 });
    }
  });

  await mg.intro();
  mg.say('Ploc. Ploc. Ploc.');

  mg.loop((dt) => {
    t += dt;
    for (const n of notes) if (!n.hit && t - n.t > 0.22) {
      n.hit = -1;
      combo = 0;
    }
    // background: night street through the glass
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d2540');
    g.addColorStop(1, '#2c3552');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c8dcf044';
    for (const r of bg) {
      r.y += r.v * dt;
      if (r.y > H) {
        r.y = -8;
        r.x = Math.random() * W;
      }
      ctx.fillRect(r.x, r.y, 1, 6);
    }
    // the glass roof, three panels
    for (let i = 0; i < lanes; i++) {
      rect(ctx, i * lw + 4, 0, lw - 8, hitY, '#8fb8d018');
      rect(ctx, i * lw + 4, 0, 2, hitY, '#8fb8d055');
    }
    rect(ctx, 0, hitY - 2, W, 6, '#b8c4d6');
    rect(ctx, 0, hitY + 4, W, 4, '#59647a');
    // the two of them under the shelter
    drawChar(ctx, 'clem', 0, 6, W / 2 - 72, H - 150, 1.6);
    drawChar(ctx, 'sam', 0, 6, W / 2 - 30, H - 150, 1.6);
    rect(ctx, W * 0.2, H - 56, W * 0.6, 8, '#6e4c38');
    // drops
    for (const n of notes) {
      if (n.hit) continue;
      const k = 1 - (n.t - t) / fall;
      if (k < 0 || k > 1.25) continue;
      const x = n.lane * lw + lw / 2;
      const y = k * hitY;
      rect(ctx, x - 5, y - 10, 10, 12, '#9fd0ff');
      rect(ctx, x - 3, y - 16, 6, 6, '#9fd0ff');
      rect(ctx, x - 1, y - 20, 2, 4, '#9fd0ff');
      rect(ctx, x - 3, y - 8, 2, 4, '#ffffff');
    }
    for (const f of flash) {
      f.t += dt;
      const x = f.lane * lw + lw / 2;
      ctx.strokeStyle = f.ok === 2 ? `rgba(255,211,77,${1 - f.t * 3})` : f.ok === 1 ? `rgba(200,230,255,${1 - f.t * 3})` : `rgba(255,120,140,${1 - f.t * 3})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 10 - f.t * 60, hitY - 4 - f.t * 12, 20 + f.t * 120, 8 + f.t * 24);
    }
    while (flash.length && flash[0].t > 0.35) flash.shift();
    mg.setHud(`<span class="mg-score">${combo > 1 ? '×' + combo : '♪'}</span>`);
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(12);
    for (let i = 0; i < lanes; i++) ctx.fillText('▼', i * lw + lw / 2 - 5, hitY + 26);
    if (t > tt + 0.6) {
      const k = score / (total * 2);
      const stars = k >= 0.8 ? 3 : k >= 0.5 ? 2 : 1;
      mg.end(stars, stars === 3 ? 'En rythme' : 'Ploc', `Meilleure série : ${best}. ${Math.round(k * 100)} % de justesse.`);
    }
  });
  return mg.done;
}
