# 041 : numéros des formes et des figures

Statut : **codée** le 13 décembre 2026, à la demande de l’utilisateur : « ajoute des numéros sur les formes et les figures pour faciliter l’identification ».

## Pourquoi

Pour relire les schémas et les illustrations, ou pour en parler en cours, un numéro court désigne une figure sans ambiguïté, quand les noms se ressemblent (Bird, Front Bird, Free Bird…) ou changent selon la langue.

## Ce qui est fait

- **Un numéro par forme et par figure**, rangé dans `docs/inventaire/bibliotheque.json` (champ `numero`) : les 12 formes du corps de 1 à 12, puis les 260 figures de 13 à 272, dans l’ordre du fichier.
- **Stable** : un numéro n’est jamais réutilisé ni renuméroté ; une nouvelle forme ou figure prend le plus grand numéro + 1. `scripts/donnees.mjs` refuse une forme ou une figure sans numéro, et un numéro en double.
- **Affiché** devant le nom sur les cartes (« n° 12 Chandelle ») et sous le titre de la fiche, en gris, chiffres alignés. Anglais : « No. 12 ».
- **Recherche** : taper un numéro seul (« 12 », « n° 12 », « no 12 », « #12 ») trouve la forme ou la figure qui le porte, et elle seule.
- **Planche de relecture** : schéma et illustration côte à côte, numéro et nom au-dessus, pour signaler en un mot celles à revoir.

## Tests

- `src/data/numeros.test.ts` : chaque forme et chaque figure a un numéro, sans doublon, les formes d’abord.
- `src/lib/texte.test.ts` : un numéro trouve sa figure et pas celle dont le numéro commence pareil (12 contre 120).
