/** Prologue: April 2023, the first message, the Martinique nights. */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { narrate, say, choose, toast, Line } from '../engine/ui';
import { MessageGame } from '../minigames/message';
import { Cinematic, bedroomSvg, splitSvg } from './cinematic';

const off = (...t: string[]) => say(t.map((x) => ['off', x] as Line));

export async function playPrologue() {
  sound.music('phone');
  sound.ambience('night');
  await narrate(['Avril 2023.', 'Toi, tu m\'avais pas vu.', 'Moi, si.']);
  await stage.go(new Cinematic(bedroomSvg()));
  await off(
    'Tu attendais ton bus, à l\'arrêt Hôpital. J\'ai plus regardé que toi.',
    'Le lendemain, j\'ai demandé ton prénom à un pote de ton lycée. Il m\'a filé ton Insta. Je lui dois tout.',
    'Ce soir-là, je faisais un tournoi de poker.',
  );
  await choose(['Tapis !', 'Je me couche'], 'Ta main : un 7 et un 2. La pire main du poker.');
  sound.sfx('error');
  await off('Éliminé au premier tour. Meilleure défaite de ma vie : j\'avais tout mon temps pour t\'écrire.');
  const game = new MessageGame();
  await stage.go(game);
  const stars = await game.done;
  save.set('msg:stars', stars);
  if (save.add('achievements', 'Premier message')) {
    sound.sfx('pick');
    toast('Succès : Premier message', 'star', '★'.repeat(stars) + '☆'.repeat(3 - stars));
  }
  await off('Et là est parti un début de conversation.');
  sound.ambience('sea');
  await stage.go(new Cinematic(splitSvg()), '#fff6e8');
  await off(
    'Au même moment, tu prenais l\'avion pour la Martinique.',
    'Nos deux premières semaines, on les a passées avec un océan et un décalage horaire entre nous.',
    'Quand tu te levais, chez moi il était super tard. Je restais réveillé pour te parler.',
    'On se connaissait même pas, et j\'essayais de te faire rire un maximum.',
  );
  if (save.add('souvenirs', 'prologue')) toast('Souvenir ajouté au carnet', 'book', 'Un phare au milieu de l\'océan');
  save.set('prologue');
}
