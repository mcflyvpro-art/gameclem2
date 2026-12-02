/**
 * Chapitre 7 · Dix-huit bougies (24 janvier 2025).
 * Her mother calls Sam: come, in secret. The train to Paris, her father and Clem at the station
 * (she doesn't know), the surprise, the car to a village near Nancy under the snow, and the whole family.
 * The day her father took Sam « en respect ». The day it all became serious.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { narrate, phoneSheet, pixelSpeaker } from '../engine/ui';
import { anecdoteGame, bougiesGame, quizGame, tricheGame } from '../minigames/famille';
import { chapterCard, chapterEnd } from './cards';
import { achieve, daron, doudou, rose } from './common';
import { townEvents } from './town';
import type { World } from './world';

pixelSpeaker('virginie', 'Virginie', 'sprites/virginie.png');
pixelSpeaker('seb', 'Sébastien', 'sprites/seb.png');
pixelSpeaker('oscar', 'Oscar', 'sprites/oscar.png');
pixelSpeaker('jeanne', 'Jeanne', 'sprites/jeanne.png');
pixelSpeaker('aurelie', 'Aurélie', 'sprites/aurelie.png');
pixelSpeaker('benoit', 'Benoît', 'sprites/benoit.png');
pixelSpeaker('justin', 'Justin', 'sprites/justin.png');
pixelSpeaker('mamie_conte', 'Mamie', 'sprites/mamie_conte.png');
pixelSpeaker('mamie_triche', 'Mamie Jo', 'sprites/mamie_triche.png');
pixelSpeaker('voyageur', 'Un voyageur', 'sprites/daron.png');

const done = (k: string) => !!save.flag('ch7:' + k);
const mark = (k: string) => save.set('ch7:' + k);

export async function chapter7(w: World) {
  w.chapter = 'Chapitre 7 · Dix-huit bougies';
  townEvents(w);
  w.setPlayer('sam_hiver');

  // ================================================== Paris: the surprise
  if (!done('surprise')) {
    sound.music('phone');
    w.spawnPlayer('paris_gare:arrivee', 'up');
    if (!done('start')) {
      await chapterCard('Chapitre 7', 'Dix-huit bougies', 'Paris · Nancy · 24 janvier 2025');
      await phoneSheet('Virginie', [
        { me: false, text: 'Sam, c\'est Virginie.' },
        { me: false, text: 'Pour les 18 ans de Clem, on fête ça dans la famille, vers Nancy.' },
        { me: false, text: 'Tu viens. Elle ne sait rien.' },
        { me: false, text: 'Sébastien et elle te récupèrent à la gare de Paris. Elle croit qu\'on va chercher un cousin.' },
        { me: true, text: 'J\'y serai.' },
      ]);
      mark('start');
    }
    // the station is busy; Clem looks around, her father next to her
    w.addNpc({ id: 'clem', sheet: 'clem_hiver', at: [11.0, 8.6], map: 'paris_gare', dir: 'down', path: [[11.0, 8.6], [16.0, 8.6], [16.0, 11.4], [11.0, 11.4]] });
    w.addNpc({ id: 'seb', sheet: 'seb', at: [13.0, 7.4], map: 'paris_gare', dir: 'down' });
    for (const [id, sheet, at, path] of [
      ['p1', 'walker1', [3, 13], [[3, 13], [24, 13]]], ['p2', 'walker2', [24, 10.5], [[24, 10.5], [2, 10.5]]],
      ['p3', 'p_tee', [6, 14.6], [[6, 14.6], [20, 14.6]]], ['p4', 'eleve4', [20, 6.4], [[20, 6.4], [6, 6.4]]],
    ] as [string, string, [number, number], [number, number][]][])
      w.addNpc({ id, sheet, at, map: 'paris_gare', path });
    w.addNpc({ id: 'voyageur', sheet: 'daron', at: [20.0, 7.9], map: 'paris_gare', dir: 'left' });
    daron(w, 'ch7-gare', 'voyageur', 'Lui, avec sa valise à roulettes et son écharpe… beau gosse ? (Clem me ferait faire ça.)');
    let seen = 0;
    w.watch('clem', {
      range: 120,
      fov: 0.7,
      onSee: async () => {
        seen++;
        w.lock();
        await w.say([['sam', 'Elle a failli me voir. Derrière un pilier, vite.', 'surprised']]);
        w.unlock();
        await w.goto('paris_gare', 'paris_gare:arrivee', 'up');
      },
    });
    w.objective('Surprends Clem par derrière, sans qu\'elle te voie', null);
    await new Promise<void>((ok) => {
      const check = () => {
        const c = w.npc('clem');
        if (c && w.mapKey === 'paris_gare' && Math.hypot(c.x - w.player.x, c.y - w.player.y) < 26) ok();
        else w.time.delayedCall(150, check);
      };
      check();
    });
    w.unwatch();
    w.objective(null);
    const c = w.npc('clem')!;
    w.lock();
    w.faceEachOther(c, 'clem_hiver');
    w.emote(c, '!');
    w.unlock();
    await w.say([
      ['sam', 'Salut.', 'smug'],
      ['clem', '…', 'surprised'],
      ['clem', 'QUOI ?!', 'surprised'],
      ['clem', 'Qu\'est-ce que tu fais là ?! Papa ! Tu savais ?!', 'laugh'],
      ['seb', 'Surprise.', 'smug'],
      ['clem', 'Je vais pleurer. Je pleure. C\'est bon, je pleure.', 'love'],
    ]);
    if (!seen) achieve('Surprise parfaite');
    w.removeNpc('clem');
    mark('surprise');
  }

  // ================================================== the village under the snow
  if (!done('arrivee')) {
    sound.music('night');
    await narrate(['Puis la voiture jusqu\'à Nancy. Trois heures.', 'Clem n\'a pas lâché ma main. Son père n\'a pas dit un mot. Je l\'ai pris comme un bon signe.'], '#10142a');
    w.setMood('snow');
    w.spawnPlayer('nancy:voiture', 'up');
    w.addNpc({ id: 'clem', sheet: 'clem_hiver', at: [11.8, 18.4], map: 'nancy', dir: 'up' });
    w.makeFollower('clem');
    if (!save.has('doudous', 'nounours'))
      w.pickup({ id: 'nounours', at: [26.0, 19.0], map: 'nancy', tex: 'doudou', fn: () => { doudou('nounours'); w.say([['clem', 'Le petit nounours Sephora ! Dans la neige ! Il a fait tout ce chemin ?', 'love']]); } });
    w.use({ id: 'bonhomme', at: 'nancy:bonhomme', r: 34, label: 'Regarder', fn: () => w.say([['clem', 'Un bonhomme de neige. Justin lui a mis une carotte au mauvais endroit.', 'laugh']]) });
    w.use({ id: 'sapin', at: 'nancy:sapin', r: 40, label: 'Regarder', fn: () => w.say([['sam', 'Il fait moins quatre. À Salon, il fait quinze. Je dis ça, je dis rien.', 'smug'], ['clem', 'Couvre-toi bien.', 'smug']]) });
    w.objective('La maison de la fête', 'nancy:porte');
    await w.reach('nancy:porte', 36);
    mark('arrivee');
  }

  // ================================================== the party
  w.setMood(null);
  sound.music('salon');
  if (!done('famille')) {
    if (w.mapKey !== 'fete') w.spawnPlayer('fete:entry', 'up');
    if (!w.follower) {
      w.addNpc({ id: 'clem', sheet: 'clem_hiver', at: [10.0, 11.6], map: 'fete', dir: 'up' });
      w.makeFollower('clem');
    }
    const family: [string, string, [number, number], string][] = [
      ['virginie', 'virginie', [6.2, 9.4], 'Tu es venu ! Tu as faim ? Il y a de tout. Il y a trop de tout.'],
      ['oscar', 'oscar', [12.6, 6.0], 'Alors c\'est toi. Tu joues à quoi ? Tu supportes quelle équipe ? Bon. On en reparlera.'],
      ['jeanne', 'jeanne', [9.8, 10.2], 'Tu es le premier copain de Clem qui vient ici. Enfin, le seul. Enfin, tu vois.'],
      ['aurelie', 'aurelie', [15.6, 6.2], 'Toi, tu dois être Sam ! Clem ne parle que de toi. Enfin, Virginie ne parle que de toi.'],
      ['benoit', 'benoit', [16.6, 7.2], 'Une bière ? Non, t\'as dix-sept ans. Un jus d\'orange, alors. Un grand.'],
      ['justin', 'justin', [3.2, 7.6], 'Tu sais faire des tours de magie ? Non ? T\'es pas drôle. Si, un peu.'],
    ];
    const met = new Set<string>();
    for (const [id, sheet, at, line] of family) {
      w.addNpc({ id, sheet, at, map: 'fete', dir: 'down' });
      w.talkTo(id, async () => {
        await w.say([[id, line, 'happy']]);
        met.add(id);
        w.objective(`Présente-toi à toute la famille (${met.size} / 6)`, null);
      });
    }
    w.addNpc({ id: 'seb', sheet: 'seb', at: [11.4, 9.8], map: 'fete', dir: 'left' });
    w.addNpc({ id: 'mamie_conte', sheet: 'mamie_conte', at: [14.5, 10.0], map: 'fete', dir: 'down' });
    w.addNpc({ id: 'mamie_triche', sheet: 'mamie_triche', at: [4.0, 10.4], map: 'fete', dir: 'right' });
    if (!save.has('doudous', 'wawai'))
      w.pickup({ id: 'wawai', at: [17.2, 9.8], map: 'fete', tex: 'doudou', fn: () => { doudou('wawai'); w.say([['clem', 'Wawai ! Sous le canapé ! Qui a amené Wawai jusqu\'ici ?', 'love'], ['sam', 'Mystère.', 'smug']]); } });
    w.objective('Présente-toi à toute la famille (0 / 6)', null);
    const games = { anecdote: false, triche: false };
    w.talkTo('mamie_conte', async () => {
      if (games.anecdote) return w.say([['mamie_conte', 'Je t\'ai raconté celle de Monique ? Non ? Alors c\'était en quatre-vingt-sept…', 'happy'], ['sam', '(Fuir.)', 'shy']]);
      await w.say([['mamie_conte', 'Assieds-toi, mon petit. Je vais te raconter une histoire.', 'happy']]);
      w.lock();
      const st = await anecdoteGame();
      save.set('ch7:anecdote-stars', st);
      w.unlock();
      games.anecdote = true;
    });
    w.talkTo('mamie_triche', async () => {
      if (games.triche) return w.say([['mamie_triche', 'Une revanche ? Non ? Tu as peur, hein.', 'smug']]);
      await w.say([['mamie_triche', 'Une petite bataille ? Je ne triche jamais. Jamais.', 'smug']]);
      w.lock();
      const st = await tricheGame();
      save.set('ch7:triche-stars', st);
      w.unlock();
      games.triche = true;
    });
    // first the family, then the father
    await new Promise<void>((ok) => {
      const tick = () => (met.size >= 6 ? ok() : w.time.delayedCall(200, tick));
      tick();
    });
    w.objective('Sébastien voudrait te parler', 'fete:canape');
    await new Promise<void>((ok) =>
      w.talkTo('seb', async () => {
        await w.say([['seb', 'Viens. Assieds-toi.', 'smug'], ['sam', '(Respire.)', 'shy']]);
        w.lock();
        const st = await quizGame();
        save.set('ch7:quiz-stars', st);
        w.unlock();
        ok();
      }),
    );
    await w.say([
      ['seb', 'C\'est quelqu\'un de bien, ce garçon. Cultivé.', 'happy'],
      ['virginie', 'Il l\'a dit ! Il l\'a dit devant tout le monde !', 'laugh'],
      ['clem', 'Papa ne dit jamais ça. Jamais.', 'love'],
    ]);
    achieve('Pris en respect');
    mark('famille');
  }

  // ================================================== the cake
  if (!done('bougies')) {
    w.objective('Le gâteau !', 'fete:gateau');
    await w.reach('fete:gateau', 50);
    await w.say([['virginie', 'Le gâteau ! Éteignez la lumière ! Clem, viens !', 'happy']]);
    w.setPlayer('clem_hiver');
    w.lock();
    const st = await bougiesGame();
    save.set('ch7:bougies-stars', st);
    w.unlock();
    w.setPlayer('sam_hiver');
    rose('ch7-bougies');
    await w.say([
      ['clem', 'Dix-huit ans.', 'love'],
      ['sam', 'Joyeux anniversaire, bibs.', 'love'],
      ['clem', 'C\'est le plus beau cadeau. Que tu sois là. Là, avec eux.', 'love'],
    ]);
    mark('bougies');
  }

  sound.music('night');
  await narrate([
    'C\'est ce jour-là que tout est devenu sérieux.',
    'Ton père m\'a pris en respect. Ta famille m\'a adopté.',
    'Et moi, j\'ai compris que je ne voulais plus jamais rater un de tes anniversaires.',
  ], '#10142a');
  w.setMood(null);
  mark('end');
  save.add('souvenirs', 'ch7');
  const total = ['anecdote', 'triche', 'quiz', 'bougies'].reduce((n, k) => n + Number(save.flag('ch7:' + k + '-stars') || 0), 0);
  await chapterEnd(
    'Dix-huit bougies',
    [
      ['Roses blanches', `${save.data.roses.filter((r) => r.startsWith('ch7')).length} / 1`],
      ['Étoiles', `${total} / 12`],
      ['Doudous', `${['nounours', 'wawai'].filter((d) => save.has('doudous', d)).length} / 2`],
    ],
    'Prochain chapitre : Les 18 ans de Sam.',
  );
}
