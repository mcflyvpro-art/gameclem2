/**
 * Le grand oral (chapter 6): dinner at Clem's, the father asks five questions. Few words, many silences.
 * Each answer moves the respect gauge. The last question is the one that matters.
 */
import { sound } from '../engine/audio';
import { esc } from '../engine/util';
import { Mg } from './kit';

const QS: { q: string; a: [string, number, string][] }[] = [
  { q: 'Alors. Tu fais quoi, à Avignon ?', a: [
    ['Un bac pro. Et après, je compte bien aller plus loin.', 2, 'Bien.'],
    ['Surtout des allers-retours en 86.', 1, 'Hm. (Il sourit presque.)'],
    ['Pas grand-chose, honnêtement.', -1, '…'],
  ] },
  { q: 'Tu sais ce que je fais, moi ?', a: [
    ['Ingénieur chez Dassault. Le Rafale, c\'est un peu vous.', 2, 'Un peu. Oui.'],
    ['Clem dit que vous faites des avions en papier.', 1, 'Elle dit ça à tout le monde.'],
    ['Vous êtes pilote ?', -1, 'Non.'],
  ] },
  { q: 'Tu lis quoi, en ce moment ?', a: [
    ['Le Comte de Monte-Cristo.', 2, 'Long. Mais bon choix.'],
    ['Un livre sur le cinéma. Vous saviez que Whiplash a été tourné en…', 1, 'Abrège.'],
    ['Les horaires du 86.', 1, 'Passionnant.'],
  ] },
  { q: 'Et ma fille. Tu comptes la rendre heureuse ?', a: [
    ['C\'est ce que j\'essaie de faire tous les jours.', 2, 'On verra.'],
    ['Elle est plus heureuse quand j\'arrive à l\'heure.', 1, 'Alors arrive à l\'heure.'],
    ['Ça dépend d\'elle, non ?', -1, 'Mauvaise réponse.'],
  ] },
  { q: 'Dernière question. Plus tard, tu votes pour qui ?', a: [
    ['Lisnard.', 2, 'Voter Lisnard. (Il rit. Pour la première fois de la soirée.)'],
    ['Je sais pas encore.', 0, 'Réfléchis bien.'],
    ['Pour le parti des darons beaux gosses.', 1, '(Clem s\'étouffe avec son eau.)'],
  ] },
];

export async function oralGame(): Promise<number> {
  const mg = new Mg({ title: 'Le grand oral', cls: 'mg-gold', tall: 0.02, rule: 'Le dîner chez Clem. Son père parle peu, mais il pose des questions. Chaque réponse fait monter ou descendre le respect.' });
  mg.cv.remove();
  const box = mg.wrap.querySelector('.mg-stage') as HTMLElement;
  box.innerHTML = `<div class="oral"><div class="oral-top"><div class="ppt oral-ppt" style="background-image:url('sprites/seb.png')"></div>
<div class="oral-gauge"><small>Respect</small><i><b></b></i></div></div><p class="oral-q"></p><p class="oral-r"></p><div class="oral-a"></div></div>`;
  const q = box.querySelector('.oral-q') as HTMLElement, r = box.querySelector('.oral-r') as HTMLElement, a = box.querySelector('.oral-a') as HTMLElement;
  const bar = box.querySelector('.oral-gauge b') as HTMLElement;
  let score = 0;
  let over = false;
  mg.done.then(() => (over = true));
  await mg.intro();
  for (const item of QS) {
    if (over) return mg.done;
    q.textContent = item.q;
    const picked = await new Promise<[string, number, string] | null>((go) => {
      mg.done.then(() => go(null));
      const shuffled = [...item.a].sort(() => Math.random() - 0.5);
      a.innerHTML = shuffled.map((x, i) => `<button class="choose-b" data-i="${i}">${esc(x[0])}</button>`).join('');
      a.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => go(shuffled[Number((b as HTMLElement).dataset.i)])));
    });
    a.innerHTML = '';
    if (!picked) return mg.done;
    score += picked[1];
    sound.sfx(picked[1] >= 2 ? 'success' : picked[1] > 0 ? 'pick' : 'error');
    bar.style.width = `${Math.max(4, Math.min(100, (score / 10) * 100))}%`;
    r.textContent = picked[2];
    await new Promise((res) => setTimeout(res, 1700));
    r.textContent = '';
  }
  const stars = score >= 8 ? 3 : score >= 5 ? 2 : 1;
  mg.end(stars, stars === 3 ? 'Respect' : 'Pas mal', stars === 3 ? 'Il t\'a resservi du gratin. C\'est un signe.' : 'Il a dit « Hm ». Clem dit que c\'est plutôt bon.');
  return mg.done;
}
