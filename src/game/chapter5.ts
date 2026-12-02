/**
 * Chapitre 5 · La cabane (début 2024).
 * One day, Clem came to Sam's: his mother's house in Mallemort. Quino and Bianca adopt her straight away
 * (the real test), the pool, Sam's bedroom and its TV, popcorn stolen by Bianca. And at his father's in
 * Mérindol, la cabane: his bed, their hut.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, narrate, pixelSpeaker } from '../engine/ui';
import { cabaneGame } from '../minigames/cabane';
import { ploufGame } from '../minigames/plouf';
import { popcornGame } from '../minigames/popcorn';
import { openStop, ride } from './bus86';
import { chapterCard, chapterEnd } from './cards';
import { achieve, doudou, rose } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('maman', 'La mère de Sam', 'sprites/maman.png');
pixelSpeaker('papa', 'Le père de Sam', 'sprites/papa.png');

const done = (k: string) => !!save.flag('ch5:' + k);
const mark = (k: string) => save.set('ch5:' + k);

/** Throw the ball: it flies across the garden, the two dogs race for it. */
async function ball(w: World) {
  const [bx, by] = w.pt('mallemort:balle');
  const b = w.add.circle(w.player.x, w.player.y - 20, 4, 0xd8e84a).setDepth(1e6);
  sound.sfx('whoosh');
  await new Promise<void>((r) => w.tweens.add({ targets: b, x: bx, y: by, duration: 700, ease: 'Quad.Out', onComplete: () => r() }));
  const q = w.npc('quino'), bi = w.npc('bianca');
  if (q && bi) {
    await Promise.all([w.moveTo(q, 'quino', [bx / 32 - 0.4, by / 32], 140), w.moveTo(bi, 'bianca', [bx / 32 + 0.4, by / 32], 120)]);
    b.destroy();
    w.emote(q, '!');
    await Promise.all([w.moveTo(q, 'quino', [w.player.x / 32 - 0.8, w.player.y / 32 + 0.3], 110), w.moveTo(bi, 'bianca', [w.player.x / 32 + 0.8, w.player.y / 32 + 0.3], 100)]);
    w.emote(bi, '♥');
  }
}

