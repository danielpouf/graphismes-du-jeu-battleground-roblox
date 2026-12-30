# Ça colle ! (nouveaux personnages)

La planche de BD en six cases, avec les personnages de `../personnages` : le bouclé dans la voiture, le costaud dans la camionnette, la doudoune au stop. Pixel art 320×180, boucle de 50 s. À la fin, Micky arrive sur son vélo.

- `index.html` : lecteur (pause, son 8 bits, choix de la case).
- `ca-colle-2.mp4` : vidéo 1920×1080 avec le son. `ca-colle-2.gif` : version sans son.
- `persos.js` : copie de `../personnages/persos.js`. `micky.js` : Micky et son vélo. `vehicules.js` : la voiture bleue et la camionnette. `scene.js` : décors, histoire et son.
- `render.mjs` : refabrique la vidéo et le GIF (`node render.mjs`, ffmpeg requis).
