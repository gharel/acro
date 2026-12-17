# Journal des versions

## 0.14.0 : 18 décembre 2026

- **Ouverture d’une fiche toujours en haut** : après avoir fait défiler la bibliothèque, la fiche ne s’ouvre plus parfois en bas (le défilement par inertie de l’iPhone la suivait). Le retour à la bibliothèque retrouve toujours sa position.
- **Balayage d’une fiche à l’autre** repris du code commun des applis à bibliothèque (`src/lib/fiches.ts`) : balayage vers la gauche ou la droite, ou flèches du clavier, selon la liste filtrée et triée (tri par numéro compris) ; sans effet sur les zones de dessin, les champs et les bandes qui défilent, ni pendant la retouche d’un schéma ; la nouvelle fiche arrive en glissant.
- Les bips du décompte se taisent aussi dans un navigateur piloté (tests).

## 0.13.0 : 17 décembre 2026

- **Tri par numéro** dans la bibliothèque : les fiches suivent leur numéro (12 avant 120), les figures perso après celles de la bibliothèque.
- **Cake with Candle** (240) : schéma refait d’après la pose de référence (voltige sur le dos, creux du genou sur le pied de la base, jambe-bougie à la verticale, mains jointes alignées) et illustration refaite.

## 0.12.1 : 16 décembre 2026

- **37 schémas corrigés** : le bras de la voltige le plus proche passe devant, les mains jointes sont alignées et visibles, et les appuis se touchent sans écart ; Thigh Stand Flag (150) est vue de face.
- **37 illustrations refaites** d’après ces schémas, relues une à une (14, 33, 60, 66, 71, 78, 79, 81, 88, 98, 104, 123, 125, 126, 129, 133, 138, 147, 148, 149, 150, 156, 157, 162, 166, 167, 177, 178, 179, 184, 187, 191, 201, 245, 247, 249, 263).

## 0.12.0 : 16 décembre 2026

- **Flamingo** (273, « flamant rose ») : nouvelle figure, avec sa transition depuis Foot to Shin. Sa fiche dit « Vue en pratique, sans source publique ».
- **Foot to Shin** (109) : nouveau nom principal de Standing on Shins ; la voltige est debout, mains libres, et les transitions « Foot-2-Shin » y sont reliées.
- **Schémas corrigés** : mains aux chevilles (35), bras alignés (146), dos sur dos et pieds au sol (180), pieds entiers sur les épaules (181), voltige de face (231), voltige accroupie main dans la main (259), bras le long du corps (260).
- **15 illustrations refaites ou ajoutées**, relues une à une : le nez ne se confond plus avec un chignon (13, 15, 16, 17, 35, 96, 105, 109, 146, 180, 181, 231, 259, 260, 273).

## 0.11.10 : 16 décembre 2026

- **Schémas vus depuis la tête de la base** : Straddle Throne, Side Star, Inside Star, Reverse Inside Star, Outside Star, Free Side Star, Couch, Reverse Couch et Double Side Star sont dessinées de face, la base couchée tête vers nous ; on voit quel pied porte et quelles mains se tiennent.
- **Schémas corrigés** : bras cachés, épaules et coudes hors amplitude (18, 70, 82, 89, 90, 92, 108, 111, 115, 116).
- **23 illustrations refaites ou ajoutées**, relues une à une (18, 38, 64, 67, 70, 80, 82, 87, 89, 90, 92, 100, 108, 111, 115, 116, 232, 237, 238, 239, 252, 253, 254).

## 0.11.9 : 16 décembre 2026

- **Rechercher une mise à jour** : un bouton dans Réglages cherche la nouvelle version, dit où il en est, puis l’applique. L’appli cherche aussi d’elle-même au retour au premier plan.

## 0.11.8 : 16 décembre 2026

- **Filtre par type des bases** : le sélecteur de type propose aussi, sous « Les bases », les rôles, les formes du corps, les notions partagées et les pratiques, chacun seul.

## 0.11.7 : 15 décembre 2026

