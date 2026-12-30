# La boîte à chaînes

Petite pub animée en pixel art (320×180, boucle de 36 s). Le fond et le vendeur viennent de la vidéo `peur_bleue_v4`, le comptoir et la boîte sont redessinés d'après photos.

- `index.html` : lecteur (pause, son 8 bits, choix du moment). S'ouvre directement dans un navigateur.
- `pub-boite-chaines.mp4` : vidéo 1920×1080 avec le son. `pub-boite-chaines.gif` : version sans son.
- `moteur.js` : dessin pixel. `sprites.js` : fond et vendeur. `scene.js` : l'histoire et le son.
- `render.mjs` : refabrique la vidéo et le GIF (`node render.mjs`, ffmpeg requis).
