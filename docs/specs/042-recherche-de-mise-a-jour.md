# 042 : rechercher une mise à jour

- Statut : codée le 16 décembre 2026, à la demande de l’utilisateur

## Contexte

Une nouvelle version n’était annoncée qu’une fois téléchargée, et l’appli ne la cherchait presque jamais tant qu’elle restait ouverte, surtout rouverte depuis l’arrière-plan sur iPhone.

## Critères d’acceptation

- [x] Bouton « Rechercher une mise à jour » (Réglages, en bas). Il dit où il en est : recherche, téléchargement, dernière version, pas de connexion, échec.
- [x] Quand la nouvelle version est prête, le même bouton devient « Mettre à jour » et recharge l’appli.
- [x] Recherche automatique au retour dans l’appli, une fois toutes les cinq minutes au plus.
- [x] Le bandeau « Une nouvelle version d’Acro est prête » reste, avec « Plus tard » et « Mettre à jour ». Textes en français et en anglais.
- [x] Ni les données ni les réglages ne sont touchés.

## Hors périmètre

Pourcentage de téléchargement, notification du système.

## Notes techniques

Code commun `maj.ts`, copie identique de `perso/socle/maj.ts` : le modifier là-bas, puis le recopier. Vérifié dans Chromium à 320 px avec une vraie nouvelle version du service worker ; à essayer sur iPhone.
