/**
 * The family games of chapter 7 (the 18th birthday near Nancy):
 *  - anecdoteGame: Grandma tells a story with no end. Nod (« Ah oui ? ») each time she pauses.
 *  - tricheGame: the other grandma cheats at cards. Catch her when a card slides out of her sleeve.
 *  - quizGame: Sébastien's questions. Five answers to be taken « en respect ».
 *  - bougiesGame: eighteen candles to blow out with the finger, before running out of breath.
 */
import { sound } from '../engine/audio';
import { esc } from '../engine/util';
import { Mg, PX_FONT, drawChar, rect } from './kit';

// ------------------------------------------------------------ the endless anecdote

const STORY = [
  'Alors, c\'était en quatre-vingt-sept…', 'Non, quatre-vingt-huit.', 'Bref, j\'étais chez la cousine de Monique,',
  'tu sais, Monique, celle qui avait le chien qui aboyait que le mardi.', 'Et donc on part au marché,', 'mais pas le marché du samedi, celui du jeudi,',
  'parce que le samedi, il y avait le monsieur des fromages qui était fâché avec Raymond.', 'Enfin, ça c\'est une autre histoire.',
  'Bref, on arrive au marché,', 'et là, qui je vois ?', 'Je te le donne en mille.', 'Personne. Il n\'y avait personne.',
  'Alors on est rentrées.', 'Et donc voilà.',
];

export async function anecdoteGame(): Promise<number> {
  const mg = new Mg({ title: 'L\'anecdote', cls: 'mg-gold', tall: 0.02, rule: 'La grand-mère raconte une histoire. Elle n\'a pas de fin, mais il faut rester poli. À chaque pause, touche « Ah oui ? » au bon moment. Pas avant.' });
  mg.cv.remove();
  const box = mg.wrap.querySelector('.mg-stage') as HTMLElement;
  box.innerHTML = `<div class="anec"><div class="ppt anec-ppt" style="background-image:url('sprites/mamie_conte.png')"></div><p class="anec-t"></p>
<div class="oral-gauge"><small>Politesse</small><i><b style="width:100%"></b></i></div><button class="big-b anec-b">Ah oui ?</button></div>`;
  const tEl = box.querySelector('.anec-t') as HTMLElement, bar = box.querySelector('.oral-gauge b') as HTMLElement, btn = box.querySelector('.anec-b') as HTMLButtonElement;
  let polite = 100, pause = false, answered = false, good = 0, over = false;
  mg.done.then(() => (over = true));
  btn.addEventListener('click', () => {
    if (pause && !answered) {
      answered = true;
      good++;
      sound.sfx('pick');
      btn.classList.add('ok');
      setTimeout(() => btn.classList.remove('ok'), 300);
    } else {
      polite = Math.max(0, polite - 12);
      sound.sfx('error');
      mg.say(['« Laisse-moi finir, mon petit. »', '« Je disais quoi, moi ? »', '« Tu m\'as coupée, je reprends du début. »'][Math.floor(Math.random() * 3)]);
    }
    bar.style.width = polite + '%';
  });
  await mg.intro();
  for (let i = 0; i < STORY.length; i++) {
    if (over) return mg.done;
    const line = STORY[i];
    tEl.textContent = '';
    for (const ch of line) {
      tEl.textContent += ch;
      await new Promise((r) => setTimeout(r, 34));
    }
    if (i === STORY.length - 1) break;
    pause = true;
    answered = false;
    tEl.textContent += ' …';
    await new Promise((r) => setTimeout(r, 1100));
    pause = false;
    if (!answered) {
      polite = Math.max(0, polite - 9);
      bar.style.width = polite + '%';
      mg.say('Elle te regarde par-dessus ses lunettes.');
    }
  }
  const stars = polite >= 80 && good >= 10 ? 3 : polite >= 50 ? 2 : 1;
  mg.end(stars, 'Et donc voilà.', 'Il n\'y avait pas de chute. Il n\'y en a jamais. C\'est ça qui est génial.');
  return mg.done;
}

// ------------------------------------------------------------ the cheating grandma

