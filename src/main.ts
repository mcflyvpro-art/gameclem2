import './style.css';
import { sound } from './engine/audio';
import { nav } from './engine/nav';
import { save } from './engine/save';
import { stage } from './engine/stage';
import { chapter1 } from './game/chapter1';
import { WorldScreen } from './game/world';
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

async function playChapter1() {
  const ws = new WorldScreen('salon', chapter1);
  sound.music('salon');
  sound.ambience('birds');
  await stage.go(ws);
  ws.hud.book.addEventListener('click', () => {
    sound.sfx('open');
    openCarnet();
  });
  await ws.run();
  await stage.go(new TitleScreen(start));
}

async function afterGate() {
  if (!save.flag('prologue')) await playPrologue();
  await playChapter1();
}

async function start() {
  if (!save.data.unlocked) await stage.go(new GateScreen(() => afterGate()));
  else await afterGate();
}

stage.init(document.getElementById('app')!);
(window as unknown as { __stage: typeof stage }).__stage = stage;
stage.go(new TitleScreen(start));