- **Les bases rangées par type** : l’onglet « Les bases » sépare les rôles, les formes du corps, les notions et les pratiques sous un intertitre chacun, puisque chaque type a sa propre série de numéros.
- **Formes du corps redessinées** (1, 2, 3, 7, 10, 12) : les deux bras visibles de profil, le même t-shirt partout ; creux (dos posé au sol) et cambré adoucis, schémas et illustrations.

## 0.11.6 : 15 décembre 2026

- **Numéro dans chaque fiche** : chaque élément de la bibliothèque (figure, forme, transition, machine, pop, whip, exercice, rôle, notion, pratique, massage) porte un numéro stable dans sa série, affiché sous le titre avec son identifiant (« Figure n° 13 · fig-front-bird ») ; les figures personnelles ont leur propre série (« Figure perso n° 3 »).
- **Lint réparé** : ESLint ignore les worktrees de `.claude` et connaît la racine du projet.

## 0.11.5 : 15 décembre 2026

- **Illustration de Side-by-Side Tree refaite** (193) : les bras intérieurs passent dans le dos, comme sur le schéma, au lieu de croiser devant la poitrine.

## 0.11.4 : 15 décembre 2026

- **Retour d’une fiche** : la bibliothèque retrouve ses filtres, les cartes déjà chargées et l’endroit où l’on était, par le bouton Retour, le geste du navigateur ou l’onglet Bibliothèque ; les flèches Précédente et Suivante ne s’empilent plus dans l’historique.
- **Schémas 198 et 258 repris** : dans Partner Handstand (guided), la base tient les tibias d’une main et la hanche de l’autre ; dans Reverse Shoulderstand with Forearm Hold, les bras de la voltige tombent droits jusqu’aux épaules de la base.
- **Six illustrations refaites** (182, 188, 69, 189, 198, 258), relues une à une.

## 0.11.3 : 15 décembre 2026

- **Schémas corrigés** : bras et jambes dessinés dans l’ordre de la profondeur (membres du fond plus foncés, cachés par la tête et le tronc), un bras de chaque côté du partenaire ; Handstand on Biceps (base assise, avant-bras cachés), Handstand on Ankles (base assise jambes tendues), Handstand on Triceps (bras croisés) et plusieurs prises de mains repris d’après photos ; un test vérifie la profondeur des membres.
- **Dix illustrations refaites** d’après ces schémas, relues une à une.
- **Numéros des formes et des figures** (spec 041) : chaque forme et chaque figure porte un numéro (formes 1 à 12, figures 13 à 272), affiché sur les cartes et dans la fiche ; taper un numéro dans la recherche ouvre la bonne.

## 0.11.2 : 13 décembre 2026

- **Bat et Cannonball refaits d’après photos** : dans Bat, la base a les jambes au sol et les bras tendus, la voltige en boule en équilibre sur ses mains ; dans Cannonball, la voltige tête en bas, dos contre les tibias de la base, genoux repliés. Schémas, consignes et illustrations repris.

## 0.11.1 : 13 décembre 2026

- **Groupé (tuck) repris** : la forme groupée tient ses tibias, coudes dans le bon sens ; dans Tuck Sit (sur les pieds, sur les mains, et inversés), la voltige s’appuie sur ses mains bras tendus, bassin décollé, genoux devant la poitrine, au lieu d’être assise bras pendants ; Cannonball en vraie boule ; dans Bat, la voltige tient ses chevilles.
- **Sept illustrations refaites** d’après ces schémas (forme groupée, Tuck Sit et ses variantes, Cannonball, Bat), relues une à une.
- **Tête droite dans le groupé** : la tête de la forme groupée et des voltiges de Tuck Sit reste dans l’axe du haut du dos ; illustration de la forme groupée refaite tête droite.

## 0.11.0 : 12 décembre 2026

- **Écran de lancement** (spec 040) : à l’ouverture, l’icône, le nom et une barre d’avancement s’affichent tout de suite, au lieu d’une page blanche ; l’écran s’efface dès que l’appli est prête, et pas après une mise à jour.

## 0.10.2 : 12 décembre 2026

- **Schéma de Double Child’s Pose refait d’après son illustration** : la base en posture de l’enfant, front et bras au sol ; la voltige les fesses basses contre ses talons, le dos collé au sien, pieds au sol, bras au-dessus de la tête. Consignes ajustées.