export async function tricheGame(): Promise<number> {
  const mg = new Mg({ title: 'Mamie triche', cls: 'mg-gold', rule: 'Une bataille contre la grand-mère. Elle triche : parfois, une carte sort de sa manche. Touche « Triche ! » quand tu la vois. Pas quand elle ne triche pas.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const btn = document.createElement('button');
  btn.className = 'big-b mg-photo';
  btn.textContent = 'Triche !';
  mg.wrap.append(btn);
  let round = 0, caught = 0, missed = 0, wrong = 0, t = 0, rt = 0;
  let cheat = false, cheatT = 0, flagged = false;
  let me = 0, her = 0;
  const deal = () => {
    round++;
    rt = 0;
    me = 2 + Math.floor(Math.random() * 12);
    her = 2 + Math.floor(Math.random() * 12);
    cheat = Math.random() < 0.5;
    cheatT = 0.6 + Math.random() * 1.2;
    flagged = false;
  };
  btn.addEventListener('click', () => {
    if (flagged) return;
    flagged = true;
    if (cheat && rt > cheatT) {
      caught++;
      sound.sfx('success');
      mg.say(['« Moi ? Jamais. »', '« Elle était là depuis le début, cette carte. »', '« Tu as de bons yeux, toi. »', '« Bon. D\'accord. Une fois. »'][caught % 4]);
    } else {
      wrong++;
      sound.sfx('error');
      mg.say('« Tu accuses ta grand-mère ? Le jour de l\'anniversaire de sa petite-fille ? »');
    }
  });
  await mg.intro();
  deal();
  const card = (x: number, y: number, v: number, red: boolean) => {
    rect(ctx, x, y, 56, 80, '#2a1a33');
    rect(ctx, x + 2, y + 2, 52, 76, '#fffaf0');
    ctx.fillStyle = red ? '#c83c3c' : '#2a1a33';
    ctx.font = PX_FONT(22);
    const label = v > 10 ? ['V', 'D', 'R', 'A'][v - 11] : String(v);
    ctx.fillText(label, x + 14, y + 48);
  };
  mg.loop((dt) => {
    t += dt;
    rt += dt;
    // the round lasts 3 seconds
    if (rt > 3) {
      if (cheat && !flagged) {
        missed++;
        mg.say('Elle a encore gagné. Bizarrement.');
      }
      if (round >= 10) {
        const stars = caught >= 4 && wrong <= 1 ? 3 : caught >= 2 ? 2 : 1;
        mg.end(stars, 'Fin de la partie', `Triches attrapées : ${caught}. Ratées : ${missed}. Elle dit qu'elle a gagné quand même.`);
        btn.remove();
        return;
      }
      deal();
    }
    rect(ctx, 0, 0, W, H, '#3a5a3a');
    for (let i = 0; i < 40; i++) rect(ctx, (i * 53) % W, (i * 31) % H, 2, 2, '#4a6a4a');
    drawChar(ctx, 'mamie_triche', 0, 6, W / 2 - 64, 8, 2);
    // her sleeve: the card slides out when she cheats
    if (cheat && rt > cheatT) {
      const k = Math.min(1, (rt - cheatT) * 3);
      rect(ctx, W / 2 + 30, 96 + k * 30, 30, 42, '#fffaf0');
      rect(ctx, W / 2 + 30, 96 + k * 30, 30, 42, '#00000022');
      ctx.fillStyle = '#c83c3c';
      ctx.font = PX_FONT(14);
      ctx.fillText('A', W / 2 + 40, 124 + k * 30);
    }
    const herShown = cheat && rt > cheatT + 0.3 ? 14 : her;
    card(W / 2 - 28, H * 0.38, herShown, herShown % 2 === 0);
    card(W / 2 - 28, H * 0.66, me, me % 3 === 0);
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(13);
    ctx.fillText(`Manche ${round} / 10`, 12, H - 12);
  });
  return mg.done;
}

// ------------------------------------------------------------ Sébastien's questions

const QUIZ: { q: string; a: string[]; ok: number; good: string; bad: string }[] = [
  { q: 'Le premier vol du Rafale, c\'était en quelle année ?', a: ['1986', '1999', '2004'], ok: 0, good: 'Quatre-vingt-six. Comme ton bus.', bad: 'Quatre-vingt-six. Comme ton bus, pourtant.' },
  { q: 'La grande place de Nancy, elle s\'appelle comment ?', a: ['Place Stanislas', 'Place de la Comédie', 'Place Bellecour'], ok: 0, good: 'Bien.', bad: 'Stanislas. Tu y passeras demain.' },
  { q: 'Qui a écrit Le Comte de Monte-Cristo ?', a: ['Victor Hugo', 'Alexandre Dumas', 'Émile Zola'], ok: 1, good: 'Dumas. Bien.', bad: 'Dumas.' },
  { q: 'Le réalisateur de Whiplash, c\'est… ?', a: ['Damien Chazelle', 'Christopher Nolan', 'Wes Anderson'], ok: 0, good: 'Celui de La La Land aussi. Clem adore.', bad: 'Chazelle. Clem te l\'aurait dit.' },
  { q: 'Et pour qui tu votes, plus tard ?', a: ['Lisnard', 'Je réfléchis encore', 'Pour Clem'], ok: 0, good: 'Voter Lisnard. Il est cultivé, ce petit.', bad: 'Mauvaise réponse. Mais je t\'aime bien quand même.' },
];

export async function quizGame(): Promise<number> {
  const mg = new Mg({ title: 'Pris en respect', cls: 'mg-gold', tall: 0.02, rule: 'Sébastien te pose cinq questions. Dix secondes pour chacune. Il parle peu, il écoute tout.' });
  mg.cv.remove();
  const box = mg.wrap.querySelector('.mg-stage') as HTMLElement;
  box.innerHTML = `<div class="oral"><div class="oral-top"><div class="ppt oral-ppt" style="background-image:url('sprites/seb.png')"></div>
<div class="oral-gauge"><small>Temps</small><i><b style="width:100%"></b></i></div></div><p class="oral-q"></p><p class="oral-r"></p><div class="oral-a"></div></div>`;
  const q = box.querySelector('.oral-q') as HTMLElement, r = box.querySelector('.oral-r') as HTMLElement, a = box.querySelector('.oral-a') as HTMLElement;
  const bar = box.querySelector('.oral-gauge b') as HTMLElement;
  let score = 0;
  let over = false;
  mg.done.then(() => (over = true));
  await mg.intro();
  for (const item of QUIZ) {
    if (over) return mg.done;
    q.textContent = item.q;
    const pick = await new Promise<number>((go) => {
      mg.done.then(() => go(-2));
      a.innerHTML = item.a.map((x, i) => `<button class="choose-b" data-i="${i}">${esc(x)}</button>`).join('');
      a.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => go(Number((b as HTMLElement).dataset.i))));
      let left = 10;
      bar.style.width = '100%';
      const tm = setInterval(() => {
        left -= 0.1;
        bar.style.width = `${Math.max(0, left * 10)}%`;
        if (left <= 0) {
          clearInterval(tm);
          go(-1);
        }
      }, 100);
      a.addEventListener('click', () => clearInterval(tm), { once: true });
    });
    a.innerHTML = '';
    if (pick === -2) return mg.done;
    const ok = pick === item.ok;
    if (ok) score++;
    sound.sfx(ok ? 'success' : 'error');
    r.textContent = ok ? item.good : item.bad;
    await new Promise((res) => setTimeout(res, 1800));
    r.textContent = '';
  }
  const stars = score >= 5 ? 3 : score >= 3 ? 2 : 1;
  mg.end(stars, score >= 3 ? 'Pris en respect' : 'Presque', score >= 3 ? '« C\'est quelqu\'un de bien, ce garçon. » Il l\'a dit à table. Devant tout le monde.' : '« Il est gentil. » C\'est déjà ça.');
  return mg.done;
}

