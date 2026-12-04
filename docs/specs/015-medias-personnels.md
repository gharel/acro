# 015 : médias personnels (vidéo, ralenti, miroir, boucle)

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : vidéos et photos rattachées à une figure, un enchaînement ou une séance (galerie ou caméra), lecteur d’analyse (ralenti, image par image, miroir, boucle A-B à l’image près, zoom, plein écran), marqueurs commentés, référence, comparaison côte à côte avec repères, place par fichier et totale, suppression groupée, alerte de stockage. Les médias restent hors du fichier de sauvegarde : l’export en .zip est à faire. Lot 2.

## Pourquoi

Se filmer est la meilleure façon de voir un bassin qui décroche ou une jambe pliée. Les vidéos doivent rester sur le téléphone et se relire finement.

## Ce que ça fait

- **Ajouter** une vidéo ou une photo à une figure, un enchaînement ou une séance du journal : depuis la galerie ou en filmant (`<input capture>`).
- **Lecteur d’analyse** : ralenti (0,25×, 0,5×, 1×), image par image, miroir, boucle A-B, zoom, plein écran ; comparaison côte à côte de deux vidéos (avant, après) synchronisées par un repère commun.
- **Annotations** : marqueur de temps avec note (« bassin trop bas ici »).
- **Modèle** : une vidéo peut être marquée « référence » pour la figure (la sienne ou celle d’un cours suivi), affichée en premier.
- **Place** : taille par média, total, suppression groupée ; avertissement si le stockage approche de la limite du navigateur.
- **Export** : inclus dans le `.zip` de sauvegarde si demandé.

## Ce que ça ne fait pas

Pas de montage, pas d’envoi en ligne, pas de lien de partage pour une vidéo (trop lourde et personnelle), pas d’analyse automatique de posture.

## Données

Table `medias` : fichier (Blob), type, durée, rattachement, marqueurs, date. Les vidéos d’élèves ne sont pas gérées (hors périmètre, confidentialité).

## Vérification

Tests : ajout, lecture, suppression ; boucle A-B précise à l’image près sur une vidéo d’essai ; export puis import du `.zip` identique.
