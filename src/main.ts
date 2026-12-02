import './style.css';
import { SALON } from './content/salon/places';
import { sound } from './engine/audio';
import { nav } from './engine/nav';
import { PlaceDef, PlaceScreen } from './engine/place';
import { save } from './engine/save';
import { stage } from './engine/stage';
import { sunsetGame } from './minigames/sunset';
import { openCarnet } from './scenes/carnet';
import { MapScreen } from './scenes/map';
import { playPrologue } from './scenes/prologue';
import { GateScreen, TitleScreen } from './scenes/title';

const PLACES: Record<string, PlaceDef> = { ...SALON };

if (location.hash === '#reset') {
  save.reset();
  history.replaceState(null, '', location.pathname);
}

let currentPlace: string | null = null;
nav.toPlace = async (id, spawn) => {
  const def = PLACES[id];
  if (!def) return nav.toMap();
  currentPlace = id;
  await stage.go(new PlaceScreen(def, spawn));
};
nav.toMap = async () => {
  currentPlace = null;
  save.data.place = null;
  save.persist();
  await stage.go(new MapScreen());
};
nav.carnet = openCarnet;
nav.minigame = async (id) => (id === 'sunset' ? sunsetGame() : 0);

async function afterGate() {
  if (!save.flag('prologue')) await playPrologue();
  const last = save.data.place;
  if (last && PLACES[last]) await nav.toPlace(last);
  else await nav.toMap();
}

async function start() {
  if (!save.data.unlocked) await stage.go(new GateScreen(() => afterGate()));
  else await afterGate();
}

document.body.classList.toggle('eco', !!save.flag('eco'));
stage.init(document.getElementById('app')!);
(window as unknown as { __stage: typeof stage }).__stage = stage;
stage.go(new TitleScreen(start));

document.addEventListener('visibilitychange', () => (document.hidden ? sound.pause() : sound.resume()));

let size = `${innerWidth}x${innerHeight}`;
let resizeT = 0;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = window.setTimeout(() => {
    const now = `${innerWidth}x${innerHeight}`;
    if (now === size) return;
    size = now;
    if (currentPlace && stage.current instanceof PlaceScreen && !stage.current.busy) nav.toPlace(currentPlace);
    else if (stage.current instanceof MapScreen) nav.toMap();
  }, 400);
});
