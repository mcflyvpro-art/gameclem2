/** Full-screen cards: chapter title at the start, results at the end. */
import { sound } from '../engine/audio';
import { stage } from '../engine/stage';
import { esc, h, wait } from '../engine/util';

export async function chapterCard(num: string, title: string, where: string) {
  const c = h('div', 'card-chap', `<small>${esc(num)}</small><b>${esc(title)}</b><span>${esc(where)}</span>`);
  stage.ui.append(c);
  sound.sfx('open');
  await wait(2600);
  c.classList.add('out');
  await wait(700);
  c.remove();
}

export function chapterEnd(title: string, stats: [string, string][], next: string) {
  return new Promise<void>((resolve) => {
    const c = h(
      'div',
      'card-end',
      `<div class="card-end-in"><small>Chapitre terminé</small><b>${esc(title)}</b>
<dl>${stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<p class="card-next">${esc(next)}</p><button class="big-b">Continuer</button></div>`,
    );
    stage.ui.append(c);
    sound.sfx('success');
    c.querySelector('button')!.addEventListener('click', () => {
      sound.sfx('tap');
      c.classList.add('out');
      setTimeout(() => c.remove(), 400);
      resolve();
    });
  });
}
