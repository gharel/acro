# 027 : comprendre l’acroyoga (rôles, formes du corps, notions partagées)

Statut : validée le 5 décembre 2026, **codée** (v0.1.0). Lot 1 (rôles et notions), lot 2 (formes du corps avec exercices et quiz).

## Pourquoi

Avant la première figure, il faut savoir qui fait quoi, comment placer son corps et dans quel esprit on pratique. Les applis existantes passent directement aux figures ; Acro commence par ces bases, utiles à la personne qui débute comme à celle qui enseigne.

## Ce que ça fait

Une section « Les bases » dans l’onglet Apprendre, en trois pages, chacune sourcée (`docs/inventaire/notions.json`).

- **Les rôles** : base, voltige, parade, et les rôles que les sources nomment en plus (parade technique, par exemple).
  - Pour chacun : ce que fait la personne, ses responsabilités, les erreurs fréquentes, une illustration.
  - Les noms sont sans genre (« la base », « la voltige », « la parade »).
  - Lien vers la progression par rôle (spec 012).
- **Les formes du corps** : straddle (jambes écartées), pike (carpé), tuck (groupé), hollow (creux), arch (cambré), planche gainée, étoile, et les autres formes relevées.
  - Pour chacune : nom anglais et nom français, définition courte, deux à quatre consignes, une illustration de la forme seule.
  - Les figures où on la retrouve : Star pour le straddle, Folded Leaf pour le pike, etc.
  - Les exercices qui la préparent (spec 009).
  - Le nom de la forme est un lien partout où il apparaît dans une fiche (« jambes en straddle »).
- **Les notions partagées** : confiance, communication (mots convenus « prêt », « monte », « descends », « stop »), consentement, bienveillance, jeu et plaisir, sécurité, présence et respiration, gratitude, communauté.
  - Pour chacune : une explication en deux ou trois phrases, des conseils pratiques, la source.
  - Les mots convenus sont repris dans le rappel de sécurité (spec 016) et le lecteur (spec 011).
- **Quiz** (spec 008) : reconnaître une forme sur son illustration, associer un rôle à une responsabilité, retrouver le mot convenu.
- **Enseigner** : chaque page s’imprime en fiche (spec 020) et se projette en mode classe (spec 019), pour la première séance d’un cycle.

## Ce que ça ne fait pas

- Pas de charte de valeurs au nom d’une école ou d’une marque : les notions sont décrites avec leurs sources, sans s’approprier un texte.
- Pas de conseil médical.

## Données

`src/data/notions.ts` : `roles`, `formes`, `notions`, chacun avec `en`, `fr`, définitions FR et EN, consignes, `figures` (identifiants), `exercices` (identifiants), `sources`, `illustration`.

## Sécurité de la pratique

La page des rôles rappelle que la parade est un rôle à part entière, obligatoire pour les inversions et les figures de niveau 3 ou plus.

## Vérification

Tests :

- chaque forme, rôle et notion a ses textes FR et EN et au moins une source ;
- chaque lien vers une figure ou un exercice pointe vers une entrée existante ;
- quiz jouable de bout en bout ;
- axe-core sans violation, lisible à 320 px.
