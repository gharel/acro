# Acro

L’appli d’acroyoga pour pratiquer et pour enseigner, en français et en anglais. Installable, hors ligne, sans compte.

> **Version 0.1.0** (5 décembre 2026) : [ouvrir l’appli](https://gharel.github.io/acro/). Le détail est dans le [journal des versions](CHANGELOG.md).

## Ce qu’elle fait déjà

- **Bibliothèque** de 2 227 entrées sourcées (figures, washing machines, transitions, pops et whips, exercices, bases, massage), recherche tolérante et filtres.
- **Fiches** avec avertissements de sécurité, schéma ou illustration, passages d’une figure à l’autre, statut par rôle et notes.
- **Atelier** d’enchaînement guidé par les transitions, **tirage au sort**, partage par lien et QR code, **séances types** solaire, lunaire et mixte.
- **Lecteur de séance** plein écran à voix haute, **progression** par rôle, **Apprendre** (Avant de voler, rôles, formes du corps, notions, solaire, lunaire, massage).
- Données sur l’appareil seulement, export et import, appli installable et hors ligne.

## Ce qu’elle fera

- **Bibliothèque** des figures documentées, chacune sourcée, avec ses noms anglais et français, ses consignes pour la base, la voltige et la parade, ses précautions et ses transitions.
- **Transitions et machines à laver**, carte des figures, chemin d’une figure à une autre.
- **Enchaînements** : atelier guidé par les transitions, tirage au sort par niveau, partage par lien et QR code.
- **Lecteur de séance** plein écran, annonce à voix haute, minuteur, écran gardé allumé.
- **Progression par rôle**, arbre des prérequis, journal de pratique.
- **Apprendre** : lexique bilingue, quiz et cartes à répétition espacée, échauffement et préparation physique.
- **À plusieurs** : Duo (deux téléphones comparent leurs progressions par QR code, sans serveur), jam avec appariement et rotations.
- **Enseigner** : élèves, groupes, présences, évaluations, plans de cours et cycles, mode classe projeté avec vue présentateur, fiches imprimables.
- **Sécurité** : « Avant de voler », parade sur chaque fiche, avertissements avant les inversions et les pops.

Acro ne remplace ni un cours encadré ni un avis médical.

## Documentation

- [Plan du produit](docs/PLAN.md)
- [Benchmark](docs/BENCHMARK.md)
- [Inventaire de la bibliothèque](docs/BIBLIOTHEQUE.md)
- [Specs](docs/specs/README.md) et [décisions](docs/adr/)

## Développer

```sh
npm ci
npm run dev          # serveur de développement
npm run typecheck    # TypeScript
npm run lint         # ESLint, aucun avertissement
npm test             # Vitest
npm run build        # construction pour GitHub Pages
npm run test:e2e     # Playwright et axe-core (après la construction)
```

Les données de l’appli sont écrites dans `src/data/gen/` par `npm run donnees` depuis `docs/inventaire/bibliotheque.json`.

## Pile

React, Vite, TypeScript, Tailwind CSS et [shadcn/ui](https://ui.shadcn.com), IndexedDB (Dexie), PWA (vite-plugin-pwa). Publication sur GitHub Pages.

## Licence

[MIT](LICENSE)
