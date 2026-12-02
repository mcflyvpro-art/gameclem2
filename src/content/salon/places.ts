/** Salon-de-Provence: four places, free to visit in any order. */
import { SAM, Look } from '../../art/people';
import { sound } from '../../engine/audio';
import type { Ctx, Hot, Npc, PlaceDef, Sprite } from '../../engine/place';
import { save } from '../../engine/save';
import { heartBurst, phoneSheet, speaker } from '../../engine/ui';
import { tween } from '../../engine/util';
import { artBabylone, artGambetta, artHopital, artRuelle } from './art';

const firstDate = () => !!save.flag('firstDate');

// ------------------------------------------------------------ people

const P1: Look = { skin: '#ffdcc6', hair: '#e9c77a', hairStyle: 'taper', eye: '#5a7a9a', top: '#6f9a7a', topStyle: 'collar', bottom: '#4a5568', shoe: '#3a3a44', cap: '#2f4a7a', phone: true };
const P2: Look = { skin: '#f3cdb0', hair: '#6b4630', hairStyle: 'taper', eye: '#5a3a2a', top: '#5b7fb0', topStyle: 'collar', bottom: '#d9cdb3', shoe: '#6b4a35', phone: true };
const P3: Look = { skin: '#ffe0cc', hair: '#efcf86', hairStyle: 'short', eye: '#4f7fa0', top: '#fbfaf7', topStyle: 'tee', bottom: '#7d8fb0', shoe: '#f4f4f4', phone: true };
const P4: Look = { skin: '#ffdcc6', hair: '#ecc978', hairStyle: 'taper', eye: '#4f8a8a', top: '#a8706a', topStyle: 'collar', bottom: '#e8dcc0', shoe: '#7c4f35', bag: '#c9a06a' };
const P5: Look = { skin: '#f6d2bb', hair: '#3d2b25', hairStyle: 'bun', eye: '#4a2e22', top: '#c9a7ec', topStyle: 'sweater', bottom: '#7a8cc0', bottomStyle: 'skirt', shoe: '#f2f2f2', lashes: true, phone: true };
const SAM_PHONE: Look = { ...SAM, phone: true };
const DARON1: Look = { skin: '#f3cdb0', hair: '#c9c4c0', hairStyle: 'daron', eye: '#5a6a7a', top: '#e9e3d6', topStyle: 'polo', bottom: '#6d7488', shoe: '#5a4030', mustache: true, glasses: true };
const DARON2: Look = { skin: '#ffd9c2', hair: '#d8d2cc', hairStyle: 'daron', eye: '#4a5a6a', top: '#8fa8c8', topStyle: 'collar', bottom: '#c9b99a', shoe: '#4a3a30', mustache: true };

speaker('p1', 'Le garçon à la casquette', P1);
speaker('p2', 'Le garçon brun', P2);
speaker('p3', 'Le garçon au t-shirt', P3);
speaker('p4', 'Le garçon au sac', P4);
speaker('p5', 'La fille au chignon', P5);
speaker('daron', 'Le monsieur du banc', DARON1);

const PHONE_ICON = '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

// ------------------------------------------------------------ Rue Gambetta

function clues() {
  return phoneSheet('Sam', [
    { me: false, text: 'Je suis devant le Monoprix.' },
    { me: false, text: 'Je suis blond. Pas celui à casquette, l\'autre.' },
    { me: false, text: 'Chemise sous un pull, le col qui dépasse. La classe.' },
    { me: false, text: 'Et j\'ai mon téléphone à la main. Je stresse un peu, je t\'avoue.' },
    { me: true, text: 'J\'arrive' },
  ]);
}

