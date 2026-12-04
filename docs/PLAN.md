# Acro : plan du produit

## En une phrase

L’appli d’acroyoga pour pratiquer et pour enseigner : la bibliothèque la plus complète des figures documentées, en anglais et en français, reliées par leurs transitions, avec un lecteur de séance, le suivi par rôle, le Duo pour les jams et un espace enseignant (élèves, plans de cours, mode classe). Installable, hors ligne, sans compte.

## Pour qui

- **Débutants** : se souvenir de l’atelier, apprendre le vocabulaire, savoir ce qui vient ensuite, apprendre la sécurité avant de voler.
- **Pratiquants réguliers** : préparer une séance ou un jam, composer des flows, suivre sa progression en base et en voltige, se filmer et se relire.
- **Enseignants** : préparer cours et cycles, projeter les figures, gérer groupes, présences et évaluations, imprimer des fiches.
- Pas pour apprendre seul une figure nouvelle : l’appli le dit, la parade et l’enseignant restent indispensables.

## Choix validés le 4 décembre 2026

| Sujet | Choix |
|---|---|
| Nom | Acro |
| Dossier | `www/acro` |
| Dépôt | `gharel/acro`, public, licence MIT |
| Interface | Français et anglais (ADR 0004) |
| Design system | shadcn/ui officiel : React, Vite, TypeScript, Tailwind (ADR 0003) |
| Couleur de marque | Framboise, teinte 340 (`oklch(0.5 0.139 340)`) |
| Publication | GitHub Pages, appli installable (ADR 0006) |
| Logo | n° 7, « Le mot » (`docs/logo/acro.svg`) |
| Noms des figures | Le nom le plus répandu : le français s’il est très utilisé (Oiseau, Trône, Feuille pliée, Baleine), sinon l’anglais |
| Rôles | « base », « voltige », « parade » : sans genre, plutôt que « porteur » et « voltigeur » des sources |

## Fonctions, par lot

Le détail est dans `docs/specs/` (30 specs), l’inventaire de la bibliothèque dans `docs/BIBLIOTHEQUE.md`.

- **Lot 1, pratiquer (v0.1)** : coque bilingue, données locales et sauvegarde, bibliothèque (modèle et premières familles), recherche et palette de commandes, fiche par figure et par rôle, schémas, transitions et machines à laver, carte des figures, atelier et tirage d’enchaînements, partage par lien et QR, lecteur de séance à voix haute, progression par rôle, sécurité, pictogrammes des figures, saisie et relecture de la bibliothèque, sources et vidéos, premier lancement et vitrine, page « Les bases » (rôles, notions partagées), étiquette solaire ou lunaire, illustrations des figures du lot.
- **Lot 2, apprendre et pratiquer à plusieurs (v0.2)** : lexique et quiz à répétition espacée, échauffement et préparation physique avec minuteur, journal, partenaires, Duo, jam (appariement, rotations), vidéos personnelles en ralenti et miroir, animation des transitions, figures personnelles, mises à jour sans perte de données, formes du corps, pages solaire et lunaire, massage et vol thérapeutique.
- **Lot 3, enseigner (v0.3)** : élèves, groupes, présences, évaluations, plans de cours et cycles, mode classe avec vue présentateur, fiches pédagogiques et documents imprimables.
- **Lot 4, bibliothèque complète (v1.0)** : toutes les familles saisies avec schémas, pictogrammes et illustrations, relecture.

## L’idée « Duo »

À un jam, la première minute se passe à se demander : « Tu sais faire l’Étoile ? En base ou en voltige ? » Avec Duo, deux téléphones comparent leurs progressions par QR code, sans serveur : figures prêtes tout de suite (l’un base, l’autre vole), figures à apprendre ensemble, enchaînement proposé à leur niveau commun. Aucune appli relevée ne croise deux progressions (spec 014).

## Logo

Choisi le 4 décembre 2026 parmi dix propositions (`docs/captures/logos-acro.png`) : n° 7, « Le mot » : « acro » en lettres géométriques, le o porté par le r. Source unique : `docs/logo/acro.svg`, à reprendre pour le favicon, les icônes installables et, à la publication, `perso/socle/icones/acro.svg`.

## Le prototype

La maquette `maquette/` (v0, HTML sans framework) a validé les parcours : 16 figures, fiche par rôle, atelier guidé par les transitions, tirage, lecteur à voix haute, progression. Elle sert de référence de comportement ; son code de schémas et de tirage sera porté en TypeScript.

## Questions de validation

1. **Specs** : les 30 specs et leur découpage en lots conviennent-ils ?
2. **Bibliothèque** : la bibliothèque proposée (inventaire complet) convient-elle ?
3. **Illustrations** : quel style de la planche `docs/captures/illustrations-styles.png` pour les fiches et les pages, et la méthode proposée (code pour les pictogrammes et schémas, IA locale guidée par la pose pour les illustrations) convient-elle ?
4. **Relecture** : qui relit les fiches (un enseignant de votre entourage, ou on reste sur des consignes prudentes marquées « à relire ») ?
5. **Espace enseignant** : verrouillage par code local et export chiffré, ça suffit pour les données d’élèves ?
