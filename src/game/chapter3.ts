/**
 * Chapitre 3 · Babylone (mai et juin 2023).
 * After school, their two places in the old lanes: Babylone, hidden behind the hedges (getting there
 * without being seen by anyone from the two lycées), and the little lane with its staircase, where the
 * sun went down right in front of them.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, hold, narrate, pixelSpeaker } from '../engine/ui';
import { coucherGame } from '../minigames/coucher';
import { papiersGame } from '../minigames/papiers';
import { chapterCard, chapterEnd } from './cards';
import { achieve, daron, doudou, rose } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('papy2', 'Le papy aux géraniums', 'sprites/controleur.png');

const done = (k: string) => !!save.flag('ch3:' + k);
const mark = (k: string) => save.set('ch3:' + k);

const TOPICS: { q: string; lines: [string, string, string?][] }[] = [
  { q: 'Les profs', lines: [['clem', 'Ma prof de SES m\'a regardée comme si j\'avais tué quelqu\'un.', 'smug'], ['sam', 'T\'avais fait quoi ?', 'happy'], ['clem', 'J\'avais souri. En cours.', 'laugh']] },
  { q: 'La Martinique', lines: [['clem', 'Là-bas, quand je me levais, toi t\'allais te coucher.', 'happy'], ['sam', 'Je me couchais pas. Je t\'attendais.', 'shy']] },
  { q: 'Les films de Sam', lines: [['sam', 'Tu savais que Whiplash a été tourné en dix-neuf jours ? Et que…', 'happy'], ['clem', 'Sam.', 'smug'], ['sam', '…et que le batteur…', 'happy'], ['clem', 'SAM.', 'laugh']] },
  { q: 'Plus tard', lines: [['clem', 'Plus tard, je veux une grande maison. Avec des chevaux.', 'love'], ['sam', 'Et moi dans la maison ?', 'smug'], ['clem', 'On verra.', 'smug']] },
  { q: 'Les serpents', lines: [['clem', 'Non.', 'surprised'], ['sam', 'Juste un petit, gentil…', 'smug'], ['clem', 'NON.', 'laugh']] },
];

/** Students posted in the lanes; being seen sends Clem back to the entrance. */
function lookouts(w: World, onSeen: () => void) {
  w.addNpc({ id: 'eleve2', sheet: 'eleve2', at: [24, 28.4], map: 'ruelles', dir: 'left', path: [[24, 28.4], [9, 28.4]] });
  w.addNpc({ id: 'eleve1', sheet: 'eleve1', at: [20, 21.2], map: 'ruelles', dir: 'down', path: [[20, 21.2], [20, 25.6]] });
  w.addNpc({ id: 'eleve3', sheet: 'eleve3', at: [3, 18.5], map: 'ruelles', dir: 'right', path: [[3, 18.5], [17.5, 18.5]] });
  w.addNpc({ id: 'eleve4', sheet: 'eleve4', at: [13.5, 19.3], map: 'ruelles', dir: 'down' });
  const lines: Record<string, string> = {
    eleve1: 'Hé ! C\'est pas Clem de Viala ? Avec qui elle est, là ?',
    eleve2: 'Oh la la, je le dis à tout le monde demain.',
    eleve3: 'Clem ! Tu fais quoi dans les ruelles ?',
    eleve4: 'Je t\'ai vue. Avec un garçon. Je dis rien. Je dis tout.',
  };
  for (const id of ['eleve1', 'eleve2', 'eleve3', 'eleve4'])
    w.watch(id, {
      range: id === 'eleve4' ? 90 : 110,
      fov: id === 'eleve4' ? 0.55 : 0.7,
      onSee: async () => {
        sound.sfx('error');
        w.lock();
        await w.say([[id, lines[id], 'surprised']]);
        w.unlock();
        onSeen();
        await w.goto('ruelles', 'ruelles:from_salon', 'left');
      },
    });
}