const WRONG: Record<string, [string, string][]> = {
  p1: [['p1', 'Moi ? Non, moi c\'est Kévin. Mais bonne chance !'], ['clem', 'La casquette, Clem. Il a dit « pas celui à casquette ».']],
  p2: [['p2', 'Désolé, je suis brun. Et déjà pris. Par mon téléphone.'], ['clem', 'Brun. Évidemment.']],
  p3: [['p3', 'Un col de chemise ? Moi j\'ai un t-shirt. Tu cherches un mec stylé, je vois.'], ['clem', 'Pas de col. Raté.']],
  p4: [['p4', 'Non, moi j\'attends mon bus. Et j\'ai même pas mon téléphone, je suis en détox.'], ['clem', 'Pas de téléphone à la main… raté.']],
  p5: [['p5', 'Je suis pas blonde, et je suis pas un garçon. Mais j\'espère que tu le trouves !'], ['clem', 'Je fatigue, là.']],
};

function wrong(id: string) {
  return async (c: Ctx) => {
    const n = Number(c.flag('gambetta:wrong') || 0) + 1;
    c.set('gambetta:wrong', n);
    sound.sfx('error');
    await c.say(WRONG[id].map(([w, t]) => [w, t, w === 'clem' ? 'shy' : 'surprised']));
    if (n === 3) {
      await c.say([['clem', 'Bon. Je relis ses messages.', 'shy']]);
      await clues();
    }
  };
}

async function found(c: Ctx) {
  const n = c.npc('sam');
  await c.say([
    ['sam', 'Clem ?', 'surprised'],
    ['clem', 'Sam ?', 'surprised'],
  ]);
  await c.off('On s\'était jamais vus en vrai, seulement sur un écran.', 'On en rigolait : et si l\'autre ressemblait pas du tout à ce qu\'on imaginait ?');
  await c.say([
    ['sam', 'Alors ? Déçue ?', 'smug'],
    ['clem', 'Je réserve mon avis.', 'smug'],
    ['sam', 'Ça me va. J\'ai toute la journée pour te convaincre.', 'happy'],
  ]);
  await c.off('Et t\'étais là. Pareille qu\'en photo. Mieux, en vrai.');
  c.set('firstDate');
  c.place.addSam();
  if (n && c.sam) {
    c.sam.x = n.x;
    c.sam.y = n.y;
    c.sam.dir = n.dir;
  }
  await c.off('On a marché dans Salon, on est montés en haut du château de l\'Empéri, et on a parlé de tout.');
  c.souvenir('premier-rdv', 'Rue Gambetta, le premier rendez-vous');
  if (!c.flag('gambetta:wrong')) c.achieve('Je t\'aurais reconnu entre mille');
  c.toast('Bientôt dans le jeu', 'book', 'Le ciné, Weldom et l\'Empéri');
}

async function fountain(c: Ctx) {
  if (!c.flag('fontaine:1')) {
    c.set('fontaine:1');
    await c.say([['clem', 'La fontaine Moussue. Tellement couverte de mousse qu\'on dirait un énorme brocoli.', 'laugh']]);
    if (c.sam) await c.say([['sam', 'Un brocoli qui pleure, alors.', 'smug']]);
    return;
  }
  if (!save.has('roses', 'r2')) {
    await c.say([['clem', 'Attends… il y a un truc blanc, coincé dans la mousse.', 'surprised']]);
    c.rose('r2');
    await c.say([['clem', 'Une rose blanche. Évidemment.', 'love']]);
    return;
  }
  await c.say([['clem', 'Je fais un vœu. Non, je te le dirai pas.', 'smug']]);
}

