// « Quoi de neuf » (specs 025 et 026) : ce qui change à chaque version, montré une fois sur l’accueil après la mise à jour.
import type { Bilingue } from './types';

export interface Nouveautes {
  version: string;
  fonctions: Bilingue[];
}

/** La plus récente en premier. */
export const NOUVEAUTES: Nouveautes[] = [
  {
    version: '0.2.0',
    fonctions: [
      { fr: 'Carte des figures : toutes les positions, leurs passages et le chemin le plus court de l’une à l’autre.', en: 'Figure map: every position, its transitions and the shortest path from one to another.' },
      { fr: 'Washing machines prêtes à jouer en boucle, depuis Pratiquer ou leur fiche.', en: 'Washing machines ready to play on a loop, from Practice or their page.' },
      { fr: 'Atelier : les étapes se rangent en les faisant glisser, au doigt, à la souris ou au clavier.', en: 'Workshop: reorder steps by dragging them, by touch, mouse or keyboard.' },
      { fr: 'Bibliothèque : recherche par appuis (« qui touche quoi »), filtre par statut et filtres enregistrés.', en: 'Library: search by contact points (“who touches what”), filter by status and saved filters.' },
      { fr: 'Mode contributeur pour compléter les entrées qui n’ont qu’un nom.', en: 'Contributor mode to complete the entries that only have a name.' },
    ],
  },
];

/** Note à montrer : celle de la version en cours, si elle n’a pas encore été vue. */
export function noteAMontrer(version: string, vue: string | null): Nouveautes | null {
  const n = NOUVEAUTES.find((x) => x.version === version);
  return n && vue !== version ? n : null;
}