## 0.10.1 : 12 décembre 2026

- **Illustration de Double Child’s Pose** : la base en posture de l’enfant, la voltige allongée dos sur son dos, chacune dans sa couleur ; relue à côté du schéma.

## 0.10.0 : 12 décembre 2026

Corrections de contenu (spec 037), cheveux et camaïeu (spec 038), équilibre des schémas (spec 039).

- **Formes de base reprises** (spec 039) : le cambré se tient debout (hanches vers l’avant, tête en arrière) et ne ressemble plus au creux ; groupé et carpé assis sur les fesses ; chandelle avec les mains sous le dos ; nouvelles poses pour le grand écart, la planche, l’équilibre sur les mains et la base en L.
- **Équilibre des schémas** : plus personne ne flotte au-dessus du sol ni ne s’y enfonce, et chaque voltige a son centre de gravité au-dessus de ses appuis. 25 figures redessinées (Airplane, Paschimo, Double Child’s Pose, Handstand on Shoulders, Titibasana on Hands, les figures sur les cuisses avec une base en squat…). Un test le vérifie, avec quatre contrepoids relus en exception.
- **35 illustrations refaites** depuis ces schémas et relues une à une : les douze formes de base et 23 figures. Double Child’s Pose garde le schéma seul.

- **Cheveux et camaïeu sur les schémas** : des cheveux à l’opposé du nez, le bas du corps un peu plus foncé que le haut. Le visage, l’arrière de la tête et les jambes se lisent sans ambiguïté, dans l’appli comme dans les références des illustrations.
- **Pieds remis du côté du visage** sur sept schémas où ils pointaient vers le dos (figures tête en bas surtout) ; un test l’interdit désormais.
- **Vingt illustrations** faites depuis les nouveaux schémas et relues une à une : six fausses remplacées (Star, Reverse Star, Thighstand to Handstand on Knees et trois équilibres sur les mains), Infinity enfin juste, treize premières illustrations (Back Plank on Hands, Reverse Throne, The Thinkers…). Seule Shoulderstand on Prone Base’s Feet garde le schéma seul.

- **Sept nouveaux schémas** : Reverse Back Plank, Shoulderstand on Prone Base’s Feet, Standing on Shins, Couch (voltige sur le côté), Infinity, Table Pose et Partner Savasana (vue de dessus), avec leurs consignes par rôle, à relire.
- **Star et Reverse Star** se distinguent : la tête de la voltige passe devant ses bras (le nez se voit) ; dans Reverse Star, coudes rentrés et mains aux chevilles de la base.
- **Shoulder sit** : les tibias de la voltige entourent la taille de la base, qui les tient, coudes écartés.
- **Prises remises dans le sens base → voltige** : Standing on Shins et Shin Mount 1 (tibias-pieds), Foot to Knee et Foot-2-Knee Balance (genoux-pieds).
- **Six illustrations nouvelles**, relues une à une : Reverse Back Plank, Standing on Shins, Couch, Table Pose, Partner Savasana et Shoulder sit. Infinity et Shoulderstand on Prone Base’s Feet gardent le schéma seul (trois images refusées pour chacune).

## 0.9.0 : 8 décembre 2026

Interface commune des éditeurs de schémas (analyse UX du 8 décembre 2026, partagée avec Braise et Fonte).

