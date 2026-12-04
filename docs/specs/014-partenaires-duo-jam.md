# 014 : partenaires, Duo et jam

Statut : validée le 5 décembre 2026, à coder. Lot 2.

## Pourquoi

L’acroyoga se pratique à deux ou plus. L’idée « Duo » du plan : ce qui est acquis l’est avec quelqu’un. En jam, il faut aussi organiser les rotations sans papier.

## Ce que ça fait

- **Partenaires** : surnom (pas de nom complet exigé), rôles habituels, figures acquises ensemble, dernières séances ensemble, notes.
- **Duo** : deux téléphones comparent leurs progressions par QR code (aucun serveur) : figures acquises par l’un en base et l’autre en voltige, prochaines figures accessibles à deux, enchaînement proposé à leur niveau commun. Chacun choisit ce qu’il partage.
- **Carnet de duo** : historique commun, figures en cours à deux, objectif commun ; exportable vers l’autre par QR ou lien.
- **Jam** :
  - liste des présents (surnoms) et de leurs rôles possibles ;
  - **appariement** : groupes de deux ou trois (base, voltige, parade) en équilibrant les rôles et en évitant de répéter les mêmes duos ;
  - **rotations** minutées avec annonce vocale (« Changez de partenaire ») ;
  - **défi du tour** : une figure ou un enchaînement tiré au niveau du groupe ;
  - affichage grand écran possible (spec 019).

## Ce que ça ne fait pas

Pas de recherche de partenaires près de chez soi, pas de messagerie, pas de profil public.

## Données

Table `partenaires` ; un échange Duo ne contient que les identifiants de figures et statuts choisis.

## Vérification

Tests : appariement équilibré sur des effectifs pairs et impairs ; pas de duo répété avant épuisement ; échange Duo par lien d’essai ; rotations avec horloge simulée.
