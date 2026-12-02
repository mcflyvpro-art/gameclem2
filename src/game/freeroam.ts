/** After the last written chapter: a free walk with Sam, every place open, every stop of the 86 that is unlocked. */
import { sound } from '../engine/audio';
import { townEvents } from './town';
import type { World } from './world';

export async function freeRoam(w: World) {
  w.chapter = 'Balade libre';
  townEvents(w);
  sound.music('salon');
  w.spawnPlayer('salon:bus', 'down');
  w.addNpc({ id: 'sam', sheet: 'sam', at: [30.2, 46.6], map: 'salon', dir: 'left' });
  w.makeFollower('sam');
  w.objective('La suite arrive bientôt. Balade-toi, il reste des secrets.', null);
  return new Promise<void>(() => {});
}
