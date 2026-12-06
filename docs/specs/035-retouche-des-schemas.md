# 035 : retouche des schémas dans la fiche, calques, export pour l’IA

Statut : validée le 6 décembre 2026 (demande de l’utilisateur), **codée**, publiée en v0.7.0.

## Pourquoi

Un schéma faux se voit dans la fiche, pas dans `poses.json`. On le corrige sur place, membre par membre, puis on exporte les poses retouchées pour les reporter dans la bibliothèque et régénérer leurs illustrations par l’IA locale (spec 030). Le même éditeur viendra ensuite dans Braise et Fonte.

## Ce que ça fait

- **Dans la fiche** d’une figure posée de la bibliothèque : bouton « Retoucher le schéma ». L’éditeur de la spec 006 s’ouvre sous le visuel, sur le schéma actuel (retouché ou d’origine). Enregistrer, Annuler, « Revenir au schéma d’origine ».
- **Pivoter les membres** (mode par défaut) : chaque segment tourne autour de son articulation, qui reste fixe ; la suite du membre suit. Genou : la cuisse tourne autour de la hanche. Pied : le tibia tourne autour du genou. Coude, main : de même pour le bras. Épaules : le haut du corps (tronc, tête, bras) tourne autour du bassin. Tête : autour des épaules. Le mode « Atteindre » (spec 006) reste disponible pour porter un pied ou une main sur un point.
- **Tous les membres et toutes les articulations** : chaque personne a deux jambes et deux bras, chacun avec ses articulations (hanche, genou, cheville, pointe du pied ; épaule, coude, poignet, bout de la main). Chaque pied et chaque main se règle à part autour de la cheville ou du poignet (angle propre `c` du membre), puis suit son tibia ou son avant-bras quand le membre bouge.
- **Tête tournée** : un bouton tourne la tête de la personne choisie vers le dos (le nez passe de l’autre côté), puis la ramène vers le ventre (`regard: -1` dans la pose).
- **Amplitudes** (`src/lib/limites.ts`) : chaque articulation a ses bornes, mesurées du côté du ventre, larges pour un corps de pratiquant : hanche −100° à 175°, genou −5° à 165°, cheville 10° à 115° (entre tibia et pied), épaule −80° à 200°, coude −10° à 160°, poignet ±95°, cou −75° à 65°. Un geste de l’éditeur ne fait jamais dépasser une borne ; une articulation déjà au-delà (pose de la bibliothèque) est cerclée de rouge et nommée sous le dessin, sans être corrigée d’office. `node scripts/amplitudes.mjs` liste ces poses (38 personnes au 6 décembre 2026). La vue de face n’est pas mesurée.
- **Déplacer et tourner une personne** : glisser le bassin déplace toute la personne ; deux boutons la font tourner de 15° autour du bassin (au clavier : R, Maj+R dans l’autre sens).
- **Calques** : la liste des personnes et de leurs parties (jambes, corps, bras, tête), du dessus vers le dessous. Monter ou descendre une personne entière, ou une partie seule (le bras lointain de la base derrière la voltige, par exemple). Toucher une ligne choisit la personne dans l’éditeur. Le schéma garde le détourage entre personnes, jamais entre les parties d’une même personne.
- **Partout dans l’appli** : une figure retouchée s’affiche avec son schéma retouché (fiche, listes, planche) ; la fiche porte la mention « Schéma retouché ». L’illustration n’est pas refaite dans l’appli : elle porte « Illustration du schéma d’origine ». Les animations de transition gardent les poses d’origine.
- **Réglages, « Schémas retouchés »** : le nombre, « Exporter » (fichier `acro-schemas-AAAA-MM-JJ.json`), « Importer » (fusion, poses vérifiées avant écriture), « Tout effacer » (confirmé). Les poses retouchées font aussi partie de la sauvegarde complète.
- **Dans le dépôt** : `node scripts/appliquer-schemas.mjs <fichier>` reporte les poses dans `docs/inventaire/poses.json` et affiche la commande `lot.py` qui régénère leurs illustrations (relues une à une, spec 030, avant `publier.py`).

## Format d’export

```json
{ "app": "acro", "type": "schemas-retouches", "version": 1, "date": "2026-12-06T…",
  "schemas": [{ "id": "fig-star", "nom": "Star", "pose": { … }, "origine": { … }, "date": 1765000000000 }] }
```

`pose` et `origine` suivent le modèle de `src/lib/pose.ts`. Chaque membre peut porter `c`, l’angle absolu du pied ou de la main. `couches` accepte désormais, en plus de `i` et `tete:i`, `jambe0:i`, `jambe1:i`, `bras0:i`, `bras1:i`.

## Ce que ça ne fait pas

Pas d’IA dans l’appli, rien n’est envoyé. Pas de retouche du décor ni du sol. Les figures personnelles gardent leur propre éditeur (spec 003).

## Vérification

Tests : pivot sans changement de longueur et articulation parente fixe ; rotation d’une personne ; calques développés, déplacés et recompactés sans changer le dessin par défaut ; poses importées vérifiées ; export relu par l’import. Parcours Playwright à 320 px : retoucher, enregistrer, voir la mention, exporter depuis les Réglages.
