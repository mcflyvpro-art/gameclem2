/** Rewards shared by every chapter: white roses, doudous, darons, achievements, the loading screen. */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { choose, toast } from '../engine/ui';
import { esc, h } from '../engine/util';
import type { World } from './world';

export function rose(id: string) {
  if (save.add('roses', id)) {
    sound.sfx('rose');
    toast('Rose blanche trouvée', 'rose', `${save.data.roses.length} / 20`);
  }
}

export const DOUDOUS: Record<string, { name: string; line: string }> = {
  'fraise': { name: 'La petite fraise', line: 'Elle a toujours l\'air contente. Même mouillée.' },
  'avocat': { name: 'Le petit avocat', line: 'Ni fruit ni légume. Membre de la famille.' },
  'kino': { name: 'Kino', line: 'Il a fait plus de trajets en bus que la plupart des gens.' },
  'gros-chien': { name: 'Mon gros chien', line: 'Zéro kilo, cent pour cent d\'amour.' },
  'bibou-chien': { name: 'Bibou chien', line: 'Le tout premier. Celui qui a tout commencé.' },
  'wawai': { name: 'Wawai', line: 'Personne ne sait ce que veut dire Wawai. C\'est très bien comme ça.' },
  'nounours': { name: 'Le petit nounours Sephora', line: 'Il sent encore un peu le parfum.' },
};

export function doudou(id: keyof typeof DOUDOUS | string) {
  if (save.add('doudous', id)) {
    sound.sfx('success');
    toast(DOUDOUS[id]?.name || id, 'heart', `Doudou ${save.data.doudous.length} / 7`);
  }
}

export function achieve(name: string) {
  if (save.add('achievements', name)) {
    sound.sfx('success');
    toast(name, 'star', 'Succès débloqué');
  }
}

/** The running gag: an old man is hiding in every chapter, and Clem rates him. */
export function daron(w: World, id: string, npcId: string, intro: string) {
  w.talkTo(npcId, async () => {
    if (save.has('darons', id)) return w.say([['clem', 'Verdict déjà rendu.', 'smug']]);
    await w.say([['clem', intro, 'smug']]);
    const k = await choose(['Beau gosse', 'Pas beau gosse']);
    save.add('darons', id);
    toast(k === 0 ? 'Daron validé' : 'Daron recalé', 'heart', `${save.data.darons.length} darons notés`);
    if (save.data.darons.length >= 5) achieve('Experte en darons');
  }, 'Noter');
}

const ANECDOTES = [
  'Sam a déjà fait quatre heures de transport pour quinze minutes avec toi. Il recommencerait demain.',
  'Bianca a volé 412 pop-corns depuis 2023. Elle nie tout.',
  'Tahaa mangerait un sushi même en plastique. Il l\'a déjà fait.',
  'Aucun pot de Nutella n\'a été blessé pendant le développement de ce jeu. Presque aucun.',
  'Sébastien a dit trois mots cette année. Les trois étaient « voter Lisnard ».',
  'Une grand-mère a commencé une anecdote en 2019. Elle n\'est pas encore finie.',
  'L\'autre grand-mère a déjà gagné ce jeu. Sans l\'ouvrir. Personne ne sait comment.',
  'Weldom n\'a jamais été aussi romantique que ce jour-là. Ni avant, ni après.',
  'Sam connaît la durée exacte de chaque film qu\'il a vu. Il te la donnera, que tu le veuilles ou non.',
  '« Couvre-toi bien » a été dit plus de mille fois. La météo n\'a jamais été consultée.',
  'Le 86 met 1 h 10 pour faire 30 km. C\'est un bus qui prend le temps de vivre.',
  'Statistiquement, un daron sur trois est beau gosse. Les deux autres aussi, selon Clem.',
  'Mon gros chien pèse zéro kilo. Calcul validé par un ingénieur de chez Dassault.',
  'Clem a perdu à tous les jeux de téléphone contre Sam. Celui-ci, elle va le gagner.',
  'Le petit avocat en peluche n\'a jamais été mangé. Il a eu chaud une fois.',
  'Ce jeu contient 20 roses blanches. Sam en a offert beaucoup plus. Il a arrêté de compter.',
  'Tahaa a été élu meilleur ami de toutes les personnes qu\'il a croisées.',
  'La Patrouille de France survole Salon tous les jours. Elle n\'a jamais vu Babylone.',
];

/** A loading card with a lunar anecdote; hide() removes it. */
export function loading(title = '') {
  const el = h('div', 'loading');
  const a = ANECDOTES[Math.floor(Math.random() * ANECDOTES.length)];
  el.innerHTML = `<div class="loading-in">${title ? `<b>${esc(title)}</b>` : ''}<p class="loading-k">Le saviez-vous</p><p class="loading-a">${esc(a)}</p><div class="loading-bar"><i></i></div></div>`;
  stage.ui.append(el);
  const t0 = performance.now();
  return async () => {
    const left = 1800 - (performance.now() - t0);
    if (left > 0) await new Promise((r) => setTimeout(r, left));
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
  };
}
