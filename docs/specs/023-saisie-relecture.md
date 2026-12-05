# 023 : saisie et relecture de la bibliothèque

Statut : validée le 5 décembre 2026, **codée** (v0.2.0, v0.5.0) : statuts affichés, entrées « nom seul » hors du tirage, mode contributeur (file, formulaire, export du fichier de modification), « Signaler une erreur » avec la version, tableau de couverture ; éditeur de pose et aperçu du pictogramme (v0.5.0) ; consignes par rôle, parade et erreurs fréquentes des figures posées (lot 4, `docs/inventaire/consignes.json`), statut « complète » ; une figure connue seulement par une vidéo est « nom seul ». La relecture par une personne qui enseigne reste à faire. Lot 1, lot 4 (bibliothèque complète relue).

## Pourquoi

La proposition rassemble plus de 2 000 entrées tirées de sources publiques, dont beaucoup ne sont qu’un nom et un lien. Avant d’être affichées comme consignes de pratique, elles doivent être complétées et relues, et chaque étape doit rester visible pour la personne qui lit.

## Ce que ça fait

- **Import** : `docs/inventaire/bibliotheque.json` (validé par l’utilisateur) devient `src/data/`, un fichier TypeScript par famille, vérifié par un schéma Zod à la construction. Les identifiants sont stables : une figure renommée ou fusionnée garde son ancien identifiant en alias.
- **Statut de chaque entrée**, affiché sur la carte et la fiche :
  - « nom seul » : la source ne donne qu’un titre ou une vidéo ;
  - « décrite » : description courte reprise des sources, en français et en anglais ;
  - « complète » : consignes par rôle, parade, erreurs fréquentes, pose du schéma et du pictogramme ;
  - « relue » : vérifiée par une personne qui enseigne, avec la date.
- **Ce qui s’affiche selon le statut** : une entrée qui n’est pas relue porte la mention « consignes à relire » ; une entrée « nom seul » n’entre ni dans le tirage d’enchaînements ni dans les plans de cours, sauf choix explicite.
- **Écran contributeur** (mode activé dans les réglages) : file des entrées à compléter par famille, formulaire de saisie (noms, alias, consignes par rôle, parade, prérequis, liens), éditeur de pose (spec 006), aperçu du pictogramme (spec 022), export d’un fichier de modification à joindre à une demande de fusion.
- **Signaler une erreur** depuis une fiche : ouvre un ticket GitHub prérempli (figure, version de la bibliothèque, champ concerné). Le formulaire n’envoie rien de lui-même et ne contient aucune donnée personnelle.
- **Tableau de couverture** (page « À propos de la bibliothèque ») : nombre d’entrées par famille et par statut, dernières entrées relues.

## Ce que ça ne fait pas

- Pas de modification en ligne partagée : les corrections passent par le dépôt et une relecture humaine.
- Pas de figure ajoutée sans source publique.
- Pas de traduction automatique publiée sans relecture.

## Données

Champs ajoutés aux entrées : `statut`, `relecture` (`{ par, date }`), `aliasIds`. Les fichiers de modification exportés suivent le même schéma Zod que `src/data/`.

## Sécurité de la pratique

Une figure de niveau 3 ou plus, à inversion, pop ou whip, ne passe pas « complète » sans consigne de parade et avertissement (test automatique).

## Vérification

Tests :

- import complet sans perte : même nombre d’entrées et mêmes identifiants qu’à la proposition validée ;
- schéma Zod sur chaque fichier de `src/data/` ;
- aucun identifiant en double, aucun alias qui pointe vers une entrée absente ;
- règle de parade ci-dessus ;
- ticket prérempli sans donnée personnelle.
