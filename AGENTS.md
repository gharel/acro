# AGENTS.md : Acro (acroyoga, pratique et enseignement)

Consignes pour les agents de code (Claude Code, Codex, Copilot…) et pour les humains qui travaillent sur ce dépôt. Le produit est décrit dans `docs/PLAN.md`, l’analyse des applis existantes dans `docs/BENCHMARK.md`, l’inventaire des figures dans `docs/BIBLIOTHEQUE.md`, les décisions dans `docs/adr/`, les fonctions dans `docs/specs/`.

Les demandes explicites de l’utilisateur priment sur ce document.

## État du projet

**Cadrage du 4 décembre 2026** : nom Acro, dépôt public `gharel/acro` (licence MIT), interface en français et en anglais (ADR 0004), shadcn/ui officiel sur React, Vite, TypeScript et Tailwind (ADR 0003), données locales (ADR 0005), appli installable (ADR 0006), couleur de marque **framboise** (teinte 340), logo « Le mot » (`docs/logo/acro.svg`, choisi le 4 décembre 2026). Les 30 specs sont **validées** (5 décembre 2026) ; le statut de chacune (codée, codée en partie, à coder) est en tête de son fichier. **v0.1.0 publiée le 5 décembre 2026**, **v0.2.0 le même jour** (lots 1 à 3 : carte, lexique et quiz, journal, Duo et jam, médias, espace enseignant, mode classe, documents imprimables), **v0.3.0** ensuite (figures personnelles, spec 003), **v0.4.0** (revue de l’interface à 320 px), **v0.5.0** (spec 006 : éditeur de pose, animation des transitions, planche des pictogrammes ; lot 4 : poses, consignes par rôle et illustrations de toutes les familles, à relire) puis **v0.5.1**, **v0.5.2** (93 illustrations relues) et **v0.6.0** (6 décembre 2026 : accueil, filtres de la bibliothèque, familles dans la fiche, mode classe fiabilisé, page Cours réorganisable, quatre modèles de cours remplis), **v0.6.1** et **v0.6.2** (recherche en français et en anglais partout, déroulé du mode classe modifiable et fin de séance, modèles de cours réécrits) et **v0.6.3** (29 schémas corrigés et 28 illustrations régénérées, spec 031) puis **v0.6.4** (contrôles des contacts et des doublons, sens du corps) et **v0.7.0** (specs 033 à 035 : dos courbé, « Écarter », retouche des schémas) puis **v0.8.0** (spec 036 : vue du schéma, équipements) et **v0.8.1** (39 illustrations régénérées, Whale refaite) sur https://gharel.github.io/acro/ (voir `CHANGELOG.md`). Base Dexie en version 5 (v4 : figures personnelles ; v5 : schémas retouchés, spec 035) : toute nouvelle table passe par une nouvelle version. **Spec 035** (6 décembre 2026, v0.7.0) : retouche des schémas dans la fiche (pivot des membres, rotation des personnes, calques par partie), export dans les Réglages, `scripts/appliquer-schemas.mjs` pour reporter les poses puis refaire les illustrations. Illustrations : code (pictogrammes, schémas) et IA locale au style éditorial, en WebP, relues une à une (spec 030). La maquette `maquette/` (HTML sans framework) n’évolue plus.

## Le produit

Une appli web installable, hors ligne et sans compte, pour pratiquer et enseigner l’acroyoga : bibliothèque exhaustive des figures documentées (noms anglais et français, consignes par rôle, parade, sources), transitions et machines à laver, enchaînements, lecteur de séance à voix haute, progression par rôle, lexique et quiz, échauffement, journal, Duo et jam, vidéos personnelles, espace enseignant (élèves, plans de cours, mode classe, fiches imprimables).

## Organisation

