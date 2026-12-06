# 033 : tenue du corps et orientation des poses

Statut : **codée** le 6 décembre 2026, publiée en v0.7.0. Lot 5. Fait suite à la spec 031 (revue des schémas).

Ce qui est fait :

- **Dos en deux segments** : champ facultatif `dos` (courbure en degrés, positive cambrée, négative dos rond) dans `src/lib/pose.ts` ; le tronc se plie à la taille, le rendu, les contacts, l’animation et l’éditeur (poignée « Dos (courbure) ») suivent. Les poses sans `dos` ne changent pas.
- **35 poses corrigées**, 1 retirée, 6 nouvelles : planche avant et après `docs/captures/033-avant-apres.png`. Cambrées par le dos : *Whale* (gainée et cambrée), *High Flying Whale*, *Hollow-Back Handstand*, *Double Wheel*, *Bow on Feet*, *Bow on Hands*. Dos rond : *Bat*, *Resting Bat*, *Cannonball*, *Paschimo*, *Folded Leaf*. *Back Bird* gainée, description et consignes comprises.
- **Coudes et genoux** remis dans le bon sens sur 17 figures (mains et pieds gardés à leur place) ; sens du corps corrigé sur *Jedi Box*, *Titibasana on Hands*, *Standing Back Flying*, *Bird to Handstand on Palms*.
- **Tests** : angles possibles (cou, hanche, genou, coude) avec 12 exceptions relues, base allongée face au ciel, dos courbé (géométrie, poignée, animation).
- **Nouvelles figures** : *Candlestick*, *Free Penguin Shoulderstand*, *Free Reverse Shoulderstand*, *Down Dog L-Shape*, *Camel on Shoulders*, *Bat Box*, avec leurs consignes (à relire).
- Restent à poser, faute d’une description assez précise pour un dessin juste : les autres figures décrites listées plus bas, et celles qui demandent une vue de face de la voltige.
- Les illustrations des figures corrigées sont à régénérer (spec 030), étape suivante.

## Pourquoi

Un schéma juste ne suffit pas à placer les appuis : il doit aussi montrer **comment le corps se tient**. *Back Bird* demande une voltige **gainée** (corps aligné, jambes serrées et tendues) ; *Whale* une voltige **gainée et cambrée**. Les schémas actuels montrent une voltige molle, jambes pendantes. La revue du 6 décembre 2026 a aussi relevé des corps tournés du mauvais côté (visage vers le sol au lieu du ciel) et des articulations pliées à l’envers.

## Contrôle automatique des angles

Un contrôle mesure, pour chaque personne vue de profil, les angles que le corps ne peut pas prendre :

- **sens du corps** : une base allongée sur le dos a le visage vers le ciel ; un corps plié vers l’avant a le ventre du côté de ses jambes (sinon le nez et les pieds sont dessinés du mauvais côté) ;
- **cou** : au plus 55° de flexion et 50° d’extension ;
- **hanche** : au plus 40° d’extension (au-delà : grand écart ou cambrure à confirmer) ;
- **genou** et **coude** : jamais pliés à l’envers.

Résultat sur les 125 figures posées : **toutes les bases allongées regardent le ciel** (seule *Double Child’s Pose* a une base face au sol, et c’est juste : elle est en posture de l’enfant). Aucune base n’a la tête vers le sol sur les schémas. Les anomalies sont ailleurs (tableau ci-dessous).

## Schémas refaits (relevé du 6 décembre 2026)

| Figure | Ce qui ne va pas | Proposition |
|---|---|---|
| *Back Bird* | Voltige cassée aux hanches, jambes pendantes | **Gainée** : corps aligné face au ciel, jambes tendues serrées, bas du dos sur les pieds, mains aux chevilles de la base. Description à corriger (« en extension arrière » devient « gainée ») |
| *Whale* | Ni gainée ni cambrée ; jambes de la base repliées | **Gainée et cambrée** : haut du dos sur les pieds verticaux, tête et hanches en extension, genoux pliés, la base tient les chevilles |
| *High Flying Whale* | Cou cassé en arrière (84°) | Cambrure douce, cou à 40°, voltige passive, jambes relâchées |
| *Standing Back Flying* | Voltige face au sol alors qu’elle est sur le dos | Face au ciel |
| *Standing Foot to Hand*, *Standing Mono Foot to Hand*, *Standing Reverse Foot to Hand* | Pieds de la voltige à hauteur de poitrine, coude de la base levé, avant-bras vers le bas | Mains au-dessus des épaules, coudes sous les mains |
| *Low Hand to Hand* | Coudes de la base pliés vers sa tête | Coudes pliés vers ses pieds |
| *Jedi Box* | Voltige pliée vers l’avant mais visage du côté du dos | Visage vers ses jambes |
| *Titibasana on Hands* | Même défaut de sens | Ventre du côté des jambes |
| *Front Bird*, *Bird on Hands*, *Bird on One Foot*, *Airplane*, *Free Bird* | La voltige fixe le sol, tête dans l’axe | Regard devant soi, tête relevée de 20° |
| *Handstand on Table* | Base ni en table ni en crabe ; figure connue **par une vidéo seulement** | Retirer la pose (« nom seul »), comme le veut la règle des figures sans description écrite |

