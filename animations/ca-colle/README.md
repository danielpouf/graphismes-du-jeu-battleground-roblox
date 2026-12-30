# Ça colle !

Planche de BD en six cases, dessinée au stylo, animée en pixel art (320×180, boucle de 34 s).

- `index.html` : lecteur (pause, son 8 bits, choix de la case). S'ouvre directement dans un navigateur.
- `ca-colle.mp4` : vidéo 1920×1080 avec le son. `ca-colle.gif` : version sans son.
- `moteur.js` : dessin pixel. `sprites.js` : les trois personnages, extraits de la vidéo `peur_bleue_v4`. `scene.js` : décors, personnages, histoire et son.
- `render.mjs` : refabrique la vidéo et le GIF (`node render.mjs`, ffmpeg requis).