- **Barre du haut** dans le même ordre partout : « Défaire » et « Refaire » avec leur libellé (icône seule sous 360 px), la vue Profil, Face ou Dessus, puis « Défaut » et « Recadrer ». « Annuler » ne sert plus qu’à quitter l’éditeur ; le miroir qui change la pose devient « Retourner le dessin ».
- **Téléphone** : le dessin reste en haut de l’écran (42 % de la hauteur au plus), une ligne d’état dessous (« Voltige · Pied 1 · genou 1 à 112° »), des onglets Personne, Calques, Équipements et Options, et une barre Enregistrer, Annuler, « ⋯ » (Revenir au schéma d’origine) au-dessus des onglets de l’appli. Sur ordinateur, cette barre reste en bas de la colonne des réglages.
- **Toucher** : tolérance de 22 px d’écran autour des articulations et de la poignée, points d’au moins 6 px de rayon au doigt, poignée d’au moins 12 px, et le point garde l’écart avec le doigt pendant le glisser au lieu de sauter dessous.
- **Amplitudes** : un geste arrêté par une borne le dit (« Amplitude atteinte : genou 1 (-5°) », halo rouge bref, annonce pour les lecteurs d’écran) ; l’alerte « Au-delà de l’amplitude » choisit l’articulation d’un toucher et « Ramener dans l’amplitude » corrige la pose ; de face et de dessus, « Amplitudes non mesurées dans cette vue ».
- **Vocabulaire** en casse de phrase : « Bassin (déplace la personne) », « Tourner de 15° à gauche » (« Tourner l’équipement… » quand un équipement est choisi), « Tourner la tête vers l’arrière ». Le choix de l’articulation se fait par personne, puis dans une liste courte.
- **Calques** : une seule liste, équipements compris, avec la pastille de chaque personne ; une ligne touchée choisit la personne et l’articulation, ou l’équipement. « Passer devant » et « Passer derrière » déplacent la personne choisie entière.
- **Équipements** : l’équipement ajouté est choisi ; Tourner, Retourner (chaise de profil, équipement incliné), Devant les personnes et Retirer agissent sur lui. La chaise retournée garde son dossier de l’autre côté, aussi après « Retourner le dessin ».
- **Clavier** : flèches de 1 % du cadre (5 % avec Maj), `[` et `]` pour l’articulation précédente ou suivante, Échap, Suppr, R et Maj+R, Ctrl+Z et Ctrl+Maj+Z ; résumé dans « Raccourcis » (onglet Options).
- **Ouverture et fermeture** : l’éditeur vient à l’écran avec le focus sur le dessin ; le focus revient au bouton « Retoucher le schéma » à la fermeture. Quitter avec des changements (Annuler, autre page) demande confirmation ; « Enregistrer » reste désactivé tant que le dessin n’a pas changé.

## 0.8.3 : 8 décembre 2026

- **Éditeur à la place du schéma** : pendant la retouche, l’éditeur remplace les visuels de la fiche ; sur ordinateur, le dessin reste visible à gauche des réglages.
- **Schéma pleine largeur** sur téléphone (il n’est plus limité à 320 px).
- **Bouton « Défaut »** dans l’éditeur : chaque personne debout, de profil, côte à côte ; les équipements restent.

## 0.8.2 : 8 décembre 2026

- **Schéma centré** dans son encart quand l’illustration voisine est plus haute.
- **Schéma à dessiner** pour les figures et les formes du corps sans illustration ni schéma : un schéma de départ (la base allongée, jambes vers le haut, la voltige debout à côté) s’ouvre dans l’éditeur ; enregistré, il s’exporte avec les schémas retouchés et `scripts/appliquer-schemas.mjs` l’ajoute comme nouvelle pose.

## 0.8.1 : 6 décembre 2026

- **39 illustrations régénérées** depuis les poses corrigées de la spec 033 (dos courbé, prises, sens du corps), dont les 6 nouvelles figures, relues une à une.
- **Whale refaite** : la base, jambes inclinées, tient les chevilles bras tendus au-dessus de la tête ; la voltige est tendue et cambrée entre ses pieds et ses mains.

## 0.8.0 : 6 décembre 2026

- **Vue du schéma** (spec 036) : profil, face ou dessus, choisie dans l’éditeur ; changer de vue redessine la position à partir des mêmes angles, à ajuster à la main.
- **Équipements** : tapis, mur, bloc, chaise, sangle et coussin, à ajouter, déplacer, redimensionner, tourner, passer devant ou derrière les personnes, ou retirer ; ils sont dans l’export des schémas retouchés et dans les références des illustrations.

## 0.7.0 : 6 décembre 2026

