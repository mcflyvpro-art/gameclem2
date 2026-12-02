/**
 * Petits papiers (chapter 3): the notes they slipped to each other, torn in two.
 * Turn the papers over two by two and put each phrase back together.
 */
import { sound } from '../engine/audio';
import { esc } from '../engine/util';
import { Mg } from './kit';

const PAIRS: [string, string][] = [
  ['Bibs', 'Bibou'],
  ['Couvre-toi', 'bien'],
  ['Comme un phare', 'au milieu de l\'océan'],
  ['On verra.', 'C\'est tout vu.'],
  ['Ligne', '86'],
  ['Rose', 'blanche'],
];

export async function papiersGame(): Promise<number> {
  const mg = new Mg({ title: 'Petits papiers', cls: 'mg-gold', rule: 'Vos petits mots, déchirés en deux. Retourne les papiers deux par deux et recolle chaque phrase.', tall: 0.02 });
  mg.cv.remove();
  const grid = document.createElement('div');
  grid.className = 'papiers';
  const cards = PAIRS.flatMap(([a, b], i) => [{ t: a, p: i }, { t: b, p: i }]).sort(() => Math.random() - 0.5);
  grid.innerHTML = cards.map((c, i) => `<button class="papier" data-i="${i}"><span>${esc(c.t)}</span></button>`).join('');
  (mg.wrap.querySelector('.mg-stage') as HTMLElement).append(grid);
  await mg.intro();
  let open: number[] = [], moves = 0, found = 0, busy = false;
  mg.setHud(`<span class="mg-score">0</span>`);
  {
    grid.querySelectorAll('.papier').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number((b as HTMLElement).dataset.i);
        if (busy || open.includes(i) || b.classList.contains('ok')) return;
        sound.sfx('tap');
        b.classList.add('up');
        open.push(i);
        if (open.length < 2) return;
        moves++;
        mg.setHud(`<span class="mg-score">${moves}</span>`);
        const [x, y] = open;
        const bx = grid.children[x] as HTMLElement, by = grid.children[y] as HTMLElement;
        if (cards[x].p === cards[y].p) {
          sound.sfx('pick');
          bx.classList.add('ok');
          by.classList.add('ok');
          mg.say(`${cards[x].p === cards[y].p ? PAIRS[cards[x].p].join(' ') : ''}`);
          open = [];
          found++;
          if (found === PAIRS.length) {
            const stars = moves <= 9 ? 3 : moves <= 13 ? 2 : 1;
            setTimeout(() => mg.end(stars, 'Tous recollés', `${moves} essais. Elle les a gardés, tous.`), 600);
          }
        } else {
          busy = true;
          setTimeout(() => {
            bx.classList.remove('up');
            by.classList.remove('up');
            open = [];
            busy = false;
          }, 750);
        }
      }),
    );
  }
  return mg.done;
}
