/**
 * Appel sous la couette (chapter 4): at the boarding school, after lights out, Sam stays on the phone
 * with Clem under the blanket. Hold to keep the call going; let go before the supervisor's torch
 * sweeps over the bed. The light under the door warns you.
 */
import { sound } from '../engine/audio';
import { Mg, PX_FONT, rect } from './kit';

const LINES = ['Tu dors ?', 'Non. Et toi ?', 'Raconte ta journée.', 'Mon prof de SES m\'a encore regardée bizarre.', 'Tu me manques.',
  'Il reste combien de jours avant vendredi ?', 'Quatre. Et demi.', 'Couvre-toi bien.', 'Toi aussi.', 'Bonne nuit bibou.'];

export async function couetteGame(): Promise<number> {
  const mg = new Mg({ title: 'Appel sous la couette', cls: 'mg-night', rule: 'Garde le doigt appuyé pour rester au téléphone avec elle. Quand la lumière passe sous la porte, lâche : le surveillant arrive avec sa lampe.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  let hold = false, call = 0, strikes = 0, t = 0, line = 0, lineT = 0;
  // the supervisor: 'off' → 'steps' (light under the door) → 'beam' (the torch sweeps) → 'off'
  let state: 'off' | 'steps' | 'beam' = 'off', st = 3.5, beamX = 0, caught = 0;
  const press = () => (hold = true);
  const release = () => (hold = false);
  mg.cv.addEventListener('pointerdown', press);
  mg.cv.addEventListener('pointerup', release);
  mg.cv.addEventListener('pointercancel', release);
  mg.cv.addEventListener('pointerleave', release);
  await mg.intro();
  mg.say('23 h 40. Extinction des feux depuis longtemps.');
  const bedX = W * 0.28, bedY = H * 0.6;
  mg.loop((dt) => {
    t += dt;
    // supervisor rounds
    st -= dt;
    if (state === 'off' && st <= 0) {
      state = 'steps';
      st = 1.2 + Math.random() * 0.6;
      sound.sfx('blip');
    } else if (state === 'steps' && st <= 0) {
      state = 'beam';
      st = 2.4;
      beamX = W;
    } else if (state === 'beam') {
      beamX -= (W * 1.3 / 2.4) * dt;
      if (st <= 0) {
        state = 'off';
        st = 2.5 + Math.random() * 3;
      }
      const onBed = Math.abs(beamX - bedX) < W * 0.18;
      if (onBed && hold && caught <= 0) {
        strikes++;
        caught = 1.6;
        call = Math.max(0, call - 12);
        sound.sfx('error');
        mg.say(['« Sam ! Le portable ! »', '« Je t\'ai vu, Sam. »', '« Dernier avertissement. »'][Math.min(2, strikes - 1)]);
      }
    }
    caught = Math.max(0, caught - dt);
    if (hold && caught <= 0) {
      call = Math.min(100, call + dt * 3.2);
      lineT += dt;
      if (lineT > 3.2) {
        lineT = 0;
        line = (line + 1) % LINES.length;
      }
    }
    // ---- draw: the dark room, bunk beds, the door
    rect(ctx, 0, 0, W, H, '#0c0e1c');
    rect(ctx, 0, H * 0.72, W, H * 0.28, '#151a2e');
    // window with the moon
    rect(ctx, W * 0.42, H * 0.08, 70, 60, '#3a3046');
    rect(ctx, W * 0.42 + 4, H * 0.08 + 4, 62, 52, '#1a2450');
    rect(ctx, W * 0.42 + 42, H * 0.08 + 12, 12, 12, '#f4eccc');
    rect(ctx, W * 0.42 + 46, H * 0.08 + 10, 12, 12, '#1a2450');
    // bunks
    for (const bx of [W * 0.06, W * 0.62]) {
      rect(ctx, bx, H * 0.3, W * 0.3, 10, '#4a3428');
      rect(ctx, bx, H * 0.3 + 10, W * 0.3, 26, '#2a3a5a');
      rect(ctx, bx + 6, H * 0.3 + 4, 26, 12, '#d8d0c4');
      rect(ctx, bx, H * 0.3, 6, H * 0.42, '#4a3428');
      rect(ctx, bx + W * 0.3 - 6, H * 0.3, 6, H * 0.42, '#4a3428');
    }
    // the sleeping roommate (zzz)
    ctx.fillStyle = '#8890b0';
    ctx.font = PX_FONT(12);
    ctx.fillText('z', W * 0.72 + Math.sin(t * 2) * 3, H * 0.27 - ((t * 10) % 14));
    // Sam's bed: the blanket mound, the phone glow when on call
    rect(ctx, bedX - W * 0.16, bedY, W * 0.32, 16, '#4a3428');
    rect(ctx, bedX - W * 0.16, bedY - 22, W * 0.32, 24, '#3a5a8a');
    rect(ctx, bedX - W * 0.15, bedY - 30, W * 0.18, 10, '#3a5a8a');
    rect(ctx, bedX + W * 0.06, bedY - 26, 24, 14, '#d8d0c4');
    if (hold && caught <= 0) {
      ctx.fillStyle = 'rgba(140,200,255,0.25)';
      ctx.beginPath();
      ctx.arc(bedX - 10, bedY - 24, 30 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
      ctx.fill();
      rect(ctx, bedX - 16, bedY - 30, 10, 14, '#bfe4ff');
    }
    // the door and its light
    rect(ctx, W - 40, H * 0.36, 34, H * 0.36, '#2a2232');
    const lit = state === 'steps' ? 0.6 + Math.sin(t * 20) * 0.2 : state === 'beam' ? 1 : 0.06;
    rect(ctx, W - 40, H * 0.72 - 4, 34, 4, `rgba(255,220,140,${lit})`);
    if (state === 'beam') {
      ctx.fillStyle = 'rgba(255,236,170,0.22)';
      ctx.beginPath();
      ctx.moveTo(W - 30, H * 0.5);
      ctx.lineTo(beamX - 50, H * 0.42);
      ctx.lineTo(beamX + 50, H * 0.85);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,236,170,0.35)';
      ctx.beginPath();
      ctx.ellipse(beamX, H * 0.62, 50, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // her words, the call gauge, the strikes
    if (hold && caught <= 0) {
      ctx.font = PX_FONT(14);
      const s = LINES[line];
      const tw = ctx.measureText(s).width;
      rect(ctx, bedX - 4, bedY - 80, tw + 16, 26, '#fff6df');
      ctx.fillStyle = '#2a1a33';
      ctx.fillText(s, bedX + 4, bedY - 62);
    }
    rect(ctx, 14, 12, W - 28, 14, '#1b1420');
    rect(ctx, 16, 14, (W - 32) * (call / 100), 10, '#7fd0ff');
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(10);
    ctx.fillText('Appel en cours', 20, 23);
    ctx.fillText('✕'.repeat(strikes), W - 50, 44);
    if (call >= 100) {
      const stars = strikes === 0 ? 3 : strikes === 1 ? 2 : 1;
      mg.end(stars, 'Bonne nuit', strikes ? `Le surveillant t\'a vu ${strikes} fois. Il fera semblant d\'avoir oublié.` : 'Pas vu, pas pris. Elle s\'est endormie au téléphone.');
    }
  });
  return mg.done;
}