- **Retoucher un schéma dans la fiche** (spec 035) : chaque membre pivote autour de son articulation, qui reste fixe ; chaque pied et chaque main se règle à part ; la tête se tourne vers le dos ; une personne se déplace et tourne entière. Les articulations restent dans leur amplitude ; celles des poses déjà au-delà sont signalées en rouge.
- **Calques** : monter ou descendre une personne, ou une seule partie (bras, jambe, tête, corps).
- **Réglages, « Schémas retouchés »** : export (pour reporter les poses dans la bibliothèque et refaire leurs illustrations par l’IA locale), import, effacement ; les retouches sont aussi dans la sauvegarde complète.
- **Poses gainées et cambrées, dos courbé** (spec 033) et **recherche par appuis « Écarter »** (spec 034).

## 0.6.4 : 6 décembre 2026

- **Schémas plus justes** (suite de la spec 031) : quatre paires de figures qui avaient le même dessin sont séparées (Foot to Hand en bras courts, Bird to Handstand on Palms en équerre, Handstand on Ankles, Reverse Star Variation) ; les bras de la base levés sans rien tenir passent au sol (Thrones, Tuck Sit, Kneeling on Feet) ; de profil, un petit nez dit dans quel sens regarde chaque personne.
- **Deux illustrations régénérées** (Foot to Hand, Bird to Handstand on Palms).
- **Consignes réécrites** pour Two Bases One Flyer Shoulderstand on Hands, Foot to Hand et Airplane.
- Tests automatiques : chaque partenaire touche le groupe, et deux figures n’ont pas le même dessin.

## 0.6.3 : 6 décembre 2026

- **29 schémas corrigés** après la revue de toutes les poses (spec 031) : 11 faux refaits (Baleine, High Flying Whale, Bat, Resting Bat et Paschimo, qui partageaient le même dessin, Airplane, Seated Forward and Backbend, Double Wheel, deux chandelles, Titibasana on Hands) et 18 approximatifs corrigés (appuis, position des bras de la base, Thigh Stand en fente, lisibilité).
- **28 illustrations régénérées** depuis les poses corrigées et relues une à une, dont 4 figures qui n’en avaient pas (Baleine, Double Wheel, Seated Forward and Backbend, Standing Back-to-Back Forward Fold) ; Resting Bat garde son pictogramme.
- Two Bases One Flyer Shoulderstand on Hands : description corrigée d’après sa source (chandelle sur deux bases allongées).

## 0.6.2 : 6 décembre 2026

- **Recherche en français et en anglais, partout** (bibliothèque, recherche, Atelier, mode classe, plans de cours) : « bird » trouve Oiseau en tête, « throne » trouve Trône, « oiseau sur les mains » trouve Bird on Hands, « étoile inversée » trouve Reverse Star. Un nom ou un alias exact passe en premier, et les mots se cherchent dans n’importe quel ordre.
- **Mode classe plus clair** : le déroulé de la séance s’affiche sous l’étape en cours, chaque étape se projette d’un geste. En séance improvisée, chaque figure se retire, se réordonne (poignée à glisser, clavier ou flèches) et la liste survit à un rechargement de l’onglet.
- **Terminer la séance** : un bouton à la fin du déroulé, et à la dernière étape à la place de « Suivant » ; la vue projetée affiche « Séance terminée » et un remerciement, puis on revient au cours.
- **Modèles de cours réécrits** : titres et consignes détaillés (tour de parole d’ouverture et valeur du mois, échauffement avec jeu en option, cinq figures avec les points clés par rôle, enchaînement final, massage, tour de parole de clôture ; pour parent et enfant, présentation des rôles, échauffement en jeu, figures de base avec variantes).
- Les massages et les positions s’affichent par leur nom dans les plans de cours.

## 0.6.1 : 6 décembre 2026

- Chaque fiche illustrée indique que l’illustration est générée par une IA locale, relue avant publication.

## 0.6.0 : 6 décembre 2026

