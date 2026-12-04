# 028 : acroyoga solaire et acroyoga lunaire

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1 (étiquette et filtre), lot 2 (pages et séances types).

## Pourquoi

L’acroyoga réunit deux pratiques complémentaires :

- la pratique **solaire**, acrobatique, joueuse et dynamique ;
- la pratique **lunaire**, thérapeutique, lente et réceptive : vol thérapeutique et massage.

Une séance les mêle souvent. Les distinguer aide à choisir quoi pratiquer selon l’énergie du jour et à construire une séance équilibrée.

## Ce que ça fait

- **Deux pages** dans Apprendre :
  - une définition sourcée de chaque pratique, ses objectifs et ses éléments types ;
  - des figures d’exemple, des conseils pour une séance, une illustration d’ambiance.
- **Une étiquette sur chaque entrée** de la bibliothèque :
  - « solaire » : L-basing acrobatique, figures debout, pops, whips, washing machines ;
  - « lunaire » : vol thérapeutique, figures de détente, massage ;
  - les deux quand la source le dit.

  L’étiquette sert de filtre dans la recherche (spec 004).
- **Séances types** dans le lecteur (spec 011) :
  - solaire (échauffement, figures, washing machine, retour au calme) ;
  - lunaire (respiration, vol thérapeutique, massage, repos) ;
  - mixte (solaire puis lunaire).

  Toutes sont modifiables.
- **Ambiance du lecteur** :
  - en séance lunaire, rythme lent, consignes de respiration et minuteur doux, sans bip ;
  - en séance solaire, annonces courtes et minuteur d’effort.
- **Tirage d’enchaînements** (spec 010) : choix solaire, lunaire ou mixte.
- **Plans de cours** (spec 018) : le bilan d’un cours indique la part solaire et lunaire.

## Ce que ça ne fait pas

- Pas de dimension spirituelle ou ésotérique ajoutée aux sources.
- Pas de promesse de bienfait pour la santé.

## Données

`pratique` sur chaque entrée : `solaire`, `lunaire` ou `solaire+lunaire`, avec la source. Pages dans `src/data/notions.ts` (`solaire`, `lunaire`).

## Sécurité de la pratique

La page lunaire rappelle les précautions du massage et du vol thérapeutique (spec 029) ; la page solaire, la parade et l’échauffement.

## Vérification

Tests :

- chaque figure du vol thérapeutique porte l’étiquette lunaire ;
- le filtre renvoie les bonnes entrées ;
- les séances types se jouent dans le lecteur, en FR et en EN.
