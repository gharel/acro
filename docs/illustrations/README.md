# Illustrations : chaîne de préparation (spec 030)

Rien de cela n’entre dans l’appli : les illustrations sont préparées en local, regardées une par une, puis publiées dans `public/illustrations/` (WebP et `relues.json`). Jamais d’IA dans l’appli ni de service en ligne.

| Fichier | Rôle |
|---|---|
| `refs.mjs` | Rend la pose d’une figure (`docs/inventaire/poses.json`, rendu `src/lib/corps.ts`) en image de référence 1024 px : base en bleu, voltige en orange, contacts qui se touchent. `node docs/illustrations/refs.mjs <dossier> fig-throne,fig-star` (Playwright requis). |
| `generer.py` | Envoie la référence et une consigne de style à Invoke en local (FLUX.3 Klein, graine fixe). `python generer.py <ref.png> <sortie.png> editorial 7` |
| `lot.py` | Illustre un lot de figures, une après l’autre : `python docs/illustrations/lot.py <dossier> <graine> id1 id2 …` ; une image déjà là n’est pas refaite. |
| `planche.py` | Planche de relecture, la référence à côté de l’image : `python docs/illustrations/planche.py <dossier> <sortie.png> id-graine …`. On y vérifie appuis, mains, pieds, nombre de bras et de jambes, et la forme nommée. |
| `publier.py` | Convertit les images retenues en WebP et les inscrit dans `relues.json` avec la graine et la date de relecture. |
| `vectoriser.py` | Essai de vectorisation (vtracer), non retenu. |
| `essais/` | Illustrations plates d’essai (style 4), non relues. |

Une image refusée est refaite avec une autre graine ou laissée au pictogramme : la fiche montre alors le schéma seul.

Planche comparée des styles : `../captures/illustrations-styles.png`.
