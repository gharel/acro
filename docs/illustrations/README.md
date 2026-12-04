# Illustrations : prototype de la chaîne (spec 030)

Essais du 5 décembre 2026, à reprendre dans `scripts/illustrer.py` une fois le style choisi. Rien de cela n’entre dans l’appli : les illustrations sont préparées et relues avant la publication.

| Fichier | Rôle |
|---|---|
| `refs.mjs` | Rend la pose d’une figure (`../pictos/corps.mjs`) en image de référence 1024 px : base en bleu, voltige en orange, contacts qui se touchent. `node refs.mjs <dossier> fig-throne,fig-star` (Playwright requis, chemin dans `PLAYWRIGHT` au besoin). |
| `generer.py` | Envoie la référence et une consigne de style à Invoke en local (FLUX.3 Klein, graine fixe). `python generer.py <ref.png> <sortie.png> plat 7` |
| `vectoriser.py` | Vectorise l’image avec vtracer, fond retiré. `python vectoriser.py <image.png> <sortie.svg>` |
| `essais/` | Illustrations plates d’essai (style 4), non relues. |

Planche comparée des styles : `../captures/illustrations-styles.png`.
