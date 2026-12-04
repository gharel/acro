# 010 : enchaînements, atelier, tirage et partage

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : glisser-déposer (souris, doigt, clavier) et washing machines prêtes à jouer ajoutés. Lot 1.

## Pourquoi

Préparer un flow à deux ou un cours, c’est choisir des figures qui s’enchaînent vraiment, à un niveau donné. Le prototype l’a montré : c’est la fonction la plus demandée après la bibliothèque.

## Ce que ça fait

- **Atelier** : on part d’une figure ; l’appli propose seulement les figures atteignables par une transition connue (spec 007), avec leur niveau ; on ajoute, retire, réordonne (glisser-déposer et boutons pour le clavier) ; durée de tenue par étape ; notes par étape.
- **Contrôle** : un enchaînement est valide si chaque passage est une transition connue ; sinon l’étape fautive est signalée avec les transitions qui pourraient combler le trou (« chemin le plus court »).
- **Tirage au sort** : niveau maximum, longueur, familles permises, inversions ou non, figures acquises seulement ; « Encore » pour un autre tirage ; graine affichée pour retrouver un tirage.
- **Enchaînements prêts** : quelques flows sourcés par niveau (machines à laver comprises).
- **Mes enchaînements** : liste, recherche, étiquettes, duplication, statistiques (fois joués, dernière fois).
- **Partage** : lien (enchaînement compressé dans l’adresse) et QR code ; à l’ouverture, aperçu puis « Ajouter à mes enchaînements ». Export imprimable (spec 020).
- **Lancer** dans le lecteur (spec 011) ou en mode classe (spec 019).

## Données

Table `enchainements` : nom, étapes (figure ou transition, durée, note), étiquettes, dates.

## Vérification

Tests : validité sur cas connus ; tirage reproductible par sa graine et toujours valide ; aller-retour par lien identique ; glisser-déposer et clavier donnent le même ordre.
