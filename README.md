# Comme un phare

Un jeu web privé, fait pour l'anniversaire de Clem (24 janvier). Il s'installe sur l'écran d'accueil d'un iPhone et se joue en vertical.

## Lancer le jeu

```bash
npm install
npm run dev              # http://localhost:5173, ouvrable depuis un téléphone sur le même réseau
npm run build            # version finale dans dist/
npm run build:artifact   # une seule page HTML, pour l'aperçu privé sur claude.ai
```

`#reset` à la fin de l'URL efface la progression.

## Graphismes

Le monde est en pixel art (packs libres LPC, voir `CREDITS.md`). Les sources sont dans `art-src/`, et ces scripts fabriquent les images du jeu :

```bash
python3 scripts/chars.py <chemin du générateur LPC>   # personnages -> public/sprites
python3 scripts/build_maps.py                         # toutes les cartes -> public/maps (+ atlas des objets)
python3 scripts/items.py                              # objets de Weldom -> public/sprites/items.png
python3 scripts/animals.py                            # chiens et jument -> public/sprites
```

Comment une carte est faite (`scripts/mapkit.py`) :

- le sol est une image peinte (pavés, calades, bitume, herbe, façades des maisons) ;
- les objets qui ont de la hauteur (arbres, réverbères, tables, parasols, voitures…) sont des sprites à part,
  triés selon leur pied : on passe devant ou derrière eux, jamais dessus ;
- les collisions sont une grille de cases de 8 px (maisons, eau, et le pied de chaque objet) ;
- les portes (`warps`) mènent d'une carte à l'autre : la ville et ses intérieurs.

Les façades provençales sont dessinées par `scripts/facade.py` (enduit, tuiles canal, génoise, volets, auvents),
la ville par `scripts/salon.py`, les intérieurs par `scripts/interiors.py`, les ruelles et Babylone par `scripts/ruelles.py`,
Avignon, Pélissanne, Mallemort et Mérindol par `scripts/places.py`.

## Chapitres

`src/game/chapters.ts` liste les chapitres dans l'ordre (chacun charge ses cartes). Le jeu reprend au premier chapitre
non terminé ; quand tout est fini, c'est la balade libre. Les mini-jeux en canvas partagent `src/minigames/kit.ts`.

## Organisation

- `src/game/` : le monde en pixel art (Phaser), la ligne 86 (`bus86.ts`), les petites découvertes de Salon (`town.ts`) et les chapitres (`chapter1.ts`…).
- `src/engine/` : dialogues, sons, sauvegarde, écrans.
- `src/scenes/` : écran titre, question secrète, prologue, carnet.
- `src/minigames/` : les mini-jeux (premier message, faux bisou, Weldom, coucher de soleil).

Le document de conception (histoire, chapitres, mini-jeux) est tenu à part, dans un doc Claude.
