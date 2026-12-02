/**
 * Chapitre 1 · Le premier rendez-vous (Salon, avril 2023).
 * Find Sam among the passers-by, climb to the Empéri, the cinema, Weldom, then back to the bus stop.
 * Every step is saved: closing the app resumes at the last finished step.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, phoneSheet, pixelSpeaker, toast } from '../engine/ui';
import { bisouGame } from '../minigames/bisou';
import { weldomGame } from '../minigames/weldom';
import { chapterCard, chapterEnd } from './cards';
import type { World } from './world';

pixelSpeaker('p_curly', 'Le garçon bouclé', 'sprites/p_curly.png');
pixelSpeaker('p_brown', 'Le garçon brun', 'sprites/p_brown.png');
pixelSpeaker('p_tee', 'Le garçon en t-shirt', 'sprites/p_tee.png');
pixelSpeaker('p_dark', 'Le garçon en gris', 'sprites/p_dark.png');
pixelSpeaker('p_girl', 'La fille au carré', 'sprites/p_girl.png');
pixelSpeaker('daron', 'Le monsieur', 'sprites/daron.png');

const done = (k: string) => !!save.flag('ch1:' + k);
const mark = (k: string) => save.set('ch1:' + k);

function rose(id: string) {
  if (save.add('roses', id)) {
    sound.sfx('rose');
    toast('Rose blanche trouvée', 'rose', `${save.data.roses.length} / 20`);
  }
}

const CLUES = () =>
  phoneSheet('Sam', [
    { me: false, text: 'Je suis devant le Monoprix.' },
    { me: false, text: 'Blond, les cheveux bien coiffés. Pas bouclés.' },
    { me: false, text: 'Pull bleu marine, pantalon clair.' },
    { me: true, text: 'J\'arrive' },
  ]);

const SUSPECTS: { id: string; at: [number, number]; dir: 'down' | 'left' | 'right'; nope: string }[] = [
  { id: 'p_curly', at: [16.5, 20], dir: 'down', nope: 'Bouclé comme un mouton, moi. C\'est Kévin.' },
  { id: 'p_brown', at: [19, 21.2], dir: 'left', nope: 'Je suis brun, désolé. Bonne chance !' },
  { id: 'sam', at: [22, 20.2], dir: 'down', nope: '' },
  { id: 'p_tee', at: [24.6, 21], dir: 'left', nope: 'Un pull ? Il fait vingt-cinq degrés.' },
  { id: 'p_dark', at: [26, 19.6], dir: 'down', nope: 'Pantalon gris anthracite. Chic, mais non.' },
  { id: 'p_girl', at: [18, 19.4], dir: 'right', nope: 'Je suis pas Sam. Mais il a de la chance.' },
];

export async function chapter1(w: World) {
  w.chapter = 'Chapitre 1 · Le premier rendez-vous';
  if (!save.flag('ch1:t0')) save.set('ch1:t0', Date.now());
  if (done('end')) {
    // chapter finished: free walk around Salon with Sam until the next chapter exists
    w.spawnPlayer('bus', 'up');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [18.5, 40.8], dir: 'up' });
    w.makeFollower('sam');
    w.objective('Chapitre 2 : bientôt. Balade libre dans Salon.', null);
    return new Promise<void>(() => {});
  }

  // ---- people of the square
  w.addNpc({ id: 'walker1', sheet: 'walker1', at: [6, 24], path: [[6, 24], [10, 27], [4, 28]] });
  w.addNpc({ id: 'walker2', sheet: 'walker2', at: [22, 26.5], path: [[22, 26.5], [24.5, 27.6], [12, 27.6]] });
  w.addNpc({ id: 'daron', sheet: 'daron', at: [17.4, 23.4], dir: 'left' });
  w.talkTo('daron', async () => {
    if (save.has('darons', 'ch1-fontaine')) return w.say([['clem', 'Verdict déjà rendu.', 'smug']]);
    await w.say([['clem', 'Lui, là… beau gosse, non ?', 'smug']]);
    const k = await choose(['Beau gosse', 'Pas beau gosse']);
    save.add('darons', 'ch1-fontaine');
    toast(k === 0 ? 'Daron validé' : 'Daron recalé', 'heart');
  });
  w.use({
    id: 'fountain',
    x: 14.5 * 32,
    y: 24.4 * 32,
    r: 34,
    label: 'Faire un vœu',
    fn: async () => {
      if (save.has('roses', 'ch1-fontaine')) return w.say([['clem', 'Un vœu par jour. C\'est la règle.', 'smug']]);
      sound.sfx('pick');
      await w.say([['clem', 'Il y a une rose coincée dans la mousse…', 'surprised']]);
      rose('ch1-fontaine');
    },
  });
  w.use({ id: 'columbus', x: 4.5 * 32, y: 18.6 * 32, label: 'Entrer', fn: () => w.say([['clem', 'Un cookie ? Plus tard.', 'smug']]) });

  // ---- 1. reach the Monoprix
  if (!done('found')) {
    for (const s of SUSPECTS) w.addNpc({ id: s.id, sheet: s.id, at: s.at, dir: s.dir });
    if (!done('arrived')) {
      w.spawnPlayer('spawn', 'up');
      await chapterCard('Chapitre 1', 'Le premier rendez-vous', 'Salon-de-Provence · avril 2023');
      await w.say([['clem', 'Il a dit devant le Monoprix.', 'happy']]);
      w.objective('Rejoins Sam devant le Monoprix', 'monoprix');
      await w.reach('monoprix', 90);
      mark('arrived');
    } else w.spawnPlayer([21.5, 23], 'up');

    // ---- 2. who is Sam?
    w.objective('Trouve Sam parmi eux', null);
    w.hud.setPhone(() => {
      w.lock();
      CLUES().then(() => w.unlock());
    });
    if (!done('clues')) {
      await w.say([['clem', 'On s\'est jamais vus en vrai. Je relis ses messages.', 'shy']]);
      await CLUES();
      mark('clues');
    }
    await new Promise<void>((found) => {
      let wrong = 0;
      for (const s of SUSPECTS) {
        if (s.id === 'sam') {
          w.talkTo('sam', async () => {
            const sam = w.npc('sam')!;
            w.emote(sam, '!');
            await w.say([
              ['sam', 'Clem ?', 'surprised'],
              ['clem', 'Sam ?', 'surprised'],
              ['sam', 'Alors, déçue ?', 'smug'],
              ['clem', 'Je réserve mon avis.', 'smug'],
            ]);
            w.emote(w.player, '♥');
            if (!wrong) save.add('achievements', 'Reconnu du premier coup');
            found();
          });
        } else
          w.talkTo(s.id, async () => {
            wrong++;
            sound.sfx('error');
            w.emote(w.npc(s.id)!, '?');
            await w.say([[s.id, s.nope, 'happy']]);
          });
      }
    });
    for (const s of SUSPECTS) if (s.id !== 'sam') w.removeNpc(s.id);
    w.hud.setPhone(null);
    w.makeFollower('sam');
    mark('found');
  } else {
    w.spawnPlayer(done('weldom') ? [17.5, 37.5] : done('cinema') ? [5.5, 37.5] : done('emperi') ? [14, 9.5] : [21.5, 21], 'down');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [w.player.x / 32 - 1, w.player.y / 32 + 0.4], dir: 'up' });
    w.makeFollower('sam');
  }

  w.use({
    id: 'monoprix',
    x: 21.5 * 32,
    y: 18.7 * 32,
    label: 'Entrer',
    fn: () => w.say([['sam', 'On fait pas les courses au premier rendez-vous.', 'smug']]),
  });

  // ---- 3. the Empéri
  if (!done('emperi')) {
    w.objective('Montez en haut de l\'Empéri', 'gate');
    await w.reach('gate', 36);
    w.lock();
    await w.moveTo(w.player, 'clem', [13.6, 6.6], 60);
    if (w.follower) await w.moveTo(w.follower, 'sam', [14.5, 6.8], 60);
    w.unlock();
    await w.say([
      ['sam', 'D\'ici, on voit tout Salon.', 'happy'],
      ['clem', 'Je vois surtout ta tête de touriste.', 'laugh'],
    ]);
    rose('ch1-emperi');
    mark('emperi');
  }

  // ---- 4. the cinema
  const door = (id: string, at: [number, number]) =>
    new Promise<void>((go) =>
      w.use({
        id,
        x: at[0] * 32,
        y: at[1] * 32,
        label: 'Entrer',
        fn: () => {
          w.unuse(id);
          go();
        },
      }),
    );

  if (!done('cinema')) {
    w.objective('Direction le cinéma', 'cinema');
    await door('cinema', [5.5, 36.6]);
    w.lock();
    sound.music(null);
    const stars = await bisouGame();
    save.set('ch1:bisou', stars);
    sound.music('salon');
    w.unlock();
    await w.say([
      ['clem', 'C\'était quoi, ce film ?', 'happy'],
      ['sam', 'Aucune idée. J\'ai pas regardé.', 'smug'],
    ]);
    mark('cinema');
  }
  w.use({ id: 'cinema', x: 5.5 * 32, y: 36.6 * 32, label: 'Entrer', fn: () => w.say([['clem', 'Il n\'y a plus de séance.', 'smug']]) });

  // ---- 5. Weldom
  if (!done('weldom')) {
    w.objective('On va où ? …Weldom ?', 'weldom');
    await door('weldom', [17.5, 36.6]);
    await w.say([['sam', 'Le magasin le plus romantique de Salon.', 'smug']]);
    w.lock();
    sound.music(null);
    const stars = await weldomGame();
    save.set('ch1:weldom-stars', stars);
    sound.music('salon');
    w.unlock();
    await w.say([
      ['clem', 'C\'était nul.', 'laugh'],
      ['sam', 'C\'était génial.', 'love'],
    ]);
    mark('weldom');
  }
  w.use({ id: 'weldom', x: 17.5 * 32, y: 36.6 * 32, label: 'Entrer', fn: () => w.say([['sam', 'Encore ? On a déjà tout vu.', 'laugh']]) });

  // ---- 6. the bus stop
  w.objective('Retour à l\'arrêt de bus', 'bus');
  await w.reach('bus', 64);
  w.objective(null);
  w.lock();
  if (w.follower) {
    await w.moveTo(w.follower, 'sam', [w.player.x / 32 + 1.1, w.player.y / 32], 60);
    w.faceEachOther(w.follower, 'sam');
  }
  w.unlock();
  await w.say([
    ['sam', 'Bon… à la prochaine ?', 'shy'],
    ['clem', 'On verra.', 'smug'],
  ]);
  if (w.follower) w.emote(w.follower, '♥');
  await w.wait(900);
  mark('end');
  save.add('souvenirs', 'ch1');
  const mins = Math.max(1, Math.round((Date.now() - Number(save.flag('ch1:t0'))) / 60000));
  const stars = Number(save.flag('ch1:bisou') || 0) + Number(save.flag('ch1:weldom-stars') || 0);
  await chapterEnd(
    'Le premier rendez-vous',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch1')).length} / 2`],
      ['Étoiles', `${stars} / 6`],
      ['Temps', `${mins} min`],
    ],
    'Prochain chapitre : le 9 mai, arrêt Hôpital.',
  );
}