export async function chapter5(w: World) {
  w.chapter = 'Chapitre 5 · La cabane';
  townEvents(w);
  sound.music('salon');
  w.setPlayer('clem');

  // Sam's family and the dogs
  w.addNpc({ id: 'maman', sheet: 'maman', at: [20.0, 12.4], map: 'mallemort', dir: 'left' });
  w.talkTo('maman', () => w.say([
    ['maman', 'Tu restes manger ? J\'ai fait des pâtes. Beaucoup de pâtes. Sam en mange pour trois.', 'happy'],
    ['clem', 'Avec plaisir.', 'shy'],
    ['maman', 'Et s\'il t\'embête, tu me le dis.', 'smug'],
  ]));
  w.addNpc({ id: 'quino', sheet: 'quino', at: [16.0, 20.0], map: 'mallemort', dir: 'left', path: [[16, 20], [22, 19.6], [23.5, 15.0], [18, 20.4]] });
  w.addNpc({ id: 'bianca', sheet: 'bianca', at: [19.0, 20.4], map: 'mallemort', dir: 'right', path: [[19, 20.4], [5, 19.8], [3.6, 12.6], [19, 20.4]] });
  if (!save.has('doudous', 'gros-chien'))
    w.pickup({ id: 'gros-chien', at: [16.2, 7.2], map: 'maison_maman', tex: 'doudou', fn: () => { doudou('gros-chien'); w.say([['clem', 'Mon gros chien ! Il prend toute la place sur le lit. Comme Sam.', 'love']]); } });

  // ---- 1. arrival in Mallemort
  if (!done('chiens')) {
    w.spawnPlayer('mallemort:arret', 'up');
    if (!done('start')) {
      await chapterCard('Chapitre 5', 'La cabane', 'Mallemort · Mérindol · début 2024');
      await narrate(['Et un jour, tu es venue chez moi. Chez ma mère, à Mallemort.', 'Au début, c\'était toujours toi qui venais. Moi, chez toi, pas encore.']);
      mark('start');
    }
    w.addNpc({ id: 'sam', sheet: 'sam', at: [14.5, 20.6], map: 'mallemort', dir: 'down' });
    w.objective('Le portail de la maison', 'mallemort:portail');
    await w.reach('mallemort:portail', 40);
    await w.say([
      ['sam', 'Bienvenue à Mallemort. Attention, c\'est le moment le plus important.', 'shy'],
      ['clem', 'Ta mère ?', 'surprised'],
      ['sam', 'Non. Les chiens.', 'smug'],
    ]);
    w.makeFollower('sam');
    // the dogs come running: pet both, then throw the ball
    const pet = new Set<string>();
    await new Promise<void>((ok) => {
      for (const id of ['quino', 'bianca'])
        w.talkTo(id, async () => {
          w.emote(w.npc(id)!, '♥');
          sound.sfx('heart');
          await w.say([['clem', id === 'quino' ? 'Quino ! Il me fait des fêtes comme si on se connaissait depuis toujours.' : 'Bianca, tu me lèches la main. Ça veut dire oui ?', 'love']]);
          pet.add(id);
          if (pet.size === 2) ok();
        }, 'Caresser');
      w.objective('Les chiens d\'abord : caresse Quino et Bianca', null);
    });
    w.objective('Lance-leur la balle', 'mallemort:jardin');
    await new Promise<void>((ok) =>
      w.use({ id: 'balle', at: 'mallemort:jardin', r: 60, label: 'Lancer la balle', fn: async () => { w.unuse('balle'); await ball(w); ok(); } }),
    );
    await w.say([['sam', 'Quino et Bianca t\'ont adoptée direct. Ça, c\'était le vrai test.', 'love'], ['clem', 'Et ta mère ?', 'smug'], ['sam', 'Elle aussi. Mais elle, c\'était plus facile.', 'laugh']]);
    achieve('Adoptée par les chiens');
    mark('chiens');
  } else {
    w.spawnPlayer('mallemort:jardin', 'down');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [21.0, 15.0], map: 'mallemort', dir: 'left' });
    w.makeFollower('sam');
  }

  // ---- 2. the pool
  if (!done('plouf')) {
    w.objective('La piscine : concours de bombes', 'mallemort:piscine');
    await w.reach('mallemort:piscine', 46);
    await w.say([['sam', 'Concours de bombes. Le perdant fait la vaisselle.', 'smug'], ['clem', 'T\'as déjà perdu.', 'laugh']]);
    w.lock();
    const res = await ploufGame();
    save.set('ch5:plouf-stars', res.stars);
    w.unlock();
    await w.say([['clem', 'Dix centimètres. Tu les as mesurés comment ?', 'smug'], ['sam', 'À l\'œil. Un œil d\'expert.', 'smug']]);
    mark('plouf');
  }

  // ---- 3. Sam's bedroom: the TV, the popcorn, Bianca
  if (!done('tele')) {
    w.objective('La chambre de Sam', 'maison_maman:tele');
    await w.reach('maison_maman:tele', 40);
    await w.say([['sam', 'On regarde quoi ?', 'happy']]);
    const k = await choose(['Whiplash', 'Des vidéos YouTube', 'Un film d\'horreur avec des serpents'], 'Soirée télé');
    const film = ['Whiplash', 'Des vidéos YouTube', 'Pas de serpents. Ce sera Whiplash'][k];
    if (k === 2) await w.say([['clem', 'NON.', 'surprised'], ['sam', 'Whiplash, alors.', 'laugh']]);
    if (k === 0 || k === 2) await w.say([['sam', 'Tu savais que J.K. Simmons s\'est vraiment…', 'happy'], ['clem', 'Lance le film, Sam.', 'smug']]);
    w.lock();
    const stars = await popcornGame(film);
    save.set('ch5:popcorn-stars', stars);
    w.unlock();
    await w.say([['clem', 'Ta chambre, la télé, la piscine. On fait plein de trucs.', 'love'], ['sam', 'Et parfois rien du tout. Et c\'est parfait.', 'love']]);
    mark('tele');
  }

  // ---- 4. at his father's in Mérindol: la cabane
  if (!done('cabane')) {
    await narrate(['Et chez mon père, à Mérindol, il y a la cabane.', 'Mon lit. Notre cabane.']);
    if (w.mapKey !== 'merindol') {
      w.lock();
      await ride('Mallemort', 'Mérindol');
      await w.goto('merindol', 'merindol:entry', 'up');
      w.unlock();
    }
    w.addNpc({ id: 'papa', sheet: 'papa', at: [11.4, 8.6], map: 'merindol', dir: 'left' });
    w.talkTo('papa', () => w.say([['papa', 'Faites comme chez vous. Sauf la vaisselle : ça, faites comme chez moi. Pas du tout.', 'smug']]));
    await w.say([['papa', 'Salut Clem ! Sam m\'a dit que tu adores les sushis. J\'ai fait… des pâtes.', 'happy'], ['clem', 'J\'adore les pâtes aussi.', 'laugh']]);
    w.objective('La cabane : le lit de Sam', 'merindol:cabane');
    await w.reach('merindol:cabane', 40);
    w.lock();
    const stars = await cabaneGame();
    save.set('ch5:cabane-stars', stars);
    w.unlock();
    rose('ch5-cabane');
    await w.say([['clem', 'Elle est parfaite.', 'love'], ['sam', 'Interdiction d\'y entrer sans enlever ses chaussures.', 'smug'], ['clem', 'Et sans doudou.', 'smug']]);
    mark('cabane');
  }

  openStop('mallemort');
  openStop('merindol');
  mark('end');
  save.add('souvenirs', 'ch5');
  const total = ['plouf', 'popcorn', 'cabane'].reduce((n, k) => n + Number(save.flag('ch5:' + k + '-stars') || 0), 0);
  await chapterEnd(
    'La cabane',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch5')).length} / 1`],
      ['Étoiles', `${total} / 9`],
      ['Doudou', save.has('doudous', 'gros-chien') ? 'trouvé' : 'caché'],
    ],
    'Prochain chapitre : Le panier garni.',
  );
}