- **Accueil plus chaleureux** : une accroche avec l’illustration entière (elle était recadrée et coupait les têtes), la figure du jour illustrée, des raccourcis en tuiles. Les illustrations des autres pages ne sont plus recadrées non plus.
- **Bibliothèque plus simple à filtrer** : le type d’entrée devient un sélecteur avec les nombres ; les filtres se replient derrière un bouton et chaque filtre actif reste visible en pastille retirable ; le tri (nom, niveau, famille) rejoint le choix grille ou liste ; un cœur sur chaque carte pour les favoris ; les cartes montrent l’illustration quand elle existe.
- **Familles dans la fiche** : la longue liste des familles quitte les filtres ; chaque fiche propose les figures proches de la même famille et un lien vers toute la famille.
- **Mode classe** : les massages et les positions s’affichent enfin dans la vue projetée ; la vue projetée montre l’illustration, passe en plein écran (bouton, F ou double-clic) et cache le pointeur ; l’écran reste allumé ; le présentateur voit si la vue projetée est ouverte ; « Projeter sur cet écran » passe en plein écran ; sur téléphone, seul ce mode est proposé.
- **Cours** : une page « Cours » dans le menu, à venir et passés ; les cours à venir se réorganisent en glissant (le cours prend le créneau où on le pose) ; chaque cours se supprime directement, avec « Annuler ».
- **Quatre modèles de cours remplis** : débutant, intermédiaire et avancé (2 h : tour de parole et valeur du mois, échauffement avec jeu en option, cinq figures, enchaînement final, massage, mot de la fin) et parent et enfant (1 h : présentation de l’acroyoga et des rôles, échauffement ludique, cinq figures de base avec variantes, mot de la fin).
- **Lien vers les projets perso** dans la barre du haut.

## 0.5.2 : 5 décembre 2026

- **Illustrations** : 93 nouvelles figures illustrées, relues une à une (104 en tout) ; les autres gardent leur pictogramme.
- Le script de publication des illustrations écrit `relues.json` avec des fins de ligne LF.

## 0.5.1 : 5 décembre 2026

- **Espace enseignant plus pratique** : sur téléphone, « Enseigner » devient un onglet en mode enseignant (Progrès passe dans Plus) ; l’accueil s’ouvre sur le prochain cours avec « Dérouler » et « Préparer », puis des raccourcis (élèves, mode classe, cycles, documents) ; chaque groupe montre son prochain cours ; nouveau cycle sur demande, cours passés repliés. Un cours s’ouvre sur l’appel le jour même, et ses informations se replient une fois le plan commencé.
- **Poses corrigées** : Baleine et High Flying Whale (voltige cambrée face au ciel, haut du dos sur les pieds de la base), Temple (avant-bras qui se rejoignent), Double Child’s Pose (bras qui traversait le sol).
- **Bibliothèque** : en grille, les cartes d’une même rangée ont la même hauteur.

## 0.5.0 : 5 décembre 2026

Spec 006 (schémas, animation, éditeur) et lot 4 (toutes les familles saisies, à relire).

- **Animation des transitions** (spec 006) : la silhouette passe d’une figure à l’autre, lecture, pause, image par image et vitesse (×0,25 à ×1), toujours marquée « Animation indicative » et jamais lancée seule. Dans le lecteur : schéma animé depuis la figure précédente, boucle d’une seule étape, ralenti. En mode classe : la vue projetée anime chaque passage.
- **Éditeur de pose** (`/editeur`) : articulations à faire glisser au doigt, à la souris ou au clavier (flèches, Maj : par 5), longueurs des membres toujours justes, pieds et mains aimantés sur l’autre personne, membres liés, grille, miroir, annuler et rétablir, aperçu à 24, 48 et 96 px, gabarits. Il sert au schéma des figures personnelles et aux contributions.
- **Planche des pictogrammes** (`/planche`) : toutes les poses par famille, en silhouette ou en deux tons.
- **Lot 4** : 133 poses (125 figures et 8 formes du corps), dans toutes les familles ; consignes par rôle, parade et erreurs fréquentes pour ces 125 figures, statut « complète », imprimées sur la fiche pédagogique. Une pose seulement quand la description dit où sont les appuis : les figures connues seulement par une vidéo passent « nom seul » (hors du tirage, dans la file des contributions). Tout reste « à relire » par une personne qui enseigne.
- **Couleur des groupes** (spec 017) : six couleurs, en pastille et en toutes lettres.
- **Source à remplacer** (spec 024) : le contrôle hebdomadaire des liens écrit les liens morts, republie l’appli, et la fiche les signale.
- Réglages : toute la ligne d’un interrupteur se touche ; interrupteurs de 44 px au doigt.
- Qualité : 110 tests unitaires (poses valides, animation sans saut pour toutes les paires, parade des figures de niveau 3), parcours Playwright de l’éditeur au clavier, axe-core sans violation.

