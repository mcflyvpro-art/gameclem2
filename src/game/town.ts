/**
 * Little things to discover in Salon, whatever the chapter: the bus line, the view from the Empéri,
 * the street musician, the pétanque players, Nostradamus' house, a croissant, the hunt for the Nutella...
 * Rewards are saved so each surprise only pays once.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { choose, pixelSpeaker, toast } from '../engine/ui';
import { openLine86, STOPS } from './bus86';
import { achieve } from './common';
import type { World } from './world';

pixelSpeaker('musicien', 'Le musicien', 'sprites/walker1.png');
pixelSpeaker('papy', 'Le papy de la pétanque', 'sprites/daron.png');
pixelSpeaker('vendeuse', 'La vendeuse', 'sprites/p_girl.png');
pixelSpeaker('barista', 'Le barista', 'sprites/p_tee.png');

export { achieve };

/** Outside Salon: only the bus stops. */
function busOnly(w: World) {
  for (const st of STOPS) {
    if (!st.spot || !w.maps.has(st.spot.split(':')[0])) continue;
    w.use({ id: 'bus-' + st.id, at: st.spot, r: 40, label: 'Ligne 86', fn: () => openLine86(w, st.id) });
  }
}

const PROPHECIES = [
  'Deux âmes se croiseront devant un Monoprix. L\'une sera en retard.',
  'Il viendra du nord une neige où elle tombera beaucoup. Lui aussi.',
  'Celui qui dit « on verra » a déjà tout vu.',
  'Une ligne de bus portera un nombre sacré : quatre-vingt-six.',
  'Elle aura toujours raison. Même quand elle aura tort.',
];

