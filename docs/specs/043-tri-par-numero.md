# 043 : tri par numéro dans la bibliothèque

- Statut : codée le 17 décembre 2026, à la demande de l’utilisateur : « Ajoute le tri par numéro dans la bibliothèque. »

## Critères d’acceptation

- [x] Le menu de tri de la bibliothèque propose « Par numéro » (« By number »), après « Par famille » ; le choix reste dans l’adresse (`tri=numero`).
- [x] Les entrées se rangent par numéro croissant (12 avant 120) ; les figures personnelles, qui ont leur propre série, viennent après celles de la bibliothèque ; les entrées sans numéro, à la fin, par nom.
- [x] Dans « Tout » et « Les bases », l’ordre des types reste le même (chaque type a sa série de numéros, spec 041).
- [x] Pendant une recherche, la pertinence passe d’abord, comme pour les autres tris.

## Tests

- `src/routes/Bibliotheque.test.ts`.
