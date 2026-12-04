# ADR 0003 : React, Vite, TypeScript et shadcn/ui

Date : 4 décembre 2026. Statut : accepté (choix de l’utilisateur le 4 décembre 2026).

## Contexte

L’utilisateur veut « le maximum de fonctionnalités pour la pratique et l’enseignement » et demande shadcn pour le design system. Les six applis perso partagent un socle CSS inspiré de shadcn  une application de cette taille a besoin des composants riches de shadcn/ui (Dialog, Sheet, Drawer, Command, Popover, Tabs, Toggle Group, Data Table, Calendar, Chart, Sonner…), accessibles d’origine (Radix).

## Décision

- **Pile** : Vite, React 19, TypeScript strict, Tailwind CSS v4, composants shadcn/ui copiés dans `src/components/ui/` (style « new-york », base « neutral »), icônes `lucide-react`, police Inter (`@fontsource-variable/inter`).
- **Jetons** : ceux du socle perso (`perso/socle/socle-shadcn.css`) reportés dans `src/index.css` au format shadcn (`--background`, `--primary`…), avec les trois écarts voulus pour l’AA (`--muted-foreground`, `--input`, `--destructive`) et la marque framboise (`oklch(0.5 0.139 340)`, sombre `oklch(0.8 0.139 340)`). Rayons 8 px (contrôles), 14 px (cartes), 12 px (pastilles, jamais 999px).
- **Routage** : routes par ancre (`HashRouter` ou équivalent) pour GitHub Pages sans configuration serveur.
- **État** : état local React et un petit magasin (Zustand)  données persistantes dans IndexedDB (ADR 0005).
- **Tests** : Vitest et Testing Library pour la logique et les composants, Playwright et axe-core pour les parcours et l’accessibilité.

## Conséquences

- Les composants shadcn/ui sont du code du projet : on les ajuste aux règles perso (pastilles, cibles de 44 px au doigt) dans `src/components/ui/`.
- Une étape de construction est nécessaire  GitHub Pages est publié par Actions (actions épinglées par SHA).
- Le thème commun aux outils (`skazy-outils:theme`, trois états, `darkreader-lock`) est repris tel quel.