export function townEvents(w: World) {
  if (!w.maps.has('salon')) {
    busOnly(w);
    return;
  }
  // ---- the line 86, at both stops
  for (const st of STOPS) {
    if (!st.spot || !w.maps.has(st.spot.split(':')[0])) continue;
    w.use({ id: 'bus-' + st.id.replace('salon-cours', 'cours').replace('salon-hopital', 'hopital'), at: st.spot, r: 40, label: 'Ligne 86', fn: () => openLine86(w, st.id) });
  }

  // ---- the view from the esplanade: the camera glides over the town
  w.use({
    id: 'vue',
    at: [21.2, 12.0],
    map: 'salon',
    r: 36,
    label: 'Admirer la vue',
    fn: async () => {
      const cam = w.cameras.main;
      cam.stopFollow();
      const sx = cam.scrollX, sy = cam.scrollY;
      await new Promise<void>((r) => w.tweens.add({ targets: cam, scrollY: sy + 30 * 32, duration: 5200, ease: 'Sine.InOut', onComplete: () => r() }));
      await w.wait(500);
      await new Promise<void>((r) => w.tweens.add({ targets: cam, scrollX: sx, scrollY: sy, duration: 2600, ease: 'Sine.InOut', onComplete: () => r() }));
      cam.startFollow(w.player, true, 0.14, 0.14, 0, 16);
      achieve('Tout Salon d\'un regard');
    },
  });

  // ---- the street musician on the Place Crousillat
  w.addNpc({ id: 'musicien', sheet: 'walker1', at: [32.6, 31.3], map: 'salon', dir: 'down' });
  w.talkTo('musicien', async () => {
    w.emote(w.npc('musicien')!, '♪');
    await w.say([['musicien', 'Une chanson pour la demoiselle ? Je fais que du Disiz.', 'happy']]);
    const k = await choose(['Vas-y', 'Une autre fois']);
    if (k === 0) {
      sound.sfx('success');
      for (let i = 0; i < 3; i++) {
        w.emote(w.npc('musicien')!, '♪');
        await w.wait(700);
      }
      achieve('Mélomane');
    }
  });

  // ---- pétanque on the Place des Centuries
  w.addNpc({ id: 'papy', sheet: 'daron', at: [47.2, 13.4], map: 'salon', dir: 'right' });
  w.talkTo('papy', async () => {
    await w.say([['papy', 'Alors petite, tu tires ou tu pointes ?', 'happy']]);
    const k = await choose(['Je tire', 'Je pointe', 'Je regarde']);
    if (k === 0) await w.say([['papy', 'Carreau ! Té, elle a du bras.', 'surprised']]);
    else if (k === 1) await w.say([['papy', 'À un millimètre du cochonnet. On mesure ? Non. Tu as gagné.', 'happy']]);
    else await w.say([['papy', 'C\'est ça, la vraie pétanque. Regarder et râler.', 'smug']]);
    achieve('Pétanque à Salon');
  });

  // ---- Nostradamus' house: a prophecy every visit
  const nost = w.where('salon:door_boulangerie');
  w.use({
    id: 'nostradamus',
    at: [7.0, 27.5],
    map: 'salon',
    r: 30,
    label: 'Lire la plaque',
    fn: async () => {
      const i = Number(save.flag('nostra') || 0);
      save.set('nostra', i + 1);
      await w.say([['clem', 'Maison de Nostradamus. Il y a une prophétie gravée…', 'surprised'], ['clem', '« ' + PROPHECIES[i % PROPHECIES.length] + ' »', 'smug']]);
      if (i + 1 >= 3) achieve('Disciple de Nostradamus');
    },
  });
  void nost;

  // ---- the glacier
  w.use({
    id: 'glacier',
    at: [22.5, 27.5],
    map: 'salon',
    r: 30,
    label: 'Une glace ?',
    fn: async () => {
      await w.say([['clem', 'Chocolat. Et chocolat. Avec un peu de chocolat.', 'happy']]);
      achieve('Gourmande');
    },
  });

  // ---- the flower cart: white roses
  w.use({
    id: 'fleurs',
    at: 'salon:fleuriste',
    r: 34,
    label: 'Regarder',
    fn: () => w.say([['clem', 'Des roses blanches. On en trouve partout dans cette ville, non ?', 'shy']]),
  });

  // ---- the boulangerie: a croissant
  w.addNpc({ id: 'vendeuse', sheet: 'p_girl', at: [3.0, 3.4], map: 'boulangerie', dir: 'down' });
  w.use({
    id: 'croissant',
    at: 'boulangerie:comptoir',
    r: 36,
    label: 'Commander',
    fn: async () => {
      await w.say([['vendeuse', 'Bonjour ! Qu\'est-ce que je vous sers ?', 'happy']]);
      const k = await choose(['Un croissant', 'Un pain au chocolat', 'Une chocolatine']);
      if (k === 2) await w.say([['vendeuse', 'On est en Provence, mademoiselle. Ici c\'est pain au chocolat.', 'smug']]);
      else await w.say([['vendeuse', 'Tout chaud, il sort du four.', 'happy']]);
      sound.sfx('pick');
      const n = Number(save.flag('viennoiseries') || 0) + 1;
      save.set('viennoiseries', n);
      toast(k === 0 ? 'Croissant' : 'Pain au chocolat', 'item', `${n} viennoiserie${n > 1 ? 's' : ''} mangée${n > 1 ? 's' : ''}`);
      if (n >= 5) achieve('Ventre sur pattes');
    },
  });

  // ---- the Monoprix: where is the Nutella?
  const shelves: [number, number][] = [[2.6, 6.6], [6.4, 6.6], [2.6, 9.4], [6.4, 9.4]];
  const hidden = 3;
  shelves.forEach((p, i) =>
    w.use({
      id: 'rayon' + i,
      at: [p[0], p[1] + 0.5],
      map: 'monoprix',
      r: 34,
      label: 'Chercher',
      fn: async () => {
        if (save.flag('nutella')) return w.say([['clem', 'Le Nutella est déjà dans mon sac. Et dans mon cœur.', 'smug']]);
        if (i !== hidden) return w.say([['clem', ['Des lentilles. Non.', 'Du quinoa ?! Non.', 'Des épinards. Jamais.'][i % 3], 'smug']]);
        sound.sfx('success');
        save.set('nutella', true);
        await w.say([['clem', 'LE pot de Nutella. Le grand. Le vrai.', 'love']]);
        achieve('Chasseuse de Nutella');
      },
    }),
  );

  // ---- the Columbus Café
  w.addNpc({ id: 'barista', sheet: 'p_tee', at: [5.6, 3.3], map: 'columbus', dir: 'down' });
  w.use({
    id: 'columbus-comptoir',
    at: 'columbus:comptoir',
    r: 36,
    label: 'Commander',
    fn: async () => {
      await w.say([['barista', 'Un cookie ? Un muffin ? Les deux ?', 'happy']]);
      const k = await choose(['Un cookie', 'Un muffin', 'Les deux']);
      if (k === 2) achieve('Les deux, évidemment');
      sound.sfx('pick');
      toast(['Cookie', 'Muffin', 'Cookie et muffin'][k], 'item');
    },
  });

  // ---- the sushi bar
  w.use({
    id: 'sushi',
    at: 'sushi:comptoir',
    r: 36,
    label: 'S\'asseoir',
    fn: async () => {
      await w.say([['clem', 'Douze makis saumon-avocat, s\'il vous plaît. Pour commencer.', 'happy']]);
      achieve('Reine des sushis');
    },
  });

  // ---- the pond and the canal
  w.use({ id: 'pond', at: 'salon:pond', r: 34, label: 'Regarder', fn: () => w.say([['clem', 'Un poisson rouge. Il me regarde. Il juge.', 'smug']]) });
  w.use({ id: 'canal', at: 'salon:canal', r: 36, label: 'Écouter', fn: () => w.say([['clem', 'Le canal de Craponne. Ça sent l\'été.', 'happy']]) });
  w.use({ id: 'kiosque', at: 'salon:kiosque', r: 36, label: 'Monter', fn: () => w.say([['clem', 'Un concert ici, un soir d\'été. Ce serait bien.', 'shy']]) });
}
