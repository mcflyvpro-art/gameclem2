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

Le monde est en pixel art (packs libres LPC, voir `CREDITS.md`). Les sources sont dans `art-src/`, et trois scripts fabriquent les images du jeu :

```bash
python3 scripts/chars.py <chemin du générateur LPC>   # personnages -> public/sprites
python3 scripts/map_salon.py                          # carte de Salon -> public/maps/salon
python3 scripts/items.py                              # objets de Weldom -> public/sprites/items.png
```

## Organisation

- `src/game/` : le monde en pixel art (Phaser) et les chapitres (`chapter1.ts`…).
- `src/engine/` : dialogues, sons, sauvegarde, écrans.
- `src/scenes/` : écran titre, question secrète, prologue, carnet.
- `src/minigames/` : les mini-jeux (premier message, faux bisou, Weldom, coucher de soleil).

Le document de conception (histoire, chapitres, mini-jeux) est tenu à part, dans un doc Claude.