export const gambetta: PlaceDef = {
  id: 'gambetta',
  name: 'Rue Gambetta',
  sub: 'Salon-de-Provence',
  w: 1500,
  music: () => 'salon',
  amb: () => 'birds',
  mood: () => 'golden',
  moods: ['golden'],
  art: artGambetta,
  walk: { x0: 40, x1: 1460, y0: 748, y1: 868 },
  spawn: { x: 200, y: 800 },
  withSam: () => firstDate(),
  fx: () => ['petals', 'dust', 'jets', 'birds'],
  pigeons: [{ x: 1150, y: 800 }],
  hud: () => (firstDate() ? [] : [{ label: 'Messages de Sam', icon: PHONE_ICON, act: () => clues() }]),
  npcs: () => {
    const list: Npc[] = [{ id: 'daron', look: DARON1, x: 1010, y: 758, dir: -1, act: (c) => c.daron('daron-gambetta', 'Le monsieur du banc… beau gosse, non ?') }];
    if (!firstDate())
      list.push(
        { id: 'p5', look: P5, x: 560, y: 812, dir: 1, act: wrong('p5') },
        { id: 'p1', look: P1, x: 645, y: 772, dir: 1, act: wrong('p1') },
        { id: 'p2', look: P2, x: 735, y: 806, dir: -1, act: wrong('p2') },
        { id: 'sam', look: SAM_PHONE, x: 822, y: 768, dir: 1, act: found },
        { id: 'p3', look: P3, x: 905, y: 812, dir: -1, act: wrong('p3') },
        { id: 'p4', look: P4, x: 985, y: 780, dir: -1, act: wrong('p4') },
      );
    else
      list.push(
        { id: 'p1', look: P1, x: 645, y: 772, wander: [380, 900] },
        { id: 'p3', look: P3, x: 905, y: 850, wander: [700, 1400] },
        { id: 'p5', look: P5, x: 300, y: 830, wander: [60, 600] },
      );
    return list;
  },
  hots: () => [
    {
      id: 'columbus',
      x: 330,
      y: 640,
      act: (c) => c.say([['clem', firstDate() ? 'Le Columbus Café. Notre point de départ.' : 'Le Columbus Café… Concentre-toi, Clem. Il a dit devant le Monoprix.', 'happy']]),
    },
    {
      id: 'monoprix',
      x: 790,
      y: 610,
      act: (c) =>
        c.say(
          firstDate()
            ? [['sam', 'Le Monoprix. Officiellement le lieu le plus romantique de Salon.', 'smug']]
            : [['clem', 'Le Monoprix. C\'est là… mais lequel c\'est ?', 'shy']],
        ),
    },
    { id: 'fontaine', x: 1310, y: 640, r: 130, act: fountain },
  ],
  enter: async (c) => {
    if (firstDate() || c.flag('gambetta:intro')) return;
    c.set('gambetta:intro');
    await c.say([
      ['clem', 'Rue Gambetta, devant le Monoprix. C\'est là qu\'il a dit.', 'happy'],
      ['clem', 'On s\'est jamais vus en vrai… Je vais le reconnaître, au moins ?', 'shy'],
    ]);
    c.toast('Nouveaux messages', 'heart', 'Sam');
    await clues();
    await c.say([['clem', 'Bon. Je trouve le blond au col qui dépasse, téléphone à la main. Facile.', 'smug']]);
  },
};

// ------------------------------------------------------------ Arrêt Hôpital

let rainNow = false;

async function kiss(c: Ctx) {
  const sam = c.sam;
  if (!sam) return;
  await c.samWalk(790, 772);
  c.clem.dir = 1;
  sam.dir = -1;
  await c.camTo(740, 900);
  await c.say([
    ['sam', 'Tu vas rater ton bus.', 'smug'],
    ['clem', 'Je sais.', 'shy'],
  ]);
  rainNow = true;
  sound.music('pluie');
  sound.ambience('rain');
  c.fx(['rain']);
  await c.setMood('rain');
  await c.off('Le 9 mai. Arrêt Hôpital, en face de ton lycée.', 'Il pleuvait. On s\'en foutait.');
  await c.say([
    ['clem', 'Il pleut…', 'surprised'],
    ['sam', 'Je vois ça.', 'love'],
  ]);
  const x0 = c.clem.x;
  await c.hold('Garde le doigt appuyé', 3000, (k) => {
    c.fxLayer.timeScale = 1 - 0.85 * k;
    c.clem.x = x0 + (sam.x - 36 - x0) * k;
  });
  c.clem.setMood('love');
  sam.setMood('love');
  sound.sfx('heart');
  heartBurst();
  await c.wait(1600);
  await c.off('Notre premier bisou. Sous la pluie, à un arrêt de bus.', 'Dans un film, on m\'aurait dit que c\'était trop cliché.');
  await tween(1200, (t) => (c.fxLayer.timeScale = 0.15 + 0.85 * t));
  await c.off('Le soir même, on s\'est dit je t\'aime.');
  c.clem.setMood('happy');
  sam.setMood('happy');
  c.set('kiss');
  c.souvenir('arret-hopital', '9 mai 2023, arrêt Hôpital');
  c.rose('r3');
  c.achieve('Sous la pluie');
  c.camFree();
}

