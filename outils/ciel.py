"""Génère le ciel de fin de journée (assets/ciel). Dépend de numpy et Pillow.

Le dégradé ne dépend que de la hauteur au-dessus de l'horizon : la même image sert
aux quatre côtés, sans raccord. Le disque et le halo du soleil viennent de Lighting.
"""
from pathlib import Path
import numpy as np
from PIL import Image

N = 1024
OUT = Path(__file__).resolve().parent.parent / "assets" / "ciel"
STOPS = [  # hauteur (sinus de l'élévation), couleur
    (-1.0, (46, 44, 58)), (-0.25, (104, 84, 88)), (-0.04, (214, 150, 108)), (0.0, (255, 190, 120)),
    (0.08, (255, 174, 112)), (0.2, (232, 150, 124)), (0.4, (158, 134, 158)), (0.7, (84, 104, 154)), (1.0, (44, 66, 118)),
]


def color(s):
    xs = [p[0] for p in STOPS]
    return np.stack([np.interp(s, xs, [p[1][c] for p in STOPS]) for c in range(3)], -1)


axis = (np.arange(N) + 0.5) / N * 2 - 1
u, v = np.meshgrid(axis, axis)
length = np.sqrt(u * u + v * v + 1)
rng = np.random.default_rng(1)
OUT.mkdir(parents=True, exist_ok=True)
for name, height in {"cote": -v / length, "haut": 1 / length, "bas": -1 / length}.items():
    noise = rng.uniform(-0.8, 0.8, (N, N, 1))  # évite les bandes du dégradé
    Image.fromarray(np.clip(color(height) + noise, 0, 255).astype("uint8")).save(OUT / f"{name}.png")