## 0.4.0 : 5 décembre 2026

Revue de l’interface, écran par écran, testée à 320 px avec des données remplies.

- **Bibliothèque** : sur téléphone, les types défilent sur une ligne, les filtres se replient derrière « Filtres » (avec le nombre de filtres actifs) et une seule recherche reste à l’écran ; « Tout » montre les figures d’abord, les bases à la fin.
- **Fiche** : l’action principale (« Commencer un enchaînement ici », « Jouer en boucle ») passe en tête, puis Favori, Partager et Carte ; trois autres noms puis « + N autres » ; illustration et schéma en bascule sur téléphone ; un seul encadré pour plusieurs avertissements ; une transition montre sa position de départ et d’arrivée ; « Supprimer cette figure » en bas de page.
- **Accueil** : « Prochain cours » et « Reprendre » d’abord pour qui pratique déjà ; la carte « Avant de voler » disparaît une fois lue ou fermée ; l’illustration n’est plus recadrée sur grand écran.
- **Pratiquer** : « Mes enchaînements » en tête, trois départs en tuiles (nouvel enchaînement, tirage, carte).
- **Tirage au sort** : le résultat d’abord, les réglages repliés dessous.
- **Atelier** : une étape tient sur une ligne, monter, descendre et retirer passent dans un menu ; « Lancer dans le lecteur » avant « Partager ».
- **Réglages** : interrupteurs à droite de leur libellé ; **Duo** : le surnom avant le QR code ; **Médias** : plus de tuiles vides ; **Données** : « Demander à garder les données » ; **Aide** : chevron sur les questions ; **Journal** : l’export CSV rejoint les statistiques.
- **Progrès** : cartes des prochaines étapes allégées ; **groupe et élève** : la suppression quitte la rangée d’actions, en bas de page avec son nom ; **carte** plus haute sur téléphone, avec le nom des positions les plus reliées vues de loin ; **lexique** : thèmes en pastilles séparées.
- Partout : cibles de 44 px au doigt (interrupteurs, onglets, liens en liste, menus), pluriels justes en français et en anglais, libellés sur deux lignes lisibles, onglets du bas lisibles à 320 px.
- Qualité : 92 tests unitaires (dont les pluriels), parcours Playwright à 320, 390 et 1440 px, axe-core sans violation.

## 0.3.0 : 5 décembre 2026

- **Figures personnelles** (spec 003) : créez vos propres figures (noms français et anglais, autres noms, famille, prise, niveau, inversion, description, consignes par rôle, sources) et reliez-les à la bibliothèque (prérequis, d’où venir, où aller ensuite). Elles ont leur fiche, apparaissent dans la bibliothèque avec le filtre « Mes figures », sur la carte près de leurs voisines, dans l’atelier et le lecteur, partent avec la sauvegarde et se partagent par lien : le lien ne porte que la figure, sans identifiant, date ni donnée personnelle.
- Base Dexie v4 : table des figures personnelles.
- Qualité : 89 tests unitaires, parcours Playwright de création, de partage et de suppression d’une figure personnelle.

Reste à faire (specs validées, voir le statut en tête de chacune) : éditeur et animation des schémas (le schéma d’une figure personnelle en dépend), écran de saisie et de relecture, vue calendrier des cycles, couleur des groupes.

## 0.2.0 : 5 décembre 2026

Les trois lots des specs validées, publiés sur <https://gharel.github.io/acro/>.

