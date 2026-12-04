# 012 : progression par rôle, arbre de compétences et jalons

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1.

## Pourquoi

On ne progresse pas de la même façon en base et en voltige. Savoir ce qu’on maîtrise, ce qui vient ensuite et ce qui manque pour une figure visée donne une direction aux séances.

## Ce que ça fait

- **Statut par figure et par rôle** : à découvrir, en cours, acquise (tenue stable), maîtrisée (entrée et sortie propres, avec plusieurs partenaires) ; date de chaque changement.
- **Arbre de compétences** : vue des prérequis (spec 003) sous forme d’arbre par famille ; une figure est « accessible » quand ses prérequis sont acquis ; la prochaine étape est mise en avant.
- **Objectif** : choisir une figure visée ; l’appli montre le chemin (prérequis manquants, exercices de préparation, transitions) et propose un enchaînement d’entraînement.
- **Jalons** sobres : première inversion, dix figures acquises, première machine à laver, cent séances… sans gamification envahissante, masquables.
- **Tableau de bord** : figures par statut et par rôle, par famille, par niveau ; progression dans le temps (graphique simple, accessible, avec tableau de données).
- **Auto-évaluation** guidée : pour une figure, quelques questions (« Tenue de 10 secondes ? », « Sortie contrôlée ? ») qui proposent un statut.

## Ce que ça ne fait pas

Pas de note globale, pas de comparaison avec d’autres pratiquants.

## Données

Table `progression` : figure, rôle, statut, historique.

## Vérification

Tests : accessibilité d’une figure selon les prérequis ; chemin vers un objectif ; statistiques justes sur un jeu de données d’essai ; graphique doublé d’un tableau.
