import './style.css';
import { sound } from './engine/audio';
import { nav } from './engine/nav';
import { save } from './engine/save';
import { stage } from './engine/stage';
import { CHAPTERS, ALL_MAPS } from './game/chapters';
import { loading } from './game/common';
import { freeRoam } from './game/freeroam';
import { WorldScreen, type World } from './game/world';
import { openCarnet } from './scenes/carnet';
import { playPrologue } from './scenes/prologue';
import { GateScreen, TitleScreen } from './scenes/title';

if (location.hash === '#reset') {
  save.reset();
  history.replaceState(null, '', location.pathname);
}

nav.carnet = openCarnet;
document.body.classList.toggle('eco', !!save.flag('eco'));
document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));

/** Opens the world on a map with a script, behind a loading card. */
async function playWorld(map: string, script: (w: World) => Promise<void>, maps: string[], title: string) {
  const hide = loading(title);
  const ws = new WorldScreen(map, script, maps);
  sound.ambience('birds');
  await stage.go(ws);
  await hide();
  ws.hud.book.addEventListener('click', () => {
    sound.sfx('open');
    openCarnet();
  });
  await ws.run();
}

/** Plays the first chapter that is not finished, then the next one, and so on. */
async function playStory() {
  for (;;) {
    const ch = CHAPTERS.find((c) => !save.flag(c.id + ':end'));
    if (!ch) return playWorld('salon', freeRoam, ALL_MAPS, 'Balade libre');
    sound.music(ch.music);
    await playWorld(ch.map, ch.run, ch.maps, `Chapitre ${CHAPTERS.indexOf(ch) + 1} · ${ch.title}`);
  }
}

async function afterGate() {
  if (!save.flag('prologue')) await playPrologue();
  await playStory();
}

async function start() {
  if (!save.data.unlocked) await stage.go(new GateScreen(() => afterGate()));
  else await afterGate();
}

stage.init(document.getElementById('app')!);
(window as unknown as { __stage: typeof stage }).__stage = stage;
stage.go(new TitleScreen(start));
