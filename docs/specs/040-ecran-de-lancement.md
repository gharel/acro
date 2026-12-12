# 040 : écran de lancement

Statut : **codée** le 12 décembre 2026. Reprend l’écran de lancement de Hometastic (décisions 92, 98, 103 et 104 de ce projet). Suite de la spec 001 (coque) et de l’ADR 0006 (appli installable).

## Pourquoi

À l’ouverture, surtout depuis l’écran d’accueil d’un téléphone, la page restait blanche le temps de charger le code, puis « Chargement… » s’affichait. Un écran de lancement montre tout de suite l’appli et une barre qui avance.

## Ce qui est fait

- **Dans `index.html`**, affiché dès la page reçue, avant le code de l’appli : l’icône (88 px), le nom « Acro » et une barre d’avancement fine en framboise, sur fond blanc ou noir selon le thème (choix explicite de `skazy-outils:theme`, sinon celui du système).
- **Barre** : elle se remplit à 90 % en 4 s par une animation CSS (`transform`), puis se complète quand le premier écran est prêt. Elle avance aussi avec « Réduire les animations » : c’est une information, pas une décoration. Son animation est posée en style en ligne, car la règle qui coupe les animations dans `index.css` (couche `base`, `!important`) la figerait.
- **Retrait** (`src/lib/lancement.ts`) : en fondu de 0,25 s dès que le code de l’écran demandé est chargé (composant `Pret` dans chaque `Suspense` de `App.tsx`), au plus tard après 10 s.
- **Après une mise à jour** (« Mettre à jour » dans le bandeau) : le rechargement voulu n’affiche pas l’écran. La CSP interdit les scripts en ligne : `public/theme.js` lit l’indicateur `acro:maj` de `sessionStorage`, l’efface et pose `data-lancement="non"`, que le style cache.
- **Accessibilité** : `role="status"` et `aria-label="Acro"` ; la barre est `aria-hidden` ; l’écran est `aria-hidden` dès qu’il s’efface, et ne bloque plus les gestes.

## Vérification

- `src/lib/lancement.test.ts` : barre complétée, fondu, retrait après 300 ms, sans effet sans écran ni deux fois.
- `e2e/lancement.spec.ts` (320, 390 et 1440 px) : code de l’appli retenu 2 s, la barre avance d’au moins 10 % en 0,6 s avec « Réduire les animations », puis l’écran disparaît et l’appli s’affiche ; pas d’écran au rechargement qui suit une mise à jour.
