# Acro

L’appli d’acroyoga pour pratiquer et pour enseigner, en français et en anglais. Installable, hors ligne, sans compte.

> **État** : specs en cours de validation (décembre 2026). Le prototype v0 est dans [`maquette/`](maquette/).

## Ce qu’elle fera

- **Bibliothèque** des figures documentées, chacune sourcée, avec ses noms anglais et français, ses consignes pour la base, la voltige et la parade, ses précautions et ses transitions.
- **Transitions et machines à laver**, carte des figures, chemin d’une figure à une autre.
- **Enchaînements** : atelier guidé par les transitions, tirage au sort par niveau, partage par lien et QR code.
- **Lecteur de séance** plein écran, annonce à voix haute, minuteur, écran gardé allumé.
- **Progression par rôle**, arbre des prérequis, journal de pratique.
- **Apprendre** : lexique bilingue, quiz et cartes à répétition espacée, échauffement et préparation physique.
- **À plusieurs** : Duo (deux téléphones comparent leurs progressions par QR code, sans serveur), jam avec appariement et rotations.
- **Enseigner** : élèves, groupes, présences, évaluations, plans de cours et cycles, mode classe projeté avec vue présentateur, fiches imprimables.
- **Sécurité** : « Avant de voler », parade sur chaque fiche, avertissements avant les inversions et les pops.

Acro ne remplace ni un cours encadré ni un avis médical.

## Documentation

- [Plan du produit](docs/PLAN.md)
- [Benchmark](docs/BENCHMARK.md)
- [Inventaire de la bibliothèque](docs/BIBLIOTHEQUE.md)
- [Specs](docs/specs/README.md) et [décisions](docs/adr/)

## Pile

React, Vite, TypeScript, Tailwind CSS et [shadcn/ui](https://ui.shadcn.com), IndexedDB (Dexie), PWA (vite-plugin-pwa). Publication sur GitHub Pages.

## Licence

[MIT](LICENSE)
