# 031 : revue des schémas et des poses

Statut : **codée** (6 décembre 2026, v0.6.3 puis suite). Les 29 poses sont corrigées dans `poses.json`, les illustrations régénérées et relues (30 publiées ; *Resting Bat* refusée deux fois, laissée au pictogramme), la description de *Two Bases One Flyer Shoulderstand on Hands* corrigée d’après sa source (chandelle sur deux bases allongées) et ses consignes réécrites. Suite du même jour :

- **Contacts** : `isolees()` et `ecartEntre()` (`src/lib/pose.ts`) ; un test vérifie qu’à deux ou plus chaque personne touche le groupe (seule exception : Double Cat-Cow, « sans contact »). Honnêtement, ce test n’aurait repéré qu’une des anciennes poses fausses : elles se touchaient, mais au mauvais endroit. La relecture à l’œil reste indispensable.
- **Poses en double** : `ecartPoses()` mesure l’écart moyen des articulations ; un test refuse deux figures à moins de 1,6 d’écart, sauf si seul le sens de la voltige change. Il aurait repéré Bat et Resting Bat (1,48). Il a révélé quatre autres paires au même dessin, toutes corrigées : *Foot to Hand* (bras courts, la version *Extended* garde les bras tendus), *Bird to Handstand on Palms* (passage en équerre, illustration régénérée), *Handstand on Ankles* (mains plus bas que les pieds) et *Reverse Star Variation (one leg out)* (jambe de la base nettement sortie).
- **Bras levés sans appui** : la « jambe libre » relevée était en fait les bras de la base dressés sans rien tenir ; ils passent au sol sur 8 figures (Pike Throne, Reverse Throne, Reverse L Sit on Feet, Kneeling on Feet, Tuck Sit on Feet et ses variantes). Bras de la base sous le sol corrigés sur la famille Star.
- **Sens du corps** : un nez du côté du ventre, de profil, dit dans quel sens regarde chaque personne. Limite : dans la famille Star, les bras de la voltige sortent juste à côté de la tête et le cachent ; Star et Reverse Star restent difficiles à distinguer.
- **Vues mélangées** (Shoulder Sit, Straddle Throne, Two High de face) : gardées, c’est le meilleur angle pour ces figures.
- **Consignes** relues pour les 31 figures touchées : réécrites pour *Two Bases One Flyer*, *Foot to Hand* (bras courts) et *Airplane* (bras en ailes) ; les autres restent d’accord avec le dessin.
- *Partner Warrior III* reste petit : la figure est très longue pour un cadre carré.

## Pourquoi

En acroyoga, un appui mal placé sur un dessin est une consigne fausse. La revue complète du 6 décembre 2026 a comparé le schéma de chacune des **125 figures posées** (`docs/inventaire/poses.json`, rendu de la planche en mode Schéma) avec sa description : **29 schémas ne sont pas bons**, dont 11 faux et 18 approximatifs. *Baleine* (signalée par l’utilisateur) en fait partie. Les 8 formes du corps en solo (`forme-*`) ne font pas partie de cette revue.

Les illustrations IA sont redessinées à partir de ces poses (spec 030) : **25 des 29 figures ont une illustration publiée**, à revoir aussi une fois la pose corrigée.

## Schémas faux (à refaire)

