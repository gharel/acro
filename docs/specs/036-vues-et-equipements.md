# 036 : vue du schéma et équipements dans l’éditeur

Statut : validée le 6 décembre 2026 (demande de l’utilisateur : « choisir la vue que l’on édite, profil, face ou dessus, puis des équipements modifiables, déplaçables et enlevables » ; une seule vue par schéma ; tapis, mur, bloc, chaise, sangle, coussin), **codée**, publiée en v0.8.0.

## Pourquoi

Certaines figures se lisent mieux de face ou de dessus, et beaucoup d’exercices se font contre un mur, sur un tapis ou avec un bloc. L’IA qui redessine la figure (spec 030) a besoin de ces repères dans la référence.

## Ce que ça fait

- **Vue** (éditeur de la spec 006, retouche de la spec 035, figures personnelles) : profil, face ou dessus, une seule par schéma (`vue` dans la pose, profil par défaut). Changer de vue redessine la position dans cette vue à partir des mêmes angles : de face, épaules et hanches s’écartent et le nez disparaît ; de dessus, plus de sol et la tête est ronde. L’appli ne calcule pas la 3D : la conversion est un point de départ, à ajuster à la main. Les amplitudes (spec 035) ne se mesurent qu’en profil.
- **Équipements** : tapis, mur, bloc, chaise, sangle, coussin. On en ajoute depuis le panneau « Équipements », on les touche pour les choisir, on les fait glisser, on règle leur taille par la poignée d’angle, on les tourne de 15° (boutons, ou R au clavier quand l’équipement est choisi ; flèches pour le déplacer), on les passe devant ou derrière les personnes, on les retire. Chaque équipement se dessine selon la vue (une chaise de profil a un dossier, vue de dessus c’est un carré).
- Les équipements font partie de la pose : ils sont dans le schéma retouché, l’export des Réglages, les références des illustrations (gris clair) et les pictogrammes.

## Format

`vue?: 'profil' | 'face' | 'dessus'`, `objets?: { type, x, y, l, h, a?, devant? }[]` (12 au plus) : `x`, `y` coin haut gauche avant rotation, `l` × `h` taille, `a` rotation en degrés autour du centre, `devant` au-dessus des personnes.

## Ce que ça ne fait pas

Pas de 3D ni de vue calculée, pas d’équipement libre (dessin à main levée), pas d’équipement animé dans les transitions (celui de la pose d’arrivée s’affiche).

## Vérification

Tests : objets valides ou refusés, dessin de chaque type dans chaque vue, déplacement, taille, rotation et miroir ; changement de vue réversible (profil → face → profil redonne la pose). Parcours Playwright : ajouter un tapis, le déplacer, le retirer, passer en vue de face.
