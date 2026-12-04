# 013 : journal de pratique et statistiques

Statut : validée le 5 décembre 2026, **codée** (v0.2.0) : séance complète (type, lieu, partenaires, rôle, figures, énergie, plaisir, correction), saisie rapide depuis l’accueil et le lecteur, calendrier du mois, série de semaines, statistiques, douleurs effaçables à part, export CSV et sauvegarde. La zone de douleur se choisit dans une liste plutôt que sur une silhouette, plus sûre au clavier et au lecteur d’écran. Lot 2.

## Pourquoi

Un carnet aide à voir le chemin parcouru, à se souvenir de la correction reçue en stage et à repérer ce qui fatigue ou fait mal avant que ça devienne une blessure.

## Ce que ça fait

- **Séance** : date, durée, lieu (texte libre), type (pratique libre, cours, jam, stage, préparation), partenaires, figures et enchaînements travaillés (avec rôle), ressenti (énergie, plaisir de 1 à 5), notes, correction retenue.
- **Saisie rapide** depuis le lecteur ou l’accueil : deux gestes pour une séance simple.
- **Douleurs et vigilance** : zone du corps (silhouette cliquable), intensité, note ; l’appli rappelle d’adapter la pratique et de consulter si besoin, sans diagnostic.
- **Calendrier** des séances (vue mois), série de semaines pratiquées.
- **Statistiques** : heures par mois, figures les plus travaillées, répartition des rôles, partenaires fréquents.
- **Export** CSV du journal et intégration dans la sauvegarde.

## Ce que ça ne fait pas

Pas de lien avec des applis de santé, pas de géolocalisation.

## Données

Table `seances` ; les douleurs sont des données sensibles, jamais dans un lien de partage, effaçables séparément.

## Vérification

Tests : saisie rapide, modification, suppression avec annulation ; statistiques justes ; export CSV conforme (séparateur, guillemets, UTF-8 avec BOM pour Excel).
