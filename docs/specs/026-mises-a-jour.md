# 026 : mises à jour de l’appli et de la bibliothèque

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : note « Quoi de neuf » sur l’accueil ajoutée. Lot 2.

## Pourquoi

La bibliothèque grandit à chaque version : des fiches sont complétées, renommées, fusionnées. Les favoris, enchaînements, progrès et plans de cours d’une personne ne doivent jamais casser pour autant, même hors ligne pendant des semaines.

## Ce que ça fait

- **Version de la bibliothèque** distincte de la version de l’appli, affichée dans « À propos ».
- **Mise à jour de l’appli** :
  - le service worker télécharge la nouvelle version en arrière-plan ;
  - un bandeau propose « Mettre à jour » ;
  - jamais de rechargement pendant une séance, un minuteur ou le mode classe.
- **Continuité des données** :
  - une figure renommée garde son ancien identifiant en alias (spec 023) ;
  - une figure fusionnée redirige vers la figure gardée ;
  - favoris, enchaînements, progression, journal et plans de cours suivent sans action.
- **Entrée retirée** (source introuvable, doublon) : elle reste lisible dans les données de la personne, avec la mention « retirée de la bibliothèque » et la raison.
- **Quoi de neuf** (spec 025) : nombre d’entrées ajoutées, complétées et relues, avec la liste des figures concernées.
- **Migrations Dexie** numérotées et testées, export automatique proposé avant une migration.

## Ce que ça ne fait pas

- Pas de mise à jour silencieuse qui change une consigne de sécurité sans la signaler.
- Pas de téléchargement en données mobiles si le réglage « Wi-Fi seulement » est actif (quand le navigateur le permet).

## Données

`versionBibliotheque`, `aliasIds`, `retirees` (identifiant, raison, version) dans `src/data/` ; numéro de schéma Dexie et journal des migrations dans `reglages`.

## Vérification

Tests :

- migration de chaque version précédente avec un jeu de données rempli (favoris, enchaînements, plans de cours), aucune perte ;
- alias et fusions résolus ;
- bandeau de mise à jour absent pendant le lecteur et le mode classe ;
- export proposé avant migration.
