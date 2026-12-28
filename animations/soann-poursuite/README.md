# Soann, la poursuite

Scène animée en pixel art (320×180, boucle de 30 s) d'après deux pages de BD dessinées au stylo.

- `index.html` : lecteur (pause, son 8 bits, choix du moment). S'ouvre directement dans un navigateur.
- `soann-poursuite.mp4` : vidéo 1920×1080 avec le son.
- `soann-poursuite.gif` : version sans son, 640×360.
- `scene.js` : tout le dessin, l'animation et le son, sans dépendance.
- `render.mjs` : refabrique la vidéo et le GIF (`node render.mjs`, ffmpeg requis).
