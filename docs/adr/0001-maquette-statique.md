# ADR 0001 : une maquette statique, sans étape de construction

Date : 4 décembre 2026. Statut : accepté pour la maquette  remplacé par l’ADR 0003 pour l’application.

## Contexte

La première version (alors nommée « Envol ») devait montrer vite l’idée : une bibliothèque de 16 figures, des enchaînements, un lecteur et un suivi par rôle.

## Décision

HTML, CSS et JavaScript en modules ES natifs, sans dépendance, sur le socle CSS shadcn des applis perso. Elle est conservée dans `maquette/` comme référence (données d’exemple, dessin des schémas, parcours testés).

## Conséquences

- La maquette reste lisible avec n’importe quel serveur statique et sert de référence visuelle pendant le développement.
- L’application, beaucoup plus large (voir `docs/specs/`), part sur React et shadcn/ui (ADR 0003). La logique utile de la maquette (cinématique des schémas, tirage dans le graphe, typographie) sera portée en TypeScript avec ses tests.
