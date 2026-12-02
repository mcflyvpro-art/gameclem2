/**
 * Chapitre 2 · Arrêt Hôpital (9 mai 2023).
 * Out of the lycée Viala Lacoste in the rain, Sam waits at the Hôpital stop without an umbrella.
 * In his head, doubts pour down. Under the shelter, the rain plays a beat. Then the kiss, the one moment
 * of the game without any interface. That night: « je t'aime ».
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { choose, heartBurst, narrate, phoneSheet, pixelSpeaker } from '../engine/ui';
import { h } from '../engine/util';
import { courageGame } from '../minigames/courage';
import { pluieGame } from '../minigames/pluie';
import { chapterCard, chapterEnd } from './cards';
import { daron, doudou, rose, achieve } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('eleve1', 'Inès', 'sprites/eleve1.png');
pixelSpeaker('eleve2', 'Théo', 'sprites/eleve2.png');
pixelSpeaker('eleve3', 'Yanis', 'sprites/eleve3.png');
pixelSpeaker('eleve4', 'Léa', 'sprites/eleve4.png');

const done = (k: string) => !!save.flag('ch2:' + k);
const mark = (k: string) => save.set('ch2:' + k);

/** Hold anywhere: the rain slows down, the colours open, the camera comes closer. No interface at all. */
function kiss(w: World) {
  return new Promise<void>((resolve) => {
    const clem = w.player, sam = w.npc('sam')!;
    const cam = w.cameras.main;
    cam.stopFollow();
    cam.pan((clem.x + sam.x) / 2, clem.y - 34, 1200, 'Sine.easeInOut');
    const zone = h('div', 'kiss-zone', '<p>Garde le doigt appuyé</p>');
    stage.ui.append(zone);
    let holding = false, p = 0, finished = false, hinted = 0;
    zone.addEventListener('pointerdown', () => (holding = true));
    const up = () => (holding = false);
    zone.addEventListener('pointerup', up);
    zone.addEventListener('pointercancel', up);
    zone.addEventListener('pointerleave', up);
    const x0 = clem.x, sx0 = sam.x;
    const tick = (_t: number, dms: number) => {
      const dt = dms / 1000;
      hinted += dt;
      if (hinted > 2.2) zone.classList.add('quiet');
      if (finished) return;
      p = Math.max(0, Math.min(1, p + (holding ? dt * 0.32 : -dt * 0.25)));
      w.rainSpeed(1 - 0.94 * p);
      w.moodAlpha(1 - 0.75 * p);
      cam.setZoom(1 + p * 1.1);
      clem.x = x0 + p * 7;
      sam.x = sx0 - p * 7;
      if (p >= 1) {
        finished = true;
        zone.remove();
        sound.sfx('heart');
        heartBurst();
        w.emote(clem, '♥');
        w.emote(sam, '♥');
        w.time.delayedCall(2600, () => {
          w.events.off('update', tick);
          w.tweens.add({ targets: cam, zoom: 1, duration: 1400, ease: 'Sine.InOut' });
          w.tweens.addCounter({ from: 0.06, to: 1, duration: 2400, onUpdate: (tw) => w.rainSpeed(tw.getValue() ?? 1) });
          w.tweens.addCounter({ from: 0.25, to: 1, duration: 2400, onUpdate: (tw) => w.moodAlpha(tw.getValue() ?? 1) });
          w.time.delayedCall(1500, () => {
            cam.startFollow(clem, true, 0.14, 0.14, 0, 16);
            resolve();
          });
        });
      }
    };
    w.events.on('update', tick);
  });
}

/** The 86 comes down the road in front of the lycée and stops at the shelter. */
async function busComes(w: World) {
  const y = 71.3 * 32;
  const bus = w.add.image(57 * 32 + 140, y, 'props', 'bus86_l').setDepth(y);
  sound.sfx('whoosh');
  await new Promise<void>((r) => w.tweens.add({ targets: bus, x: 48.6 * 32, duration: 2600, ease: 'Cubic.Out', onComplete: () => r() }));
  return bus;
}

