# Acro : plan du produit

## En une phrase

L’appli d’acroyoga pour pratiquer et pour enseigner : la bibliothèque la plus complète des figures documentées, en anglais et en français, reliées par leurs transitions, avec un lecteur de séance, le suivi par rôle, le Duo pour les jams et un espace enseignant (élèves, plans de cours, mode classe). Installable, hors ligne, sans compte.

## Pour qui

- **Débutants** : se souvenir de l’atelier, apprendre le vocabulaire, savoir ce qui vient ensuite, apprendre la sécurité avant de voler.
- **Pratiquants réguliers** : préparer une séance ou un jam, composer des flows, suivre sa progression en base et en voltige, se filmer et se relire.
- **Enseignants** : préparer cours et cycles, projeter les figures, gérer groupes, présences et évaluations, imprimer des fiches.
- Pas pour apprendre seul une figure nouvelle : l’appli le dit, la parade et l’enseignant restent indispensables.

## Choix validés le 4 décembre 2026

| Sujet | Choix |
|---|---|
| Nom | Acro |
| Dossier | `www/acro` |
| Dépôt | `gharel/acro`, public, licence MIT |
| Interface | Français et anglais (ADR 0004) |
| Design system | shadcn/ui officiel : React, Vite, TypeScript, Tailwind (ADR 0003) |
| Couleur de marque | Framboise, teinte 340 (`oklch(0.5 0.139 340)`) |
| Publication | GitHub Pages, appli installable (ADR 0006) |

## Fonctions, par lot

Le détail est dans `docs/specs/` (21 specs), l’inventaire de la bibliothèque dans `docs/BIBLIOTHEQUE.md`.

- **Lot 1, pratiquer (v0.1)** : coque bilingue, données locales et sauvegarde, bibliothèque (modèle et premières familles), recherche et palette de commandes, fiche par figure et par rôle, schémas, transitions et machines à laver, carte des figures, atelier et tirage d’enchaînements, partage par lien et QR, lecteur de séance à voix haute, progression par rôle, sécurité.
- **Lot 2, apprendre et pratiquer à plusieurs (v0.2)** : lexique et quiz à répétition espacée, échauffement et préparation physique avec minuteur, journal, partenaires, Duo, jam (appariement, rotations), vidéos personnelles en ralenti et miroir, animation des transitions, figures personnelles.
- **Lot 3, enseigner (v0.3)** : élèves, groupes, présences, évaluations, plans de cours et cycles, mode classe avec vue présentateur, fiches pédagogiques et documents imprimables.
- **Lot 4, bibliothèque complète (v1.0)** : toutes les familles saisies avec schémas, relecture.

## L’idée « Duo »

À un jam, la première minute se passe à se demander : « Tu sais faire l’Étoile ? En base ou en voltige ? » Avec Duo, deux téléphones comparent leurs progressions par QR code, sans serveur : figures prêtes tout de suite (l’un base, l’autre vole), figures à apprendre ensemble, enchaînement proposé à leur niveau commun. Aucune appli relevée ne croise deux progressions (spec 014).

## Logo

Dix propositions dans `docs/captures/logos-acro.png` (sources dans `docs/captures/logos/`), toutes en tuile framboise et dessin blanc (règle des icônes d’une seule couleur) : 1 Contrepoids, 2 Bascule, 3 Pyramide, 4 Le contact, 5 Origami, 6 Élan, 7 Le mot, 8 Galets, 9 Lotus porté, 10 Centre de gravité. Les trois pistes précédentes (le « A » à deux, l’Oiseau, le pied à main) sont abandonnées.

## Le prototype

La maquette `maquette/` (v0, HTML sans framework) a validé les parcours : 16 figures, fiche par rôle, atelier guidé par les transitions, tirage, lecteur à voix haute, progression. Elle sert de référence de comportement ; son code de schémas et de tirage sera porté en TypeScript.

## Questions de validation

1. **Specs** : les 21 specs et leur découpage en lots conviennent-ils ? Une fonction à retirer ou à ajouter ?
2. **Logo** : lequel des dix ?
3. **Noms français** : seuls cinq noms de figures ont un équivalent français relevé (Oiseau, Trône, Feuille pliée, Baleine, Goutte d’eau). Pour les autres, on garde le nom anglais avec une traduction marquée « traduction proposée » ?
4. **Rôles** : les sources francophones disent « porteur » et « voltigeur ». Acro garde « base », « voltige » et « parade » pour rester sans genre ?
5. **Relecture** : qui relit les fiches (un enseignant de votre entourage, ou on reste sur des consignes prudentes marquées « à relire ») ?
6. **Espace enseignant** : verrouillage par code local et export chiffré, ça suffit pour les données d’élèves ?
