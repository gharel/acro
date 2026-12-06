// « Quoi de neuf » (specs 025 et 026) : ce qui change à chaque version, montré une fois sur l’accueil après la mise à jour.
import type { Bilingue } from './types';

export interface Nouveautes {
  version: string;
  fonctions: Bilingue[];
}

/** La plus récente en premier. */
export const NOUVEAUTES: Nouveautes[] = [
  {
    version: '0.8.1',
    fonctions: [
      {
        fr: '39 illustrations redessinées d’après les schémas corrigés, et Whale refaite.',
        en: '39 illustrations redrawn from the corrected diagrams, and Whale redone.',
      },
    ],
  },
  {
    version: '0.8.0',
    fonctions: [
      {
        fr: 'Éditeur de schéma : vue de profil, de face ou de dessus.',
        en: 'Diagram editor: side, front or top view.',
      },
      {
        fr: 'Tapis, mur, bloc, chaise, sangle et coussin à placer dans le schéma.',
        en: 'Mat, wall, block, chair, strap and cushion to place in the diagram.',
      },
    ],
  },
  {
    version: '0.7.0',
    fonctions: [
      {
        fr: 'Retouchez un schéma depuis sa fiche : membres, pieds, mains, tête et calques, exportables depuis les Réglages.',
        en: 'Touch up a diagram from its page: limbs, feet, hands, head and layers, exportable from Settings.',
      },
      {
        fr: 'Poses gainées ou cambrées, et recherche par appuis qui sait écarter une prise.',
        en: 'Hollow or arched poses, and a contact search that can exclude a grip.',
      },
    ],
  },
  {
    version: '0.6.4',
    fonctions: [
      {
        fr: 'Schémas plus lisibles : sens du corps visible, figures voisines mieux distinguées.',
        en: 'Clearer diagrams: facing direction visible, similar poses better told apart.',
      },
      {
        fr: 'Consignes revues pour trois figures, dont Foot to Hand.',
        en: 'Instructions revised for three poses, Foot to Hand included.',
      },
    ],
  },
  {
    version: '0.6.3',
    fonctions: [
      {
        fr: '29 schémas corrigés après une revue complète des poses, dont Baleine.',
        en: '29 diagrams fixed after a full review of the poses, Whale included.',
      },
      {
        fr: '28 illustrations redessinées à partir des poses corrigées.',
        en: '28 illustrations redrawn from the corrected poses.',
      },
    ],
  },
  {
    version: '0.6.2',
    fonctions: [
      {
        fr: 'Recherche en français et en anglais partout : « bird » trouve Oiseau, « throne » trouve Trône.',
        en: 'Search in French and English everywhere: “oiseau” finds Bird, “trône” finds Throne.',
      },
      {
        fr: 'Mode classe : déroulé visible, figures à retirer ou réordonner, bouton « Terminer la séance ».',
        en: 'Class mode: visible running order, poses you can remove or reorder, an “End the session” button.',
      },
      {
        fr: 'Modèles de cours réécrits, avec des consignes détaillées.',
        en: 'Class templates rewritten with detailed instructions.',
      },
    ],
  },
  {
    version: '0.6.0',
    fonctions: [
      {
        fr: 'Bibliothèque : type en sélecteur, filtres repliés en pastilles, tri à côté de l’affichage, cœur des favoris sur chaque carte.',
        en: 'Library: type picker, folded filters shown as chips, sorting next to the view switch, favourite heart on each card.',
      },
      {
        fr: 'Cours : une page pour les réorganiser ou les supprimer, et quatre modèles prêts (débutant, intermédiaire, avancé, parent et enfant).',
        en: 'Classes: a page to reorder or delete them, and four ready-made templates (beginner, intermediate, advanced, parent and child).',
      },
      {
        fr: 'Mode classe plus fiable : plein écran, illustrations, massages projetés.',
        en: 'More reliable class mode: full screen, illustrations, projected massages.',
      },
    ],
  },
  {
    version: '0.5.2',
    fonctions: [
      {
        fr: '93 nouvelles illustrations de figures, relues une à une.',
        en: '93 new figure illustrations, each one reviewed.',
      },
    ],
  },
  {
    version: '0.5.1',
    fonctions: [
      {
        fr: 'Espace enseignant plus direct : un onglet sur téléphone, le prochain cours en tête, l’appel ouvert le jour du cours.',
        en: 'A more direct teacher space: a tab on phones, the next class first, attendance open on the day of the class.',
      },
      {
        fr: 'Schémas corrigés (Baleine, Temple…) et cartes de la bibliothèque alignées.',
        en: 'Fixed diagrams (Whale, Temple…) and aligned library cards.',
      },
    ],
  },
  {
    version: '0.5.0',
    fonctions: [
      {
        fr: 'Les transitions s’animent : la silhouette passe d’une figure à l’autre, au ralenti si vous le voulez, dans la fiche, le lecteur et le mode classe.',
        en: 'Transitions come alive: the figure moves from one pose to the next, in slow motion if you like, on the page, in the player and in class mode.',
      },
      {
        fr: 'Consignes par rôle, parade et erreurs fréquentes pour 125 figures, avec leur schéma ; elles restent à relire par une personne qui enseigne.',
        en: 'Cues by role, spotting and common mistakes for 125 figures, with their diagram; they are still to be reviewed by a teacher.',
      },
      {
        fr: 'Éditeur de pose : dessinez le schéma de vos propres figures ; planche de tous les pictogrammes ; couleur des groupes.',
        en: 'Pose editor: draw the diagram of your own figures; sheet of every pictogram; group colours.',
      },
    ],
  },
  {
    version: '0.4.0',
    fonctions: [
      {
        fr: 'Bibliothèque plus directe sur téléphone : les types défilent sur une ligne, les filtres se replient, les figures arrivent en premier.',
        en: 'A more direct library on phones: types scroll on one line, filters fold away, figures come first.',
      },
      {
        fr: 'Fiches plus claires : action principale d’abord, illustration et schéma en bascule, une transition montre ses deux positions.',
        en: 'Clearer pages: main action first, illustration and diagram side by side or toggled, a transition shows both its positions.',
      },
      {
        fr: 'Accueil et Pratiquer : vos raccourcis passent en tête ; tirage au sort, atelier et carte plus faciles au doigt.',
        en: 'Home and Practice: your shortcuts come first; random draw, workshop and map easier by touch.',
      },
    ],
  },
  {
    version: '0.3.0',
    fonctions: [
      {
        fr: 'Vos propres figures : créez-les depuis la bibliothèque, reliez-les aux autres, retrouvez-les sur la carte et dans l’atelier.',
        en: 'Your own figures: create them from the library, link them to the others, find them on the map and in the workshop.',
      },
      {
        fr: 'Partage d’une figure par lien : seule la figure part, jamais vos notes ni vos progrès.',
        en: 'Share a figure by link: only the figure goes, never your notes or progress.',
      },
    ],
  },
  {
    version: '0.2.0',
    fonctions: [
      {
        fr: 'Carte des figures : toutes les positions, leurs passages et le chemin le plus court de l’une à l’autre.',
        en: 'Figure map: every position, its transitions and the shortest path from one to another.',
      },
      { fr: 'Washing machines prêtes à jouer en boucle, depuis Pratiquer ou leur fiche.', en: 'Washing machines ready to play on a loop, from Practice or their page.' },
      { fr: 'Atelier : les étapes se rangent en les faisant glisser, au doigt, à la souris ou au clavier.', en: 'Workshop: reorder steps by dragging them, by touch, mouse or keyboard.' },
      {
        fr: 'Bibliothèque : recherche par appuis (« qui touche quoi »), filtre par statut et filtres enregistrés.',
        en: 'Library: search by contact points (“who touches what”), filter by status and saved filters.',
      },
      { fr: 'Mode contributeur pour compléter les entrées qui n’ont qu’un nom.', en: 'Contributor mode to complete the entries that only have a name.' },
      { fr: 'Lexique français-anglais, quiz et cartes à retourner pour mémoriser.', en: 'French-English glossary, quizzes and flashcards to memorise.' },
      { fr: 'Minuteur de renforcement et journal de séance complet (lieu, partenaires, ressenti, douleurs).', en: 'Strength timer and a full session log (place, partners, how it felt, aches).' },
      { fr: 'Partenaires, Duo par QR code pour comparer vos progrès, jam avec rotations minutées.', en: 'Partners, Duo by QR code to compare progress, jams with timed rotations.' },
      { fr: 'Vos vidéos et photos : boucle A-B, image par image, ralenti, comparaison côte à côte.', en: 'Your videos and photos: A-B loop, frame by frame, slow motion, side-by-side comparison.' },
      {
        fr: 'Espace enseignant : élèves, appel, plans de cours, cycles, mode classe projeté et documents à imprimer.',
        en: 'Teacher space: students, attendance, lesson plans, series, projected class mode and printable documents.',
      },
    ],
  },
];

/** Note à montrer : celle de la version en cours, si elle n’a pas encore été vue. */
export function noteAMontrer(version: string, vue: string | null): Nouveautes | null {
  const n = NOUVEAUTES.find((x) => x.version === version);
  return n && vue !== version ? n : null;
}
