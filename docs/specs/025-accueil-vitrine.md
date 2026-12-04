# 025 : premier lancement, vitrine et aide

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : vitrine (`#/decouvrir`) montrée au premier passage et depuis « À propos », note « Quoi de neuf » ajoutée. Lot 1.

## Pourquoi

Une personne qui découvre Acro doit comprendre en une minute ce que fait l’appli, l’installer et trouver une figure de son niveau. Une personne qui enseigne doit voir tout de suite que l’appli sert aussi au cours.

## Ce que ça fait

- **Vitrine** (`https://gharel.github.io/acro/`, avant l’entrée dans l’appli ou depuis « À propos ») :
  - une phrase qui dit ce que fait Acro ;
  - trois captures (bibliothèque, lecteur, mode classe) ;
  - le bouton « Ouvrir Acro » et la marche à suivre pour l’installer sur téléphone et ordinateur ;
  - les principes : hors ligne, sans compte, gratuit, sources citées ;
  - le lien vers le dépôt.
- **Premier lancement**, trois questions qu’on peut passer :
  1. la langue ;
  2. le rôle pratiqué (base, voltige, parade, plusieurs) ;
  3. le niveau (je découvre, je pratique, j’enseigne).

  Les réponses règlent les filtres par défaut et l’écran d’accueil. Elles restent sur l’appareil et se changent dans les réglages.
- **Écran d’accueil** :
  - reprendre la dernière séance ;
  - figure du jour à son niveau ;
  - échauffement court ;
  - raccourcis vers la bibliothèque et les enchaînements ;
  - en mode enseignant : le prochain cours.
- **Rappel de sécurité** au premier lancement : mots convenus, parade, échauffement ; relisible à tout moment (spec 016).
- **Aide intégrée** :
  - une page par grand écran ;
  - le lexique des termes (base, voltige, L-basing, washing machine…), relié à la spec 008 ;
  - les questions fréquentes : installation, sauvegarde, partage.
- **Quoi de neuf** après une mise à jour : nouvelles fonctions et entrées ajoutées à la bibliothèque (spec 026).

## Ce que ça ne fait pas

- Pas de compte ni de lettre d’information.
- Pas de mesure d’audience.
- Pas de visite guidée qui bloque l’écran.

## Données

Réponses du premier lancement et date de la dernière note « Quoi de neuf » vue, dans Dexie (`reglages`).

## Vérification

Tests :

- premier lancement passé ou rempli, puis rechargé : les choix sont gardés ;
- vitrine lisible à 320 px, en FR et en EN, en clair et en sombre ;
- axe-core sans violation ;
- installation vérifiée à la main sur Android (Chrome, Brave) et iOS (Safari).
