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

## Organisation

- `src/engine/` : le moteur (lieux explorables, personnages animés, dialogues, sons, sauvegarde, météo).
- `src/art/` : les personnages kawaii et le kit de décors en aquarelle.
- `src/content/` : le contenu, lieu par lieu (textes, quêtes, secrets). C'est ici qu'on ajoute les souvenirs.
- `src/scenes/` : écran titre, question secrète, prologue, carte, carnet.
- `src/minigames/` : les mini-jeux.

Le document de conception (histoire, chapitres, mini-jeux) est tenu à part, dans un doc Claude.
