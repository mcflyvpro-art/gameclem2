/**
 * Le courage (chapter 2, Sam's head): doubts fall like rain drops. Pop them before they soak in,
 * let the good thoughts reach him. The 86 comes up the street... and is late, of course.
 */
import { sound } from '../engine/audio';
import { Mg, drawChar, PX_FONT, rect } from './kit';

const DOUBTS = ['Et si elle veut pas ?', 'Kebab à midi…', 'Cheveux trempés', 'Et si le bus arrive ?', 'Elle va rire. Mal.',
  'Un mois, c\'est trop tôt ?', 'Et si je rate ?', 'Tout le lycée regarde', 'Chien mouillé', 'Haleine ?'];
const GOOD = ['Elle est restée', 'Elle rit à tes blagues', 'Elle a raté son bus', 'Tu lui plais, idiot'];

interface Drop { x: number; y: number; vy: number; good: boolean; text: string; w: number; dead: number }

export async function courageGame(): Promise<number> {
  const mg = new Mg({ title: 'Le courage', cls: 'mg-rain', rule: 'Dans la tête de Sam, les doutes tombent comme la pluie. Touche-les pour les éclater avant qu\'ils ne le noient. Les pensées en cœur, laisse-les tomber : elles donnent du courage.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const headY = H - 128;
  let courage = 25;
  let bus = 0;
  let late = false;
  let t = 0;
  let next = 0.4;
  let popped = 0;
  const drops: Drop[] = [];
  const fx: { x: number; y: number; t: number; c: string }[] = [];
  const rain = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 260 + Math.random() * 160 }));
  ctx.font = PX_FONT(12);

  const spawn = () => {
    const good = Math.random() < 0.28;
    const text = good ? GOOD[Math.floor(Math.random() * GOOD.length)] : DOUBTS[Math.floor(Math.random() * DOUBTS.length)];
    ctx.font = PX_FONT(12);
    const w = ctx.measureText(text).width + 14;
    drops.push({ x: 8 + Math.random() * (W - w - 16), y: -30, vy: 46 + Math.random() * 30 + t * 0.6, good, text, w, dead: 0 });
  };

  mg.cv.addEventListener('pointerdown', (e) => {
    const p = mg.pos(e);
    for (const d of drops) {
      if (d.dead) continue;
      if (p.x >= d.x - 6 && p.x <= d.x + d.w + 6 && p.y >= d.y - 24 && p.y <= d.y + 14) {
        d.dead = 1;
        if (d.good) {
          sound.sfx('error');
          mg.say('Non, garde celle-là !');
        } else {
          sound.sfx('blip');
          courage = Math.min(100, courage + 6);
          popped++;
          fx.push({ x: d.x + d.w / 2, y: d.y, t: 0, c: '#9fd0ff' });
        }
        return;
      }
    }
  });

  await mg.intro();
  mg.say('Elle est là. Sous l\'abribus. Lui aussi.');

  const draw = () => {
    // street in the rain
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b3550');
    g.addColorStop(0.55, '#3e4a66');
    g.addColorStop(1, '#262c3e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // buildings in the back
    for (let i = 0; i < 7; i++) rect(ctx, i * (W / 6) - 10, 70 + (i % 3) * 14, W / 6 - 6, H * 0.4, i % 2 ? '#323b55' : '#2d3650');
    for (let i = 0; i < 14; i++) rect(ctx, 12 + i * 26, 96 + (i % 4) * 22, 8, 10, (i * 7) % 3 ? '#e8c87a55' : '#e8c87a22');
    // the road, wet, and the bus coming up the street
    rect(ctx, 0, H * 0.58, W, H * 0.42, '#30364a');
    for (let x = 0; x < W; x += 34) rect(ctx, x, H * 0.7, 18, 3, '#7a809366');
    const bs = 0.25 + bus * 0.75;
    const bx = W * 0.55 + bus * W * 0.1, by = H * 0.58 - 40 * bs;
    rect(ctx, bx, by, 110 * bs, 42 * bs, '#e8e8e2');
    rect(ctx, bx, by + 26 * bs, 110 * bs, 6 * bs, '#2878c8');
    rect(ctx, bx + 6 * bs, by + 6 * bs, 98 * bs, 14 * bs, '#4a6a88');
    rect(ctx, bx + 80 * bs, by - 4 * bs, 26 * bs, 6 * bs, '#141418');
    ctx.fillStyle = '#ffbe3c';
    ctx.font = PX_FONT(Math.max(8, Math.round(10 * bs)));
    ctx.fillText('86', bx + 84 * bs, by + 1 * bs);
    rect(ctx, bx + 104 * bs, by + 30 * bs, 6 * bs, 5 * bs, '#ffe9a0');
    // rain streaks
    ctx.fillStyle = '#c8dcf066';
    for (const r of rain) ctx.fillRect(r.x, r.y, 1, 7);
    // Sam, soaked
    drawChar(ctx, 'sam', 0, 6, W / 2 - 64, headY - 22, 2);
    // the gauge
    rect(ctx, 14, 12, W - 28, 16, '#1b1420');
    rect(ctx, 16, 14, (W - 32) * (courage / 100), 12, courage >= 100 ? '#ffd34d' : '#ff7a99');
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(11);
    ctx.fillText('Courage', 20, 25);
    // drops
    for (const d of drops) {
      if (d.dead) continue;
      ctx.font = PX_FONT(12);
      rect(ctx, d.x, d.y - 18, d.w, 20, d.good ? '#ff8fab' : '#1b2234');
      rect(ctx, d.x + 2, d.y - 16, d.w - 4, 16, d.good ? '#ffd0dc' : '#46597e');
      ctx.fillStyle = d.good ? '#5a1830' : '#e8f0ff';
      ctx.fillText(d.text, d.x + 7, d.y - 4);
      // the drop tail
      rect(ctx, d.x + d.w / 2 - 2, d.y + 2, 4, 6, d.good ? '#ff8fab' : '#46597e');
      rect(ctx, d.x + d.w / 2 - 1, d.y + 8, 2, 4, d.good ? '#ff8fab' : '#46597e');
    }
    for (const f of fx) {
      ctx.strokeStyle = `rgba(200,230,255,${1 - f.t * 2})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x - f.t * 40, f.y - f.t * 16, f.t * 80, f.t * 32);
    }
  };

  mg.loop((dt) => {
    t += dt;
    next -= dt;
    if (next <= 0) {
      spawn();
      next = Math.max(0.55, 1.05 - t * 0.012);
    }
    if (!late) {
      bus = Math.min(1, t / 34);
      if (bus >= 0.92 && courage < 100) {
        late = true;
        mg.say('Le 86 s\'arrête au feu. En retard. Merci la ligne.');
      }
    }
    for (const r of rain) {
      r.y += r.v * dt;
      if (r.y > H) {
        r.y = -10;
        r.x = Math.random() * W;
      }
    }
    for (const d of drops) {
      if (d.dead) continue;
      d.y += d.vy * dt;
      if (d.y >= headY) {
        d.dead = 1;
        if (d.good) {
          courage = Math.min(100, courage + 12);
          sound.sfx('heart');
          mg.say(d.text + '.');
        } else {
          courage = Math.max(0, courage - 7);
          sound.sfx('error');
          mg.say(d.text);
        }
      }
    }
    for (const f of fx) f.t += dt;
    while (fx.length && fx[0].t > 0.5) fx.shift();
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].dead) drops.splice(i, 1);
    draw();
    if (courage >= 100) {
      const stars = t < 26 ? 3 : t < 40 ? 2 : 1;
      mg.end(stars, 'Il y va.', `${popped} doutes éclatés en ${Math.round(t)} secondes.`);
    }
  });
  return mg.done;
}
