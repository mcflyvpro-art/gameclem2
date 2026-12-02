/**
 * Chapitre 4 · Ligne 86 (2023-2024).
 * Sam at the boarding school in Avignon, Clem in première in Salon. Night calls under the blanket,
 * the great Friday journey (train, then the 86), Clem slipping out of the house without her parents
 * seeing, and the fifteen minutes they get together on the Cours. It was worth it every time.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, narrate, phoneSheet, pixelSpeaker, toast } from '../engine/ui';
import { couetteGame } from '../minigames/couette';
import { trajetGame } from '../minigames/trajet';
import { openStop, ride } from './bus86';
import { chapterCard, chapterEnd } from './cards';
import { achieve, daron, doudou, rose } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('virginie', 'Virginie', 'sprites/virginie.png');
pixelSpeaker('seb', 'Sébastien', 'sprites/seb.png');
pixelSpeaker('coloc', 'Le coloc', 'sprites/eleve2.png');
pixelSpeaker('surveillant', 'Le surveillant', 'sprites/surveillant.png');
pixelSpeaker('controleur', 'Le contrôleur', 'sprites/controleur.png');

const done = (k: string) => !!save.flag('ch4:' + k);
const mark = (k: string) => save.set('ch4:' + k);

const EXCUSES = [
  { t: 'Je vais chez Inès réviser', ok: true, v: 'Réviser. Un samedi. D\'accord…' },
  { t: 'Je vais promener Tahaa', ok: false, v: 'Tahaa est en train de dormir sur le canapé, ma chérie.' },
  { t: 'Je vais voir un garçon', ok: false, v: 'Très drôle. Allez, file réviser.' },
];

/** The fifteen minutes: a countdown in the objective, real seconds. */
async function quinzeMinutes(w: World) {
  const lines: [string, string, string][] = [
    ['clem', 'T\'as fait combien de temps de trajet ?', 'happy'],
    ['sam', 'Trois heures quarante.', 'smug'],
    ['clem', 'Pour quinze minutes ?', 'surprised'],
    ['sam', 'Pour quinze minutes.', 'love'],
  ];
  let left = 15;
  w.objective(`15 minutes ensemble · ${left} s`, null);
  const tick = window.setInterval(() => {
    left--;
    w.objective(`15 minutes ensemble · ${Math.max(0, left)} s`, null);
  }, 1000);
  await w.say(lines as never);
  while (left > 0) await w.wait(250);
  clearInterval(tick);
  w.objective(null);
}

