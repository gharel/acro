# 003 : bibliothèque exhaustive, modèle et couverture

Statut : validée le 5 décembre 2026, **codée** (v0.1.0 ; figures personnelles en v0.3.0). Lot 1 (modèle et premières familles), puis complétée à chaque lot. Le schéma d’une figure personnelle se dessine dans l’éditeur de pose (spec 006, v0.5.0).

## Pourquoi

Les applis existantes s’arrêtent à quelques dizaines de figures, sans les transitions ni les deux langues. Acro vise la bibliothèque la plus complète possible des figures documentées, chacune sourcée, avec ses noms anglais et français.

## Ce que ça couvre

L’inventaire détaillé, famille par famille, est dans `docs/BIBLIOTHEQUE.md`. Familles :

1. **À deux au sol** : postures de partenaire et premiers appuis.
2. **Base allongée** (L-basing), par prise : pied-hanche, pied-épaule, main-épaule, main-main, pied-main, main-pied, prises mixtes ; versions libres (sans les mains), à une main, à une jambe.
3. **Vol thérapeutique** : figures de détente et d’étirement portées.
4. **Base assise ou à genoux**.
5. **Base debout** : sur les cuisses, sur les épaules, deux étages, main à main et pied à main debout.
6. **À trois et en groupe**.
7. **Transitions, machines à laver, pops et whips** (spec 007).
8. **Exercices solo et à deux** d’échauffement et de préparation (spec 009) : 254 relevés, par catégorie (poignets, épaules, gainage, chutes et sorties, parade, jeux de confiance…).

Chaque figure porte un pictogramme (spec 022) ; la saisie et la relecture suivent la spec 023.

## Modèle d’une figure

| Champ | Contenu |
|---|---|
| `id` | kebab-case anglais, stable (clé de stockage et d’adresse) |
| `noms` | `en`, `fr` seulement s’il est en usage (avec `frSource`), `aliases` (variantes dans les deux langues) |
| `famille`, `prise`, `orientation` | listes fermées (ci-dessus ; face à la base, dos, de côté, tête en bas) |
| `inversion`, `niveau` | oui ou non ; 1 Découverte, 2 Bases solides, 3 Intermédiaire, 4 Avancé, 5 Expert |
| `roles` | base, voltige, parade, deuxième base, deuxième voltige (à trois) |
| `resume`, `contacts`, `entree`, `sortie` | textes `{ fr, en }` |
| `consignes` | par rôle, `{ fr, en }` |
| `erreurs` | erreurs fréquentes et leur correction |
| `parade` | où se placer, quoi tenir, quand intervenir |
| `precautions`, `contreIndications` | prudence générale, sans conseil médical |
| `prerequis`, `variantes`, `progressions`, `regressions` | identifiants d’autres figures ou d’exercices |
| `etiquettes` | équilibre, force, souplesse, confiance, thérapeutique, solaire, lunaire… |
| `schema` | silhouettes (ADR 0002), ou absent (« schéma à venir ») |
| `enseignement` | points clés, démonstration, éducatifs (spec 020) |
| `sources` | au moins une adresse publique qui nomme la figure |
| `relecture` | « à relire », « relue » (par qui, quand) |

## Règles de contenu

- **Aucune invention** : une figure n’entre que si une source publique la nomme ; ses consignes restent prudentes tant qu’elle n’est pas relue.
- **Noms** : pour chaque figure, le nom le plus répandu (validé le 4 décembre 2026). Le français seulement s’il est très utilisé, c’est-à-dire employé comme nom courant par au moins deux sources francophones (aujourd’hui Oiseau, Trône, Feuille pliée, Baleine) ; sinon l’anglais, en français aussi, et le nom français relevé reste cherchable en alias. Même règle pour les mots de la pratique (« washing machine », « pop », « whip », « L-basing »). Les descriptions et consignes sont toujours dans les deux langues.
- **Niveaux** : indicatifs, il n’existe pas d’échelle officielle ; c’est dit dans l’appli.
- **Relecture** : chaque fiche affiche son état ; une page « Contribuer » explique comment proposer une correction (ticket GitHub prérempli).

## Figures personnelles

L’utilisateur peut créer ses propres figures (même modèle, schéma par l’éditeur, spec 006) et les relier au graphe. Elles restent dans ses données, sont exportables et partageables par lien.

## Vérification

Tests : identifiants uniques ; tous les champs `{ fr, en }` remplis ; prérequis et variantes connus et jamais d’un niveau plus haut ; au moins une source par figure ; schémas sans valeur invalide.
