/** The chapters in order, with the maps each one needs (loaded with the chapter). */
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { chapter4 } from './chapter4';
import { chapter5 } from './chapter5';
import { chapter6 } from './chapter6';
import { chapter7 } from './chapter7';
import { SALON_MAPS, type World } from './world';
import type { ThemeId } from '../engine/audio';

export interface Chapter {
  id: string;
  title: string;
  map: string;
  maps: string[];
  music: ThemeId;
  run: (w: World) => Promise<void>;
}

export const CHAPTERS: Chapter[] = [
  { id: 'ch1', title: 'Le premier rendez-vous', map: 'salon', maps: SALON_MAPS, music: 'salon', run: chapter1 },
  { id: 'ch2', title: 'Arrêt Hôpital', map: 'salon', maps: SALON_MAPS, music: 'pluie', run: chapter2 },
  { id: 'ch3', title: 'Babylone', map: 'salon', maps: [...SALON_MAPS, 'ruelles'], music: 'babylone', run: chapter3 },
  { id: 'ch4', title: 'Ligne 86', map: 'internat', maps: ['internat', 'avignon', 'maison_clem', 'pelissanne', ...SALON_MAPS], music: 'night', run: chapter4 },
  { id: 'ch5', title: 'La cabane', map: 'mallemort', maps: ['mallemort', 'maison_maman', 'merindol'], music: 'salon', run: chapter5 },
  { id: 'ch6', title: 'Le panier garni', map: 'pelissanne', maps: ['pelissanne', 'maison_clem'], music: 'salon', run: chapter6 },
  { id: 'ch7', title: 'Dix-huit bougies', map: 'paris_gare', maps: ['paris_gare', 'nancy', 'fete'], music: 'phone', run: chapter7 },
];

/** Every map, for the free walk once the written chapters are done. */
export const ALL_MAPS = [...new Set(CHAPTERS.flatMap((c) => c.maps))];
