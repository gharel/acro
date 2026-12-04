# ADR 0004 : interface en français et en anglais, contenu bilingue

Date : 4 décembre 2026. Statut : accepté (choix de l’utilisateur le 4 décembre 2026).

## Contexte

L’acroyoga se pratique en anglais dans la plupart des jams et des stages, en français dans les cours francophones. L’utilisateur veut une bibliothèque avec les termes anglais et français, et une interface dans les deux langues.

## Décision

- **Interface** : catalogues `src/i18n/fr.json` et `src/i18n/en.json`, clés typées (une clé absente fait échouer la vérification TypeScript), pluriels par `Intl.PluralRules`, dates et nombres par `Intl`. Pas de bibliothèque d’internationalisation tant que ce mécanisme suffit. Langue initiale : celle du navigateur, puis le choix de l’utilisateur.
- **Contenu** : chaque texte de la bibliothèque est un objet `{ fr, en }`  les noms ont en plus `aliases` (variantes en usage, dans les deux langues). Un nom français n’est retenu que s’il est en usage dans une source francophone citée  sinon le nom anglais est gardé en français aussi, sans traduction (choix de l’utilisateur le 4 décembre 2026, comme le font les pratiquants francophones).
- **Affichage des noms** : la langue choisie d’abord, l’autre langue juste en dessous, partout (cartes, fiches, lecteur, documents imprimés). Un réglage permet d’inverser l’ordre.
- **Typographie** : règles françaises en français (espaces insécables, guillemets « »), règles anglaises en anglais.

## Conséquences

- Tout texte affiché passe par le catalogue ou par un champ `{ fr, en }`  un test vérifie qu’aucune figure n’a un champ manquant.
- La voix du lecteur parle la langue de l’interface  les noms de figures peuvent être annoncés dans les deux langues (réglage).
