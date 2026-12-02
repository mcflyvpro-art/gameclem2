/**
 * L'établi (chapter 6): the panier garni for Clem's father, crafted like on a 3 x 3 workbench.
 * The basket at the bottom in the middle, the ribbon on top, and in between the three things he likes.
 * Clem's hints tell which ones; the rest earns a comment.
 */
import { sound } from '../engine/audio';
import { esc } from '../engine/util';
import { Mg, icon } from './kit';

interface Item { id: string; name: string; icon: string; color: string; good: boolean; why: string }
const ITEMS: Item[] = [
  { id: 'panier', name: 'Panier en osier', icon: '🧺', color: '#c8a070', good: true, why: '' },
  { id: 'ruban', name: 'Ruban', icon: '🎀', color: '#e2557f', good: true, why: '' },
  { id: 'fromage', name: 'Fromage qui sent fort', icon: '🧀', color: '#f0d070', good: true, why: 'Il dit que ça ne sent rien. Ça sent.' },
  { id: 'chocolat', name: 'Chocolat noir 85 %', icon: '🍫', color: '#6a3a20', good: true, why: 'Le seul chocolat qu\'il accepte.' },
  { id: 'calissons', name: 'Calissons d\'Aix', icon: '◆', color: '#f4ecd8', good: true, why: 'Il en mange en cachette.' },
  { id: 'nutella', name: 'Nutella', icon: '●', color: '#8a4a20', good: false, why: 'Ça, c\'est pour moi. Pas pour lui.' },
  { id: 'bonbons', name: 'Bonbons qui piquent', icon: '✦', color: '#ff8fab', good: false, why: 'Mon père a cinquante ans, Sam.' },
  { id: 'tapenade', name: 'Tapenade', icon: '▲', color: '#3a3a30', good: false, why: 'Il trouve que ça a le goût de pneu.' },
  { id: 'saucisson', name: 'Saucisson', icon: '▬', color: '#a04a3a', good: false, why: 'Il est au régime. Officiellement.' },
];
// the recipe: ribbon top middle, the three liked things on the middle row, basket bottom middle
const RECIPE: (string | null)[] = [null, 'ruban', null, 'fromage|chocolat|calissons', 'fromage|chocolat|calissons', 'fromage|chocolat|calissons', null, 'panier', null];

export async function etabliGame(): Promise<number> {
  const mg = new Mg({ title: 'L\'établi', cls: 'mg-gold', tall: 0.02, rule: 'Un panier garni pour son père, comme sur un établi. Clem t\'a donné des indices. Pose les objets dans la grille, puis touche le résultat.' });
  mg.cv.remove();
  const box = mg.wrap.querySelector('.mg-stage') as HTMLElement;
  box.innerHTML = `<div class="craft">
<p class="craft-hint">« Mon père aime le fromage qui sent fort, le chocolat très noir et les calissons. Le panier en bas, le ruban en haut. »</p>
<div class="craft-row"><div class="craft-grid">${Array.from({ length: 9 }, (_, i) => `<button class="slot" data-i="${i}"></button>`).join('')}</div>
<span class="craft-arrow">▶</span><button class="slot slot-out" disabled></button></div>
<div class="craft-inv">${ITEMS.map((it) => `<button class="slot inv" data-id="${it.id}" title="${esc(it.name)}"><img src="${icon(it.id)}" alt=""></button>`).join('')}</div>
<p class="craft-name"></p></div>`;
  const grid: (Item | null)[] = Array(9).fill(null);
  let sel: Item | null = null, tries = 0;
  const nameEl = box.querySelector('.craft-name') as HTMLElement;
  const out = box.querySelector('.slot-out') as HTMLButtonElement;
  const check = () => {
    const ok = RECIPE.every((r, i) => (r ? !!grid[i] && r.split('|').includes(grid[i]!.id) : !grid[i]))
      && new Set([grid[3]?.id, grid[4]?.id, grid[5]?.id]).size === 3;
    out.disabled = !ok;
    out.innerHTML = ok ? `<img src="${icon('panier', 4)}" alt="">` : '';
    out.classList.toggle('ready', ok);
  };
  box.querySelectorAll('.inv').forEach((b) =>
    b.addEventListener('click', () => {
      sel = ITEMS.find((x) => x.id === (b as HTMLElement).dataset.id)!;
      box.querySelectorAll('.inv').forEach((x) => x.classList.toggle('on', x === b));
      nameEl.textContent = sel.name;
      sound.sfx('tap');
    }),
  );
  box.querySelectorAll('.craft-grid .slot').forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number((b as HTMLElement).dataset.i);
      if (grid[i] && (!sel || grid[i]!.id === sel.id)) {
        grid[i] = null;
        b.innerHTML = '';
      } else if (sel) {
        grid[i] = sel;
        b.innerHTML = `<img src="${icon(sel.id)}" alt="">`;
        if (!sel.good) mg.say(sel.why);
        else if (sel.why) mg.say(sel.why);
        sound.sfx('blip');
        tries++;
      }
      check();
    }),
  );
  await mg.intro();
  mg.say('Un vrai panier garni. Pas un sac Monoprix.');
  out.addEventListener('click', () => {
    if (out.disabled) return;
    sound.sfx('success');
    const stars = tries <= 7 ? 3 : tries <= 11 ? 2 : 1;
    mg.end(stars, 'Panier garni', 'Fromage, chocolat noir, calissons. Un panier de compétition.');
  });
  return mg.done;
}
