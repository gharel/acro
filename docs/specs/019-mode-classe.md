# 019 : mode classe (projection, vue présentateur, rotations)

Statut : validée le 5 décembre 2026, à coder. Lot 3.

## Pourquoi

Dans une salle, l’enseignant montre la figure à tout le groupe et circule pour parer. L’écran projeté doit montrer la figure en grand pendant que le téléphone de l’enseignant pilote et affiche les notes.

## Ce que ça fait

- **Vue projetée** (seconde fenêtre ou écran externe) : schéma géant et animation de transition, noms FR et EN, minuteur, consigne courte, rôles du tour ; contraste renforcé, lisible à 10 m.
- **Vue présentateur** (même appareil, autre fenêtre) : bloc en cours, suivant, notes privées, points de parade, minuteur, boutons ; synchronisée avec la vue projetée par `BroadcastChannel`. Sur un seul écran : vue projetée avec commandes discrètes.
- **Dérouler un plan de cours** (spec 018) bloc par bloc, ou une séance improvisée (choisir une figure, la projeter).
- **Rotations de groupe** : groupes de trois, changement de rôle minuté, changement de groupe ; annonce vocale ; appariement depuis la liste des présents (spec 014).
- **Mode jam** : défi du tour, rotations, figure tirée au niveau du groupe.
- **Rappel sécurité** affichable à tout moment (mots convenus, parade).

## Ce que ça ne fait pas

Pas de projection vers les téléphones des élèves (pas de serveur) ; pas de diffusion vidéo.

## Vérification

Tests : synchronisation des deux fenêtres (Playwright, deux pages) ; reprise si la vue projetée est fermée puis rouverte ; lisibilité à 1920×1080 et 1280×720 ; commandes au clavier et à la télécommande.
