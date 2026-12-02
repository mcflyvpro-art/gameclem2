/**
 * Chapitre 6 · Le panier garni (2024).
 * The first time at Clem's in Pélissanne: Virginie and her infinite kindness, Tahaa, Bibou chien.
 * The second time, the father too: a panier garni crafted like on a workbench, the great oral at dinner,
 * then the parents go out and leave them the house, the sushis, and Tahaa who wants all of them.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { narrate, pixelSpeaker } from '../engine/ui';
import { etabliGame } from '../minigames/etabli';
import { oralGame } from '../minigames/oral';
import { sushisGame } from '../minigames/sushis';
import { chapterCard, chapterEnd } from './cards';
import { achieve, doudou, rose } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('virginie', 'Virginie', 'sprites/virginie.png');
pixelSpeaker('seb', 'Sébastien', 'sprites/seb.png');
pixelSpeaker('jeanne', 'Jeanne', 'sprites/jeanne.png');

const done = (k: string) => !!save.flag('ch6:' + k);
const mark = (k: string) => save.set('ch6:' + k);

export async function chapter6(w: World) {
  w.chapter = 'Chapitre 6 · Le panier garni';
  townEvents(w);
  sound.music('salon');
  w.setPlayer('sam');

  w.addNpc({ id: 'tahaa', sheet: 'tahaa', at: [16.0, 13.6], map: 'pelissanne', dir: 'left', path: [[16, 13.6], [21, 13.0], [19.6, 20.6], [12.4, 20.4]] });
  w.talkTo('tahaa', async () => {
    w.emote(w.npc('tahaa')!, '♥');
    sound.sfx('heart');
    await w.say([['sam', 'Tahaa. Le seul de la maison qui m\'a aimé tout de suite.', 'happy']]);
  }, 'Caresser');
  w.addNpc({ id: 'jeanne', sheet: 'jeanne', at: [5.0, 18.6], map: 'pelissanne', dir: 'up' });
  w.talkTo('jeanne', () => w.say([['jeanne', 'C\'est toi le copain de Clem ? Tu fais quoi comme sport ? Tu connais des youtubeurs ?', 'happy'], ['sam', 'Euh…', 'surprised'], ['jeanne', 'D\'accord, t\'es nul. Bienvenue quand même.', 'smug']]));

  // ---- 1. the first time: Virginie, Tahaa, Bibou chien
  if (!done('visite')) {
    w.spawnPlayer('pelissanne:arret', 'up');
    if (!done('start')) {
      await chapterCard('Chapitre 6', 'Le panier garni', 'Pélissanne · 2024');
      await narrate(['Et puis un jour, c\'est moi qui suis venu chez toi.', 'À Pélissanne. Chez tes parents.']);
      mark('start');
    }
    w.addNpc({ id: 'virginie', sheet: 'virginie', at: [14.5, 20.4], map: 'pelissanne', dir: 'down' });
    w.addNpc({ id: 'clem', sheet: 'clem', at: [15.6, 20.4], map: 'pelissanne', dir: 'down' });
    w.objective('Le portail de chez Clem', 'pelissanne:portail');
    await w.reach('pelissanne:portail', 44);
    await w.say([
      ['virginie', 'Sam ! Entre, entre. Tu as mangé ? Tu as soif ? Tu as fait bon voyage ? Tu as froid ?', 'happy'],
      ['sam', 'Bonjour madame. Oui, non, oui, non.', 'shy'],
      ['virginie', 'Virginie. Appelle-moi Virginie. Tu veux un gâteau ? Il en reste un entier.', 'happy'],
      ['clem', 'Maman. Laisse-le respirer.', 'laugh'],
    ]);
    w.removeNpc('virginie');
    w.removeNpc('clem');
    w.addNpc({ id: 'clem', sheet: 'clem', at: [15.6, 20.0], map: 'pelissanne', dir: 'down' });
    w.makeFollower('clem');
    w.objective('Clem veut te montrer sa chambre', 'maison_clem:chambre');
    await w.reach('maison_clem:chambre', 40);
    await w.say([
      ['clem', 'Bon. Ma chambre. Ne regarde pas le bazar.', 'shy'],
      ['sam', 'J\'ai un truc pour toi.', 'shy'],
      ['clem', 'Un chien ?', 'surprised'],
      ['sam', 'Bibou chien. Il a fait tout le trajet dans mon sac. Il est un peu écrasé.', 'love'],
      ['clem', 'Il est parfait.', 'love'],
    ]);
    doudou('bibou-chien');
    w.emote(w.player, '♥');
    w.objective(null);
    mark('visite');
  }

  // ---- 2. the second time: the panier garni for her father
  if (!done('panier')) {
    w.dropFollower();
    await narrate(['La deuxième fois, il y avait aussi son père.', 'Sébastien. Ingénieur. Peu de mots. Beaucoup de silences.', 'J\'avais prévu un cadeau.']);
    w.lock();
    const stars = await etabliGame();
    save.set('ch6:panier-stars', stars);
    w.unlock();
    mark('panier');
  }

  // ---- 3. dinner with both parents
  if (!done('oral')) {
    w.spawnPlayer('maison_clem:entry', 'up');
    w.addNpc({ id: 'seb', sheet: 'seb', at: 'maison_clem:table', dir: 'right' });
    w.addNpc({ id: 'virginie', sheet: 'virginie', at: [14.8, 13.4], map: 'maison_clem', dir: 'left' });
    w.addNpc({ id: 'clem', sheet: 'clem', at: [13.0, 15.4], map: 'maison_clem', dir: 'up' });
    await w.say([
      ['sam', 'Bonsoir monsieur. C\'est pour vous.', 'shy'],
      ['seb', '…', 'smug'],
      ['seb', 'Des calissons.', 'surprised'],
      ['virginie', 'Il adore les calissons ! Il en mange en cachette.', 'laugh'],
      ['seb', 'Pas en cachette. Discrètement. Assieds-toi.', 'smug'],
    ]);
    w.lock();
    const stars = await oralGame();
    save.set('ch6:oral-stars', stars);
    w.unlock();
    if (stars === 3) achieve('Le grand oral');
    mark('oral');
  }

  // ---- 4. the parents go out: sushis, and Tahaa
  if (!done('sushis')) {
    w.spawnPlayer('maison_clem:canape', 'down');
    w.addNpc({ id: 'clem', sheet: 'clem', at: [14.6, 8.2], map: 'maison_clem', dir: 'left' });
    w.addNpc({ id: 'tahaa', sheet: 'tahaa', at: [11.0, 12.0], map: 'maison_clem', dir: 'up' });
    await w.say([
      ['virginie', 'On sort ce soir. Il y a des sushis au frigo, c\'est pour vous. Tahaa, sois sage.', 'happy'],
      ['seb', 'Pas trop de bruit.', 'smug'],
      ['clem', 'Ils nous laissent la maison. Tout seuls. Avec des sushis.', 'love'],
      ['sam', 'Ta mère est la meilleure personne du monde.', 'love'],
    ]);
    w.lock();
    const stars = await sushisGame();
    save.set('ch6:sushis-stars', stars);
    w.unlock();
    rose('ch6-sushis');
    await w.say([
      ['clem', 'Il reste un sushi. On le partage ?', 'happy'],
      ['sam', 'Tahaa le regarde.', 'smug'],
      ['clem', 'On le donne à Tahaa.', 'laugh'],
    ]);
    achieve('Soirée sushis');
    mark('sushis');
  }

  w.setPlayer('clem');
  await narrate(['Ce soir-là, sur le canapé, avec Tahaa entre nous deux,', 'j\'ai compris que ta famille allait devenir un peu la mienne.']);
  mark('end');
  save.add('souvenirs', 'ch6');
  const total = ['panier', 'oral', 'sushis'].reduce((n, k) => n + Number(save.flag('ch6:' + k + '-stars') || 0), 0);
  await chapterEnd(
    'Le panier garni',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch6')).length} / 1`],
      ['Étoiles', `${total} / 9`],
      ['Doudou', save.has('doudous', 'bibou-chien') ? 'Bibou chien' : 'caché'],
    ],
    'Prochain chapitre : Dix-huit bougies.',
  );
}
