# Nova Terra

Jeu mobile 3D à la première personne (FPS) de survie et de terraformation, pour Android (.apk).

Vous êtes seul sur une planète rouge et morte. Récoltez des minerais, fabriquez votre équipement
et construisez des machines qui produisent oxygène, chaleur et pression. Petit à petit le ciel
devient bleu, il pleut, les lacs se remplissent, puis la mousse et les forêts apparaissent.

## Télécharger l'APK
Chaque push qui modifie `android/` lance le workflow **Build APK** (GitHub Actions). Il :
- publie `NovaTerra.apk` comme **pré-release** dans l'onglet *Releases* du dépôt ;
- l'ajoute aussi comme artefact du run (onglet *Actions*).

Sur le téléphone : ouvrez le fichier, autorisez « Installer des applis inconnues », installez.
(Android 7.0 minimum, WebGL requis.)

## Commandes
| Mobile | PC (test navigateur) | Action |
|---|---|---|
| Joystick gauche (pousser à fond = courir) | ZQSD / WASD, Maj | Se déplacer |
| Glisser sur la moitié droite | Souris | Regarder |
| Miner (maintenir) | E / clic gauche | Miner une ressource, démonter un bâtiment |
| Saut | Espace | Sauter / nager |
| Construire | B | Menu de construction (Tourner / Placer / Annuler) |
| Fabriquer | I | Eau, rations, réservoirs O₂, sac, foreuse laser, bottes |
| Manger / Boire | F / G | Consommer |
| Retour Android / Menu | Échap | Pause |

## Gameplay
- **Survie** : oxygène (rechargé près d'un abri pressurisé), eau, nourriture.
  Si une jauge tombe à zéro vous vous évanouissez et perdez une partie de vos ressources.
- **Ressources** : Fer, Glace, Silicium, Titane, Cobalt, Uranium (les plus rares loin du point de départ).
- **Énergie** : panneaux solaires (moins efficaces la nuit), éoliennes, réacteur nucléaire.
- **Terraformation** : foreuses (pression), chauffages (chaleur), végétubes (O₂), fusée à spores.
  L'indice Ti débloque de nouvelles machines et 8 étapes visuelles de la planète.
- Cycle jour/nuit, nuages, pluie, montée des eaux, végétation, sauvegarde automatique.

## Structure
- `android/app/src/main/assets/` — le jeu (HTML + JavaScript, rendu 3D avec three.js, licence MIT).
- `android/app/src/main/java/.../MainActivity.java` — WebView plein écran qui charge le jeu.
- `.github/workflows/build-apk.yml` — compilation de l'APK.

Tester sur PC : `cd android/app/src/main/assets && python3 -m http.server`, puis ouvrir http://localhost:8000.

Compiler localement (Android SDK requis) : `cd android && gradle assembleRelease`.