## Schémas à vérifier (angles relevés, à revoir à l’œil)

Lisibles, mais un membre plie dans un sens douteux. Chacun est revu dans l’éditeur ; s’il est juste (rotation de l’épaule, bras en dehors du plan), il entre dans la liste des exceptions du test.

| Figure | Relevé |
|---|---|
| *Back Plank* | Coudes de la voltige |
| *Reverse Two High* | Coudes de la base (prise des chevilles au-dessus de la tête) |
| *Seated Forward and Backbend* | Coudes de la base |
| *Shoulderstand on Sitting Base*, *Standing Shoulderstand* | Coudes de la base et de la voltige |
| *Two Bases One Flyer Shoulderstand on Hands* | Un bras de la voltige |
| *Bat*, *Resting Bat*, *Paschimo* | Bras de la voltige vers les chevilles (passage entre les jambes) |
| *Standing Back-to-Back Forward Fold*, *Partner Forward Fold* | Coudes et genoux |
| *Double Downward Dog* | Genoux de la voltige |
| *Folded Leaf* | Genoux de la voltige |
| *One-Legged Straddle Throne* | Genou de la jambe libre (−70°) |
| *Reverse Bird’s Nest*, *Bird to Handstand on Palms* | Hanches au-delà de l’extension possible |
| *Partner Seated Twist* | Cou tourné à 80° : la torsion ne se montre pas de profil |
| *Double Wheel* | Cou à 73° |

## Figures sans schéma (135)

| Groupe | Nombre | Ce qu’on fait |
|---|---|---|
| Décrites, appuis lisibles de profil | ~30 | Posées une à une. **Trois proposées** sur la planche : *Candlestick*, *Free Penguin Shoulderstand*, *Down Dog L-Shape*. Suivent notamment *Crocodile*, *Reverse Back Plank*, *Free Reverse Shoulderstand*, *Bicep Stand on Hands*, *Shoulderstand on Prone Base’s Feet*, *Standing on Shins*, *Shin Mount 1*, *Foot to Knee*, *Foot 2 Knee Balance*, *Couch*, *Flying Bow*, *Four Palms*, *Camel on Shoulders*, *Shoulder Supported Bow Pose*, *Bat Box*, *Straddle Bat*, *Infinity*, *Goofy Star*, *Goofy Reverse Star*, *Z Throne*, *Mermaid on Legs*, *Table Pose* |
| Décrites, mais la voltige est perpendiculaire à la base | ~15 | Les quatre *Side Star* et *Free Side Star*, *Side Plank*, *Vishnu’s Couch* et sa version inversée, *Pike Cross*, *Inverse Cross*, *Double Splits*, *Prasarita Twist*, *One-Legged Back Bird*, *Double Side Star* : il faut une **vue de face de la voltige** sur une base de profil (déjà possible : `face: true`), à tester figure par figure |
| Nommées sans description, ou vidéo seulement (trios surtout) | ~90 | Restent « nom seul » (règle du dépôt) |

*Table Pose* a été essayée : avec les bras et les jambes de la base à la verticale, les pieds et les épaules de la voltige sont à une longueur de tronc l’un de l’autre, ce qui replie ses jambes au maximum. Elle sera reprise dans l’éditeur.

## Option : un dos en deux segments

Le tronc est aujourd’hui un seul segment rigide : la cambrure (*Whale*, *Wheel*, *Bow*) ne se lit que par la tête et les hanches, et le dos rond (*Bat*, *Cannonball*) pas du tout. Proposition : un champ facultatif `dos` (courbure en degrés, 0 par défaut) qui plie le tronc en deux segments (thorax et lombaires). Les poses existantes ne changent pas ; l’éditeur gagne une poignée ; l’animation interpole la courbure. À décider avant de refaire les figures cambrées, sinon elles seront reprises deux fois.

## Ce que ça ne fait pas

Pas de nouvelle figure ni de nouvelle source. Pas d’illustration dans ce lot : les illustrations des figures corrigées sont régénérées ensuite (spec 030), une fois les schémas validés.

## Données

`docs/inventaire/poses.json` (poses validées), `docs/inventaire/bibliotheque.json` (description de *Back Bird*), `docs/inventaire/consignes.json` (consignes de *Back Bird* et *Whale* : gainage, cambrure). Aucune table Dexie.

## Sécurité de la pratique

Le gainage fait partie de la consigne : une voltige molle sur *Back Bird* glisse des pieds. Les consignes de la voltige le disent pour chaque figure gainée.

## Vérification

- Test des angles sur toutes les poses (sens du corps, cou, hanche, genou, coude), avec une liste d’exceptions justifiées.
- Test : une base allongée sur le dos regarde le ciel.
- Planche avant et après relue à la main.
