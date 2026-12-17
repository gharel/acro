# Specs

Une fonctionnalité = une spec courte, validée avant les tests et le code. Nommer le fichier `NNN-nom.md` (001, 002…). Statut : brouillon, validée, codée.

## Index et lots

Les lots fixent l’ordre de développement. Chaque lot se termine par une version publiée et vérifiée.

### Lot 1 : socle, bibliothèque et pratique (v0.1)

| Spec | Sujet |
|---|---|
| [001](001-coque-design-langues.md) | Coque, design system shadcn, langues, installation |
| [002](002-donnees-confidentialite.md) | Données locales, sauvegarde, confidentialité |
| [003](003-bibliotheque.md) | Bibliothèque exhaustive : modèle et couverture (premières familles) |
| [004](004-recherche-filtres.md) | Recherche, filtres, palette de commandes |
| [005](005-fiche-figure.md) | Fiche d’une figure |
| [006](006-schemas-editeur.md) | Schémas (rendu, éditeur interne) |
| [007](007-transitions-machines.md) | Transitions, machines à laver, pops, carte des figures |
| [010](010-enchainements.md) | Enchaînements : atelier, tirage, partage |
| [011](011-lecteur-seance.md) | Lecteur de séance |
| [012](012-progression.md) | Progression par rôle, arbre de compétences |
| [016](016-securite-pratique.md) | Sécurité de la pratique |
| [021](021-qualite-publication.md) | Qualité, accessibilité, tests, publication |
| [022](022-pictogrammes.md) | Pictogrammes des figures : style, générateur, figures du lot 1 |
| [023](023-saisie-relecture.md) | Saisie et relecture de la bibliothèque, statuts, signalement |
| [024](024-sources-videos.md) | Sources, vidéos et crédits |
| [025](025-accueil-vitrine.md) | Premier lancement, vitrine et aide |
| [027](027-comprendre-acroyoga.md) | Les bases : rôles et notions partagées |
| [028](028-solaire-lunaire.md) | Acroyoga solaire et lunaire : étiquette et filtre |
| [030](030-illustrations.md) | Illustrations : chaîne de production, figures du lot 1 |

### Lot 2 : apprendre et pratiquer à plusieurs (v0.2)

| Spec | Sujet |
|---|---|
| [008](008-lexique-memorisation.md) | Lexique bilingue, quiz, répétition espacée |
| [009](009-echauffement-preparation.md) | Échauffement, préparation physique, minuteur |
| [013](013-journal.md) | Journal de pratique et statistiques |
| [014](014-partenaires-duo-jam.md) | Partenaires, Duo, jam |
| [015](015-medias-personnels.md) | Médias personnels |
| [006](006-schemas-editeur.md) | Animation des transitions, éditeur de figures personnelles |
| [024](024-sources-videos.md) | Contrôle hebdomadaire des liens |
| [026](026-mises-a-jour.md) | Mises à jour de l’appli et de la bibliothèque |
| [027](027-comprendre-acroyoga.md) | Les bases : formes du corps, exercices et quiz |
| [028](028-solaire-lunaire.md) | Pages solaire et lunaire, séances types |
| [029](029-massage.md) | Massage et vol thérapeutique |

### Lot 3 : enseigner (v0.3)

| Spec | Sujet |
|---|---|
| [017](017-espace-enseignant.md) | Espace enseignant : élèves, groupes, présences, évaluations |
| [018](018-plans-de-cours.md) | Plans de cours et cycles |
| [019](019-mode-classe.md) | Mode classe, vue présentateur, rotations |
| [020](020-fiches-imprimables.md) | Fiches pédagogiques et documents imprimables |

### Lot 4 : bibliothèque complète (v1.0)

Toutes les familles de `docs/BIBLIOTHEQUE.md` saisies avec leurs schémas, pictogrammes et illustrations (specs 022, 023 et 030), relecture par un enseignant, version 1.0.

### Lot 5 : prochaine étape (brouillons du 6 décembre 2026)

| Spec | Sujet |
|---|---|
| [031](031-revue-des-schemas.md) | Revue des schémas : 29 poses à refaire ou corriger, contrôle des contacts |
| [032](032-voix-naturelle.md) | Voix de lecture naturelle : choix de la voix, noms dans leur langue, voix enregistrées |
| [033](033-tenue-et-orientation-des-poses.md) | (codée) Tenue du corps et orientation des poses : voltige gainée ou cambrée, sens du corps, angles impossibles, figures sans schéma |
| [034](034-recherche-par-appuis-ecarter.md) | (codée) Recherche par appuis : montrer ou écarter, prises des Foot to Hand corrigées, contacts calculés |
| [035](035-retouche-des-schemas.md) | (codée) Retouche des schémas dans la fiche : pivot des membres, pieds et mains, tête, amplitudes, calques, export pour l’IA |
| [036](036-vues-et-equipements.md) | (codée) Vue du schéma (profil, face, dessus) et équipements dans l’éditeur |
| [037](037-corrections-de-contenu.md) | (codée) Corrections de contenu : 7 nouveaux schémas, prises remises dans le sens base → voltige, Star et Reverse Star distinctes, illustrations |
| [038](038-cheveux-et-camaieu.md) | (codée) Cheveux à l’opposé du nez et camaïeu (haut, bas, cheveux) sur les schémas et les références d’illustration |
| [039](039-equilibre-des-schemas.md) | (codée) Équilibre des schémas : centre de gravité, appuis au sol, formes de base reprises, 25 figures corrigées |
| [040](040-ecran-de-lancement.md) | (codée) Écran de lancement : icône, nom et barre d’avancement dès l’ouverture, comme Hometastic |
| [041](041-numeros-des-figures.md) | (codée) Numéros des formes et des figures : affichés, cherchables, stables |
| [042](042-recherche-de-mise-a-jour.md) | (codée) Rechercher une mise à jour |
| [043](043-tri-par-numero.md) | (codée) Tri par numéro dans la bibliothèque |

## Modèle

```markdown
# NNN : titre

Statut : brouillon | validée | codée. Date. Lot.

## Pourquoi
Le problème vu par la personne qui pratique ou qui enseigne, en deux ou trois phrases.

## Ce que ça fait
Le parcours, écran par écran. Ce qui est affiché, ce qu’on peut toucher.

## Ce que ça ne fait pas
Les limites voulues.

## Données
Ce qui est lu, ce qui est stocké (tables Dexie), le format.

## Sécurité de la pratique
Ce que l’écran dit ou rappelle (parade, prérequis, niveau), si la spec touche à la pratique.

## Vérification
Les tests ajoutés, les contrôles à la main.
```
