# 002 : données locales, sauvegarde et confidentialité

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1.

## Pourquoi

Progression, journal, vidéos et listes d’élèves sont des données personnelles. Elles doivent rester sur l’appareil, se sauvegarder simplement et s’effacer pour de bon.

## Ce que ça fait

- **Réglages, Données** : place occupée (figures, journal, médias), date de la dernière sauvegarde, boutons Exporter, Importer, Effacer.
- **Exporter** : tout, ou par partie (pratique, enseignement, médias) ; fichier `.acro.json`, ou `.zip` s’il contient des médias.
- **Importer** : aperçu avant import (ce qui sera ajouté, remplacé, ignoré), choix fusion ou remplacement, refus clair d’un fichier invalide sans rien modifier.
- **Rappel de sauvegarde** : bandeau discret après 30 jours sans export, fermable, réglable.
- **Effacer** : par partie ou tout, avec confirmation en tapant le mot « effacer » (ou « delete »).
- **Stockage persistant** demandé au navigateur ; si refusé, l’appli l’explique et conseille l’export.
- **Page Confidentialité** : ce qui est stocké, où, ce qui part dans un lien de partage (jamais de données d’élèves), aucune télémétrie.

## Ce que ça ne fait pas

Pas de synchronisation entre appareils par serveur. Le transfert passe par fichier ou, pour un enchaînement ou un carnet Duo, par lien et QR code.

## Données

Tables Dexie : `reglages`, `progression`, `notes`, `favoris`, `enchainements`, `seances`, `partenaires`, `medias`, `figuresPerso`, `quiz`, `eleves`, `groupes`, `presences`, `evaluations`, `cours`, `cycles`. Chaque table a une version de schéma et une migration testée.

## Vérification

Tests : aller-retour export puis import identique ; import invalide refusé sans écriture ; migration d’une base de version précédente ; effacement complet (IndexedDB vide).
