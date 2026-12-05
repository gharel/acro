# 024 : sources, vidéos et crédits

Statut : validée le 5 décembre 2026, **codée** (v0.2.0, v0.5.0) : sources et vidéos sur chaque fiche ; contrôle hebdomadaire des liens par la CI, avec rapport et ticket des liens morts. Les liens morts sont écrits dans `docs/inventaire/liens-morts.json` par la CI, qui republie l’appli ; la fiche les marque « source à remplacer » (v0.5.0). Lot 1 (liens et crédits), lot 2 (contrôle des liens).

## Pourquoi

Une bibliothèque sans images se lit mieux avec une démonstration filmée, et une consigne de pratique doit dire d’où elle vient. Les sources sont le gage de sérieux d’Acro ; elles doivent rester accessibles sans faire sortir les données de l’appareil.

## Ce que ça fait

- **Sources sur chaque fiche** : nom du site ou du manuel, lien, date de relevé ; la source principale en premier.
- **Vidéos de démonstration** : lien vers la vidéo publique citée par la source (Acropedia, chaînes d’écoles), ouvert dans le navigateur. Avant d’ouvrir, l’appli dit qu’on quitte Acro pour un site tiers.
- **Pas de lecteur intégré par défaut** : aucune vidéo tierce n’est chargée dans l’appli, pour ne contacter aucun service sans action de la personne (ADR 0005). Un réglage « Afficher les vidéos dans la fiche » peut l’activer, avec la mention du service contacté.
- **Médias personnels** : ses propres vidéos restent sur l’appareil (spec 015).
- **Page « Sources et crédits »** : toutes les sources par nombre d’entrées, leur licence quand elle est connue, remerciements aux écoles et aux auteurs des inventaires publics.
- **Contrôle des liens** : une tâche de CI hebdomadaire vérifie les liens des sources et des vidéos et ouvre un ticket pour les liens morts. La fiche signale « source à remplacer » plutôt que de masquer l’entrée.

## Ce que ça ne fait pas

- Pas de copie de texte, d’image ou de vidéo d’une source : des descriptions courtes reformulées, et un lien.
- Pas de nom d’une appli prise comme modèle visuel, nulle part.

## Données

`sources` (adresses, avec `principale`), `video` (adresse), `releve` (date). Le réglage d’intégration des vidéos est stocké dans Dexie.

## Vérification

Tests :

- chaque entrée a au moins une source ;
- aucun lien sans `https` ;
- aucune requête réseau vers un tiers à l’ouverture d’une fiche, réglage désactivé (Playwright, réseau observé) ;
- la tâche de contrôle des liens produit un rapport lisible.
