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

## Où modifier quoi
- Dégâts, recharges, personnages, nombre de bots : `ReplicatedStorage/Shared/Config`
- Forme du terrain, lagune, route : `ReplicatedStorage/Shared/Landscape`
- Arbres, ruines, voitures : `ServerScriptService/Server/World`
- Lumière, brume, couleurs : `Lighting`
- Phares, translucidité, flou, vignette : `StarterPlayerScripts/Client/Graphics`
- Reflet de la lagune : `StarterPlayerScripts/Client/Reflection`
