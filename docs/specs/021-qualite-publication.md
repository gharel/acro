# 021 : qualité, accessibilité, tests et publication

Statut : validée le 5 décembre 2026, **codée** (v0.1.0).

## Pourquoi

Une appli qu’on utilise en équilibre au-dessus de quelqu’un doit être fiable, rapide sur un vieux téléphone et utilisable par tout le monde.

## Ce que ça demande

- **Accessibilité** : WCAG 2.2 AA ; axe-core sans violation sur chaque écran, en FR et EN, clair et sombre ; navigation au clavier complète ; schémas décrits en texte (`role="img"` et description générée à partir des contacts) ; mouvements réduits respectés (animations remplacées par des étapes) ; cibles de 44 px sur téléphone.
- **Tests** :
  - unitaires (Vitest) : données de la bibliothèque, graphe, tirage, répétition espacée, minuteur, appariement, import et export, migrations ;
  - composants (Testing Library) ;
  - parcours (Playwright) sur Chromium et WebKit, à 320, 390 et 1440 px : premier lancement, recherche, fiche, atelier, lecteur, export, mode classe ;
  - copy-lint sur les textes de l’interface.
- **Performance** : premier affichage interactif en moins de 2 s sur un téléphone moyen en 4G simulée ; bibliothèque chargée en tranches (par famille) ; liste virtualisée au-delà de 200 éléments ; schémas en SVG sans image bitmap ; budget de paquet JavaScript initial de 250 Ko compressés.
- **Qualité du code** : TypeScript strict, ESLint, Prettier ; aucun avertissement en CI.
- **CI** (GitHub Actions, actions épinglées par SHA) : installation, vérification des types, lint, tests unitaires, tests de parcours, construction ; sur `main`, publication sur GitHub Pages.
- **Publication** : `https://gharel.github.io/acro/` ; versions étiquetées (`v0.1.0`…) avec notes de version en français ; journal des modifications.
- **Contribution** : `CONTRIBUTING.md` (corriger une fiche, ajouter une source, traduire), modèles de tickets (« Correction de figure », « Nouvelle figure sourcée »).

## Vérification

Le tableau de bord de la CI est vert, l’audit Lighthouse (PWA, accessibilité, bonnes pratiques) est relevé à chaque version dans les notes.