// ------------------------------------------------------------ eighteen candles

export async function bougiesGame(): Promise<number> {
  const mg = new Mg({ title: 'Dix-huit bougies', cls: 'mg-night', rule: 'Fais glisser le doigt sur les bougies pour les souffler. Ton souffle se vide quand tu souffles : laisse-le revenir. Et méfie-toi : Oscar a mis des bougies magiques.' });
  const { ctx } = mg;
  const W = mg.W, H = mg.H;
  const cx = W / 2, cy = H * 0.58;
  const candles = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return { x: cx + Math.cos(a) * W * 0.3, y: cy + Math.sin(a) * H * 0.1 - 30, lit: true, magic: i % 6 === 2, relight: 0 };
  });
  let breath = 1, down = false, t = 0, last: { x: number; y: number } | null = null;
  mg.cv.addEventListener('pointerdown', (e) => {
    down = true;
    last = mg.pos(e);
  });
  const up = () => {
    down = false;
    last = null;
  };
  mg.cv.addEventListener('pointerup', up);
  mg.cv.addEventListener('pointercancel', up);
  mg.cv.addEventListener('pointermove', (e) => {
    if (!down || breath <= 0.02) return;
    const p = mg.pos(e);
    const d = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0;
    breath = Math.max(0, breath - d / 900);
    for (const c of candles)
      if (c.lit && Math.hypot(c.x - p.x, c.y - 14 - p.y) < 26) {
        c.lit = false;
        sound.sfx('blip');
        if (c.magic) c.relight = 1.2;
      }
    last = p;
  });
  await mg.intro();
  mg.say('Toute la famille chante. Faux, mais avec le cœur.');
  mg.loop((dt) => {
    t += dt;
    if (!down) breath = Math.min(1, breath + dt * 0.35);
    for (const c of candles)
      if (c.relight > 0) {
        c.relight -= dt;
        if (c.relight <= 0) {
          c.lit = true;
          c.magic = Math.random() < 0.5;
          mg.say('Elle se rallume ! Oscar, sérieusement.');
        }
      }
    rect(ctx, 0, 0, W, H, '#1a1420');
    ctx.fillStyle = 'rgba(255,200,120,0.08)';
    ctx.beginPath();
    ctx.arc(cx, cy - 20, W * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // the cake
    ctx.fillStyle = '#e8e8f0';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 50, W * 0.42, H * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    rect(ctx, cx - W * 0.34, cy - 20, W * 0.68, 70, '#6a3a20');
    ctx.fillStyle = '#6a3a20';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 50, W * 0.34, H * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8e4ec';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 20, W * 0.34, H * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c84a6a';
    ctx.font = PX_FONT(16);
    ctx.fillText('Clem 18', cx - 34, cy - 14);
    for (const c of [...candles].sort((p, q) => p.y - q.y)) {
      rect(ctx, c.x - 2, c.y - 16, 5, 22, c.magic ? '#a0d0ff' : '#ffb0c8');
      if (c.lit) {
        const f = Math.sin(t * 18 + c.x) * 1.5;
        rect(ctx, c.x - 2 + f / 2, c.y - 26, 5, 8, '#ffd34d');
        rect(ctx, c.x - 1 + f / 2, c.y - 23, 3, 4, '#fff6d0');
      } else rect(ctx, c.x, c.y - 22, 1, 5, '#88888888');
    }
    // breath gauge
    rect(ctx, 14, 12, W - 28, 14, '#2a2236');
    rect(ctx, 16, 14, (W - 32) * breath, 10, breath > 0.25 ? '#8fd0ff' : '#ff8fab');
    ctx.fillStyle = '#fff6e6';
    ctx.font = PX_FONT(10);
    ctx.fillText('Souffle', 20, 23);
    const left = candles.filter((c) => c.lit).length;
    ctx.font = PX_FONT(13);
    ctx.fillText(`Bougies allumées : ${left}`, 12, H - 12);
    if (left === 0) {
      const stars = t < 14 ? 3 : t < 24 ? 2 : 1;
      mg.end(stars, 'Joyeux anniversaire', 'Dix-huit ans. Toute la famille applaudit. Ton père aussi, un peu.');
    }
  });
  return mg.done;
}
