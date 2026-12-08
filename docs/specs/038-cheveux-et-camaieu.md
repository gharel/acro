# 038 : cheveux et camaïeu sur les schémas

Statut : **codée** le 8 décembre 2026. Lot 5. Suite des specs 030 (illustrations), 031 (nez) et 037.

## Pourquoi

L’IA qui redessine les schémas en illustrations prenait parfois le nez pour un chignon : elle retournait la tête, posait le visage du mauvais côté ou faisait reposer la tête au lieu des épaules (*Shoulderstand on Prone Base’s Feet*, *Reverse Star*). Elle confondait aussi le haut et le bas du corps quand la personne est pliée ou tête en bas (*Infinity*, dessinée debout trois fois). Les schémas doivent dire sans ambiguïté où sont le visage, l’arrière de la tête et les jambes.

## Ce qui est fait

- **Cheveux** : une calotte simple couvre le haut et l’arrière de la tête, toujours à l’opposé du nez. De face, une calotte sur le sommet. Quand la tête est tournée vers le dos (spec 035), le nez et les cheveux changent de côté ensemble.
- **Camaïeu dans la couleur de chaque personne** : le haut du corps (tronc, bras, cou, tête) garde la couleur du rôle ; le bas du corps (jambes et bassin) est un peu plus foncé ; les cheveux, plus foncés encore.
- **Couleurs** :

| Rendu | Haut | Bas | Cheveux |
|---|---|---|---|
| Références d’illustration, base | `#3b82f6` | `#1d4ed8` | `#1e3a8a` |
| Références d’illustration, voltige | `#f97316` | `#c2410c` | `#7c2d12` |
| Appli, thème clair | `--schema-base` / `--schema-voltige` | `--schema-*-bas` (luminosité −0,07 à −0,10) | `--schema-*-cheveux` |
| Appli, thème sombre | idem | idem | idem |
| Impression | gris | noir ou gris foncé | noir ou gris foncé |

- Les rendus « plein » (une couleur) et « trait » (impression au trait) ne changent pas : le contour des cheveux suit la tête.
- `src/lib/corps.ts` : chaque forme porte sa teinte (`haut`, `bas`, `cheveux`) ; les couches gardent la même liste de formes, ce qui ne change ni le détourage ni les calques.
- `docs/illustrations/refs.mjs` : les images de référence passent au camaïeu.

## Revue de tous les schémas

Les 145 schémas ont été relus sur planche le 8 décembre 2026, en couleurs de référence. La tête se lit dans tous les cas : base allongée sur le dos ou à plat ventre, voltige tête en bas, debout, assise, pliée, de face ou vue de dessus. Le bas du corps plus foncé montre où sont les jambes dans les figures pliées (*Infinity*, *Bat*, *Folded Leaf*). Les cheveux n’ont demandé aucune correction.

### Pieds tournés vers le dos

Sept schémas avaient le visage d’un côté et les pieds de l’autre, ce qui est impossible : leur sens des pieds était noté en dur (0° ou 180°) et ne suivait pas le corps une fois tête en bas.

| Figure | Correction |
|---|---|
| *Handstand on Knees (Base Sitting)*, *Handstand on Thighs*, *Standing Hand to Hand*, *Standing Reverse Hand to Hand*, *Thighstand to Handstand on Knees* | Pieds tendus, du côté du visage |
| *Thigh Stand Flag* | Jambe levée vers l’arrière : pied tendu dans l’axe du tibia |
| *Two Bases One Flyer Shoulderstand on Hands* | Base de gauche : pieds à plat, orteils loin du corps |

## Illustrations refaites depuis les nouvelles références

Le 8 décembre 2026, 21 figures ont été illustrées depuis les références avec cheveux et camaïeu (graine 7, puis 11 et 23 pour les refus), et relues une à une :

| Figure | Résultat |
|---|---|
| *Star*, *Reverse Star*, *Thighstand to Handstand on Knees*, *Handstand on Knees (Base Sitting)*, *Handstand on Thighs*, *Standing Reverse Hand to Hand* | Illustration fausse remplacée (tête cachée, bras ou pieds du mauvais côté) |
| *Infinity* | Enfin juste : la charrue se lit, le bas du corps plus foncé montre les jambes passées par-dessus |
| *Back Plank on Hands*, *Reverse Throne*, *Reverse Straddle Throne*, *Shoulderstand on Hands*, *Shoulderstand Holding the Ankles*, *Reverse Shoulderstand on Hands*, *Reverse Tuck Sit on Feet*, *Reverse L Sit on Feet*, *Kneeling on Feet*, *Back-to-Back Chair*, *The Thinkers*, *Shoulderstand with Forearm Holds* | Première illustration publiée |
| *Partner Handstand (guided)* | Publiée avec la graine 11 (graine 7 : bras de la base invisibles) |
| *Shoulderstand on Prone Base’s Feet* | Refusée avec les graines 7, 11 et 23 (tête posée sur les pieds de la base) : schéma seul |

Il reste une seule figure posée sans illustration : *Shoulderstand on Prone Base’s Feet*.

## Tests

- Chaque personne de chaque schéma a des cheveux ; de profil, ils sont du côté opposé au nez (`src/lib/cheveux.test.ts`).
- Jambes et bassin en teinte « bas », bras et tête en « haut » ; le rendu « deux » emploie les teintes du camaïeu, le rendu « plein » une seule couleur.
- Les pieds pointent toujours du côté du visage, jamais vers le dos (même fichier de test).
- Tête tournée (spec 035) : le nez et les cheveux changent de côté, le reste du dessin ne bouge pas.

## Ce que ça ne fait pas

- Les illustrations justes publiées avant le 8 décembre ne sont pas refaites, même si leur référence n’avait ni cheveux ni camaïeu.
