# 034 : recherche par appuis, montrer ou écarter

Statut : **codée** le 6 décembre 2026, publiée en v0.7.0. Lot 5. Complète la spec 004 (bibliothèque).

Ce qui est fait : choix `Montrer` / `Écarter`, puces multiples en mode `Écarter`, pastille « Sans : … », note des figures gardées faute de contacts connus, adresse `ax=1` (`src/lib/appuis.ts`, testé). La base peut aussi porter avec les tibias, les genoux, les cuisses, les épaules, le dos, les bras, les coudes ou les chevilles. **34 prises corrigées** : les 9 *Foot to Hand*, et 25 figures notées dans le sens voltige → base (*Handstand on Knees*, *Thigh Stand*, *Two High*, *Shoulder Sit*…). Contacts calculés pour chaque figure posée (`contacts()` dans `src/lib/pose.ts`, champ `contacts` des données) ; un test vérifie que chaque prise fait partie des contacts de son schéma.

## Pourquoi

« La base porte avec ses… / … sur la voltige, au niveau de… » marche bien pour **trouver** des figures. Il manque l’inverse : **écarter** ce qu’on ne veut pas faire. Exemple : en tant que base, ne pas avoir les pieds de la voltige dans les mains (poignets fragiles), ou en tant que voltige, ne rien porter sur la nuque.

## Ce qu’on a trouvé en préparant la spec

Les neuf figures *Foot to Hand* (*Foot to Hand*, *Extended*, *Reverse*, *Mono*, les quatre *Standing* et le trio) sont enregistrées en `pieds-mains` (pieds de la base, mains de la voltige) alors que c’est l’inverse : les **mains de la base** tiennent les **pieds de la voltige** (`mains-pieds`). Aujourd’hui, chercher « mains de la base → pieds de la voltige » ne les trouve pas. Correction des données d’abord, puis une vérification : la prise d’une figure posée doit correspondre aux contacts de son schéma.

## Ce que ça fait

1. **Un choix au-dessus de « Qui touche quoi ? »** : `Montrer` (comportement actuel) ou `Écarter`, en contrôle segmenté de deux boutons.
2. En mode `Écarter`, les puces deviennent **à choix multiples** : on peut écarter « mains » côté base et « pieds » côté voltige, ou plusieurs parties. Une figure est écartée si sa prise **contient** la combinaison choisie (base seule, voltige seule, ou les deux).
3. Les puces écartées sont barrées d’un trait, avec une icône `Ban` (Lucide) ; la pastille de filtre actif dit « Sans : mains de la base → pieds de la voltige ».
4. Les figures de prise **mixte** (54) ne sont pas écartées tant que leurs contacts ne sont pas connus ; une note sous les résultats le dit (« 54 figures à prises multiples restent affichées »).
5. Adresse partageable : `ab` et `av` gardent leur sens ; `ax=1` passe en mode `Écarter`, les valeurs multiples sont séparées par des virgules. Les filtres enregistrés suivent.

## Contacts calculés depuis les poses

Pour les 125 figures posées, les contacts réels (quelle partie de la base touche quelle partie de la voltige) se déduisent du schéma, avec le même calcul que le test de contact de la spec 031. Usage :

- **contrôle** : la prise déclarée doit figurer parmi les contacts calculés (test automatique ; il aurait repéré l’erreur des *Foot to Hand*) ;
- **prises mixtes** : une figure mixte posée reçoit sa liste de contacts, et le mode `Écarter` peut alors la traiter.

## Ce que ça ne fait pas

Pas de recherche par partie du corps de la parade. Pas de silhouette cliquable (puces seulement, comme aujourd’hui).

## Données

`docs/inventaire/bibliotheque.json` : prise des neuf *Foot to Hand* corrigée, champ facultatif `contacts` (liste de paires base, voltige) écrit par `scripts/donnees.mjs` pour les figures posées. Filtres enregistrés : format inchangé (paramètres d’adresse). Aucune nouvelle table Dexie.

## Vérification

- Tests de `filtrer()` : mode `Écarter` sur la base seule, la voltige seule, les deux, valeurs multiples, figures mixtes conservées.
- Test des données : la prise de chaque figure posée figure dans ses contacts calculés.
- Parcours Playwright et axe-core à 320 px : passage en `Écarter`, pastille « Sans : … », retrait.
