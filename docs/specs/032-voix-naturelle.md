# 032 : voix de lecture naturelle

Statut : **brouillon** du 6 décembre 2026, à valider. Prochaine étape (lot 5). Complète la spec 011 (lecteur de séance).

## Pourquoi

La voix du lecteur, de la jam et des cartes est jugée **très robotique**. Aujourd’hui, `src/lib/voix.ts` confie tout à la synthèse vocale du navigateur et prend la **première voix locale** de la langue, sans regarder sa qualité. Sur Windows, c’est souvent la plus ancienne voix du système. S’y ajoutent deux défauts qui accentuent l’effet machine :

- **Les noms anglais sont lus avec l’accent français** : la plupart des figures gardent leur nom anglais (« Front Bird », « Reverse Star »), et une voix française les écorche.
- **Le texte est envoyé d’un bloc** (« Tour 2 sur 5. Défi du tour : … »), sans pause ni ponctuation pensée pour l’oral.

## Pistes comparées

| Piste | Qualité | Hors ligne | Limites |
|---|---|---|---|
| **A. Mieux choisir la voix du navigateur** : classer les voix (« Natural », « Neural », « Enhanced », « Premium », « Google »…), proposer le choix et un essai dans les réglages | Bonne sur iPhone et Mac (voix « améliorées » à télécharger dans le système), correcte sur Android, inégale sur Windows | Oui pour les voix locales | Les voix « Online (Natural) » d’Edge envoient le texte à un service en ligne : **exclues** (aucun service externe, ADR 0005) |
| **B. Lire chaque nom dans sa langue** : couper la phrase, nom anglais lu par une voix anglaise, le reste par une voix française | Gain net sur les noms | Oui | Changement de voix audible au milieu de la phrase |
| **C. Voix enregistrées à l’avance** par une synthèse neuronale **locale** (Kokoro 82M, licence Apache 2.0, ou Piper, voix à licence libre), générées sur ce PC comme les illustrations, écoutées puis publiées en fichiers audio | Très naturelle, la même sur tous les appareils | Oui, une fois les fichiers en cache | Seulement pour les textes connus d’avance ; poids à maîtriser ; chaque fichier à écouter avant publication |
| D. Synthèse neuronale dans l’appli (modèle chargé dans le navigateur) | Très naturelle | Oui | Modèle de 80 Mo et plus, lent sur téléphone ; contraire à la règle « jamais d’IA dans l’appli » : **écartée** |

## Choix proposé

**A + B tout de suite, C ensuite** pour les textes fixes.

1. **A et B (v0.7)** : classement des voix locales, choix de la voix française et de la voix anglaise dans les réglages avec un bouton « Écouter », vitesse par défaut à 0,95. Les noms de figures sont lus dans leur langue d’origine. Les phrases sont découpées avec de courtes pauses (une demi-seconde entre l’annonce et le nom).
2. **C (v0.8)** : fichiers audio pré-enregistrés pour ce que le lecteur dit le plus :
   - les annonces fixes (« À vous », « Changez de partenaire », « Dernier tour », décompte « 3, 2, 1 », fin de séance) ;
   - le nom de chaque figure posée, dans les deux langues ;
   - les consignes courtes des séances types.

   Les textes libres (figures personnelles, notes, cours écrits par l’enseignant) restent lus par la voix du navigateur.
3. **Téléchargement** : les fichiers ne sont pas tous mis en cache à l’installation. Un réglage « Voix naturelle hors ligne » télécharge le paquet d’une langue en indiquant son poids (cible : moins de 15 Mo par langue en Opus 24 kbit/s). Sans paquet, le lecteur précharge les fichiers d’une séance au moment de la lancer, ou se rabat sur la voix du navigateur.

## Ce que ça fait

- **Réglages, section Voix** : voix française, voix anglaise (liste classée, la meilleure présélectionnée), vitesse, bouton « Écouter » sur une phrase type (« Suivante : Oiseau »). Une aide indique comment installer une voix de meilleure qualité dans le système (iPhone, Mac, Android, Windows).
- **Lecteur, jam, minuteur, cartes** : passent tous par le même module `voix.ts`, qui choisit le fichier enregistré quand il existe, sinon la synthèse du navigateur avec la voix réglée.
- **Lecture d’une figure** : nom dans sa langue, puis, si le réglage le demande, la consigne courte.

## Ce que ça ne fait pas

Pas de voix d’un service en ligne, pas de voix clonée ni de voix d’une personne réelle, pas de musique, pas de commande vocale (spec 011).

## Données

- Réglages Dexie : `voixFr`, `voixEn` (nom de la voix du système), `vitesseVoix` (déjà là), `paquetVoix` (langues téléchargées). Pas de nouvelle table, donc pas de nouvelle version de la base.
- Fichiers : `public/voix/{fr,en}/{id}.opus` et `public/voix/index.json` (texte, durée, date d’écoute). Script de génération dans `scripts/voix/` qui écrit les fichiers à partir des noms et des annonces, puis la liste à écouter.

## Sécurité de la pratique

Les annonces de sécurité (« Parade en place », rappel d’une figure à inversion) restent prioritaires : elles coupent la phrase en cours et ne sont jamais accélérées.

## Vérification

- Tests unitaires : classement des voix (une voix « Natural » locale passe devant une voix standard, une voix en ligne est écartée), découpage d’une phrase en morceaux par langue, choix du fichier enregistré puis repli sur la synthèse.
- E2E : réglage de la voix conservé après rechargement ; le lecteur annonce l’étape suivante sans erreur quand la synthèse est absente.
- Écoute à la main sur iPhone (Brave), Android et Windows ; chaque fichier enregistré est écouté avant publication, comme les illustrations.
- Tests muets : aucune voix ni aucun son quand `navigator.webdriver` est vrai (la voix de Windows passe outre `--mute-audio`), comme dans Acro, Braise, Horizon et Teatime.