```
src/
  components/ui/   Composants shadcn/ui (code du projet, ajusté aux règles ci-dessous)
  components/      Composants de l’appli (schéma, carte de figure, lecteur…)
  routes/          Un fichier par écran (Bibliotheque, Fiche, Atelier, Tirage, Lecteur, Progres, Apprendre, PageBases…)
  data/            Types et chargement par groupe ; gen/ écrit par scripts/donnees.mjs (figures, mouvements, exercices, bases, graphe, pictos, illustrations)
  lib/             Logique sans interface : graphe, tirage, pose.ts (modèle, cinématique, dos courbé, contacts), corps.ts (rendu SVG), appuis.ts (recherche par appuis), animation.ts, répétition espacée, minuteur, partage
  lib/editeur-schema.ts  Code commun des éditeurs de schémas (historique, toucher, glisser, butées) : copie identique de perso/socle/editeur-schema.ts, ne pas la modifier ici (vérifier avec cmp)
  lib/fiches.ts  Aides des fiches (allerEnHaut à l’ouverture, suivreBalayage : balayage et flèches d’une fiche à l’autre) : copie identique de perso/socle/fiches.ts, ne pas la modifier ici (vérifier avec cmp)
  db/              Dexie : tables, migrations, export et import (Zod)
  i18n/            fr.ts, en.ts, clés typées
e2e/               Parcours Playwright et axe-core
public/illustrations/  Illustrations relues (WebP) et relues.json
scripts/           donnees.mjs, poses.mjs (lecture et écriture de poses.json), liens.ts (contrôle des liens)
docs/inventaire/   bibliotheque.json, poses.json (une pose par figure décrite), consignes.json (consignes par rôle), liens-morts.json
maquette/          Prototype v0 en HTML (référence, ne plus le faire évoluer)
docs/              PLAN.md, BENCHMARK.md, BIBLIOTHEQUE.md, adr/, specs/, captures/
```

## Commandes

| Commande | Rôle |
|---|---|
| `npm ci` | Installer |
| `npm run dev` | Serveur de développement Vite |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint, aucun avertissement accepté |
| `npm test` | Vitest (logique, données, composants) |
| `npm run test:e2e` | Playwright et axe-core (320, 390, 1440 px ; clair et sombre ; FR et EN) |
| `npm run donnees` | Écrit `src/data/gen/` (ignoré par git) depuis `docs/inventaire/bibliotheque.json` ; à lancer avant typecheck et tests |
| `npm run build` | Construction pour GitHub Pages (`base: '/acro/'`) |

Maquette : `cd maquette && npm test` (tests node des données du prototype).

## Règles

### Contenu de la bibliothèque

- **Aucune figure inventée** : une figure n’entre que si une source publique la nomme ; l’adresse va dans `sources`. Seule exception, sur demande explicite de l’utilisateur : `vueEnPratique: true`, dit sur la fiche (Flamingo, 273).
- **Noms** : le nom le plus répandu pour chaque figure. Le français seulement s’il est très utilisé (au moins deux sources francophones, `fr` et `frSource`) ; sinon l’anglais, en français aussi, le nom français relevé en alias. Mots de la pratique (« washing machine », « pop », « whip ») en anglais. Les textes (descriptions, consignes) sont toujours dans les deux langues.
- **Consignes prudentes** tant qu’une fiche n’est pas relue (`relecture: "à relire"`) ; jamais de conseil médical.
- **Rôles sans genre** : base, voltige, parade (« à deux » pour les figures au sol).
- **Pictogrammes et schémas** (specs 022 et 006) : tracés par le code à partir de la pose de la figure (`docs/inventaire/poses.json`). Une pose seulement quand la description dit où sont les appuis ; une figure connue seulement par une vidéo est « nom seul », sans pose ni consignes. Des consignes par rôle (`consignes.json`) seulement pour une figure posée. **Illustrations** (spec 030) : redessinées par une IA locale à partir de cette pose (style éditorial, WebP), relues une par une avant publication ; jamais d’IA dans l’appli ni de service en ligne. Une banque d’images sert de référence de style, jamais de source à décalquer.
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