export async function chapter4(w: World) {
  w.chapter = 'Chapitre 4 · Ligne 86';
  townEvents(w);

  // ================================================== Avignon, the boarding school, at night
  if (!done('couette')) {
    w.setPlayer('sam');
    w.setMood('night');
    sound.music('night');
    w.spawnPlayer('internat:entry', 'up');
    w.addNpc({ id: 'coloc', sheet: 'eleve2', at: [10.6, 8.6], map: 'internat', dir: 'left' });
    w.talkTo('coloc', () => w.say([['coloc', 'Encore au téléphone avec ta Salonaise ? Mets un oreiller sur ta tête, au moins.', 'smug']]));
    if (!save.has('doudous', 'kino'))
      w.pickup({ id: 'kino', at: [3.6, 5.6], map: 'internat', tex: 'doudou', fn: () => { doudou('kino'); w.say([['sam', 'Kino ! Il était tombé sous le lit. Il fait tous les trajets avec moi.', 'love']]); } });
    if (!done('start')) {
      await chapterCard('Chapitre 4', 'Ligne 86', 'Avignon · Salon · 2023-2024');
      await narrate(['Moi en internat à Avignon. Toi en première à Salon.', 'On a tenté la distance.'], '#10142a');
      mark('start');
    }
    w.objective('Il est tard. Va te coucher… avec ton téléphone.', 'internat:lit');
    await w.reach('internat:lit', 30);
    w.objective(null);
    w.lock();
    const stars = await couetteGame();
    save.set('ch4:couette-stars', stars);
    w.unlock();
    mark('couette');
  }

  // ================================================== Friday: Avignon → Salon
  if (!done('trajet')) {
    w.setPlayer('sam');
    w.setMood(null);
    sound.music('phone');
    await narrate(['Vendredi.'], '#10142a');
    w.spawnPlayer('avignon:lycee', 'down');
    w.addNpc({ id: 'controleur', sheet: 'controleur', at: [21.0, 33.2], map: 'avignon', dir: 'left' });
    w.talkTo('controleur', () => w.say([['controleur', 'Le TER pour Salon ? Quai A. Il part quand il part, jeune homme.', 'smug']]));
    w.addNpc({ id: 'surveillant', sheet: 'surveillant', at: [20.4, 18.4], map: 'avignon', dir: 'down' });
    w.talkTo('surveillant', () => w.say([['surveillant', 'Encore Salon ce week-end ? Tu connais plus le trajet que tes cours.', 'smug']]));
    await phoneSheet('Clem', [
      { me: false, text: 'Tu arrives à quelle heure ?' },
      { me: true, text: 'Train à 16 h 12, puis le 86' },
      { me: true, text: 'Si tout va bien, 19 h 50' },
      { me: false, text: 'Et je dois rentrer à 20 h' },
      { me: true, text: 'Dix minutes alors. Ça me va' },
    ]);
    w.objective('Le TER pour Salon : gare d\'Avignon, quai A', 'avignon:train');
    await w.reach('avignon:train', 40);
    w.objective(null);
    w.lock();
    const res = await trajetGame();
    save.set('ch4:trajet-stars', res.stars);
    if (res.rose) rose('ch4-quai');
    if (res.fraise) save.add('secrets', 'fraise-wagon');
    if (res.deaths === 0) achieve('Trajet parfait');
    w.unlock();
    mark('trajet');
  }

  // ================================================== Meanwhile, in Pélissanne
  if (!done('sortie')) {
    w.setPlayer('clem');
    sound.music('salon');
    await narrate(['Pendant ce temps, à Pélissanne.', 'Au début, tu me cachais à tes parents. Tu mentais pour sortir me voir.'], '#1b1420');
    w.spawnPlayer('maison_clem:chambre', 'down');
    w.addNpc({ id: 'virginie', sheet: 'virginie', at: 'maison_clem:canape', dir: 'up' });
    w.addNpc({ id: 'seb', sheet: 'seb', at: 'maison_clem:table', dir: 'right' });
    w.addNpc({ id: 'tahaa', sheet: 'tahaa', at: [15.0, 14.6], map: 'maison_clem', dir: 'left' });
    w.talkTo('tahaa', async () => {
      w.emote(w.npc('tahaa')!, '♥');
      await w.say([['clem', 'Chut, Tahaa. Tu m\'as pas vue.', 'shy']]);
    }, 'Caresser');
    if (!done('excuse')) {
      await w.say([['virginie', 'Clem ? Tu vas où, comme ça ?', 'happy']]);
      for (;;) {
        const k = await choose(EXCUSES.map((e) => e.t), 'Une excuse, vite.');
        await w.say([['virginie', EXCUSES[k].v, EXCUSES[k].ok ? 'happy' : 'smug']]);
        if (EXCUSES[k].ok) break;
      }
      await w.say([['clem', 'Bon. Maintenant, sortir sans que papa me pose dix questions.', 'smug']]);
      mark('excuse');
    }
    // Virginie glances toward the corridor, Sébastien looks up from his newspaper: their looks are cones
    let caught = 0;
    const back = async () => {
      caught++;
      w.lock();
      await w.say([[caught % 2 ? 'seb' : 'virginie', caught % 2 ? 'Tu vas où ? Avec qui ? Il a quel âge ? Il fait quoi ?' : 'Tu as oublié ta veste, ma chérie. Remonte la chercher.', 'smug']]);
      w.unlock();
      await w.goto('maison_clem', 'maison_clem:chambre', 'down');
    };
    w.watch('virginie', { range: 120, fov: 0.6, onSee: back });
    w.watch('seb', { range: 130, fov: 0.55, onSee: back });
    const looks = window.setInterval(() => {
      const t = Date.now() / 1000;
      w.turn('virginie', Math.sin(t * 0.9) > 0.3 ? 'down' : 'up');
      w.turn('seb', Math.sin(t * 0.7 + 1) > 0 ? 'right' : 'down');
    }, 400);
    w.objective('Sors par la porte d\'entrée sans te faire voir', 'pelissanne:out_maison');
    await w.reach('pelissanne:out_maison', 40);
    clearInterval(looks);
    w.unwatch();
    if (!caught) achieve('Agent secret');
    if (!save.has('roses', 'ch4-jardin'))
      w.pickup({ id: 'rose-jardin', at: [11.2, 17.0], map: 'pelissanne', tex: 'rose', fn: () => rose('ch4-jardin') });
    w.objective('L\'arrêt du 86, au bout de la rue', 'pelissanne:arret');
    await w.reach('pelissanne:arret', 40);
    w.objective(null);
    w.lock();
    await ride('Pélissanne', 'Salon · Cours Carnot');
    w.unlock();
    mark('sortie');
  }

  // ================================================== Salon: fifteen minutes
  w.setPlayer('clem');
  if (!done('rdv')) {
    w.spawnPlayer('salon:bus', 'down');
    w.addNpc({ id: 'sam', sheet: 'sam', at: [30.4, 46.7], map: 'salon', dir: 'left' });
    w.addNpc({ id: 'chauffeur', sheet: 'controleur', at: [24.6, 46.6], map: 'salon', dir: 'right' });
    daron(w, 'ch4-chauffeur', 'chauffeur', 'Le chauffeur du 86, moustache au vent… beau gosse ?');
    await w.say([['sam', 'Salut. J\'ai couru.', 'happy'], ['clem', 'Ça se voit.', 'laugh']]);
    w.makeFollower('sam');
    await quinzeMinutes(w);
    await w.say([
      ['clem', 'Déjà ?', 'sad'],
      ['sam', 'Le dernier 86 part dans deux minutes.', 'shy'],
      ['clem', 'Quatre heures de trajet pour quinze minutes. T\'es fou.', 'love'],
      ['sam', 'Ça valait le coup.', 'love'],
    ]);
    achieve('Quinze minutes, ça valait le coup');
    mark('rdv');
  }

  openStop('pelissanne');
  openStop('avignon');
  sound.music('night');
  await narrate(['C\'était quand même costaud.', 'Et à chaque fois, ça valait le coup.'], '#1b1420');
  mark('end');
  save.add('souvenirs', 'ch4');
  const stars = Number(save.flag('ch4:couette-stars') || 0) + Number(save.flag('ch4:trajet-stars') || 0);
  await chapterEnd(
    'Ligne 86',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch4')).length} / 2`],
      ['Étoiles', `${stars} / 6`],
      ['Doudou', save.has('doudous', 'kino') ? 'trouvé' : 'caché'],
    ],
    'Prochain chapitre : La cabane.',
  );
  toast('Ligne 86 : Pélissanne et Avignon desservis', 'star');
}