| Figure | Ce qui ne va pas | Ce qu’il faut (d’après la description) | Illustration |
|---|---|---|---|
| Baleine (`fig-whale`) | Base genoux repliés sur la poitrine, tibias à l’horizontale ; voltige accroupie | Jambes de la base verticales, pieds sur le haut du dos de la voltige ; voltige cambrée en arrière, face au ciel, au-dessus des épaules de la base ; mains de la base aux chevilles de la voltige | non |
| High Flying Whale (`fig-high-flying-whale`) | Voltige qui paraît face au sol, bras pendants vers l’avant | Voltige passive, cambrée sur le dos, face au ciel ; pieds de la base sous les omoplates | oui |
| Bat (`fig-bat`) | Jambes de la base à plat au sol, aucun appui ; voltige roulée en boule posée sur la poitrine | Voltige groupée, dos rond, tenant ses chevilles ; mains de la base sur son dos | oui |
| Resting Bat (`fig-resting-bat`) | Même dessin que Bat | Voltige pliée, mains passant entre les jambes de la base jusqu’à ses chevilles ; mains de la base sous le dos de la voltige | oui |
| Paschimo (`fig-paschimo`) | Même dessin que Bat | Depuis Folded Leaf : voltige pliée en avant au-dessus des jambes verticales de la base, jambes réunies, mains aux chevilles | oui |
| Airplane (`fig-airplane`) | Voltige qui flotte sans contact ; une seule jambe de la base, pliée | Pieds de la base sur les hanches de la voltige, bras de la voltige écartés en avion ; **revoir aussi la description**, qui ne décrit pas la prise | oui |
| Seated Forward and Backbend (`fig-seated-forward-and-backbend`) | Les deux partenaires allongés à plat, un bras qui traverse le sol | L’un assis plié en avant, l’autre allongé en arrière sur son dos | non |
| Double Wheel (`fig-double-wheel`) | Un seul partenaire en roue, l’autre en chien tête en bas | Les deux en roue, têtes l’une vers l’autre, mains reliées | non |
| Shoulderstand on Sitting Base (`fig-shoulderstand-on-sitting-base`) | Tête de la voltige à côté de la base, bras à l’horizontale par-dessus ses genoux | Voltige en chandelle, épaules dans les mains de la base assise | oui |
| Standing Shoulderstand (`fig-standing-shoulderstand`) | Même dessin cassé que la précédente | Base debout hanches basses, cuisses presque horizontales ; voltige en chandelle sur ses cuisses | oui |
| Titibasana on Hands (`fig-titibasana-on-hands`) | Voltige en diagonale, jambes pliées en V : ce n’est pas Titibhasana | Bras de la voltige tendus, mains dans les mains de la base, jambes enroulées autour des bras et tendues vers l’avant | oui |

## Schémas approximatifs (à corriger)

| Figure | Ce qui ne va pas | Illustration |
|---|---|---|
| Kneeling in Hands (`fig-kneeling-in-hands`) | L’appui part des hanches de la base, pas de ses bras depuis les épaules | oui |
| Reverse Kneeling in Hands (`fig-reverse-kneeling-in-hands`) | Même défaut | oui |
| Hollow-Back Handstand (`fig-hollow-back-handstand`) | Voltige penchée en diagonale, sans dos creux | oui |
| Handstand on Biceps (`fig-handstand-on-biceps`) | Mains de la voltige sur la poitrine de la base ; bras de la base absents | oui |
| Handstand on Elbows (`fig-handstand-on-elbows`) | Même défaut : coudes de la base ni levés ni visibles | oui |
| Handstand on Triceps (Face Up) (`fig-handstand-on-triceps-face-up`) | Bras de la base à l’horizontale au sol, mains de la voltige sur sa poitrine | oui |
| Feuille pliée (`fig-folded-leaf`) | Bras de la voltige si longs qu’ils touchent le sol ; une jambe pliée de la base traverse le dessin | oui |
| Reverse Back Bird (`fig-reverse-back-bird`) | Voltige très inclinée ; une jambe de la base sans contact | oui |
| Thigh Stand (`fig-thigh-stand`) | Base accroupie au lieu d’être à genou ou en fente ; aucune prise de mains ; voltige très penchée | oui |
| Thigh Stand Flag (`fig-thigh-stand-flag`) | Mêmes défauts | oui |
| Partner Forward Fold (`fig-partner-forward-fold`) | Celui qui se plie reste droit ; l’autre est presque allongé | oui |
| Straddle Throne on Hands (`fig-straddle-throne-on-hands`) | Jambes de la voltige pendantes jusqu’au sol au lieu d’être verrouillées autour des bras | oui |
| Standing Long-Arm Foot to Hand (`fig-standing-long-arm-foot-to-hand`) | Bras de la base plié en diagonale alors que la figure est « bras tendus » | oui |
| Standing Back-to-Back Forward Fold (`fig-standing-back-to-back-forward-fold`) | Jambes invisibles, dessin illisible | non |
| Reverse Two High (`fig-reverse-two-high`) | Voltige superposée à la base, on ne lit plus qui est où | oui |
| Two Bases One Flyer Shoulderstand on Hands (`fig-two-bases-one-flyer-shoulderstand-on-hands`) | Le nom dit chandelle, la description et le dessin montrent une voltige debout : **vérifier la source** avant de corriger | oui |
| Partner Warrior III (`fig-partner-warrior-iii`) | Dessin trop petit dans son cadre ; prise des avant-bras à peine visible | oui |
| Double Cat-Cow (`fig-double-cat-cow`) | Les têtes se touchent alors que la description dit « sans contact » | oui |