- **Carte des figures** : toutes les positions et leurs passages, zoom, filtre par niveau, figures acquises, chemin le plus court et « En faire un enchaînement ».
- **Atelier** : glisser-déposer des étapes à la souris, au doigt et au clavier ; **washing machines** prêtes à jouer en boucle.
- **Bibliothèque** : recherche par appuis, filtre par statut personnel, filtres enregistrés ; **mode contributeur** pour compléter les entrées « nom seul ».
- **Vitrine** au premier passage et note « Quoi de neuf » après chaque mise à jour.
- **Lexique** français-anglais (33 termes), **quiz** expliqués en séries de 10, **cartes à retourner** avec répétition espacée.
- **Minuteur** d’intervalles plein écran et **journal** de séance complet (calendrier, série de semaines, statistiques, douleurs à part, export CSV).
- **Partenaires**, **Duo** par QR code ou lien (sans serveur, sans donnée personnelle) et **jam** avec groupes équilibrés et rotations minutées.
- **Vidéos et photos personnelles** : ralenti, image par image, miroir, boucle A-B, zoom, marqueurs, comparaison côte à côte. Rien ne quitte l’appareil.
- **Espace enseignant** (mode à activer dans Réglages) : groupes, élèves, appel, évaluations rapides, vue d’un élève, import et export CSV, verrouillage par code local, export chiffré, effacement d’un élève en un geste.
- **Plans de cours** par blocs avec modèles, contrôles (durée, niveau, prérequis, sécurité), cycles et duplication, après le cours et report des blocs non faits, export Markdown et `.ics`.
- **Mode classe** : vue présentateur et vue projetée synchronisées, écran unique, minuteur du bloc, rappel sécurité, rotations depuis l’appel, clavier et télécommande.
- **Documents imprimables** : fiche pédagogique, planche, enchaînement, plan de cours, cycle, aide-mémoire du lexique, feuille élève, bilan, attestation, feuille de présence.
- CI : contrôle hebdomadaire des liens des sources.
- Qualité : 85 tests unitaires, parcours Playwright à 320, 390 et 1440 px en clair et en sombre, en français et en anglais, axe-core sans violation.

Reste à faire (specs validées, voir le statut en tête de chacune) : éditeur et animation des schémas, écran de saisie et de relecture, vue calendrier des cycles, couleur des groupes.

## 0.1.0 : 5 décembre 2026

Première version de l’appli, publiée sur <https://gharel.github.io/acro/>.

- **Bibliothèque** de 2 227 entrées sourcées, en français et en anglais : 260 figures, 1 247 washing machines, 320 transitions, 85 pops et whips, 254 exercices, les bases (rôles, formes du corps, notions partagées, solaire et lunaire) et 16 techniques de massage. Recherche tolérante aux accents et aux fautes de frappe, filtres par type, famille, niveau, pratique, inversion, favoris.
- **Fiche** de chaque entrée : noms, famille, prise, niveau indicatif, avertissements (inversion, niveau 3 ou plus, pops et whips, massage), schéma ou illustration, d’où venir et où aller ensuite, statut par rôle, notes, sources et vidéo.
- **Pratiquer** : atelier d’enchaînement guidé par les transitions connues (contrôle des trous, plus court chemin), tirage au sort reproductible par graine, partage par lien et QR code, séances types solaire, lunaire et mixte, échauffement court.
- **Lecteur de séance** plein écran : annonce à voix haute, minuteur, écran gardé allumé, touches du clavier et du casque, journal de la séance.
- **Progrès** par rôle et par statut, prochaines étapes d’après les prérequis, objectif.
- **Apprendre** : « Avant de voler », les rôles, les formes du corps, les notions partagées, l’acroyoga solaire et lunaire, le massage.
- **Données** sur l’appareil seulement : export et import vérifiés, effacement confirmé, rappel de sauvegarde, stockage persistant.
- **Illustrations** : 20 pictogrammes et schémas tracés par le code ; 24 illustrations au style éditorial dessinées par une IA locale à partir des poses d’Acro et relues une à une.
- Appli installable et hors ligne, thème clair, sombre ou système, interface en français et en anglais.
- Qualité : 26 tests unitaires, parcours Playwright à 320, 390 et 1440 px en clair et en sombre, en français et en anglais, axe-core sans violation.

Reste à faire (specs validées) : carte des figures, éditeur et animation des schémas, glisser-déposer dans l’atelier, filtres enregistrés et recherche par appuis, écran de saisie et de relecture, vitrine séparée, lexique et quiz, Duo et jam, médias personnels, espace enseignant.
