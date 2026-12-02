/**
 * Weldom Express: five riddles, sixteen items on the shelves, fifty seconds.
 * Find the object each riddle points to. Wrong taps cost a little time.
 */
import ITEMS from '../game/items.json';
import { sound } from '../engine/audio';
import { stage } from '../engine/stage';
import { esc, h } from '../engine/util';

const RIDDLES: { id: string; text: string; win: string }[] = [
  { id: 'rateau', text: 'Pour se prendre un râteau.', win: 'Raté pour toi, c\'est déjà dans la poche.' },
  { id: 'pelle', text: 'Pour rouler une pelle. Au sens propre.', win: 'Au sens figuré, on verra plus tard.' },
  { id: 'echelle', text: 'Pour monter au septième ciel.', win: 'Sept marches seulement ? Facile.' },
  { id: 'horloge', text: 'Parce qu\'on n\'a pas vu l\'heure passer.', win: 'Toujours pas, d\'ailleurs.' },
  { id: 'seau', text: 'Pour quand tu vas pleurer de rire.', win: 'Il va servir, celui-là.' },
];
const WRONG = ['Ça, c\'est pas romantique du tout.', 'Non. Même pas en rêve.', 'Sam, sérieux ?', 'Ça ne rentre pas dans la devinette.'];
const CELL = 48;

export function weldomGame(): Promise<number> {
  return new Promise((resolve) => {
    const wrap = h('div', 'mg weldom');
    const ids = [...(ITEMS as string[])].sort(() => Math.random() - 0.5);
    wrap.innerHTML = `<div class="mg-top"><b>Weldom Express</b><span class="mg-time">50</span></div>
<p class="mg-rule">Trouve dans les rayons l'objet qui répond à chaque devinette.</p>
<ol class="riddles">${RIDDLES.map((r) => `<li data-r="${r.id}">${esc(r.text)}</li>`).join('')}</ol>
<div class="shelves">${ids
      .map((id) => `<button class="item" data-id="${id}" style="background-image:url('sprites/items.png');background-position:-${(ITEMS as string[]).indexOf(id) * CELL * 1.5}px 0" aria-label="${id}"></button>`)
      .join('')}</div>
<p class="mg-say" aria-live="polite"></p>`;
    stage.ui.append(wrap);
    let left = 50;
    let found = 0;
    const timeEl = wrap.querySelector('.mg-time') as HTMLElement;
    const sayEl = wrap.querySelector('.mg-say') as HTMLElement;
    const line = (t: string) => {
      sayEl.textContent = t;
      sayEl.classList.remove('on');
      void sayEl.offsetWidth;
      sayEl.classList.add('on');
    };
    const timer = window.setInterval(() => {
      left = Math.max(0, left - 1);
      timeEl.textContent = String(left);
      timeEl.classList.toggle('low', left <= 10);
      if (left === 0) finish();
    }, 1000);
    let over = false;
    const finish = () => {
      if (over) return;
      over = true;
      clearInterval(timer);
      const stars = found === 5 && left >= 20 ? 3 : found === 5 ? 2 : 1;
      setTimeout(() => {
        wrap.innerHTML = `<div class="mg-end"><b>${found === 5 ? 'Tout trouvé !' : 'Temps écoulé'}</b><p class="mg-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${found} / 5 objets · ${left} s restantes</p><button class="big-b">Continuer</button></div>`;
        sound.sfx(stars === 3 ? 'success' : 'pick');
        wrap.querySelector('button')!.addEventListener('click', () => {
          sound.sfx('tap');
          wrap.classList.add('out');
          setTimeout(() => wrap.remove(), 300);
          resolve(stars);
        });
      }, 700);
    };
    wrap.querySelectorAll('.item').forEach((b) =>
      b.addEventListener('click', () => {
        if (over) return;
        const id = (b as HTMLElement).dataset.id!;
        const r = RIDDLES.find((x) => x.id === id);
        const li = r && wrap.querySelector(`[data-r="${id}"]`);
        if (r && li && !li.classList.contains('ok')) {
          li.classList.add('ok');
          b.classList.add('got');
          found++;
          sound.sfx('pick');
          line(r.win);
          if (found === 5) finish();
        } else {
          left = Math.max(0, left - 3);
          timeEl.textContent = String(left);
          sound.sfx('error');
          b.classList.remove('nope');
          void (b as HTMLElement).offsetWidth;
          b.classList.add('nope');
          line(WRONG[Math.floor(Math.random() * WRONG.length)]);
        }
      }),
    );
  });
}