## Limites générales du rendu

Relevées sur l’ensemble de la planche, à traiter dans le moteur (`src/lib/corps.ts`, `src/lib/pose.ts`) plutôt que figure par figure :

- **Sens de la voltige illisible de profil** : Star, Free Star et Reverse Star donnent le même dessin. Il faut un repère du devant du corps (nez, visage plus marqué ou teinte du devant).
- **Jambe libre de la base** : sur plusieurs figures (Pike Throne, Reverse Throne, Reverse L Sit on Feet), la seconde jambe se dresse à la verticale sans rien toucher. La poser pliée au sol, ou la cacher derrière l’autre quand elle porte aussi.
- **Vues mélangées** : quelques figures sont de face (Shoulder Sit, Straddle Throne, Two High) quand la base est de profil. Garder une seule vue par schéma, ou l’assumer et l’indiquer.
- **Contacts** : un appui doit toucher. Ajouter un contrôle automatique : pour chaque pose, la distance entre le point d’appui de la base (pied, main, cuisse) et la partie portée de la voltige reste sous un seuil, sinon la pose est signalée.

## Ce que ça fait

1. Chaque pose fausse est reprise dans l’éditeur de pose (spec 006, `/editeur?depuis=…`), puis enregistrée dans `poses.json`.
2. La planche de revue (une image par figure, avec son nom et sa description) est régénérée et relue une à une, comme les illustrations. Une pose qu’on ne sait pas dessiner juste repasse en « pose à venir » plutôt que de rester fausse.
3. Les illustrations des figures corrigées sont retirées de `relues.json`, régénérées à partir de la nouvelle pose et relues (spec 030). Celles qui échouent gardent le seul pictogramme.
4. Les consignes par rôle (`consignes.json`) des figures corrigées sont relues pour rester d’accord avec le dessin.

## Ce que ça ne fait pas

Pas de nouvelle figure ni de nouvelle source. Pas de revue des 8 formes du corps en solo (déjà relues avec les illustrations de la v0.1.0).

## Données

`docs/inventaire/poses.json` (poses corrigées), `public/illustrations/relues.json` (illustrations retirées puis relues), `docs/inventaire/consignes.json` si une consigne change. Aucune table Dexie.

## Sécurité de la pratique

Le schéma montre où sont les appuis : c’est une consigne. Tant qu’une pose n’est pas corrigée, la fiche garde son avertissement « à relire » ; une pose fausse qu’on ne corrige pas tout de suite peut être retirée (pose à venir) plutôt que laissée visible.

## Vérification

- Test de contact sur toutes les poses (seuil en unités du schéma), qui échoue sur les 29 figures listées ici avant correction.
- Test : deux figures différentes n’ont pas exactement la même pose (Bat, Resting Bat et Paschimo le révèlent aujourd’hui).
- Planche de revue régénérée et relue à la main ; captures avant et après jointes à la version.
