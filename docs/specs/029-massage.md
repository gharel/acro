# 029 : massage et vol thérapeutique

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 2.

## Pourquoi

Le massage, inspiré du massage thaï, fait partie de l’acroyoga lunaire. Il se donne au sol ou pendant un vol thérapeutique, comme dans la Feuille pliée où les mains de la base sont libres. Les techniques doivent être aussi bien décrites que les figures : position, rôles, pression, précautions.

## Ce que ça fait

- **Section Massage** dans la bibliothèque (type « massage »), sourcée.
- **Fiche d’une technique** :
  - noms anglais et français, position (au sol assis, sur le dos, sur le ventre, en vol) ;
  - rôles : la personne qui donne et celle qui reçoit, ou la base et la voltige en vol ;
  - description et consignes : pression, rythme, respiration ;
  - précautions et contre-indications relevées dans les sources ;
  - illustration, sources.
- **Massage en vol** : relié aux figures du vol thérapeutique (Feuille pliée, Baleine…), avec ce que chaque rôle peut faire pendant la figure.
- **Routines** prêtes et modifiables, jouées dans le lecteur (spec 011) avec les consignes à voix haute et un minuteur doux :
  - massage court au sol (10 min) ;
  - vol thérapeutique avec massage (15 min) ;
  - massage des pieds et des mains.
- **Consentement et retour** :
  - avant chaque routine, un rappel pour demander l’accord et les zones à éviter ;
  - pendant la routine, des repères pour demander si la pression convient (échelle « plus doux, bien, plus fort »).
- **Page sécurité du massage** : précautions générales et contre-indications citées par les sources, avec le renvoi vers un professionnel de santé en cas de doute.

## Ce que ça ne fait pas

- Pas de conseil médical, pas de soin, pas de promesse thérapeutique.
- Pas de technique sans source.
- Pas d’enregistrement des zones douloureuses d’une personne ailleurs que sur l’appareil (spec 002), et jamais dans un lien de partage.

## Données

Entrées de type `massage` dans `src/data/massage.ts` : `position`, `roles`, `precautions` (FR et EN), `figures` (vol thérapeutique associé), `sources`. Routines dans la table Dexie des séances.

## Sécurité de la pratique

Chaque fiche affiche ses précautions avant les consignes ; une routine ne démarre qu’après le rappel de consentement.

## Vérification

Tests :

- chaque technique a ses précautions FR et EN et une source ;
- routine jouée de bout en bout dans le lecteur ;
- aucun champ de douleur dans un lien de partage (test existant de la spec 014 étendu).