export async function chapter3(w: World) {
  w.chapter = 'Chapitre 3 · Babylone';
  townEvents(w);
  sound.music('babylone');
  sound.ambience('birds');

  // things to find in the lanes
  w.addNpc({ id: 'papy2', sheet: 'controleur', at: [2.4, 28.6], map: 'ruelles', dir: 'right' });
  daron(w, 'ch3-geraniums', 'papy2', 'Lui, qui arrose ses géraniums en marcel… beau gosse ?');
  if (!save.has('doudous', 'avocat'))
    w.pickup({ id: 'avocat', at: [28.6, 9.4], map: 'ruelles', tex: 'doudou', fn: () => { doudou('avocat'); w.say([['clem', 'Le petit avocat ! Il se cachait dans Babylone, lui aussi.', 'love']]); } });
  if (!save.has('secrets', 'weldom-arrosoir'))
    w.pickup({ id: 'arrosoir', at: [6.0, 21.6], map: 'ruelles', tex: 'star', fn: () => { save.add('secrets', 'weldom-arrosoir'); w.say([['clem', 'Un arrosoir Weldom. Il y a encore l\'étiquette. Le papy l\'a jamais utilisé.', 'laugh']]); } });

  // ---- 1. after school: to the lanes
  if (!done('babylone')) {
    if (!done('start')) {
      w.spawnPlayer('salon:lycee', 'down');
      w.addNpc({ id: 'sam', sheet: 'sam', at: [45.4, 70.6], map: 'salon', dir: 'right' });
      w.makeFollower('sam');
      await chapterCard('Chapitre 3', 'Babylone', 'Salon-de-Provence · mai et juin 2023');
      await narrate(['Après les cours, on avait nos deux endroits à nous.', 'Le premier, c\'était Babylone.']);
      await w.say([
        ['sam', 'On va à Babylone ?', 'happy'],
        ['clem', 'Si quelqu\'un du lycée nous voit, demain tout Viala est au courant.', 'smug'],
        ['sam', 'Alors on se fait pas voir.', 'smug'],
      ]);
      mark('start');
    } else {
      w.spawnPlayer('salon:from_ruelles', 'left');
      w.addNpc({ id: 'sam', sheet: 'sam', at: [2.6, 17.4], map: 'salon', dir: 'left' });
      w.makeFollower('sam');
    }
    let seen = 0;
    lookouts(w, () => seen++);
    w.objective('Rejoins Babylone sans te faire voir', 'ruelles:babylone');
    w.onEnter('ruelles', () => {
      if (!save.flag('ch3:hint')) {
        save.set('ch3:hint');
        w.say([['sam', 'Les zones jaunes, c\'est là où ils regardent. On passe derrière.', 'smug']]);
      }
    });
    await w.reach('ruelles:babylone', 40);
    w.unwatch();
    for (const id of ['eleve1', 'eleve2', 'eleve3', 'eleve4']) w.removeNpc(id);
    if (!seen) achieve('Invisibles');
    mark('babylone');
  } else {
    w.spawnPlayer('ruelles:babylone', 'up');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [26.4, 13.8], map: 'ruelles', dir: 'up' });
    w.makeFollower('sam');
  }

  // ---- 2. Babylone blooms: each subject makes a flower open
  if (!done('fleurs')) {
    await w.say([
      ['clem', 'Personne. On est tranquilles.', 'happy'],
      ['sam', 'Bienvenue à Babylone.', 'smug'],
      ['clem', 'Pourquoi Babylone, d\'ailleurs ?', 'smug'],
      ['sam', 'Parce que les jardins suspendus. C\'était une des sept merveilles du monde.', 'happy'],
      ['clem', 'C\'est trois buissons et un arbre.', 'laugh'],
      ['sam', 'Pour l\'instant.', 'smug'],
    ]);
    w.objective('Parle avec Sam : chaque sujet fait fleurir Babylone', null);
    const left = [...TOPICS];
    for (let i = 0; i < 4; i++) {
      const k = await choose(left.map((t) => t.q), 'De quoi on parle ?');
      const t = left.splice(k, 1)[0];
      await w.say(t.lines as never);
      sound.sfx('pick');
      const spots: [number, number][] = [[23.2, 9.6], [27.8, 10.4], [23.4, 13.4], [28.0, 13.8]];
      const [fx, fy] = spots[i];
      for (let j = 0; j < 5; j++) {
        const f = w.add.image((fx + (j % 3) * 0.5 - 0.5) * 32, (fy + Math.floor(j / 3) * 0.5) * 32, 'props', `flowers_${(i * 3 + j) % 10}`).setScale(0).setDepth(fy * 32 + j);
        w.tweens.add({ targets: f, scale: 1, duration: 420, delay: j * 90, ease: 'Back.Out' });
      }
    }
    w.objective(null);
    await w.say([['sam', 'Tu vois. Jardins suspendus.', 'smug'], ['clem', 'D\'accord. Babylone.', 'love']]);
    mark('fleurs');
  }

  // ---- 3. the initials on the big tree
  if (!done('initiales')) {
    w.objective('Grave vos initiales sur le grand arbre', 'ruelles:arbre');
    await new Promise<void>((ok) =>
      w.use({
        id: 'graver',
        at: 'ruelles:arbre',
        r: 36,
        label: 'Graver',
        fn: async () => {
          await hold('Garde le doigt appuyé pour graver', 2200, () => {});
          sound.sfx('success');
          w.unuse('graver');
          ok();
        },
      }),
    );
    const [ax, ay] = w.pt('ruelles:arbre');
    w.add.text(ax, ay - 30, 'C+S', { fontFamily: 'Pixelify Sans, monospace', fontSize: '9px', color: '#3a2418', fontStyle: 'bold' }).setOrigin(0.5).setDepth(ay + 1);
    rose('ch3-babylone');
    await w.say([['clem', 'C + S. Pour toujours, ou au moins jusqu\'à ce qu\'ils coupent l\'arbre.', 'love']]);
    mark('initiales');
  }

  // ---- 4. the little notes, on the bench
  if (!done('papiers')) {
    w.objective('Assieds-toi sur le banc', 'ruelles:banc');
    await w.reach('ruelles:banc', 30);
    await w.say([['sam', 'T\'as gardé mes petits mots ?', 'shy'], ['clem', 'Ils sont un peu déchirés…', 'shy']]);
    const stars = await papiersGame();
    save.set('ch3:papiers-stars', stars);
    mark('papiers');
  }

  // ---- 5. golden hour: the little lane and its staircase
  if (!done('coucher')) {
    w.setMood('golden');
    sound.music('sunset');
    await narrate(['Le deuxième endroit, c\'était la ruelle.', 'Le petit escalier. On s\'asseyait là, et souvent le soleil se couchait pile en face.'], '#3a1d2a');
    w.objective('Monte le petit escalier jusqu\'en haut', 'ruelles:marche_clem');
    await w.reach('ruelles:marche_clem', 26);
    w.lock();
    await w.moveTo(w.player, 'clem', 'ruelles:marche_clem', 50);
    if (w.follower) await w.moveTo(w.follower, 'sam', 'ruelles:marche_sam', 50);
    w.dir = 'up';
    w.unlock();
    await w.say([['clem', 'Il est en avance, ce soir.', 'happy'], ['sam', 'Il fait ça pour toi.', 'smug']]);
    const res = await coucherGame();
    save.set('ch3:coucher-stars', res.stars);
    rose('ch3-escalier');
    await w.say([['clem', 'Elle est belle, la photo.', 'love'], ['sam', 'C\'est le modèle.', 'smug'], ['clem', 'Je parlais du soleil.', 'laugh']]);
    mark('coucher');
  }

  // ---- interlude: the summer goes by
  w.objective(null);
  sound.music('night');
  await narrate([
    'Les pages du carnet tournent. L\'escalier traverse l\'été.',
    'Septembre 2023. Je pars en internat à Avignon. Toi, tu rentres en première à Salon.',
    'Entre Salon et Avignon, il y a une heure de voiture. Sans voiture, il y en a beaucoup plus.',
  ], '#1b1420');
  w.setMood(null);
  mark('end');
  save.add('souvenirs', 'ch3');
  const stars = Number(save.flag('ch3:papiers-stars') || 0) + Number(save.flag('ch3:coucher-stars') || 0);
  await chapterEnd(
    'Babylone',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch3')).length} / 2`],
      ['Étoiles', `${stars} / 6`],
      ['Doudou', save.has('doudous', 'avocat') ? 'trouvé' : 'caché'],
    ],
    'Prochain chapitre : Ligne 86.',
  );
}
