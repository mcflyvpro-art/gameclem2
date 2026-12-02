/**
 * Soirée sushis (chapter 6): the parents are out, the sushis are on the table, and Tahaa wants them all.
 * Tap a sushi to eat it, tap Tahaa's head to send him away before he grabs one.
 */
import { sound } from '../engine/audio';
import { Mg, PX_FONT, img, icon, rect } from './kit';

export async function sushisGame(): Promise<number> {
  const mg = new Mg({ title: 'Soirée sushis', cls: 'mg-night', rule: 'Les parents sont sortis. Touche les sushis pour les manger. Quand la tête de Tahaa apparaît au bord de la table, touche-la vite : il vole tout.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const sushiImg = new Image();
  sushiImg.src = icon('sushi', 4);
  const dog = img('sprites/tahaa.png');
  const cx = W / 2, cy = H / 2;
  const plate = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { x: cx + Math.cos(a) * W * 0.26, y: cy + Math.sin(a) * H * 0.2, state: 'here' as 'here' | 'eaten' | 'stolen' };
  });
  // Tahaa pops up at one of three places, waits, then grabs the nearest sushi
  let tahaa: { x: number; y: number; t: number; side: number } | null = null;
  let next = 1.6, t = 0, eaten = 0, stolen = 0, shoo = 0;
  const sides = [[14, cy, 3], [W - 14, cy, 1], [cx, H - 12, 0]];
  mg.cv.addEventListener('pointerdown', (e) => {
    const p = mg.pos(e);
    if (tahaa && Math.hypot(p.x - tahaa.x, p.y - tahaa.y) < 46) {
      sound.sfx('blip');
      mg.say(['Non, Tahaa !', 'TAHAA.', 'Pas les sushis !', 'Va dans ton panier !'][shoo++ % 4]);
      tahaa = null;
      next = 0.9 + Math.random() * 1.2;
      return;
    }
    for (const s of plate)
      if (s.state === 'here' && Math.hypot(p.x - s.x, p.y - s.y) < 24) {
        s.state = 'eaten';
        eaten++;
        sound.sfx('pick');
        return;
      }
  });
  await mg.intro();
  mg.say('Tahaa fait semblant de dormir sous la table.');
  mg.loop((dt) => {
    t += dt;
    next -= dt;
    if (!tahaa && next <= 0 && plate.some((s) => s.state === 'here')) {
      const [x, y, side] = sides[Math.floor(Math.random() * 3)];
      tahaa = { x, y, t: Math.max(0.65, 1.2 - t * 0.02), side };
    }
    if (tahaa) {
      tahaa.t -= dt;
      if (tahaa.t <= 0) {
        let best = plate.find((s) => s.state === 'here')!;
        for (const s of plate) if (s.state === 'here' && Math.hypot(s.x - tahaa.x, s.y - tahaa.y) < Math.hypot(best.x - tahaa.x, best.y - tahaa.y)) best = s;
        if (best) {
          best.state = 'stolen';
          stolen++;
          sound.sfx('error');
          mg.say(['Tahaa : un saumon-avocat.', 'Tahaa ne mâche même pas.', 'Il a pris le plus gros.', 'Il fait les yeux doux. Ça ne marche pas. Si.'][stolen % 4]);
        }
        tahaa = null;
        next = 0.8 + Math.random() * 1.4;
      }
    }
    // ---- draw: the table, the plate, the sushis, the dog
    rect(ctx, 0, 0, W, H, '#2a2030');
    rect(ctx, W * 0.08, H * 0.12, W * 0.84, H * 0.76, '#7a5236');
    for (let x = W * 0.08; x < W * 0.92; x += 22) rect(ctx, x, H * 0.12, 2, H * 0.76, '#6a4430');
    ctx.fillStyle = '#f4f0e8';
    ctx.beginPath();
    ctx.ellipse(cx, cy, W * 0.34, H * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a3a5a';
    ctx.lineWidth = 4;
    ctx.stroke();
    rect(ctx, cx - 14, cy - 8, 28, 16, '#3a7a3a');
    rect(ctx, cx - 6, cy - 4, 12, 8, '#f0e090');
    for (const s of plate) if (s.state === 'here' && sushiImg.complete) ctx.drawImage(sushiImg, s.x - 24, s.y - 20, 48, 40);
    // chopsticks
    rect(ctx, W * 0.14, H * 0.8, W * 0.3, 3, '#c8a070');
    rect(ctx, W * 0.14, H * 0.83, W * 0.3, 3, '#c8a070');
    if (tahaa && dog.complete) {
      const bob = Math.sin(t * 20) * 2;
      ctx.drawImage(dog, 0, tahaa.side * 32, 32, 32, tahaa.x - 40, tahaa.y - 40 + bob, 80, 80);
      ctx.fillStyle = '#fff6e6';
      ctx.font = PX_FONT(16);
      ctx.fillText('!', tahaa.x - 3, tahaa.y - 44);
    }
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(13);
    ctx.fillText(`Mangés ${eaten} · Tahaa ${stolen}`, 12, 20);
    if (plate.every((s) => s.state !== 'here')) {
      const stars = eaten >= 10 ? 3 : eaten >= 7 ? 2 : 1;
      mg.end(stars, 'Plus de sushis', `${eaten} pour vous, ${stolen} pour Tahaa. Il dit qu'il n'a rien mangé.`);
    }
  });
  return mg.done;
}