async function sign(c: Ctx) {
  const n = Number(c.flag('hopital:taps') || 0) + 1;
  c.set('hopital:taps', n);
  if (n === 1) return c.off('Arrêt Hôpital. Ligne 86. Ce panneau, je le connais par cœur.');
  if (n === 4) return c.say([['clem', 'Pourquoi je tape sur ce panneau, moi ?', 'surprised']]);
  sound.sfx('click');
  if (n === 9) {
    c.secret('neuf-mai', 'Neuf fois, comme le 9 mai');
    rainNow = true;
    sound.ambience('rain');
    c.fx(['rain']);
    await c.setMood('rain');
    await c.say([['clem', 'Il pleut… comme ce jour-là.', 'love']]);
  }
}

export const hopital: PlaceDef = {
  id: 'hopital',
  name: 'Arrêt Hôpital',
  sub: 'Salon-de-Provence',
  w: 1300,
  music: () => (firstDate() && !save.flag('kiss') ? 'pluie' : 'salon'),
  amb: () => (rainNow ? 'rain' : 'birds'),
  mood: () => (rainNow ? 'rain' : firstDate() && !save.flag('kiss') ? 'grey' : 'day'),
  moods: ['day', 'grey', 'rain'],
  art: artHopital,
  walk: { x0: 60, x1: 1250, y0: 745, y1: 868 },
  spawn: { x: 300, y: 800 },
  withSam: () => firstDate(),
  fx: (mood) => (mood === 'rain' ? ['rain'] : ['birds', 'leaves']),
  npcs: () => [{ id: 'daron2', look: DARON2, x: 1085, y: 768, dir: -1, act: (c) => c.daron('daron-hopital', 'Le monsieur qui attend le bus… beau gosse ?') }],
  hots: () => {
    const list: Hot[] = [
      {
        id: 'poster',
        x: 500,
        y: 600,
        r: 90,
        act: async (c: Ctx) => {
          if (!save.has('roses', 'r1')) {
            await c.say([['clem', 'Une affiche… il y a une rose blanche dessinée dans le coin. Non, attends. Une vraie.', 'surprised']]);
            c.rose('r1');
          } else await c.say([['clem', '« Salon, printemps ». Ils auraient pu mettre notre photo.', 'smug']]);
        },
      },
      { id: 'sign', x: 906, y: 470, r: 90, stand: { x: 860, y: 770 }, act: sign },
      { id: 'banc', x: 710, y: 680, r: 70, act: (c: Ctx) => c.off('Ce banc. Combien d\'heures on a passées là à attendre un bus. Ou à faire semblant d\'en attendre un.') },
    ];
    if (firstDate() && !save.flag('kiss')) list.push({ id: 'kiss', x: 740, y: 730, r: 100, stand: { x: 690, y: 775 }, act: kiss });
    return list;
  },
  enter: async (c) => {
    if (!c.flag('hopital:intro')) {
      c.set('hopital:intro');
      await c.off('Arrêt Hôpital. C\'est ici que je t\'ai vue pour la première fois.', 'Toi, tu m\'avais pas vu.');
    }
    if (firstDate() && !c.flag('kiss'))
      await c.say([
        ['sam', 'Le ciel est bizarre, non ?', 'happy'],
        ['clem', 'On dirait qu\'il va pleuvoir.', 'surprised'],
      ]);
  },
  onLeave: () => {
    rainNow = false;
  },
};

// ------------------------------------------------------------ La ruelle

