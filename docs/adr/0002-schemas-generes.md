# ADR 0002 : schémas des figures dessinés par le code

Date : 4 décembre 2026. Statut : proposé.

## Contexte

Une bibliothèque de plusieurs centaines de figures a besoin d’images. Photos et vidéos pèsent lourd, demandent le réseau et posent la question des droits ; il n’existe pas d’illustrations fournies pour ce projet.

## Décision

Chaque figure porte une description de ses silhouettes (base, voltige, parade éventuelle) : position du bassin et angles des segments, ou un point visé (une main sur une cheville, des pieds sur des hanches) résolu par cinématique inverse à deux segments. Un composant React en tire un SVG en traits épais arrondis : base en `--fig-base`, voltige en `--fig-voltige`, parade en `--fig-parade`, membres du côté lointain atténués, légende toujours affichée (la couleur n’est jamais seule).

Parce que la saisie d’angles à la main ne tient pas sur des centaines de figures, l’appli embarque un éditeur de silhouettes (spec 006) : on déplace les articulations à la souris ou au doigt, l’éditeur écrit la description. Le même modèle permet d’animer une transition en interpolant deux figures.

## Conséquences

- Aucune image à télécharger ; les schémas suivent le thème et restent nets à toute taille.
- Ce sont des schémas, pas des illustrations : ils montrent les appuis, pas le détail des prises.
- Une figure sans schéma relu affiche « schéma à venir » plutôt qu’un dessin faux.
- La même pose donne aussi le pictogramme de la figure (spec 022) : silhouette d’une seule couleur, voltige détourée, pour les listes et les petites tailles.
- Des dessins fournis pourront remplacer les schémas figure par figure, dans un style unique.
