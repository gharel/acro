# 039 : équilibre des schémas et formes de base

Statut : **codée** le 12 décembre 2026. Suite des specs 006 (poses), 022 (pictogrammes), 031 (revue des schémas), 033 et 034 (tenue du corps, prises).

## Pourquoi

Plusieurs formes de base étaient bizarres : le cambré (arch) dessiné couché ressemblait au creux (hollow), le carpé (pike) et le groupé (tuck) flottaient au-dessus du sol. Dans les figures, beaucoup de personnes s’enfonçaient dans le sol ou flottaient au-dessus (environ 4 unités pour les bases allongées), et plusieurs voltiges avaient leur centre de gravité loin de leurs appuis : elles seraient tombées. Un schéma faux trompe la pratique et l’IA qui en tire les illustrations.

## Ce qui est fait

### Contrôle de l’équilibre (`src/lib/equilibre.ts`)

- **Centre de gravité** de chaque personne à partir des masses et des centres des segments des tables anthropométriques de Winter (*Biomechanics and Motor Control of Human Movement*, 4e éd., tableau 4.1) : tête et cou 8,1 %, tronc 49,7 %, bras 2,8 %, avant-bras 1,6 %, main 0,6 %, cuisse 10 %, jambe 4,65 %, pied 1,45 %.
- **Formes du rendu** : chaque segment est une capsule de l’épaisseur dessinée par `corps.ts`, pour juger un contact comme l’œil le voit.
- **Défauts relevés** par `defautsEquilibre(pose)` (vue de dessus exclue) :
  - `enfonce` : une personne passe sous le sol de plus de 1,5 ;
  - `flotte` : une personne ne touche ni le sol ni personne ;
  - `bascule` : le centre de gravité d’une voltige sort de l’étendue horizontale de ses appuis (contacts et sol) de plus de 3 ; pour le groupe (parade exclue), le centre commun sort des appuis au sol.
- **`poserAuSol(pose)`** pose sur le sol, au point le plus bas, toute personne qui en est à moins de 8 ; ceux qu’elle porte suivent du même écart.

Le contrôle ne voit que l’axe horizontal du dessin : une prise ou un contrepoids (dos à dos, mains tenues) peut tenir une personne hors de ses appuis. Ces cas sont des exceptions relues, avec leur raison, dans le test.

### Formes de base

