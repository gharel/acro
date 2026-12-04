# 004 : recherche, filtres et palette de commandes

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : recherche par appuis, filtre par statut personnel et filtres enregistrés ajoutés. Lot 1.

## Pourquoi

Avec plusieurs centaines de figures, il faut retrouver « ce truc où elle tient mes chevilles, tête en bas » en trois secondes, qu’on connaisse le nom anglais, le nom français ou aucun des deux.

## Ce que ça fait

- **Recherche plein texte** dans les noms FR, EN et alias, tolérante aux accents, à la casse et aux fautes de frappe (distance d’édition), résultats classés (nom exact, début de nom, alias, description).
- **Filtres combinables** (puces shadcn `Toggle Group` et `Popover`) : famille, prise, niveau, inversion, orientation, rôles, étiquettes, statut personnel (à découvrir, en cours, acquise), favoris, avec schéma seulement, relue seulement.
- **Recherche par appuis** : « Qui touche quoi ? » : on choisit la partie du corps de la base (pieds, mains) et celle de la voltige (hanches, épaules, mains, pieds, dos) sur une silhouette cliquable ; la liste se filtre.
- **Tri** : par nom, niveau, famille, récemment vues, progression.
- **Vues** : grille de cartes (schéma, deux noms, niveau, statut) ou liste dense ; le choix est retenu.
- **Filtres enregistrés** : « Mes inversions en cours », « Thérapeutique niveau 1 »…
- **Palette de commandes** (`Command` de shadcn) : figures, transitions, exercices, enchaînements, écrans, élèves, actions (« Nouveau cours », « Lancer un jam »), avec raccourcis clavier.
- L’adresse reflète la recherche et les filtres (partageable, retour arrière conservé).

## Ce que ça ne fait pas

Pas de recherche par photo ni par reconnaissance de posture.

## Vérification

Tests : « etoile », « Star », « star », « étoille » trouvent l’Étoile ; filtres combinés ; filtres et recherche restitués depuis l’adresse ; palette au clavier seule.
