/**
 * Chapitre 1 · Le premier rendez-vous (Salon, avril 2023).
 * Clem gets off the 86 on the Cours Carnot, finds Sam among the people in front of the Monoprix,
 * climbs to the esplanade of the Empéri, goes to the cinema, then to Weldom, and back to the bus stop.
 * Every step is saved: closing the app resumes at the last finished step.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, phoneSheet, pixelSpeaker, toast } from '../engine/ui';
import { bisouGame } from '../minigames/bisou';
import { weldomGame } from '../minigames/weldom';
import { chapterCard, chapterEnd } from './cards';
import { busArrives } from './bus86';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('p_curly', 'Le garçon bouclé', 'sprites/p_curly.png');
pixelSpeaker('p_brown', 'Le garçon brun', 'sprites/p_brown.png');
pixelSpeaker('p_tee', 'Le garçon en t-shirt', 'sprites/p_tee.png');
pixelSpeaker('p_dark', 'Le garçon en gris', 'sprites/p_dark.png');
pixelSpeaker('p_girl', 'La fille au carré', 'sprites/p_girl.png');
pixelSpeaker('daron', 'Le monsieur', 'sprites/daron.png');

const done = (k: string) => !!save.flag('ch1:' + k);
const mark = (k: string) => save.set('ch1:' + k);

export function rose(id: string) {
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
  { id: 'p_girl', at: [39.0, 40.9], dir: 'right', nope: 'Je suis pas Sam. Mais il a de la chance.' },
  { id: 'p_curly', at: [40.4, 41.5], dir: 'down', nope: 'Bouclé comme un mouton, moi. C\'est Kévin.' },
  { id: 'sam', at: [43.6, 41.0], dir: 'down', nope: '' },
  { id: 'p_brown', at: [44.9, 41.6], dir: 'left', nope: 'Je suis brun, désolé. Bonne chance !' },
  { id: 'p_tee', at: [46.0, 40.9], dir: 'left', nope: 'Un pull ? Il fait vingt-cinq degrés.' },
  { id: 'p_dark', at: [38.2, 41.6], dir: 'down', nope: 'Pantalon gris anthracite. Chic, mais non.' },
];

export async function chapter1(w: World) {
  w.chapter = 'Chapitre 1 · Le premier rendez-vous';
  if (!save.flag('ch1:t0')) save.set('ch1:t0', Date.now());
  townEvents(w);

  // passers-by
  w.addNpc({ id: 'walker1', sheet: 'walker1', at: 'salon:musicien', path: [[24, 32.6], [34.5, 32.6], [34.5, 38.8], [26, 38.8]] });
  w.addNpc({ id: 'walker2', sheet: 'walker2', at: [3, 41.0], map: 'salon', path: [[3, 41.0], [20, 41.0], [20, 46.9], [3, 46.9]] });

  if (done('end')) {
    // chapter finished: free walk around Salon with Sam until the next chapter exists
    w.spawnPlayer('salon:bus', 'down');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [30.2, 46.6], map: 'salon', dir: 'left' });
    w.makeFollower('sam');
    w.objective('Chapitre 2 : bientôt. Balade libre dans Salon.', null);
    return new Promise<void>(() => {});
  }

  w.addNpc({ id: 'daron', sheet: 'daron', at: [28.6, 33.5], map: 'salon', dir: 'left' });
  w.talkTo('daron', async () => {
    if (save.has('darons', 'ch1-fontaine')) return w.say([['clem', 'Verdict déjà rendu.', 'smug']]);
    await w.say([['clem', 'Lui, là… beau gosse, non ?', 'smug']]);
    const k = await choose(['Beau gosse', 'Pas beau gosse']);
    save.add('darons', 'ch1-fontaine');
    toast(k === 0 ? 'Daron validé' : 'Daron recalé', 'heart');
  });
  w.use({
    id: 'fountain',
    at: 'salon:fontaine',
    r: 38,
    label: 'Faire un vœu',
    fn: async () => {
      if (save.has('roses', 'ch1-fontaine')) return w.say([['clem', 'Un vœu par jour. C\'est la règle.', 'smug']]);
      sound.sfx('pick');
      await w.say([['clem', 'Il y a une rose coincée dans la mousse…', 'surprised']]);
      rose('ch1-fontaine');
    },
  });

  // ---- 1. off the bus, toward the Monoprix
  if (!done('found')) {
    for (const s of SUSPECTS) w.addNpc({ id: s.id, sheet: s.id, at: s.at, map: 'salon', dir: s.dir });
    if (!done('arrived')) {
      w.spawnPlayer('salon:bus_arrive', 'down');
      w.lock();
      await busArrives(w);
      await chapterCard('Chapitre 1', 'Le premier rendez-vous', 'Salon-de-Provence · avril 2023');
      w.unlock();
      await w.say([['clem', 'Il a dit devant le Monoprix.', 'happy']]);
      w.objective('Rejoins Sam devant le Monoprix', 'salon:monoprix');
      await w.reach('salon:monoprix', 96);
      mark('arrived');
    } else w.spawnPlayer([42.5, 42.6], 'up');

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
    const at: [number, number] = done('weldom') ? [24.6, 58.6] : done('cinema') ? [4.6, 58.6] : done('emperi') ? [11.0, 12.4] : [42.5, 42.6];
    w.spawnPlayer(at, 'down');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [at[0] + 1, at[1] - 0.2], map: 'salon', dir: 'left' });
    w.makeFollower('sam');
  }

  // ---- 3. the Empéri
  if (!done('emperi')) {
    w.objective('Montez sur l\'esplanade de l\'Empéri', 'salon:view');
    await w.reach('salon:view', 34);
    w.lock();
    if (w.follower) await w.moveTo(w.follower, 'sam', 'salon:view_sam', 60);
    w.dir = 'down';
    w.unlock();
    await w.say([
      ['sam', 'D\'ici, on voit tout Salon.', 'happy'],
      ['clem', 'Je vois surtout ta tête de touriste.', 'laugh'],
    ]);
    rose('ch1-emperi');
    mark('emperi');
  }

  // ---- 4. the cinema: through the lobby, into theatre 1
  if (!done('cinema')) {
    w.objective('Direction le cinéma', 'cinema:salle');
    await new Promise<void>((go) =>
      w.door('cinema:salle', async () => {
        w.door('cinema:salle', null);
        go();
        return false;
      }),
    );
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
  w.door('cinema:salle', () => {
    w.say([['clem', 'Il n\'y a plus de séance.', 'smug']]);
    return false;
  });

  // ---- 5. Weldom
  if (!done('weldom')) {
    w.objective('On va où ? …Weldom ?', 'weldom:rayon');
    await w.reach('weldom:rayon', 46);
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

  // ---- 6. the bus stop
  w.objective('Retour à l\'arrêt du 86', 'salon:bus');
  await w.reach('salon:bus', 56);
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