const CAT = '<path d="M14 -6 q16 -2 12 -18" stroke="#e39a52" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="-12" rx="15" ry="12" fill="#f0a65a"/><path d="M-6 -20 q6 -4 12 0" stroke="#d98a45" stroke-width="2" fill="none"/><circle cx="-10" cy="-26" r="10" fill="#f0a65a"/><path d="M-18 -32 l2 -10 l6 6z M-6 -34 l4 -9 l3 9z" fill="#f0a65a"/><circle cx="-13" cy="-27" r="1.6" fill="#3a2a33"/><circle cx="-7" cy="-27" r="1.6" fill="#3a2a33"/><path d="M-11 -23 q1 1.5 2 0" stroke="#3a2a33" stroke-width="1" fill="none"/><ellipse cx="-6" cy="-1" rx="5" ry="2.5" fill="#fff4e8"/><ellipse cx="5" cy="-1" rx="5" ry="2.5" fill="#fff4e8"/>';
const catDef: Sprite = { id: 'cat', vb: '-30 -46 62 48', svg: CAT, x: 1010, y: 678, w: 62, hgt: 48, act: cat };

async function cat(c: Ctx) {
  await c.say([['clem', 'Un chat ! Viens là, toi…', 'love']]);
  sound.sfx('heart');
  await c.say([['clem', '…Et il s\'en va. Évidemment.', 'smug']]);
  const x0 = catDef.x, y0 = catDef.y;
  await tween(1600, (t) => {
    catDef.x = x0 + (1175 - x0) * t;
    catDef.y = y0 + (735 - y0) * t - Math.sin(t * Math.PI) * 40;
  });
  c.set('cat:gone');
  await c.say([['clem', 'Il est passé dans les buissons… Il y a un passage, là-dedans ?', 'surprised']]);
}

async function bushes(c: Ctx) {
  const n = Number(c.flag('bushes') || 0) + 1;
  c.set('bushes', n);
  if (!c.flag('cat:gone') && n < 3) {
    await c.say([['clem', n === 1 ? 'Des buissons très touffus. Et une vieille grille.' : 'Il y a peut-être quelque chose derrière…', 'happy']]);
    return;
  }
  await c.say([['clem', 'Il y a un passage ! On se faufile ?', 'surprised']]);
  const k = await c.choose(['On y va', 'Pas maintenant']);
  if (k === 1) return;
  c.set('babylone:found');
  await c.go('babylone');
}

async function steps(c: Ctx) {
  const sam = c.sam;
  if (!sam) {
    await c.say([['clem', 'Un petit escalier, face au coucher de soleil. Ce serait parfait, à deux.', 'shy']]);
    return;
  }
  if (save.has('souvenirs', 'ruelle')) {
    const k = await c.choose(['Refaire une photo du coucher de soleil', 'Juste rester là']);
    if (k === 1) return c.say([['sam', 'On est bien, là.', 'love']]);
  }
  await Promise.all([c.walk(540, 700), c.samWalk(600, 690)]);
  c.clem.dir = 1;
  sam.dir = 1;
  await c.camTo(800, 1200);
  if (!save.has('souvenirs', 'ruelle'))
    await c.off('Après les cours, on avait nos deux endroits à nous.', 'Il y avait la ruelle. Le petit escalier.', 'On s\'asseyait là, et souvent, le soleil se couchait pile en face de nous.');
  const stars = await c.minigame('sunset');
  await c.say([
    ['clem', stars >= 3 ? 'Elle est parfaite, celle-là.' : 'Pas mal ! On la garde.', 'love'],
    ['sam', 'Comme toi.', 'smug'],
    ['clem', 'T\'es nul.', 'laugh'],
  ]);
  c.souvenir('ruelle', 'Le coucher de soleil de la ruelle');
  c.rose('r5');
  c.camFree();
  await c.walk(600, 780);
}

