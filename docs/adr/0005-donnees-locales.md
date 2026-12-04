# ADR 0005 : données de l’utilisateur dans le navigateur, partage sans serveur

Date : 4 décembre 2026. Statut : proposé.

## Contexte

Acro garde des données personnelles (progression, journal, partenaires, vidéos) et, en mode enseignant, des données d’élèves. Il n’y a pas de serveur et l’on n’en veut pas : pas de compte, pas de fuite possible, appli utilisable hors ligne.

## Décision

- **Stockage** : IndexedDB par Dexie (tables versionnées, migrations), y compris pour les médias (Blob). Les petits réglages vont aussi dans IndexedDB  seul le thème reste dans `localStorage` (règle commune aux outils).
- **Sauvegarde** : export d’un fichier `.acro.json` versionné (`format: 1`), avec ou sans médias (`.zip` avec médias)  import validé par schéma (Zod), refusé sans rien écraser s’il est invalide  fusion ou remplacement au choix.
- **Partage sans serveur** : un enchaînement, un plan de cours ou un carnet Duo est encodé dans l’adresse (fragment `#`, compressé, base64url) et affiché en QR code  rien n’est envoyé à un tiers. Les données d’élèves ne sont jamais incluses dans un lien.
- **Contenu de la bibliothèque** : versionné dans le dépôt (`src/contenu/`), typé, validé par les tests  jamais modifié par l’utilisateur (ses ajouts vont dans ses propres tables : figures perso, notes, médias).
- **Aucune télémétrie**, aucune requête réseau hors chargement de l’appli.

## Conséquences

- Changer de téléphone passe par l’export et l’import  l’appli le rappelle quand rien n’a été sauvegardé depuis 30 jours.
- `navigator.storage.persist()` est demandé pour éviter l’éviction des données par le navigateur.
- Le mode enseignant affiche les règles de confidentialité (données d’élèves locales, consentement, effacement).
