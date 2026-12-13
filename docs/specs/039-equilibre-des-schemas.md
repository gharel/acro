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
| Double Child’s Pose | voltige glissée à côté | refait le 12 décembre d’après l’illustration validée (v0.10.1) : base en posture de l’enfant, fesses sur les talons, front et bras au sol ; voltige les fesses basses contre ses talons, le dos collé à son dos d’un bout à l’autre, la tête dans l’axe, pieds au sol, bras au-dessus de la tête (capture `039-double-child-avant-apres.png`) |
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

## Illustrations refaites

Faites le 12 décembre 2026 depuis les schémas corrigés (Invoke en local, style éditorial), puis relues une à une à côté de leur référence : 35 publiées sur 36, puis la 36e en v0.10.1.

- **Graine 7, gardées du premier coup** : 9 formes (candlestick, hollow, pike, star, straddle, split, plank, handstand, L-shape) et 23 figures.
- **Refaites avec une autre graine** : arch (91) et straight (33) montraient un seul bras levé ; tuck (91) flottait sans sol.
- **Double Child’s Pose** : trois essais refusés le 12 décembre (graines 7, 33 et 91), les deux corps se mêlent et la posture de l’enfant ne se lit pas. Refaite en v0.10.1 avec une invite qui décrit chaque rôle et habille chacun d’une couleur (base en prune, voltige en corail et framboise, aucun torse nu, liseré clair au contact) : la graine 91 est retenue, base en posture de l’enfant, voltige allongée sur son dos, pieds au sol et bras au-dessus de la tête.

## Vérification

- `src/lib/equilibre.test.ts` : masses des segments (corps entier), centre de gravité d’une personne debout, `poserAuSol`, aucune pose qui s’enfonce, flotte ou bascule hors des exceptions relues, formes de base présentes et valides.
- Les tests existants passent toujours : contacts, doublons de dessin, amplitudes des articulations, prises dans les contacts, pieds du côté du visage.
- Relecture à l’œil de toutes les poses sur planche.

## Groupé (tuck) repris le 12 décembre 2026

Signalé : « le schéma de la forme tuck est bizarre ». Capture `039-tuck-avant-apres.png`.

- **Forme groupée** : coudes pliés à l’envers (263°) ; désormais assise sur les fesses, buste penché en avant et dos rond, genoux contre la poitrine, mains sur le devant des tibias.
- **Tuck Sit on Feet, on Hands, et leurs versions inversées** : la voltige était assise sur les pieds ou les mains de la base, bras pendants, genoux en hyperextension (185°). Elle s’appuie maintenant sur ses mains, bras tendus, épaules au-dessus des mains, bassin décollé en arrière, genoux devant la poitrine et tibias qui pendent, centre de gravité au-dessus des mains.
- **Cannonball** : genoux au-delà de l’amplitude (180°) ; la voltige est en boule, talons aux fesses, et tient les pieds de la base, coudes dans le bon sens.
- **Bat** : la voltige tenait ses genoux, coudes à l’envers (259°) ; elle tient ses chevilles, comme le dit la description.

Les illustrations de ces sept entrées, faites d’après les anciens schémas, reprenaient leurs erreurs : refaites le 13 décembre 2026 d’après les nouveaux schémas et relues une à une (graine 91, Bat en 92, plus lisible que 91 et 93).

Le 13 décembre 2026, signalé : « la tête doit être droite, alignée avec le tronc ». La tête de la forme groupée et des voltiges de Tuck Sit suit désormais le haut du dos (forme : 15° de moins vers l’avant ; Tuck Sit : 7,5°). L’illustration de la forme groupée, tête penchée, a été refaite le même jour (graine 93, tête droite).

## Bat et Cannonball repris d’après photos (13 décembre 2026)

Signalé : « Bat et Cannonball ont l’air bizarres ». Vérifiés sur des photos publiques (capture `039-bat-cannonball-avant-apres.png`) :

- **Bat** (manuel gratuit VanCityAcro, planche 39) : la base garde les jambes allongées au sol et tend les bras à la verticale ; la voltige, en boule, dos rond, tient ses chevilles et repose en équilibre sur les mains de la base. Le schéma la montrait sur les pieds de la base, mains sur la tête. Prise passée de `pieds-hanches` à `mains-dos`, description et consignes de la base réécrites.
- **Cannonball** (photo d’Acrodemy) : jambes de la base verticales ; la voltige tête en bas, dos contre ses tibias, tête à sa poitrine, bras tendus vers ses pieds, genoux repliés, pieds en haut ; la base tient ses épaules. Le schéma avait les jambes de la voltige dépliées sur le côté.

Illustrations refaites et relues (graine 92 pour les deux).
