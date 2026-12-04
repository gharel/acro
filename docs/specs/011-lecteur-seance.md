# 011 : lecteur de séance

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : boucle de tout l’enchaînement ajoutée ; boucle d’une seule étape et ralenti des animations à faire avec l’animation des schémas (spec 006). Lot 1.

## Pourquoi

Sur le tapis, personne n’a les mains libres. Le lecteur doit dire la figure suivante à voix haute, se lire à deux mètres et se commander sans toucher l’écran ou presque.

## Ce que ça fait

- **Plein écran** : schéma géant, nom dans les deux langues, étape en cours sur le total, temps restant en grand, aperçu de l’étape suivante.
- **Voix** : annonce de la figure (langue au choix, nom seul ou nom et consigne courte), décompte des trois dernières secondes, annonce de la suivante ; volume et voix réglables ; désactivable.
- **Modes** : minuté (chaque étape a sa durée) ou à la demande (on passe quand on est prêt) ; boucle d’une étape (machines à laver) ; boucle de tout l’enchaînement ; ralenti des animations de transition.
- **Commandes** : boutons de 64 px au moins (précédent, pause, suivant) ; tout l’écran sert de bouton pause ; clavier (espace, flèches) ; touches d’une télécommande Bluetooth ou d’un casque (Media Session) ; changement de rôle affiché (« Changez de rôle »).
- **Écran allumé** (Wake Lock), reprise après interruption, orientation paysage gérée.
- **Fin de séance** : récapitulatif, enregistrement dans le journal en un geste (spec 013) avec ressenti et partenaire.

## Ce que ça ne fait pas

Pas de musique intégrée (on garde la sienne), pas de commande vocale au lancement (piste à étudier : reconnaissance vocale du navigateur, inégale selon les appareils).

## Vérification

Tests : enchaînement d’essai lu de bout en bout avec horloge simulée ; pause et reprise ; touches média ; lisibilité à 320 px et en paysage ; contraste du minuteur au soleil (thème clair renforcé).
