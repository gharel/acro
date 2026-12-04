# 007 : transitions, machines à laver, pops et carte des figures

Statut : validée le 5 décembre 2026, **codée en partie** (v0.1.0) : passages d’une figure à l’autre et plus court chemin codés ; carte des figures à faire. Lot 1.

## Pourquoi

L’acroyoga, c’est surtout le mouvement entre les figures. Les transitions sont la structure de la bibliothèque : elles disent où l’on peut aller depuis une figure et nourrissent l’atelier, le tirage et les cours.

## Ce que ça fait

- **Fiches de transition** : de, vers, type (bascule de poids, glissé, roulé, rotation, pop, whip), niveau, étapes pour chaque rôle, parade, animation (spec 006), sources.
- **Machines à laver** : enchaînements nommés qui reviennent à leur point de départ (Ninja Star, Catherine’s Wheel, Barrel Roll… selon l’inventaire sourcé), noms FR et EN, étapes, nombre de tours conseillé, lecture en boucle dans le lecteur.
- **Pops et whips** : fiches propres, avertissement de niveau, parade obligatoire affichée.
- **Carte des figures** : graphe interactif (zoom, déplacement) des figures et transitions ; filtre par niveau, famille et statut ; « chemin le plus court » d’une figure à une autre en respectant un niveau maximum ; mes figures acquises en couleur pleine.
- **Depuis une fiche** : « Où aller ensuite ? » liste les transitions, avec le niveau de chacune.

## Vérification

Tests : chaque transition relie deux figures connues ; chaque machine à laver revient à son départ et n’utilise que des transitions connues ; plus court chemin correct sur un graphe d’essai.
