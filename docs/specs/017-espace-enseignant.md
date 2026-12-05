# 017 : espace enseignant (élèves, groupes, présences, évaluations)

Statut : validée le 5 décembre 2026, **codée** (v0.2.0, v0.5.0) : activation dans Réglages, groupes, élèves, appel, évaluations rapides et suivi dans le temps, vue d’un élève et bilan imprimable, import et export CSV (modèle fourni, sans la vigilance), verrouillage par code local, export chiffré (AES-GCM), effacement d’un élève en un geste, rappel sur le consentement dans l’aide. Couleur des groupes en v0.5.0 (six couleurs, pastille et nom écrit). Lot 3.

## Pourquoi

Qui enseigne gère aujourd’hui ses groupes dans un tableur, ses plans de cours dans un carnet et ses figures dans sa tête. L’espace enseignant réunit tout, sans serveur, et protège les données des élèves.

## Ce que ça fait

- **Activation** dans Réglages : ajoute l’onglet Enseigner, réversible.
- **Groupes** : nom, lieu, jour et heure, niveau visé, couleur ; liste des élèves ; prochains cours.
- **Élèves** : prénom ou surnom (le nom complet est facultatif), rôles pratiqués, niveau, groupe, notes de suivi, vigilance physique déclarée (texte libre, marqué sensible), contact facultatif.
- **Présences** : appel rapide au début du cours (une case par élève), historique, taux par élève et par groupe.
- **Évaluations** : grille par figure et par rôle (même échelle que la spec 012), saisie rapide en cours (liste du groupe et figure du jour), suivi dans le temps, figures travaillées et acquises par le groupe.
- **Vue d’un élève** : progression, présences, notes, prochaines figures conseillées ; impression d’un bilan (spec 020).
- **Import et export** des élèves en CSV (modèle fourni).
- **Confidentialité** : données d’élèves uniquement sur l’appareil, jamais dans un lien ni un QR code ; verrouillage facultatif de l’espace par code local ; export chiffré facultatif (mot de passe, AES-GCM par Web Crypto) ; effacement d’un élève et de toutes ses données en un geste ; rappel sur le consentement des élèves dans l’aide.

## Ce que ça ne fait pas

Pas de paiement, pas de réservation en ligne, pas d’espace élève connecté, pas de messagerie.

## Données

Tables `eleves`, `groupes`, `presences`, `evaluations`.

## Vérification

Tests : appel et taux de présence ; effacement d’un élève sans reste dans les autres tables ; export chiffré illisible sans le mot de passe et relu avec ; aucun champ d’élève dans un lien généré (test automatique sur tous les partages).