Sources : [acroyoga.org/elements](https://www.acroyoga.org/elements), [les formes de base en gymnastique](https://gymnasticshq.com/the-basic-shapes-in-gymnastics/amp), et les sources déjà listées dans `bibliotheque.json`.

| Forme | Avant | Après |
|---|---|---|
| Straight (tendu) | juste | reposé exactement au sol |
| Hollow (creux) | décollé du sol | allongé, bas du dos au sol, épaules et jambes décollées |
| Arch (cambré) | couché, identique au creux | debout, hanches vers l’avant, tête et bras en arrière, comme le dit la description |
| Tuck (groupé) | fesses en l’air | assis sur les fesses, genoux à la poitrine, mains sous les genoux, centre de gravité au-dessus des fesses |
| Pike (carpé) | jambes et fesses au-dessus du sol | assis, jambes tendues au sol, buste plié sur les jambes |
| Straddle (écart) | juste | reposé exactement au sol |
| Star (étoile) | juste | reposé exactement au sol |
| Candlestick (chandelle) | mains absentes du dos | épaules au sol, mains sous le bas du dos |
| Split, Plank, Handstand, L-shape | sans pose | nouvelles poses : grand écart, planche sur les mains, équilibre sur les mains, base en L |

### Figures corrigées

Toutes les figures posées ont été relues une à une sur planche, contre leur description et leurs consignes.

- **Sol** : 143 poses reposées au sol ; 12 bases allongées genoux pliés avaient le dos décollé (hanches redescendues, mains et pieds gardés en place).
- **25 figures redessinées** :

| Figure | Défaut | Correction |
|---|---|---|
| Airplane | mains de la base et de la voltige séparées | mains jointes |
| Straddle Star Entry | mains libres | prise en V des mains |
| Shoulderstand on Prone Base’s Feet | pieds de la base trop bas | cuisses et pieds de la base relevés sous les épaules |
| Handstand on Triceps (Face Up) | bras de la base en l’air | bras au sol, mains de la voltige sur les bras |
| Double Child’s Pose | voltige glissée à côté | voltige allongée dos sur le dos de la base en posture de l’enfant |
| Handstand on Shoulders | vue de face illisible | de profil, mains sur les épaules de la base qui tient la voltige |
| Paschimo | voltige à plat | voltige pliée sur les pieds de la base, mains aux chevilles |
| Handstand on Thighs, Thighstand to Handstand on Knees, Reverse Thigh Stand, Standing Shoulderstand | base debout, appui impossible | base en squat, tibias vers l’avant, mains à la taille ou aux genoux de la voltige |
| Thigh Stand, Thigh Stand Flag | voltige hors des cuisses | base à genou, pieds de la voltige à mi-cuisse, mains de la base sur ses genoux |
| Reverse Two-High | voltige décalée | voltige au-dessus de la base, mains aux mollets |
| Titibasana on Hands | presque une planche couchée, centre hors des mains | bras empilés sur ceux de la base, bassin haut, jambes vers l’avant |
| Handstand on Shins | mains sur les genoux, comme Handstand on Knees | mains au milieu des tibias |
| Free Bird, Pike Throne, Reverse Throne, Reverse Back Bird, High-Flying Whale | voltige en bascule | voltige glissée à l’aplomb des pieds |
| Hand to Hand, Hollow Back Handstand, Reverse Bird’s Nest, One-Legged Straddle Throne | voltige en bascule | voltige tournée autour de ses appuis jusqu’à l’aplomb |

Planches avant et après : `docs/captures/039-formes-avant-apres.png`, `docs/captures/039-figures-avant-apres.png`.

### Exceptions relues (contrepoids)

| Figure | Pourquoi |
|---|---|
| Back to Back Breathing | assis dos à dos, chacun s’appuie sur l’autre |
| Seated Forward and Backbend | les mains se tiennent : l’un tire, l’autre se penche |
| Thigh Stand | voltige penchée en avant, retenue par les mains de la base |
| Thigh Stand Flag | la base retient la voltige, jambe libre en contrepoids |

## Illustrations à refaire

Aucune illustration n’est générée pour l’instant : l’IA locale (Invoke, carte graphique) sert à Fonte. Quand elle sera libre, refaire depuis les nouveaux schémas, puis relire une à une :

- **Formes** : forme-arch, forme-candlestick, forme-hollow, forme-pike, forme-star, forme-straddle, forme-straight-layout, forme-tuck ; nouvelles : forme-split, forme-plank, forme-handstand, forme-l-shape-l-sit-l-basing.
- **Figures** : fig-airplane, fig-straddle-star-entry, fig-handstand-on-triceps-face-up, fig-double-child-s-pose, fig-handstand-on-shoulders, fig-paschimo, fig-handstand-on-thighs, fig-thighstand-to-handstand-on-knees, fig-reverse-thigh-stand, fig-standing-shoulderstand, fig-thigh-stand, fig-thigh-stand-flag, fig-reverse-two-high, fig-free-bird, fig-pike-throne, fig-reverse-throne, fig-reverse-back-bird, fig-high-flying-whale, fig-hand-to-hand, fig-hollow-back-handstand, fig-titibasana-on-hands, fig-reverse-bird-s-nest, fig-one-legged-straddle-throne, fig-handstand-on-shins.

Les autres figures n’ont bougé que de quelques unités vers le sol : leurs illustrations restent justes.

## Vérification

- `src/lib/equilibre.test.ts` : masses des segments (corps entier), centre de gravité d’une personne debout, `poserAuSol`, aucune pose qui s’enfonce, flotte ou bascule hors des exceptions relues, formes de base présentes et valides.
- Les tests existants passent toujours : contacts, doublons de dessin, amplitudes des articulations, prises dans les contacts, pieds du côté du visage.
- Relecture à l’œil de toutes les poses sur planche.
