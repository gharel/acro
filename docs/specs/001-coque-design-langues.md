# 001 : coque, design system shadcn, langues et installation

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1.

## Pourquoi

Acro sert sur un tapis, téléphone posé au sol, comme sur l’ordinateur de qui prépare un cours. La coque doit rester la même partout, lisible de loin, utilisable d’une main et sans réseau.

## Ce que ça fait

- **Navigation** : sur téléphone, cinq onglets en bas : Bibliothèque, Pratiquer (enchaînements, lecteur, jam), Progrès (progression, journal), Apprendre (lexique, quiz, échauffement, sécurité), Enseigner (affiché seulement si le mode est activé, sinon « Plus »). Barre latérale shadcn (`Sidebar`) dès 900 px, repliable, avec les mêmes entrées et leurs sous-pages.
- **Barre du haut** : logo et nom, recherche globale (ouvre la palette de commandes, spec 004), bascule de langue FR/EN, bouton de thème à trois états, « Installer » quand c’est possible.
- **Palette de commandes** (`Cmd+K` / `Ctrl+K`, ou l’icône loupe) : aller à une figure, un écran, un enchaînement, un élève, lancer une action.
- **Design system** : shadcn/ui (ADR 0003), jetons du socle perso, Inter, marque framboise ; `Sonner` pour les confirmations avec « Annuler », `Drawer` sur téléphone et `Dialog` sur ordinateur pour les formulaires.
- **Langues** : français et anglais (ADR 0004), bascule immédiate sans rechargement, noms de figures toujours dans les deux langues.
- **Thème** : système, clair, sombre ; clé commune `skazy-outils:theme` ; `darkreader-lock`.
- **Installation et hors ligne** (ADR 0006) : bouton « Installer », bandeau « Nouvelle version prête » avec « Mettre à jour » (jamais pendant le lecteur ou le mode classe).
- **Accueil** : la dernière activité (reprendre l’enchaînement en cours, la séance du jour d’un cycle, le cours prévu), la figure du jour, les figures en cours, un lien « Avant de voler » pour qui débute.
- **Premier lancement** : trois questions facultatives (langue, je pratique / j’enseigne / les deux, mon niveau), modifiables ensuite dans Réglages.

## Ce que ça ne fait pas

Pas de compte, pas de publicité, pas de notification push, pas de son au démarrage.

## Données

Réglages dans IndexedDB (langue, ordre des noms, niveau, rôles préférés, mode enseignant, voix), thème dans `localStorage`.

## Vérification

Clair et sombre, FR et EN, à 320, 390, 820 et 1440 px : aucun débordement, aucun texte coupé. axe-core sans violation. Navigation entière au clavier, palette comprise. Installation vérifiée à la main dans Chrome, Edge et Safari iOS.
