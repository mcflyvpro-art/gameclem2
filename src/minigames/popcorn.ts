/**
 * Soirée télé (chapter 5): Sam throws popcorn, Clem catches it in her bowl (drag left and right).
 * Bianca jumps in from the side and steals whatever she can.
 */
import { sound } from '../engine/audio';
import { Mg, PX_FONT, drawChar, img, rect } from './kit';

interface Kernel { x: number; y: number; vx: number; vy: number; gone: boolean }

export async function popcornGame(film: string): Promise<number> {
  const mg = new Mg({ title: 'Soirée télé', cls: 'mg-night', rule: `${film}. Sam lance le pop-corn, tu le rattrapes dans le bol (fais glisser le doigt). Attention à Bianca : elle vole tout.` });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  let bowl = W / 2, caught = 0, stolen = 0, t = 0, next = 0.5;
  const ks: Kernel[] = [];
  // Bianca: waits off screen, then leaps for a kernel
  const dog = { x: -40, y: H - 70, vx: 0, vy: 0, state: 'wait' as 'wait' | 'leap' | 'back', cd: 3 };
  const move = (e: PointerEvent) => (bowl = Math.max(30, Math.min(W - 30, mg.pos(e).x)));
  mg.cv.addEventListener('pointerdown', move);
  mg.cv.addEventListener('pointermove', move);
  await mg.intro();
  mg.say('Bianca fait semblant de dormir.');
  const dogImg = img('sprites/bianca.png');
  mg.loop((dt) => {
    t += dt;
    next -= dt;
    if (next <= 0 && t < 28) {
      ks.push({ x: W * 0.22 + Math.random() * W * 0.06, y: H - 120, vx: 60 + Math.random() * 140, vy: -360 - Math.random() * 120, gone: false });
      next = Math.max(0.28, 0.6 - t * 0.012);
    }
    for (const k of ks) {
      if (k.gone) continue;
      k.vy += 520 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.x > W - 6 || k.x < 6) k.vx *= -1;
      if (k.vy > 0 && k.y > H - 52 && k.y < H - 36 && Math.abs(k.x - bowl) < 32) {
        k.gone = true;
        caught++;
        if (caught % 5 === 0) sound.sfx('pick');
      } else if (k.y > H) k.gone = true;
    }
    // Bianca
    dog.cd -= dt;
    if (dog.state === 'wait' && dog.cd <= 0) {
      const target = ks.find((k) => !k.gone && k.vy < 0);
      if (target) {
        dog.state = 'leap';
        dog.x = Math.random() < 0.5 ? -30 : W + 30;
        dog.vx = (target.x - dog.x) / 0.8;
        dog.vy = -380;
        dog.y = H - 60;
      }
    } else if (dog.state === 'leap') {
      dog.vy += 600 * dt;
      dog.x += dog.vx * dt;
      dog.y += dog.vy * dt;
      for (const k of ks)
        if (!k.gone && Math.hypot(k.x - dog.x, k.y - dog.y) < 26) {
          k.gone = true;
          stolen++;
          mg.say(['Bianca : +1.', 'Bianca ne regrette rien.', 'Elle a l\'air fière d\'elle.', 'Encore Bianca.'][stolen % 4]);
        }
      if (dog.y > H - 60 && dog.vy > 0) {
        dog.state = 'wait';
        dog.cd = 1.6 + Math.random() * 2;
        dog.x = -60;
      }
    }
    // ---- draw: Sam's bedroom at night, lit by the TV
    const glow = 0.5 + Math.sin(t * 3) * 0.08 + Math.sin(t * 11) * 0.04;
    rect(ctx, 0, 0, W, H, '#1d1830');
    rect(ctx, 0, 0, W, H * 0.62, '#2a2440');
    for (let x = 0; x < W; x += 24) rect(ctx, x, 0, 2, H * 0.62, '#241f38');
    rect(ctx, 0, H * 0.62, W, 4, '#3a3050');
    // posters and a shelf
    rect(ctx, W * 0.06, H * 0.08, 34, 46, '#c8a03c');
    rect(ctx, W * 0.06 + 4, H * 0.08 + 4, 26, 30, '#3a2a20');
    rect(ctx, W * 0.24, H * 0.1, 30, 40, '#2a2a34');
    rect(ctx, W * 0.24 + 6, H * 0.1 + 8, 18, 18, '#e8e0d0');
    // the TV on its stand, and its light on the room
    const tx = W * 0.5, ty = H * 0.16, tw = W * 0.44, th = H * 0.24;
    rect(ctx, tx + tw / 2 - 30, ty + th + 6, 60, H * 0.62 - ty - th - 6, '#3a2a20');
    rect(ctx, tx - 4, ty - 4, tw + 8, th + 8, '#101018');
    const sc = `rgb(${Math.round(80 + 70 * glow)},${Math.round(110 + 60 * glow)},${Math.round(190 * glow + 50)})`;
    rect(ctx, tx, ty, tw, th, sc);
    rect(ctx, tx + 10, ty + th * 0.55, tw * 0.3, th * 0.3, '#ffffff22');
    ctx.fillStyle = `rgba(120,170,255,${0.12 * glow})`;
    ctx.beginPath();
    ctx.moveTo(tx, ty + th);
    ctx.lineTo(tx + tw, ty + th);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    // the sofa, Sam throwing from it
    rect(ctx, 0, H - 92, W * 0.42, 30, '#7a2c3c');
    rect(ctx, 0, H - 64, W * 0.42, 34, '#8e3848');
    drawChar(ctx, 'sam', 0, 6, W * 0.05, H - 150, 1.4);
    rect(ctx, 0, H - 30, W, 30, '#3a2a40');
    rect(ctx, 0, H - 30, W, 4, '#5a4060');
    // kernels
    for (const k of ks) if (!k.gone) {
      rect(ctx, k.x - 5, k.y - 4, 10, 8, '#fff6d8');
      rect(ctx, k.x - 3, k.y - 7, 6, 4, '#fff6d8');
      rect(ctx, k.x - 2, k.y + 2, 4, 3, '#e8c070');
    }
    // the bowl
    rect(ctx, bowl - 32, H - 50, 64, 18, '#c83c3c');
    rect(ctx, bowl - 28, H - 32, 56, 6, '#a02c2c');
    for (let i = 0; i < Math.min(14, caught); i++) rect(ctx, bowl - 26 + (i * 7) % 52, H - 54 - Math.floor(i / 7) * 5, 6, 6, '#fff6d8');
    // Bianca
    if (dogImg.complete && dog.state === 'leap') {
      const row = dog.vx > 0 ? 3 : 1;
      ctx.drawImage(dogImg, 32, row * 32, 32, 32, dog.x - 32, dog.y - 40, 64, 64);
    }
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(13);
    ctx.fillText(`Bol ${caught} · Bianca ${stolen}`, 12, 20);
    if (t > 31) {
      const stars = caught >= 32 ? 3 : caught >= 20 ? 2 : 1;
      mg.end(stars, 'Fin du film', `${caught} pop-corns dans le bol. ${stolen} dans Bianca.`);
    }
  });
  return mg.done;
}