export const ruelle: PlaceDef = {
  id: 'ruelle',
  name: 'La ruelle',
  sub: 'Le petit escalier, Salon',
  w: 1250,
  music: () => 'sunset',
  amb: () => 'birds',
  mood: () => 'sunset',
  moods: ['sunset'],
  art: artRuelle,
  walk: { x0: 40, x1: 1120, y0: 748, y1: 868 },
  spawn: { x: 160, y: 800 },
  withSam: () => firstDate(),
  fx: () => ['dust', 'birds'],
  sprites: () => (save.flag('cat:gone') ? [] : [catDef]),
  hots: () => [
    { id: 'steps', x: 560, y: 650, r: 120, stand: { x: 600, y: 760 }, act: steps },
    { id: 'laundry', x: 220, y: 330, r: 130, stand: { x: 220, y: 780 }, act: (c: Ctx) => c.say([['clem', 'Le linge des voisins. Toujours le même t-shirt jaune, depuis des semaines.', 'laugh']]) },
    { id: 'bushes', x: 1170, y: 640, r: 110, stand: { x: 1105, y: 780 }, spark: !!save.flag('cat:gone') || !!save.flag('babylone:found'), act: bushes },
  ],
  enter: async (c) => {
    if (c.flag('ruelle:intro')) return;
    c.set('ruelle:intro');
    await c.off('Et il y avait la ruelle. Le petit escalier.');
  },
};

// ------------------------------------------------------------ Babylone

const FLOWER_SPOTS: [number, number][] = [
  [180, 790], [260, 850], [420, 800], [480, 860], [560, 790], [700, 850], [760, 800], [820, 860], [350, 870], [620, 870], [230, 760], [520, 760], [740, 770], [400, 760], [880, 800],
];
const FLOWER_COLS = ['#ff8fa3', '#ffd27a', '#c9a7ec', '#9fd3f0', '#ffb3c8'];
const flowerSvg = (c: string) =>
  `<path d="M0 0 v-18" stroke="#6fae86" stroke-width="2.5"/><g transform="translate(0 -22)">${[0, 72, 144, 216, 288]
    .map((a) => `<ellipse cx="0" cy="-6" rx="4.5" ry="7" fill="${c}" transform="rotate(${a})"/>`)
    .join('')}<circle r="3.6" fill="#fff3c4"/></g>`;

const TOPICS: { label: string; lines: [string, string, ('happy' | 'love' | 'laugh' | 'smug' | 'shy')?][] }[] = [
  { label: 'Les chevaux', lines: [['clem', 'Si un jour j\'ai un cheval à moi, je sais déjà comment je l\'appelle.', 'love'], ['sam', 'Comment ?', 'happy'], ['clem', 'Tu verras.', 'smug']] },
  { label: 'Les sushis', lines: [['sam', 'Ton classement officiel : sushis, chocolat, Nutella. Et moi, je suis où ?', 'smug'], ['clem', 'Juste après le Nutella. C\'est déjà énorme.', 'laugh']] },
  { label: 'La Martinique', lines: [['clem', 'Quand j\'étais en Martinique, tu te couchais à quelle heure, au juste ?', 'smug'], ['sam', 'On en parle pas.', 'shy']] },
  { label: 'Le poker', lines: [['clem', 'Éliminé au premier tour. Vraiment ?', 'laugh'], ['sam', 'Meilleure défaite de ma vie.', 'love']] },
  { label: 'Plus tard', lines: [['sam', 'Tu te vois où, plus tard ?', 'happy'], ['clem', 'Je sais pas. Quelque part de simple. Avec toi dedans.', 'love']] },
];

const HOSE = '<path d="M-60 -6 C-40 -20 -20 8 0 -6 S40 -18 60 -4" stroke="#5f9a64" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="62" cy="-4" r="5" fill="#e0b85a"/>';
const INITIALS = '<path d="M0 30 C-34 6 -26 -22 -6 -16 C-2 -15 0 -12 0 -12 C0 -12 2 -15 6 -16 C26 -22 34 6 0 30Z" fill="none" stroke="#6b5440" stroke-width="3"/><text x="0" y="6" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="17" fill="#6b5440">C + S</text>';

