/**
 * Plouf (chapter 5): bomb contest in the pool at Mallemort. Tap when the jump gauge is at the top,
 * then tap again at the right moment to tuck in. The bigger the splash, the better.
 * Sam wins anyway. He always does. (Until the snow chapter.)
 */
import { sound } from '../engine/audio';
import { Mg, drawChar, PX_FONT, rect } from './kit';

export async function ploufGame(): Promise<{ stars: number; best: number }> {
  const mg = new Mg({ title: 'Plouf', cls: 'mg-gold', rule: 'Concours de bombes, trois essais. Touche quand la jauge est au maximum pour sauter, puis touche encore juste avant l\'eau pour te mettre en boule.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const waterY = H * 0.62;
  let phase: 'gauge' | 'air' | 'splash' | 'next' = 'gauge';
  let g = 0, gdir = 1, power = 0, y = 0, vy = 0, x = 0, tuck = false, tuckOk = 0, splash = 0, st = 0, tries = 0, best = 0, t = 0;
  const results: number[] = [];
  const drops: { x: number; y: number; vx: number; vy: number }[] = [];
  const reset = () => {
    phase = 'gauge';
    g = 0;
    tuck = false;
    tuckOk = 0;
    x = W * 0.2;
    y = H * 0.3;
  };
  reset();
  mg.cv.addEventListener('pointerdown', () => {
    if (phase === 'gauge') {
      power = g;
      phase = 'air';
      vy = -260 - power * 200;
      sound.sfx('whoosh');
    } else if (phase === 'air' && !tuck) {
      tuck = true;
      const dist = (waterY - y) / H;
      tuckOk = Math.max(0, 1 - Math.abs(dist - 0.08) * 6);
      sound.sfx('tap');
    }
  });
  await mg.intro();
  mg.say('Sam a déjà fait sa bombe. 4,6 mètres. Il le dit à tout le monde.');
  mg.loop((dt) => {
    t += dt;
    if (phase === 'gauge') {
      g += gdir * dt * 1.6;
      if (g > 1) { g = 1; gdir = -1; }
      if (g < 0) { g = 0; gdir = 1; }
    } else if (phase === 'air') {
      vy += 700 * dt;
      y += vy * dt;
      x += (60 + power * 60) * dt;
      if (y >= waterY - 20) {
        phase = 'splash';
        splash = 1.5 + power * 1.6 + (tuck ? tuckOk * 2 : -0.4);
        splash = Math.max(0.8, Math.round(splash * 10) / 10);
        results.push(splash);
        best = Math.max(best, splash);
        tries++;
        sound.sfx('success');
        for (let i = 0; i < 40 + splash * 20; i++) drops.push({ x, y: waterY, vx: (Math.random() - 0.5) * 220 * splash / 2, vy: -Math.random() * 260 * splash / 2 - 80 });
        mg.say(`Éclaboussure : ${splash.toFixed(1).replace('.', ',')} m. ${splash >= 4.5 ? 'Énorme !' : splash >= 3 ? 'Pas mal.' : 'Un petit plouf.'}`);
        st = 1.8;
      }
    } else if (phase === 'splash') {
      st -= dt;
      if (st <= 0) {
        if (tries >= 3) {
          phase = 'next';
          const sam = Math.round((best + 0.1) * 10) / 10;
          const stars = best >= 4.5 ? 3 : best >= 3.2 ? 2 : 1;
          mg.end(stars, 'Sam gagne. Encore.', `Toi : ${best.toFixed(1).replace('.', ',')} m. Sam : ${sam.toFixed(1).replace('.', ',')} m. Il a dix centimètres d'avance. Il a toujours dix centimètres d'avance.`);
        } else reset();
      }
    }
    for (const d of drops) {
      d.vy += 600 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].y > waterY + 10) drops.splice(i, 1);
    // ---- draw: blue sky, the house wall, the diving board, the pool
    const sky = ctx.createLinearGradient(0, 0, 0, waterY);
    sky.addColorStop(0, '#7cc4ea');
    sky.addColorStop(1, '#cbe9f6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, waterY);
    rect(ctx, W * 0.55, H * 0.12, W * 0.5, waterY - H * 0.12, '#e09a7c');
    rect(ctx, W * 0.55, H * 0.12, W * 0.5, 10, '#b0533c');
    for (let i = 0; i < 2; i++) rect(ctx, W * 0.62 + i * 60, H * 0.22, 30, 34, '#5a8a6a');
    rect(ctx, 0, H * 0.3 + 40, W * 0.3, 8, '#f0f0f0');
    rect(ctx, W * 0.04, H * 0.3 + 48, 10, waterY - H * 0.3 - 48, '#9aa0a8');
    const wg = ctx.createLinearGradient(0, waterY, 0, H);
    wg.addColorStop(0, '#46aed8');
    wg.addColorStop(1, '#1e6a9a');
    ctx.fillStyle = wg;
    ctx.fillRect(0, waterY, W, H - waterY);
    for (let i = 0; i < 12; i++) rect(ctx, ((i * 53 + t * 20) % W), waterY + 10 + (i * 17) % (H - waterY - 20), 14, 2, '#a8e4f8');
    rect(ctx, 0, waterY - 4, W, 6, '#f2f0ea');
    // Clem
    if (phase !== 'splash' && phase !== 'next') {
      if (tuck) {
        ctx.fillStyle = '#f4b9c8';
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        rect(ctx, x - 6, y - 16, 12, 6, '#dcbd6e');
      } else drawChar(ctx, 'clem_ete', phase === 'gauge' ? 0 : 2, 3, x - 32, y - 52, 1);
    }
    for (const d of drops) rect(ctx, d.x, d.y, 4, 4, '#dff6ff');
    // gauge
    if (phase === 'gauge') {
      rect(ctx, W - 40, H * 0.1, 18, H * 0.4, '#1b1420');
      rect(ctx, W - 37, H * 0.1 + 3 + (H * 0.4 - 6) * (1 - g), 12, (H * 0.4 - 6) * g, g > 0.9 ? '#ffd34d' : '#ff8fab');
    }
    ctx.fillStyle = '#2a1a33';
    ctx.font = PX_FONT(13);
    ctx.fillText(`Essai ${Math.min(3, tries + 1)} / 3 · Meilleur ${best.toFixed(1).replace('.', ',')} m`, 10, 20);
  });
  return mg.done.then((stars) => ({ stars, best }));
}