export async function chapter2(w: World) {
  w.chapter = 'Chapitre 2 · Arrêt Hôpital';
  townEvents(w);
  w.unuse('bus-hopital');
  w.setMood('rain');
  sound.music('pluie');
  sound.ambience('rain');

  // the lycée lets out: students in the rain
  w.addNpc({ id: 'eleve1', sheet: 'eleve1', at: [44.2, 70.6], map: 'salon', dir: 'right' });
  w.addNpc({ id: 'eleve2', sheet: 'eleve2', at: [45.3, 70.5], map: 'salon', dir: 'left' });
  w.addNpc({ id: 'eleve3', sheet: 'eleve3', at: [53.6, 70.2], map: 'salon', dir: 'left', path: [[53.6, 70.2], [41.5, 70.2], [41.5, 66.4], [53.6, 70.2]] });
  w.addNpc({ id: 'eleve4', sheet: 'eleve4', at: [41.2, 72.6], map: 'salon', dir: 'up' });
  w.talkTo('eleve1', () => w.say([['eleve1', 'Tu vas encore à l\'arrêt Hôpital ? Tu prends même pas ce bus.', 'smug']]));
  w.talkTo('eleve2', () => w.say([['eleve2', 'Il est mignon, ton pote trempé là-bas. Il a pas de parapluie ou c\'est un concept ?', 'happy']]));
  w.talkTo('eleve3', () => w.say([['eleve3', 'Il pleut des cordes et tu souris toute seule. C\'est suspect.', 'smug']]));
  w.talkTo('eleve4', () => w.say([['eleve4', 'Si tu cherches ton bus, il vient de partir. Mais je crois que tu le sais.', 'smug']]));
  w.addNpc({ id: 'daron', sheet: 'daron', at: [42.4, 66.2], map: 'salon', dir: 'right' });
  daron(w, 'ch2-parapluie', 'daron', 'Lui, là, qui court sous la pluie avec son journal sur la tête… beau gosse ?');
  // hidden things for whoever explores in the rain
  if (!save.has('doudous', 'fraise'))
    w.pickup({ id: 'fraise', at: [55.0, 66.3], map: 'salon', tex: 'doudou', fn: () => { doudou('fraise'); w.say([['clem', 'La petite fraise ! Trempée, mais toujours le sourire.', 'love']]); } });
  if (!save.has('secrets', 'weldom-tuyau'))
    w.pickup({ id: 'tuyau', at: [33.4, 72.4], map: 'salon', tex: 'star', fn: () => { save.add('secrets', 'weldom-tuyau'); w.say([['clem', 'Un tuyau d\'arrosage Weldom, abandonné sous la pluie. Il ne sert plus à rien du tout. Parfait.', 'laugh']]); } });

  if (!done('stop')) {
    w.addNpc({ id: 'sam', sheet: 'sam', at: 'salon:abri_sam', dir: 'left' });
    if (!done('start')) {
      w.spawnPlayer('salon:lycee', 'down');
      await chapterCard('Chapitre 2', 'Arrêt Hôpital', 'Salon-de-Provence · 9 mai 2023');
      await w.say([['clem', 'Deux heures de maths. J\'ai rien écouté.', 'smug']]);
      await phoneSheet('Sam', [
        { me: false, text: 'Je suis à l\'arrêt Hôpital.' },
        { me: false, text: 'Sans parapluie. Par choix artistique.' },
        { me: true, text: 'T\'es pas sérieux' },
        { me: false, text: 'Viens voir.' },
      ]);
      mark('start');
    } else w.spawnPlayer('salon:lycee', 'down');
    w.objective('Rejoins Sam sous l\'abribus', 'salon:abri_clem');
    await w.reach('salon:abri_clem', 30);
    w.objective(null);
    w.lock();
    await w.moveTo(w.player, 'clem', 'salon:abri_clem', 50);
    w.faceEachOther(w.npc('sam')!, 'sam');
    w.unlock();
    await w.say([
      ['sam', 'Salut.', 'happy'],
      ['clem', 'T\'es trempé.', 'laugh'],
      ['sam', 'Je trouve que ça me donne un genre.', 'smug'],
      ['clem', 'Le genre serpillière.', 'laugh'],
      ['sam', 'Ton bus, c\'est lequel, déjà ?', 'shy'],
      ['clem', 'Celui qui vient de passer.', 'shy'],
    ]);
    mark('stop');
  } else {
    w.addNpc({ id: 'sam', sheet: 'sam', at: 'salon:abri_sam', dir: 'left' });
    w.spawnPlayer('salon:abri_clem', 'right');
  }

  w.lock();
  // ---- 1. in Sam's head
  if (!done('courage')) {
    await narrate(['Dans ma tête, ce n\'était pas la pluie qui tombait.'], '#1d2540');
    const stars = await courageGame();
    save.set('ch2:courage-stars', stars);
    mark('courage');
  }
  // ---- 2. the rain on the roof
  if (!done('pluie')) {
    await w.say([['sam', 'Écoute. La pluie sur le toit.', 'shy'], ['clem', 'Ça fait une musique.', 'happy']]);
    const stars = await pluieGame();
    save.set('ch2:pluie-stars', stars);
    mark('pluie');
  }
  // ---- 3. the kiss
  if (!done('bisou')) {
    w.faceEachOther(w.npc('sam')!, 'sam');
    await w.say([['sam', 'Clem…', 'shy'], ['clem', 'Quoi ?', 'shy']]);
    await kiss(w);
    await w.wait(400);
    await w.say([
      ['clem', '…', 'love'],
      ['sam', 'Dans un film, on m\'aurait dit que c\'était trop cliché.', 'love'],
      ['clem', 'Heureusement qu\'on est pas dans un film.', 'laugh'],
    ]);
    rose('ch2-abribus');
    await w.say([['clem', 'Il y a une rose blanche sur le banc de l\'abribus. Tu l\'as cachée là quand ?', 'surprised'], ['sam', 'Je dirai rien.', 'smug']]);
    achieve('Sous la pluie');
    mark('bisou');
  }
  w.unlock();

  // ---- 4. a little time before the bus (the rain is softer now)
  w.objective('Le 86 arrive bientôt. Profite.', null);
  await w.wait(300);
  w.lock();
  const bus = await busComes(w);
  await w.say([
    ['clem', 'C\'est le mien, celui-là.', 'shy'],
    ['sam', 'Tu es sûre ? On peut en rater un deuxième.', 'smug'],
    ['clem', 'Ma mère m\'attend.', 'laugh'],
    ['sam', 'À demain ?', 'shy'],
    ['clem', 'À demain.', 'love'],
  ]);
  await w.moveTo(w.player, 'clem', [48.2, 71.9], 60);
  w.player.setVisible(false);
  w.tweens.add({ targets: bus, x: 38 * 32, duration: 2400, ease: 'Cubic.In', onComplete: () => bus.destroy() });
  await w.wait(1800);
  w.unlock();
  w.objective(null);

  // ---- 5. that night
  sound.music('night');
  sound.ambience('night');
  await narrate(['Le soir même.'], '#10142a');
  await phoneSheet('Sam', [
    { me: false, text: 'Je crois que je vais pas dormir' },
    { me: true, text: 'Moi non plus' },
    { me: false, text: 'Clem' },
    { me: true, text: 'Quoi' },
    { me: false, text: 'Je t\'aime' },
    { me: true, text: 'Moi aussi je t\'aime' },
  ]);
  const k = await choose(['C\'est lui qui l\'a dit en premier', 'C\'est elle, en vrai', 'On dira que c\'est lui'], 'Qui l\'a dit en premier ?');
  await narrate([
    k === 1 ? 'Elle dira toujours que non.' : k === 2 ? 'Version officielle. Validée par les deux parties.' : 'Il dira toujours que oui.',
    'Et le soir même, j\'ai vécu la soirée la plus improbable de ma vie.',
    'Mais ça, c\'est une autre histoire.',
  ], '#10142a');
  w.setMood(null);
  sound.ambience('none');
  mark('end');
  save.add('souvenirs', 'ch2');
  const stars = Number(save.flag('ch2:courage-stars') || 0) + Number(save.flag('ch2:pluie-stars') || 0);
  await chapterEnd(
    'Arrêt Hôpital',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch2')).length} / 1`],
      ['Étoiles', `${stars} / 6`],
      ['Doudou', save.has('doudous', 'fraise') ? 'trouvé' : 'caché'],
    ],
    'Prochain chapitre : Babylone.',
  );
}