async function talk(c: Ctx) {
  if (!c.sam) return c.say([['clem', 'Une pierre pour s\'asseoir. Il manque quelqu\'un pour parler.', 'shy']]);
  const done = Number(c.flag('baby:talks') || 0);
  if (done >= 3) return c.say([['sam', 'On pourrait rester là des heures.', 'love'], ['clem', 'On est restés là des heures.', 'laugh']]);
  if (done === 0) await c.off('À Babylone, on parlait de tout. Et à chaque fois, quelque chose poussait.');
  const left = TOPICS.filter((t) => !c.flag('baby:' + t.label));
  const k = await c.choose(left.map((t) => t.label), 'On parle de quoi ?');
  const t = left[k];
  c.set('baby:' + t.label);
  await c.say(t.lines.map(([w, s, m]) => [w, s, m || 'happy']));
  c.set('baby:talks', done + 1);
  sound.sfx('pick');
  if (done + 1 === 3) {
    await c.wait(300);
    c.refresh();
    await c.say([['clem', 'Regarde… au milieu des fleurs.', 'surprised']]);
    c.rose('r4');
    c.souvenir('babylone', 'Babylone, notre endroit secret');
  }
}

async function tree(c: Ctx) {
  if (c.flag('initials')) return c.say([['clem', 'C + S. Gravé pour toujours. Enfin, tant que l\'arbre tient.', 'love']]);
  if (!c.sam) return c.say([['clem', 'Un grand arbre. Parfait pour graver quelque chose… à deux.', 'shy']]);
  await c.say([['sam', 'On grave nos initiales ?', 'smug']]);
  const k = await c.choose(['Oui', 'Non, pauvre arbre']);
  if (k === 1) return c.say([['sam', 'Respect de la nature. Je valide.', 'happy']]);
  c.set('initials');
  sound.sfx('success');
  c.achieve('Gravé pour toujours');
}

async function hose(c: Ctx) {
  sound.sfx('error');
  await c.say([['clem', 'SERPENT !!!', 'surprised']]);
  if (c.sam) await c.say([['sam', '…C\'est un tuyau d\'arrosage, Bibs.', 'smug'], ['clem', 'Quinze mètres de tuyau. Comme à Weldom.', 'laugh']]);
  c.secret('tuyau', 'Le serpent de Babylone');
}

export const babylone: PlaceDef = {
  id: 'babylone',
  name: 'Babylone',
  sub: 'Notre endroit secret',
  w: 1000,
  music: () => 'babylone',
  amb: () => 'night',
  mood: () => 'babylone',
  moods: ['babylone'],
  art: artBabylone,
  walk: { x0: 150, x1: 860, y0: 752, y1: 868 },
  spawn: { x: 790, y: 800 },
  withSam: () => firstDate(),
  fx: () => ['fireflies', 'dust'],
  sprites: () => {
    const n = Math.min(15, Number(save.flag('baby:talks') || 0) * 5);
    const list: Sprite[] = FLOWER_SPOTS.slice(0, n).map(([x, y], i) => ({ id: 'fl' + i, vb: '-12 -36 24 38', svg: flowerSvg(FLOWER_COLS[i % FLOWER_COLS.length]), x, y, w: 24, hgt: 38 }));
    list.push({ id: 'hose', vb: '-66 -24 132 26', svg: HOSE, x: 230, y: 850, w: 132, hgt: 26, act: hose });
    if (save.flag('initials')) list.push({ id: 'initials', vb: '-40 -30 80 64', svg: INITIALS, x: 318, y: 660, w: 56, hgt: 46 });
    return list;
  },
  hots: () => [
    { id: 'tree', x: 320, y: 600, r: 110, act: tree },
    { id: 'stone', x: 660, y: 700, r: 90, act: talk },
  ],
  enter: async (c) => {
    if (c.flag('babylone:intro')) return;
    c.set('babylone:intro');
    c.set('babylone:found');
    await c.off('Le premier, c\'était Babylone. Au bout d\'une ruelle, caché derrière les buissons.', 'On s\'y cachait de toute la ville pour se parler, s\'embrasser, se voir en secret en sortant des cours.');
    c.achieve('Babylone trouvée');
  },
};

export const SALON = { gambetta, hopital, ruelle, babylone };
