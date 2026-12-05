# 006 : schémas, animation des transitions et éditeur de silhouettes

Statut : validée le 5 décembre 2026, **codée** (v0.5.0) : modèle de pose et rendu en TypeScript (`src/lib/pose.ts`, `src/lib/corps.ts`), poses dans `docs/inventaire/poses.json` (133 au lot 4), animation des transitions (`src/lib/animation.ts`, « Animation indicative »), éditeur de pose (`/editeur`, figures personnelles, contributions), planche des pictogrammes (`/planche`).

## Pourquoi

Des centaines de schémas ne se règlent pas à la main dans un fichier. Un éditeur visuel les produit, et le même modèle sait animer le passage d’une figure à l’autre, ce qu’aucune photo ne montre.

## Ce que ça fait

- **Rendu** (ADR 0002) : silhouettes de profil en traits épais, couleurs de données base, voltige, parade, membres lointains atténués, sol, légende ; miroir ; taille libre ; clair et sombre.
- **Animation** : interpolation des angles entre deux figures reliées par une transition, lecture, pause, ralenti (0,25×, 0,5×, 1×), image par image ; utilisée dans la fiche, le lecteur et le mode classe. Les transitions dont l’animation n’est pas relue sont marquées « animation indicative ».
- **Éditeur de silhouettes** : on part d’un gabarit (base allongée, base debout, au sol) ; on déplace bassin, genoux, pieds, coudes, mains au doigt ou à la souris ; contraintes de longueur des segments ; aimantation d’un point sur un point de l’autre personne (pieds sur hanches, mains dans mains) ; annuler et rétablir ; grille ; aperçu à petite taille. Sortie : la description à coller dans le contenu (mode contributeur) ou une figure personnelle (mode utilisateur).
- **Planche** : toutes les figures d’une famille côte à côte, pour vérifier l’homogénéité.

## Ce que ça ne fait pas

Pas de 3D, pas de vidéo générée, pas de reconnaissance de posture par caméra.

## Vérification

Tests : aucune valeur invalide, longueurs de segments conservées, aimantations résolues ; animation de bout en bout sans saut ; éditeur utilisable au clavier (flèches pour déplacer l’articulation choisie).
