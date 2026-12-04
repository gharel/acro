# 030 : illustrations des figures et des pages

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1 (chaîne et figures du lot 1), puis chaque famille avec sa saisie.

**Choix du 5 décembre 2026** : les deux méthodes combinées. Le **code** trace les pictogrammes et les schémas (exacts, légers, animables, imprimables) ; l’**IA locale** (InvokeAI et FLUX.3 Klein, sur ce PC) redessine chaque pose en style **éditorial** (style 7 de la planche : aplats doux, grain d’impression). Ces illustrations restent en **image matricielle WebP** (768 px pour une figure, 1024 px pour une page, 15 à 175 ko) : la vectorisation abîmait le grain qui fait le style.

Relecture : chaque image est regardée une par une ; une pose fausse (appui mal placé, membre en trop, forme qui n’est pas celle nommée) est refusée et régénérée avec une autre graine, ou laissée au seul pictogramme. Les images acceptées sont publiées par `docs/illustrations/publier.py`, qui écrit `public/illustrations/relues.json` (graine, style, date de relecture). En v0.1.0 : 23 illustrations relues (11 figures, 8 formes du corps et 4 pages) ; *Shoulder sit* refusée trois fois (on croit voir quatre bras), laissée au pictogramme.

## Pourquoi

Les pictogrammes en bâtons ont été jugés trop simplistes. Acro a besoin d’illustrations qui donnent envie, montrent des corps crédibles et restent exactes : en acroyoga, un pied mal placé sur un dessin est une consigne fausse.

## Méthodes comparées

| Méthode | Ce qu’elle donne | Limites |
|---|---|---|
| **Code** : corps en volume tracés à partir de la pose (`docs/pictos/corps.mjs`) | Pose exacte, homogène, 3 à 6 Ko, hors ligne, animable (spec 006), modifiable dans l’éditeur | Style simple, peu d’expression |
| **IA locale guidée par la pose** : FLUX.3 Klein dans Invoke (RTX 5080, déjà installé), image de référence tirée du code, puis vectorisation vtracer | Vraie illustration (tenues, galbe, ambiance), pose respectée, rien n’est envoyé en ligne, environ une minute par image | Chaque image doit être relue (mains, pieds, contacts) ; ne s’anime pas ; licence du modèle à vérifier avant publication |
| **IA locale, autres styles** (trait fin, silhouette) | Essais du 5 décembre | Trait fin cassé et trop maigre ; la silhouette recopie la référence au lieu de dessiner un corps : écartés |
| **IA en ligne gratuite sans compte** (Pollinations) | Rapide à essayer | Essai du 5 décembre : pose fausse, filigrane, deuxième demande refusée (paiement demandé) ; écartée |

## Proposition : les deux méthodes, chacune à sa place

- **Code** pour tout ce qui doit être exact, petit ou animé :
  - pictogrammes des listes (style 1, silhouette pleine) ;
  - schéma de la fiche et carte des transitions (style 2, deux tons) ;
  - animation des transitions (spec 006) et éditeur ;
  - impression en noir et blanc (style 3, trait et aplat).
- **IA locale guidée par la pose** pour ce qui doit donner envie :
  - grande illustration de chaque fiche (style 4, illustration plate) ;
  - pages Les bases, Solaire, Lunaire, Massage (spec 027 à 029) ;
  - accueil et vitrine (spec 025), en style éditorial si retenu (style 7).

## Chaîne de production (une fois le style choisi)

1. La pose de la figure (même saisie que le schéma) est rendue en image de référence : base en bleu, voltige en orange, contacts qui se touchent.
2. `scripts/illustrer.py` envoie la référence et une consigne de style fixe à Invoke (serveur local), avec une graine fixe pour pouvoir refaire la même image.
3. L’image est vectorisée par vtracer : fond presque blanc ramené au blanc puis retiré, aplats tracés sans réduire la palette (la quantification délavait les couleurs). La palette d’Acro (framboise, prune, peau, neutres) est imposée par la consigne de style.
4. Une planche par famille est relue : contacts, mains, pieds, anatomie. Une image refusée est refaite avec une autre graine, ou la pose est corrigée.
5. Les SVG relus vont dans `src/assets/illustrations/` avec le statut « illustration relue ». L’appli n’appelle jamais d’IA : tout est préparé avant la publication.

Prototype de la chaîne (essais du 5 décembre) : `docs/illustrations/` (`refs.mjs`, `generer.py`, `vectoriser.py`, SVG d’essai dans `essais/`).

## Ce que ça ne fait pas

- Pas d’image reprise d’une banque d’images, d’un site ou d’un manuel.
- Pas de visage réaliste ni de personne reconnaissable : personnages sans visage, morphologies et carnations variées.
- Pas de génération dans l’appli ni de service en ligne.

## Données

`illustration` sur chaque entrée : chemin du SVG, graine, version de la consigne, statut (`à faire`, `à relire`, `relue`). Consignes de style versionnées dans `scripts/styles.json`.

## Vérification

Tests :

- chaque figure du lot a son pictogramme et son schéma tracés par le code ;
- chaque illustration publiée a le statut « relue » ;
- poids d’une illustration inférieur à 60 Ko ;
- contraste des aplats sur fond clair et sombre ;
- planche complète relue avant chaque version.
