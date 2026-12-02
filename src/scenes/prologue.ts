/** Prologue: the first message, before the first date. Short on purpose. */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { narrate, choose, toast } from '../engine/ui';
import { MessageGame } from '../minigames/message';

export async function playPrologue() {
  sound.music('phone');
  sound.ambience('night');
  await narrate(['Avril 2023.', 'Je t\'avais vue à l\'arrêt de bus. Toi, non.']);
  await choose(['Tapis !', 'Je me couche'], 'Ce soir-là, tournoi de poker. Ta main : un 7 et un 2.');
  sound.sfx('error');
  await narrate(['Éliminé au premier tour.', 'J\'avais tout mon temps pour t\'écrire.']);
  const game = new MessageGame();
  await stage.go(game);
  const stars = await game.done;
  save.set('msg:stars', stars);
  if (save.add('achievements', 'Premier message')) toast('Succès : Premier message', 'star', '★'.repeat(stars) + '☆'.repeat(3 - stars));
  sound.ambience('sea');
  await narrate(['Le lendemain, tu partais en Martinique.', 'Deux semaines de messages, six heures de décalage.', 'Puis tu es rentrée.'], '#16213a');
  save.add('souvenirs', 'prologue');
  save.set('prologue');
}
