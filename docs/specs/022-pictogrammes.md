# 022 : pictogrammes des figures

Statut : validée le 5 décembre 2026, **codée** (v0.1.0 ; v0.5.0 : 133 poses, toutes les familles, au lot 4). Lot 1 (style, générateur, figures du lot 1), puis chaque famille avec sa saisie. Seules les figures dont la description dit où sont les appuis ont une pose ; les autres restent sans pictogramme jusqu’à la relecture.

## Pourquoi

Dans une liste de 260 figures, le nom ne suffit pas : on reconnaît une figure à sa silhouette avant de lire son nom, comme sur les pictogrammes des banques d’images. Chaque figure a donc une icône simple, lisible à 24 px, dans un style unique.

## Ce que ça fait

- **Un pictogramme par figure**, tiré de la même description de pose que le schéma (ADR 0002, spec 006) : une seule saisie, deux rendus.
  - Le **schéma** explique : couleurs par rôle, légende, membres lointains atténués, grand format dans la fiche.
  - Le **pictogramme** fait reconnaître : silhouette pleine d’une seule couleur, sans légende.
- **Style** (planche `docs/captures/pictos-style.png`, poses dans `docs/inventaire/poses.json`, modèle `src/lib/pose.ts`, corps en volume `src/lib/corps.ts`, `pictos.json` écrit par `scripts/donnees.mjs`) :
  - traits épais à bouts ronds, tête ronde pleine, proportions identiques pour tout le monde ;
  - une seule couleur (`currentColor`), la voltige **détourée** sur la base par un liseré vide : on lit qui est devant sans seconde couleur ;
  - trait de sol sous les figures au sol ou à base allongée ;
  - vue de profil par défaut ; vue de face quand le profil cache la figure (Two High, Shoulder Sit, jambes écartées de Star) ;
  - cadre carré ajusté à la figure, avec une taille minimale pour que l’épaisseur des traits reste proche d’une icône à l’autre.
- **Où il apparaît** : carte de la bibliothèque, résultats de recherche et palette, fiche (à côté du schéma), enchaînements en bande, lecteur de séance, carte des transitions, quiz « quelle est cette figure ? » (spec 008), fiches imprimables (spec 020).
- **Tailles vérifiées** : 16, 24, 48 px et grand format ; clair et sombre ; contraste AA sur le fond de la carte.
- **Accessibilité** : `role="img"` et nom de la figure en texte ; jamais d’information portée par le seul pictogramme.
- **Planche de contrôle** (spec 006) : tous les pictogrammes d’une famille côte à côte, pour l’homogénéité, et la planche complète avant chaque version.
- **Statut** par figure : « pictogramme relu » ou « pictogramme à venir ». Une figure sans pose relue affiche un emplacement neutre plutôt qu’un dessin faux.

## Ce que ça ne fait pas

- Aucune image reprise d’une banque d’images, d’un site ou d’un manuel : les pictogrammes sont des dessins originaux, produits par le code à partir des poses. Une banque d’images sert de référence de style, jamais de source à décalquer.
- Pas de pictogramme pour les washing machines et les transitions : elles affichent la suite de pictogrammes des figures qu’elles relient.
- Pas de détail des prises (mains, doigts) : c’est le rôle du schéma et des consignes.

## Données

`pose` dans chaque figure de `src/data/` (bassin, angles des segments, points visés résolus par cinématique inverse, vue de profil ou de face, couches pour le détourage). Les SVG sont générés à la construction et mis en cache par le service worker ; aucun fichier image dans le dépôt hors des captures de contrôle.

## Vérification

Tests :

- chaque figure saisie a une pose valide ou le statut « à venir » ;
- aucune prise hors de portée (longueurs de segments respectées) ;
- SVG sans identifiant en double quand plusieurs pictogrammes partagent une page ;
- capture de la planche complète comparée à la précédente (Playwright).

Contrôle à la main : la planche lue à 24 px par une personne qui pratique, qui doit reconnaître les figures courantes sans lire le nom.
