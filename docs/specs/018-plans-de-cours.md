# 018 : plans de cours et cycles

Statut : validée le 5 décembre 2026, **codée en partie** (v0.2.0) : plan de cours par blocs (figures, mouvements, exercices, consignes, matériel), modèles fournis et personnels, contrôles (durée, niveau du groupe, prérequis non vus dans le cycle, rappel de sécurité), cycles et duplication avec décalage de dates, après le cours et report des blocs non faits, export Markdown et `.ics`. Reste : vue calendrier des cycles, enchaînements enregistrés dans un bloc. Lot 3.

## Pourquoi

Un bon cours a une structure : accueil, échauffement, éducatifs, figure du jour, flow, retour au calme. Un trimestre a une progression. Le plan doit se préparer vite et se dérouler sans papier.

## Ce que ça fait

- **Plan de cours** : titre, groupe, date, durée totale, objectif ; blocs ordonnés (accueil, échauffement, éducatifs, figure ou thème, transitions, flow, jeu, thérapeutique, retour au calme, bilan) ; chaque bloc : durée, contenu (figures, exercices, enchaînements, texte), consignes, matériel.
- **Modèles** de cours (découverte, thème inversion, thérapeutique, jam guidée) et modèles personnels.
- **Contrôles** : somme des durées contre durée prévue ; figures au-dessus du niveau du groupe signalées ; prérequis non vus dans le cycle signalés ; rappel de sécurité si une inversion ou un pop est au programme.
- **Cycles** : suite de cours sur des semaines (par exemple « Trimestre d’automne, débutants ») avec progression des figures ; vue calendrier ; duplication d’un cycle d’une année sur l’autre.
- **Après le cours** : ce qui a été fait réellement, présences (spec 017), notes pour la prochaine fois ; report des blocs non faits.
- **Dérouler** le plan en mode classe (spec 019) ; **imprimer** une fiche de cours (spec 020) ; exporter les dates en `.ics`.

## Ce que ça ne fait pas

Pas de génération automatique de cours par IA ; pas de publication du planning en ligne.

## Données

Tables `cours`, `cycles`.

## Vérification

Tests : somme des durées ; signalement de niveau et de prérequis ; duplication d’un cycle avec dates décalées ; `.ics` valide (lu par un calendrier).
