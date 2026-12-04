# 008 : lexique bilingue et mémorisation

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : lexique de 33 termes avec recherche, thèmes, prononciation et sources ; quiz en six types de questions ; cartes à retourner (SM-2 simplifié) par lexique, favoris et niveau, avec statistiques. Le renvoi d’un terme mène à sa fiche quand elle existe, pas encore à toutes les figures qui l’emploient. Lot 2.

## Pourquoi

En stage ou en jam, les noms circulent en anglais, parfois en français, rarement les mêmes d’une école à l’autre. Connaître le vocabulaire, c’est comprendre la consigne du premier coup et pouvoir la donner.

## Ce que ça fait

- **Lexique** : termes de la pratique (rôles, prises, directions, parties du corps, verbes de transition, consignes de parade, mots du cours), en anglais et en français, avec définition courte, variantes, source du terme français, note d’usage (« plutôt dit au Québec », « anglicisme courant »).
- **Recherche et filtres** par thème ; renvoi vers les figures qui utilisent le terme.
- **Quiz** (shadcn `Card`, `RadioGroup`) : nom anglais vers nom français et l’inverse ; schéma vers nom ; nom vers schéma (quatre choix) ; « Qui touche quoi ? » ; vrai ou faux sur la sécurité. Séries de 10, réponse expliquée, sans chronomètre par défaut.
- **Cartes à retourner** avec répétition espacée (algorithme SM-2 simplifié) : la carte revient plus tôt si elle est ratée, plus tard si elle est sue ; paquets par famille, par niveau ou personnalisés.
- **Prononciation** : lecture du nom par la synthèse vocale du navigateur, dans la langue du nom.
- **Statistiques** : cartes sues, à revoir aujourd’hui, série de jours.

## Ce que ça ne fait pas

Pas de classement entre utilisateurs, pas de récompense payante.

## Données

Table `quiz` : par carte, facilité, intervalle, prochaine révision, historique court.

## Vérification

Tests : algorithme de répétition sur des cas connus ; aucune question sans bonne réponse ; quiz entièrement au clavier ; lecture vocale désactivable.
