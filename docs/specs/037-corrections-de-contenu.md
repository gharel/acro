# 037 : corrections de contenu (schémas, prises, illustrations)

Statut : **codée** le 8 décembre 2026. Lot 5. Suite des specs 031 et 033 (figures sans schéma, Star et Reverse Star, Partner Warrior III, Shoulder sit, illustrations manquantes).

## Pourquoi

Le bilan du 8 décembre 2026 laissait trois corrections ouvertes : la moitié des figures décrites n’avaient pas de schéma, Star et Reverse Star se distinguaient mal, et deux figures n’avaient pas d’illustration. Une personne qui cherche une figure doit voir son dessin dès que la description dit où sont les appuis, et deux figures différentes ne doivent pas se ressembler.

## Ce qui est fait

### Sept nouveaux schémas

Posés d’après leur description, avec leurs consignes par rôle (à relire) :

| Figure | Dessin |
|---|---|
| *Reverse Back Plank* | Back Plank retourné : voltige sur le dos, tête du côté des jambes de la base, mains aux chevilles de la base |
| *Shoulderstand on Prone Base’s Feet* | Base à plat ventre, genoux pliés, plantes vers le ciel ; voltige en chandelle, épaules sur les plantes |
| *Standing on Shins* | Base genoux pliés, tibias à l’horizontale ; voltige debout en haut des tibias, penchée, mains tenues |
| *Couch* | Voltige allongée sur le côté (vue de face), un pied de la base à la hanche, l’autre sous l’aisselle |
| *Infinity* | Charrue sur les pieds de la base, mains tenues qui tirent en sens opposés |
| *Table Pose* | Jambes et bras de la base verticaux, pieds sous les omoplates, mains aux pieds de la voltige, genoux pliés |
| *Partner Savasana* | Vue de dessus : allongés sur le dos côte à côte, mains tenues |

*Table Pose* se dessine juste en pliant les genoux de la voltige : ses hanches viennent au-dessus des épaules de la base, ses pieds dans les mains de la base, son corps reste proche de l’horizontale.

### Prises remises dans le sens base → voltige

Quatre prises étaient notées à l’envers (la voltige se tient sur la base) : *Standing on Shins* et *Shin Mount 1* passent de « pieds-tibias » à « tibias-pieds », *Foot to Knee* et *Foot-2-Knee Balance* de « pieds-genoux » à « genoux-pieds ». La recherche par appuis (spec 034) les trouve maintenant du bon côté.

### Star et Reverse Star

- La tête de la voltige est dessinée par-dessus ses bras : le nez, qui dit dans quel sens regarde la voltige, ne disparaît plus.
- *Star* : la voltige regarde la base (tête inclinée vers elle), mains tenues en V-grip.
- *Reverse Star* : coudes rentrés et mains aux chevilles de la base, comme le disent ses consignes ; la tête se renverse un peu vers la base ; les bras de la base restent au sol. Les deux dessins ne partagent plus la même forme de bras.
- Illustration de *Reverse Star* refaite pour suivre le nouveau dessin.

### Partner Warrior III

Pose inchangée. Le cadre de chaque schéma est carré et calé sur la plus grande dimension de la figure : deux corps à l’horizontale sont presque trois fois plus larges que hauts. Rapprocher les partenaires ne gagne que 5 % (les têtes se chevauchent) ; les figures debout à deux étages sont d’ailleurs dessinées plus petites encore (cadre de 200 contre 164). Un encart rectangulaire pour les figures très larges supprimerait le vide au-dessus et au-dessous, sans agrandir le dessin : à décider plus tard.

### Illustrations

- *Shoulder sit* : une cinquième image, refusée le 8 décembre (mains de la base posées sur les tibias sans les tenir, pieds qui pendent de chaque côté). Le défaut venait aussi du schéma, qui montrait les jambes pendantes : il est corrigé (cuisses sur les épaules, tibias ramenés vers la taille de la base, mains de la base sur les tibias, coudes écartés). Une sixième image, tirée du schéma corrigé, est publiée.
- *Reverse Star* : nouvelle image refusée (la tête de la voltige repose sur les pieds de la base, qui disparaissent). L’illustration du 5 décembre reste en place : bras écartés au lieu des mains aux chevilles, mais appuis justes.
- *Resting Bat* : déjà illustrée depuis la v0.8.1, rien à faire.
- Les sept nouveaux schémas, illustrés le 8 décembre (graine 7, carte graphique libérée, 80 s par image) :

| Figure | Image |
|---|---|
| *Reverse Back Plank*, *Standing on Shins*, *Couch*, *Table Pose*, *Partner Savasana* | Publiée |
| *Infinity* | Refusée avec les graines 7, 11 et 23 : la voltige est dessinée debout au lieu de la charrue tête en bas |
| *Shoulderstand on Prone Base’s Feet* | Refusée avec les graines 7, 11 et 23 : la tête de la voltige repose sur les pieds de la base au lieu des épaules, et les pieds de la base disparaissent |

Ces deux figures gardent le schéma seul.

## Figures décrites encore sans schéma

| Groupe | Exemples | Pourquoi |
|---|---|---|
| Voltige perpendiculaire à la base | les quatre *Side Star*, *Free Side Star*, *Double Side Star*, *Side Plank*, *Vishnu’s Couch* et sa version inversée, *One-Legged Back Bird*, *Double Splits*, *Pike Cross*, *Inverse Cross* | Le corps de la voltige part vers le spectateur : ni le profil ni la vue de face de la voltige ne montrent juste où sont les appuis |
| Description trop courte pour placer les appuis | *Crocodile*, *Z-Throne*, *Mermaid on Legs*, *Four Palms*, *Flying Bow*, *Shoulder Supported Bow Pose*, *Straddle Bat*, *Foot to Knee*, *Foot-2-Knee Balance*, *Shin Mount 1*, *Fish on a Rock* | Une partie du corps (bras de la base, position de la base, sens de la voltige) serait inventée |
| Même dessin qu’une figure posée | *Free Shoulderstand* (comme *Free Penguin Shoulderstand*), *Bicep Stand on Hands* (comme *Shoulderstand with Forearm Holds*), *Goofy Star* et *Goofy Reverse Star* (le pied croisé ne se voit pas de profil) | Le test des doublons les refuse ; la différence ne se dessine pas de profil |
| Nommées sans description, ou vidéo seulement | trios surtout | Restent « nom seul » (règle du dépôt) |

Ces figures se dessinent une à une dans l’éditeur de la fiche (« Schéma à dessiner »), puis `scripts/appliquer-schemas.mjs` les ajoute à `poses.json`.

## Tests

- Tous les contrôles des poses passent sur les nouveaux schémas : contacts, doublons, angles possibles, prise présente dans les contacts du schéma.
- Exception ajoutée au contrôle « une base allongée regarde le ciel » : *Shoulderstand on Prone Base’s Feet*, dont la base est à plat ventre.

## Ce que ça ne fait pas

- Aucune nouvelle figure : seulement des schémas pour des figures déjà dans la bibliothèque.
- Les consignes ajoutées restent « à relire » par une personne qui enseigne.
