# graphismes-du-jeu-battleground-roblox

Laguna Battleground, un jeu de combat Roblox.

## Lancer le jeu
1. Installe [Rojo](https://rojo.space).
2. Génère le fichier du jeu : `rojo build -o LagunaBattleground.rbxlx`
3. Ouvre `LagunaBattleground.rbxlx` dans Roblox Studio, puis appuie sur Play (F5).

La carte est générée au lancement : elle n'est pas visible en mode édition.

| Action | PC | Manette |
|---|---|---|
| Frapper (combo de 4) | Clic gauche | R2 |
| Garde | F | L2 |
| Dash | Q | B |
| Compétences | 1 à 4 | Croix directionnelle |
| Ultime (jauge à 100 %) | G | Y |
| Conduire | Sauter sur le siège, puis ZQSD/WASD | Stick |

## Les 12 étapes du rendu
| Étape | Réalisation | Fichier |
|---|---|---|
| 1. Bruit procédural | Trois échelles : collines, reliefs rocheux, petites bosses | `shared/Landscape` |
| 2. Cartes de relief | Cartes calculées au lancement : bitume, roche, écorce, pneus, eau, feuilles | `client/Textures` |
| 3. Rugosité | Chrome 0,04, peinture 0,14, bitume et pneus autour de 0,9 | `client/Textures` |
| 4. Occlusion ambiante | Creux assombris dans les maillages, ombres de contact moulées sur le sol | `client/Shapes`, `client/Realism` |
| 5. Ciel | Soleil bas, atmosphère, nuages, reflets d'environnement ; images dans `assets/ciel` | `default.project.json` |
| 6. Ombres douces | Éclairage « Realistic », pénombre qui s'élargit avec la distance | `default.project.json` |
| 7. Réflexion planaire | Scène dessinée une seconde fois, renversée sous l'eau, ondulée par les vagues | `client/Reflection`, `server/World` |
| 8. Translucidité | Feuilles et herbe s'éclairent à contre-jour | `client/Graphics` |
| 9. Particules | Poussière et feuilles par roue, plus fortes à l'accélération et à la retombée | `client/Driving` |
| 10. Lumière volumétrique | Phares et rayons de soleil arrêtés par le premier obstacle | `client/Graphics`, `client/SunShafts` |
| 11. Flou de mouvement | Bord de route dessiné à 5 instants par image, en transparence | `client/MotionBlur` |
| 12. Étalonnage | Ombres froides, lumières chaudes, halo, vignette | `default.project.json`, `client/Graphics` |

### Limites de Roblox
- Roblox ne donne pas accès aux images rendues. Le flou fait donc la moyenne des objets du bord de route, pas de l'image entière.
- **Jeu publié** : les étapes 2 à 4 utilisent `EditableImage` et `EditableMesh`. Le propriétaire du jeu doit avoir vérifié son âge et son identité, puis autoriser ces API dans les réglages de l'expérience. Sinon les formes simples restent affichées.
- **Ciel** : dans Studio, importe `cote.png`, `haut.png` et `bas.png` (dossier `assets/ciel`), puis colle leurs identifiants dans `Config.Graphics` (`SkySide`, `SkyUp`, `SkyDown`). Sans eux, le ciel de base de Roblox est utilisé. `python3 outils/ciel.py` régénère les images.

## Où modifier quoi
- Dégâts, recharges, personnages, nombre de bots : `ReplicatedStorage/Shared/Config`
- Forme du terrain, lagune, route : `ReplicatedStorage/Shared/Landscape`
- Effets à couper sur un appareil lent : `Config.Graphics`
- Arbres, ruines, voitures : `ServerScriptService/Server/World`
- Lumière, brume, couleurs : `Lighting`
- Phares, translucidité, flou, vignette : `StarterPlayerScripts/Client/Graphics`
- Reflet de la lagune : `StarterPlayerScripts/Client/Reflection`
