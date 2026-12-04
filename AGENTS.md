# AGENTS.md : Acro (acroyoga, pratique et enseignement)

Consignes pour les agents de code (Claude Code, Codex, Copilot…) et pour les humains qui travaillent sur ce dépôt. Le produit est décrit dans `docs/PLAN.md`, l’analyse des applis existantes dans `docs/BENCHMARK.md`, l’inventaire des figures dans `docs/BIBLIOTHEQUE.md`, les décisions dans `docs/adr/`, les fonctions dans `docs/specs/`.

Les demandes explicites de l’utilisateur priment sur ce document.

## État du projet

**Cadrage du 4 décembre 2026** : nom Acro, dépôt public `gharel/acro` (licence MIT), interface en français et en anglais (ADR 0004), shadcn/ui officiel sur React, Vite, TypeScript et Tailwind (ADR 0003), données locales (ADR 0005), appli installable (ADR 0006), couleur de marque **framboise** (teinte 340), logo « Le mot » (`docs/logo/acro.svg`, choisi le 4 décembre 2026). Les 30 specs sont **en brouillon, à valider** : aucun code de l’appli avant ce feu vert. La maquette `maquette/` (HTML sans framework) est la référence de comportement du prototype v0.

## Le produit

Une appli web installable, hors ligne et sans compte, pour pratiquer et enseigner l’acroyoga : bibliothèque exhaustive des figures documentées (noms anglais et français, consignes par rôle, parade, sources), transitions et machines à laver, enchaînements, lecteur de séance à voix haute, progression par rôle, lexique et quiz, échauffement, journal, Duo et jam, vidéos personnelles, espace enseignant (élèves, plans de cours, mode classe, fiches imprimables).

## Organisation (prévue)

```
src/
  components/ui/   Composants shadcn/ui (code du projet, ajusté aux règles ci-dessous)
  components/      Composants de l’appli (schéma, carte de figure, lecteur…)
  routes/          Un dossier par écran (bibliotheque, figure, enchainements, lecteur, progres, apprendre, enseigner, reglages)
  data/            Bibliothèque : figures, transitions, exercices, lexique (TypeScript typé, un fichier par famille)
  lib/             Logique sans interface : graphe, tirage, schémas (cinématique), répétition espacée, minuteur, partage
  db/              Dexie : tables, migrations, export et import (Zod)
  i18n/            fr.json, en.json, clés typées
maquette/          Prototype v0 en HTML (référence, ne plus le faire évoluer)
docs/              PLAN.md, BENCHMARK.md, BIBLIOTHEQUE.md, adr/, specs/, captures/
```

## Commandes (prévues)

| Commande | Rôle |
|---|---|
| `npm ci` | Installer |
| `npm run dev` | Serveur de développement Vite |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint, aucun avertissement accepté |
| `npm test` | Vitest (logique, données, composants) |
| `npm run test:e2e` | Playwright et axe-core (320, 390, 1440 px ; clair et sombre ; FR et EN) |
| `npm run build` | Construction pour GitHub Pages (`base: '/acro/'`) |

Maquette : `cd maquette && npm test` (tests node des données du prototype).

## Règles

### Contenu de la bibliothèque

- **Aucune figure inventée** : une figure n’entre que si une source publique la nomme ; l’adresse va dans `sources`.
- **Noms** : le nom le plus répandu pour chaque figure. Le français seulement s’il est très utilisé (au moins deux sources francophones, `fr` et `frSource`) ; sinon l’anglais, en français aussi, le nom français relevé en alias. Mots de la pratique (« washing machine », « pop », « whip ») en anglais. Les textes (descriptions, consignes) sont toujours dans les deux langues.
- **Consignes prudentes** tant qu’une fiche n’est pas relue (`relecture: "à relire"`) ; jamais de conseil médical.
- **Rôles sans genre** : base, voltige, parade (« à deux » pour les figures au sol).
- **Pictogrammes et schémas** (specs 022 et 006) : tracés par le code à partir de la pose de la figure. **Illustrations** (spec 030) : redessinées par une IA locale à partir de cette pose, vectorisées, relues une par une avant publication ; jamais d’IA dans l’appli ni de service en ligne. Une banque d’images sert de référence de style, jamais de source à décalquer.
- Chaque figure à inversion, pop ou whip affiche son avertissement ; chaque figure de niveau 3 ou plus a une consigne de parade (test automatique).

### Design

- Socle perso : jetons neutres oklch, Inter auto-hébergée, une seule teinte de marque (framboise : `oklch(0.5 0.139 340)`, sombre `oklch(0.8 0.139 340)`), icônes Lucide d’une seule couleur, aucun emoji.
- Pas de charte « gh. » dans l’appli.
- Rayons : 8 px contrôles, 14 px cartes, **12 px pastilles (jamais 999px)** ; contrôles de 36 px, 44 px au doigt.
- Onglets en bas sur téléphone, barre latérale dès 900 px.
- Thème commun `skazy-outils:theme` à trois états (système, clair, sombre), `<meta name="darkreader-lock">`.
- Typographie française : espaces insécables avant `: ; ! ?` et dans « », apostrophe typographique.
- Ne jamais citer le nom d’une appli prise comme modèle visuel, ni dans le code, ni dans les commits.

### Données et confidentialité

- Tout reste sur l’appareil (IndexedDB par Dexie) ; aucune télémétrie, aucun service externe.
- Un lien ou un QR de partage ne contient jamais de données d’élèves ni de douleurs (test automatique).

### Qualité

- WCAG 2.2 AA, axe-core sans violation, navigation au clavier complète, `prefers-reduced-motion` respecté.
- Tester à 320 px avec des données remplies.
- TypeScript strict, tests avant le code pour la logique (`lib/`, `db/`, `data/`).
- Une spec validée avant chaque fonction ; un ADR pour chaque choix structurant.

### Git

- Messages de commit en français, Conventional Commits (`feat:`, `fix:`, `docs:`…).
- Actions GitHub épinglées par SHA ; Pages publié par Actions depuis `main`.
