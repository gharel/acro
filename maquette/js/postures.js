// Bibliothèque des postures, des transitions et des enchaînements proposés.
// Textes à faire relire par un enseignant d'acroyoga avant publication (docs/PLAN.md, questions ouvertes).
// Écrire les textes avec des espaces ordinaires : typo() les rend insécables à l'affichage.

import { baseAllongee, BASE_JAMBES_VERTICALES, BASE_BRAS_AU_SOL } from './figures.js';

export const FAMILLES = {
  sol: { nom: 'À deux au sol', aide: 'Échauffement et premiers appuis, sans base allongée.' },
  'l-basing': { nom: 'Base allongée', aide: 'La base est allongée sur le dos (L-basing) et porte la voltige avec les jambes et les bras.' },
  therapeutique: { nom: 'Vol thérapeutique', aide: 'Des vols lents et relâchés pour la voltige, portés par une base allongée.' },
  debout: { nom: 'Base debout', aide: 'La base est debout : figures plus hautes, parade indispensable.' },
};

export const NIVEAUX = {
  1: { nom: 'Découverte', aide: 'Les figures des premières séances.' },
  2: { nom: 'Bases solides', aide: 'Après quelques séances, quand les figures de découverte sont stables.' },
  3: { nom: 'Intermédiaire', aide: 'Inversions : la voltige doit tenir une chandelle ou un poirier contre un mur.' },
  4: { nom: 'Avancé', aide: 'Équilibres hauts, avec une parade expérimentée et un enseignant.' },
};

export const ROLES = {
  base: { nom: 'Base', aide: 'Porte, au sol ou debout.' },
  voltige: { nom: 'Voltige', aide: 'Est portée (flyer, en anglais).' },
  duo: { nom: 'À deux', aide: 'Les deux partenaires font la même chose.' },
};

const debout = (bassin, tete = 90) => ({
  bassin, tronc: 90, tete,
  jambes: [{ cuisse: 270, tibia: 270, pied: 0 }, { cuisse: 271, tibia: 271, pied: 1 }],
});
const BASE_BRAS_LEVES = [{ bras: 90, avant: 90 }, { bras: 91, avant: 91 }];
const BASE_GENOUX_PLIES = [{ cuisse: 60, tibia: -70, pied: 0 }, { cuisse: 62, tibia: -68, pied: 2 }];

export const POSTURES = [
  {
    id: 'bateau-a-deux', nom: 'Bateau à deux', anglais: 'Double boat', famille: 'sol', niveau: 1, roles: ['duo'],
    resume: 'Assis face à face, les deux partenaires joignent les plantes de pied et se tiennent les mains, jambes tendues vers le ciel.',
    contacts: ['Plantes de pied l’une contre l’autre', 'Mains dans les mains'],
    entree: [
      'Asseyez-vous face à face, genoux pliés, pieds contre pieds, mains dans les mains.',
      'Montez une jambe puis l’autre en gardant les pieds collés.',
      'Tendez les jambes et redressez le dos.',
    ],
    consignes: { duo: ['Dos long, poitrine ouverte.', 'Tirez doucement sur les mains pour rester droits.'] },
    attention: ['Gardez les genoux pliés si l’arrière des cuisses tire trop.'],
    prerequis: [],
    figure: {
      base: { bassin: [46, 88.5], tronc: 110, tete: 100, jambes: [{ cuisse: 65, tibia: 65, pied: 65 }, { cuisse: 67, tibia: 67, pied: 67 }], bras: [{ cible: [62, 66], pli: -1 }, { cible: [62, 66], pli: -1 }] },
      voltige: { bassin: [78, 88.5], tronc: 70, tete: 80, jambes: [{ cuisse: 115, tibia: 115, pied: 115 }, { cuisse: 113, tibia: 113, pied: 113 }], bras: [{ cible: [62, 66], pli: 1 }, { cible: [62, 66], pli: 1 }] },
    },
  },
  {
    id: 'planche-sur-planche', nom: 'Planche sur planche', anglais: 'Plank on plank', famille: 'sol', niveau: 1, roles: ['base', 'voltige'],
    resume: 'La base fait la planche ; la voltige fait la planche au-dessus d’elle, mains sur ses chevilles et pieds sur ses épaules.',
    contacts: ['Mains de la voltige sur les chevilles de la base', 'Pieds de la voltige sur le haut du dos de la base, au niveau des épaules'],
    entree: [
      'La base se met en planche, bras tendus.',
      'La voltige, debout au niveau des pieds de la base et tournée vers sa tête, saisit ses chevilles.',
      'Elle pose un pied puis l’autre sur les épaules de la base et se gaine.',
    ],
    consignes: {
      base: ['Mains sous les épaules, corps gainé et aligné.', 'Dites « stop » dès que vous fatiguez.'],
      voltige: ['Pieds sur le haut du dos, jamais sur la nuque ni sur le bas du dos.', 'Bras tendus, corps gainé.'],
      parade: ['À côté, prête à tenir les hanches de la voltige.'],
    },
    attention: ['Pour descendre, la voltige repose un pied au sol, puis l’autre.'],
    prerequis: [],
    figure: {
      ordre: ['base', 'voltige'],
      base: { bassin: [50, 76], tronc: 25, tete: 22, jambes: [{ cuisse: 197, tibia: 197, pied: 250 }, { cuisse: 198, tibia: 198, pied: 251 }], bras: [{ bras: 270, avant: 270 }, { bras: 272, avant: 270 }] },
      voltige: { bassin: [40, 61], tronc: 180, tete: 175, jambes: [{ cuisse: -3, tibia: -3, pied: 290 }, { cuisse: -2, tibia: -2, pied: 291 }], bras: [{ cible: 'base.pied0', pli: 1 }, { cible: 'base.pied1', pli: 1 }] },
    },
  },
  {
    id: 'oiseau', nom: 'Oiseau', anglais: 'Front bird', famille: 'l-basing', niveau: 1, roles: ['base', 'voltige'],
    resume: 'La première figure en vol : la voltige s’allonge à plat ventre, en équilibre sur les pieds de la base.',
    contacts: ['Pieds de la base sur l’avant des hanches de la voltige, sur les os du bassin', 'Mains dans les mains à l’entrée, puis bras libres'],
    entree: [
      'La base, allongée sur le dos, pose ses pieds sur l’avant des hanches de la voltige, debout face à elle, mains dans les mains.',
      'La voltige se penche en avant, le corps gainé.',
      'La base tend les jambes jusqu’à la verticale, chevilles au-dessus des hanches.',
      'Quand l’équilibre est trouvé, on lâche les mains une à une.',
    ],
    consignes: {
      base: ['Jambes tendues à la verticale : les os portent le poids, pas les muscles.', 'Talons rapprochés, orteils un peu ouverts, plantes de pied bien à plat.', 'Corrigez l’équilibre avec les pieds, par petits gestes.'],
      voltige: ['Corps gainé, jambes tendues et serrées.', 'Poitrine ouverte, regard vers l’avant.', 'Restez immobile : c’est la base qui fait l’équilibre.'],
      parade: ['À côté de la voltige, à hauteur de ses épaules, mains prêtes sans la toucher.', 'Si la voltige bascule vers l’avant, retenez ses épaules.'],
    },
    attention: ['Si les pieds glissent vers le ventre ou les côtes, redescendez et replacez-les.'],
    prerequis: [],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: BASE_BRAS_AU_SOL }),
      voltige: { bassin: [58, 44.5], tronc: 176, tete: 168, jambes: [{ cuisse: 2, tibia: 4, pied: 0 }, { cuisse: 3, tibia: 5, pied: 1 }], bras: [{ bras: 205, avant: 195 }, { bras: 198, avant: 188 }] },
    },
  },
  {
    id: 'arc', nom: 'Arc', anglais: 'Bow', famille: 'l-basing', niveau: 2, roles: ['base', 'voltige'],
    resume: 'Une variante de l’Oiseau : la voltige plie les genoux et attrape ses chevilles, poitrine ouverte.',
    contacts: ['Pieds de la base sur l’avant des hanches de la voltige', 'Mains de la voltige sur ses propres chevilles'],
    entree: [
      'Partez de l’Oiseau, stable et sans les mains.',
      'La voltige plie les genoux et attrape ses chevilles, une main après l’autre.',
      'Elle pousse les pieds dans ses mains pour ouvrir la poitrine.',
    ],
    consignes: {
      base: ['Gardez les jambes verticales : le centre de gravité recule un peu, suivez-le avec les pieds.'],
      voltige: ['Ouvrez la poitrine sans écraser le bas du dos.', 'Gardez la nuque longue, dans le prolongement du dos.'],
      parade: ['Près des épaules de la voltige : l’Arc peut la faire basculer vers l’avant.'],
    },
    attention: ['Les ouvertures du dos se préparent : échauffez le dos et les épaules avant.'],
    prerequis: ['oiseau'],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: BASE_BRAS_AU_SOL }),
      voltige: { bassin: [58, 44.5], tronc: 160, tete: 145, jambes: [{ cuisse: 20, tibia: 150, pied: 120 }, { cuisse: 22, tibia: 152, pied: 122 }], bras: [{ cible: 'voltige.pied0', pli: -1 }, { cible: 'voltige.pied1', pli: -1 }] },
    },
  },
  {
    id: 'oiseau-de-dos', nom: 'Oiseau de dos', anglais: 'Back bird', famille: 'l-basing', niveau: 2, roles: ['base', 'voltige'],
    resume: 'La voltige s’allonge sur le dos, en équilibre sur les pieds de la base placés sous le bas de son dos.',
    contacts: ['Pieds de la base sous le bas du dos de la voltige, sur le sacrum', 'Mains dans les mains, ou bras ouverts quand l’équilibre est trouvé'],
    entree: [
      'La voltige se tient debout, dos à la base, au niveau de ses hanches.',
      'La base pose ses pieds sous le bas du dos de la voltige ; tous deux se tiennent les mains, bras de la voltige vers l’arrière.',
      'La voltige se laisse aller en arrière, corps gainé, pendant que la base tend les jambes à la verticale.',
    ],
    consignes: {
      base: ['Jambes verticales, pieds bien à plat sous le sacrum.', 'Gardez les bras tendus pour soutenir la voltige au début.'],
      voltige: ['Poitrine ouverte, tête dans le prolongement du dos ou relâchée en arrière.', 'Jambes tendues et serrées, pointes de pied tendues.'],
      parade: ['Près de la tête de la voltige : la chute se fait souvent vers l’arrière.'],
    },
    attention: ['Les pieds vont sur le sacrum, plus bas que les reins, jamais au creux du dos.'],
    prerequis: ['oiseau'],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: [{ cible: [38, 64], pli: -1 }, { cible: [39, 64], pli: -1 }] }),
      voltige: { bassin: [57, 44.5], tronc: 188, tete: 212, jambes: [{ cuisse: -6, tibia: -8, pied: -12 }, { cuisse: -5, tibia: -7, pied: -11 }], bras: [{ cible: [38, 64], pli: 1 }, { cible: [39, 64], pli: 1 }] },
    },
  },
  {
    id: 'trone', nom: 'Trône', anglais: 'Throne', famille: 'l-basing', niveau: 1, roles: ['base', 'voltige'],
    resume: 'La voltige est assise bien droite sur les pieds de la base, face à elle.',
    contacts: ['Pieds de la base sous les ischions de la voltige (les os des fesses)', 'Mains de la base autour des chevilles de la voltige'],
    entree: [
      'Depuis l’Oiseau, la base plie un peu les genoux.',
      'La voltige se redresse et s’assoit ; la base fait glisser ses pieds sous ses ischions.',
      'La base tend à nouveau les jambes et tient les chevilles de la voltige.',
    ],
    consignes: {
      base: ['Jambes verticales, pieds sous les ischions et pas sous les cuisses.', 'Tenez les chevilles de la voltige pour la stabiliser.'],
      voltige: ['Assise bien droite, dos long, comme sur un tabouret.', 'Gardez les jambes pliées et actives.'],
      parade: ['Derrière la voltige, mains près de son dos : la chute se fait souvent en arrière.'],
    },
    attention: ['Si la voltige part en arrière, la base plie les genoux pour la ramener vers elle.'],
    prerequis: ['oiseau'],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: [{ cible: 'voltige.pied0', pli: 1 }, { cible: 'voltige.pied1', pli: 1 }] }),
      voltige: { bassin: [58, 44.5], tronc: 92, tete: 92, jambes: [{ cuisse: 178, tibia: 262, pied: 200 }, { cuisse: 176, tibia: 260, pied: 198 }], bras: [{ bras: 250, avant: 225 }, { bras: 290, avant: 315 }] },
    },
  },
  {
    id: 'feuille-pliee', nom: 'Feuille pliée', anglais: 'Folded leaf', famille: 'therapeutique', niveau: 1, roles: ['base', 'voltige'],
    resume: 'Un vol de détente : la voltige se plie en deux sur les pieds de la base, tête et bras relâchés.',
    contacts: ['Pieds de la base au pli de l’aine de la voltige, sur le haut des cuisses'],
    entree: [
      'Depuis l’Oiseau, la base déplace un peu ses pieds vers le pli de l’aine.',
      'La voltige se laisse plier vers l’avant, tête, bras et jambes relâchés.',
    ],
    consignes: {
      base: ['Jambes verticales et stables : la voltige ne fait plus l’équilibre, c’est à vous.', 'Vous pouvez la bercer doucement d’avant en arrière.'],
      voltige: ['Relâchez tout : nuque, épaules, bras.', 'Respirez lentement et dites si la pression sur l’aine gêne.'],
      parade: ['À côté, prête à guider la tête de la voltige si elle glisse.'],
    },
    attention: ['La tête en bas ne convient pas à tout le monde : redescendez au moindre malaise.'],
    prerequis: ['oiseau'],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: BASE_BRAS_AU_SOL }),
      voltige: { bassin: [58, 44.5], tronc: 215, tete: 235, jambes: [{ cuisse: 305, tibia: 285, pied: 282 }, { cuisse: 308, tibia: 288, pied: 285 }], bras: [{ bras: 255, avant: 265 }, { bras: 259, avant: 270 }] },
    },
  },
  {
    id: 'chauve-souris', nom: 'Chauve-souris', anglais: 'Straddle bat', famille: 'therapeutique', niveau: 2, roles: ['base', 'voltige'],
    resume: 'La voltige pend tête en bas, jambes écartées de part et d’autre des jambes de la base.',
    contacts: ['Pieds de la base au pli de l’aine de la voltige, à l’intérieur du haut des cuisses'],
    entree: [
      'Partez de la Feuille pliée.',
      'La voltige écarte les jambes et les passe de part et d’autre des jambes de la base.',
      'Elle se laisse pendre tête en bas, le dos relâché ; la base garde les jambes verticales.',
    ],
    consignes: {
      base: ['Jambes verticales, pieds bien à plat : tout le poids passe par vos pieds.', 'Tenez les mains de la voltige pour l’aider à se redresser à la sortie.'],
      voltige: ['Accrochez les pieds autour des jambes de la base pour vous sentir tenue.', 'Relâchez la nuque et les bras.'],
      parade: ['Près de la tête de la voltige, qui est proche du sol.'],
    },
    attention: ['Quelques respirations tête en bas suffisent au début. Sortez par la Feuille pliée.'],
    prerequis: ['feuille-pliee'],
    figure: {
      base: baseAllongee({ jambes: [{ cuisse: 95, tibia: 95, pied: 185 }, { cuisse: 96, tibia: 96, pied: 186 }], bras: BASE_BRAS_AU_SOL }),
      voltige: { bassin: [55, 44.5], tronc: 250, tete: 258, jambes: [{ cuisse: 10, tibia: 280, pied: 265 }, { cuisse: 14, tibia: 284, pied: 269 }], bras: [{ cible: [43, 86], pli: -1 }, { cible: [45, 86], pli: -1 }] },
    },
  },
  {
    id: 'baleine', nom: 'Baleine', anglais: 'Whale', famille: 'therapeutique', niveau: 2, roles: ['base', 'voltige'],
    resume: 'Une ouverture vers l’arrière : la voltige s’allonge sur le dos par-dessus les pieds de la base, qui soutiennent le haut de son dos.',
    contacts: ['Pieds de la base sous les omoplates de la voltige', 'Mains de la voltige autour des chevilles de la base'],
    entree: [
      'Partez de l’Oiseau de dos.',
      'La voltige attrape les chevilles de la base ; la base fait remonter ses pieds vers les omoplates.',
      'La voltige laisse descendre ses hanches et ses jambes, la poitrine ouverte.',
    ],
    consignes: {
      base: ['Pieds bien à plat sous les omoplates, jamais sur la nuque.', 'Gardez les jambes tendues ; vous pouvez bercer doucement.'],
      voltige: ['Tenez fermement les chevilles de la base.', 'Laissez la tête se relâcher si la nuque est à l’aise, sinon gardez le menton rentré.'],
      parade: ['Près de la tête de la voltige, mains prêtes à la soutenir.'],
    },
    attention: ['Ouverture du dos : allez-y progressivement et sortez au moindre inconfort.'],
    prerequis: ['oiseau-de-dos'],
    figure: {
      ordre: ['base', 'voltige'],
      base: baseAllongee({ jambes: [{ cuisse: 98, tibia: 98, pied: 188 }, { cuisse: 99, tibia: 99, pied: 189 }], bras: BASE_BRAS_AU_SOL }),
      voltige: { bassin: [70, 55], tronc: 150, tete: 220, jambes: [{ cuisse: -55, tibia: -80, pied: -10 }, { cuisse: -52, tibia: -78, pied: -8 }], bras: [{ cible: 'base.pied0', pli: 1 }, { cible: 'base.pied1', pli: 1 }] },
    },
  },
  {
    id: 'etoile', nom: 'Étoile', anglais: 'Star', famille: 'l-basing', niveau: 3, roles: ['base', 'voltige'],
    resume: 'Une inversion : tête en bas, la voltige appuie ses épaules dans les mains de la base et tient ses chevilles, jambes ouvertes en étoile.',
    contacts: ['Mains de la base dans les épaules de la voltige, bras tendus', 'Mains de la voltige autour des chevilles de la base'],
    entree: [
      'Depuis l’Oiseau, la base place ses mains dans les épaules de la voltige, bras tendus.',
      'La voltige attrape les chevilles de la base.',
      'Elle rentre le menton, monte les hanches au-dessus des épaules, puis ouvre les jambes.',
    ],
    consignes: {
      base: ['Bras tendus et verticaux : les os portent le poids.', 'Jambes verticales et immobiles : la voltige s’en sert d’appui.'],
      voltige: ['Épaules actives, poussées dans les mains de la base.', 'Montez les hanches au-dessus des épaules avant d’ouvrir les jambes.'],
      parade: ['Indispensable au début : à côté, mains près des hanches de la voltige.'],
    },
    attention: ['Prérequis : tenir une chandelle ou un poirier contre un mur.'],
    prerequis: ['oiseau'],
    figure: {
      ordre: ['base', 'voltige'],
      base: baseAllongee({ jambes: [{ cuisse: 100, tibia: 100, pied: 190 }, { cuisse: 101, tibia: 101, pied: 191 }], bras: BASE_BRAS_LEVES }),
      voltige: { bassin: [33, 33.5], tronc: 270, tete: 270, jambes: [{ cuisse: 58, tibia: 58, pied: 58 }, { cuisse: 122, tibia: 122, pied: 122 }], bras: [{ cible: 'base.pied0', pli: -1 }, { cible: 'base.pied1', pli: -1 }] },
    },
  },
  {
    id: 'chandelle', nom: 'Chandelle', anglais: 'Shoulderstand', famille: 'l-basing', niveau: 3, roles: ['base', 'voltige'],
    resume: 'La voltige se tient tête en bas, les épaules posées sur les pieds de la base, mains dans les mains.',
    contacts: ['Pieds de la base sur le haut des épaules de la voltige, de part et d’autre de la tête', 'Mains dans les mains, bras tendus'],
    entree: [
      'Mains dans les mains, la base pose ses pieds sur le haut des épaules de la voltige, penchée au-dessus d’elle.',
      'La voltige monte les hanches au-dessus des épaules, puis tend les jambes vers le ciel.',
      'La base tend les jambes ; les bras restent tendus des deux côtés.',
    ],
    consignes: {
      base: ['Pieds sur les épaules, jamais sur la nuque ni sur la tête.', 'Jambes et bras tendus et verticaux.'],
      voltige: ['Épaules engagées, poussées dans les pieds de la base.', 'Corps gainé et aligné, des épaules aux pieds.'],
      parade: ['Indispensable au début : à côté, mains près des hanches et du dos de la voltige.'],
    },
    attention: ['Prérequis : tenir une chandelle ou un poirier contre un mur.'],
    prerequis: ['oiseau'],
    figure: {
      base: baseAllongee({ jambes: BASE_JAMBES_VERTICALES, bras: [{ cible: [45.5, 66], pli: -1 }, { cible: [46.5, 66], pli: -1 }] }),
      voltige: { bassin: [58, 19.5], tronc: 270, tete: 270, jambes: [{ cuisse: 90, tibia: 90, pied: 90 }, { cuisse: 91, tibia: 91, pied: 91 }], bras: [{ cible: [45.5, 66], pli: 1 }, { cible: [46.5, 66], pli: 1 }] },
    },
  },
  {
    id: 'main-a-main', nom: 'Main à main', anglais: 'Hand to hand', famille: 'l-basing', niveau: 4, roles: ['base', 'voltige'],
    resume: 'La voltige tient l’équilibre sur les mains, dans les mains de la base allongée.',
    contacts: ['Mains de la base dans les mains de la voltige, bras tendus et verticaux'],
    entree: [
      'Partez de la Chandelle, avec une parade.',
      'La voltige transfère son poids des épaules vers les mains, en poussant fort dans les mains de la base.',
      'Elle aligne poignets, épaules, hanches et pieds.',
    ],
    consignes: {
      base: ['Bras verticaux et verrouillés, poignets solides.', 'Corrigez l’équilibre par les poignets et les doigts, pas par les bras.'],
      voltige: ['Poussez dans les mains, épaules ouvertes.', 'Corps gainé et aligné.'],
      parade: ['Obligatoire : une parade, voire deux, prêtes à saisir les hanches de la voltige.'],
    },
    attention: ['Prérequis : un équilibre sur les mains libre et stable au sol.'],
    prerequis: ['chandelle'],
    figure: {
      base: baseAllongee({ jambes: BASE_GENOUX_PLIES, bras: BASE_BRAS_LEVES }),
      voltige: { bassin: [33, 11.5], tronc: 270, tete: 270, jambes: [{ cuisse: 90, tibia: 90, pied: 90 }, { cuisse: 91, tibia: 91, pied: 91 }], bras: [{ bras: 270, avant: 270 }, { bras: 271, avant: 271 }] },
    },
  },
  {
    id: 'pied-a-main', nom: 'Pied à main', anglais: 'Foot to hand', famille: 'l-basing', niveau: 4, roles: ['base', 'voltige'],
    resume: 'La voltige se tient debout dans les mains de la base allongée, bras tendus.',
    contacts: ['Mains de la base sous les pieds de la voltige, talons dans les paumes, bras tendus'],
    entree: [
      'Partez du Trône, avec une parade.',
      'La voltige pose un pied puis l’autre dans les mains de la base, puis se redresse.',
      'La base tend les bras à la verticale ; la voltige se tient droite, jambes tendues.',
    ],
    consignes: {
      base: ['Bras verticaux et verrouillés, talons de la voltige bien dans les paumes.', 'Corrigez l’équilibre par les poignets.'],
      voltige: ['Debout, jambes tendues et serrées, fessiers engagés.', 'Regard au loin, corps immobile.'],
      parade: ['Obligatoire : derrière la voltige, mains prêtes à ses hanches.'],
    },
    attention: ['Une chute depuis un pied à main se fait de haut : terrain souple et parade expérimentée.'],
    prerequis: ['trone'],
    figure: {
      base: baseAllongee({ jambes: BASE_GENOUX_PLIES, bras: BASE_BRAS_LEVES }),
      voltige: { bassin: [32, 20], tronc: 90, tete: 90, jambes: [{ cuisse: 271, tibia: 271, pied: 0 }, { cuisse: 272, tibia: 272, pied: 1 }], bras: [{ bras: 240, avant: 255 }, { bras: 300, avant: 285 }] },
    },
  },
  {
    id: 'debout-cuisses', nom: 'Debout sur les cuisses', anglais: 'Thigh stand', famille: 'debout', niveau: 2, roles: ['base', 'voltige'],
    resume: 'La base, jambes fléchies, porte la voltige debout sur le haut de ses cuisses.',
    contacts: ['Pieds de la voltige sur le haut des cuisses de la base, près du pli de l’aine', 'Mains de la base au-dessus des genoux de la voltige'],
    entree: [
      'La base se place en position de cavalier, pieds écartés, genoux fléchis.',
      'La voltige pose un pied sur le haut d’une cuisse de la base, près de l’aine, puis monte l’autre.',
      'La base tient la voltige au-dessus des genoux et se penche en arrière pendant que la voltige se penche en avant.',
    ],
    consignes: {
      base: ['Genoux au-dessus des chevilles, dos droit.', 'Penchez-vous en arrière pour faire contrepoids.'],
      voltige: ['Pieds près de l’aine, jamais sur les genoux de la base.', 'Jambes tendues, bras ouverts, poitrine en avant.'],
      parade: ['Devant la voltige, prête à la recevoir si elle descend vers l’avant.'],
    },
    attention: ['Pour descendre, la voltige saute vers l’avant, pieds joints.'],
    prerequis: [],
    figure: {
      base: { bassin: [48, 67.5], tronc: 108, tete: 100, jambes: [{ cuisse: -8, tibia: -95, pied: 0 }, { cuisse: -6, tibia: -93, pied: 2 }], bras: [{ cible: 'voltige.genou0', pli: -1 }, { cible: 'voltige.genou1', pli: -1 }] },
      voltige: { bassin: [50.7, 24.4], tronc: 80, tete: 75, jambes: [{ cuisse: 275, tibia: 275, pied: 0 }, { cuisse: 276, tibia: 276, pied: 1 }], bras: [{ bras: 25, avant: 25 }, { bras: 15, avant: 15 }] },
    },
  },
  {
    id: 'assis-epaules', nom: 'Assis sur les épaules', anglais: 'Shoulder sit', famille: 'debout', niveau: 2, roles: ['base', 'voltige'],
    resume: 'La voltige est assise sur les épaules de la base, qui se tient debout.',
    contacts: ['Haut des cuisses de la voltige sur les épaules de la base', 'Mains de la base sur les cuisses ou les tibias de la voltige'],
    entree: [
      'La base s’accroupit, dos droit ; la voltige passe les jambes par-dessus ses épaules.',
      'La base tient les cuisses de la voltige et se relève en poussant sur ses jambes, dos droit.',
    ],
    consignes: {
      base: ['Relevez-vous avec les jambes, jamais en arrondissant le dos.', 'Tenez fermement les cuisses de la voltige.'],
      voltige: ['Assise droite et gainée, sans vous accrocher à la tête de la base.'],
      parade: ['Derrière la base, prête à soutenir le dos de la voltige.'],
    },
    attention: ['Pour descendre, la base s’accroupit à nouveau.'],
    prerequis: [],
    figure: {
      base: { ...debout([60, 51], 84), bras: [{ cible: 'voltige.genou0', pli: -1 }, { cible: 'voltige.genou1', pli: -1 }] },
      voltige: { bassin: [57, 21], tronc: 92, tete: 92, jambes: [{ cuisse: -8, tibia: 255, pied: 290 }, { cuisse: -10, tibia: 252, pied: 288 }], bras: [{ bras: 20, avant: 40 }, { bras: 160, avant: 140 }] },
    },
  },
  {
    id: 'debout-epaules', nom: 'Debout sur les épaules', anglais: 'Standing on shoulders', famille: 'debout', niveau: 4, roles: ['base', 'voltige'],
    resume: 'La voltige se tient debout sur les épaules de la base, debout elle aussi.',
    contacts: ['Pieds de la voltige sur les épaules de la base, près du cou', 'Mains de la base sur les mollets de la voltige'],
    entree: [
      'Depuis l’Assis sur les épaules, la voltige place ses pieds sur les épaules de la base en lui tenant les mains.',
      'Elle se redresse, jambes tendues ; la base lâche les mains et tient ses mollets.',
    ],
    consignes: {
      base: ['Tenez fermement les mollets de la voltige, coudes serrés.', 'Faites de petits pas pour rester sous la voltige.'],
      voltige: ['Debout, jambes tendues, fessiers engagés.', 'Corps aligné, regard au loin.'],
      parade: ['Obligatoire, à deux de préférence : derrière la voltige.'],
    },
    attention: ['Figure haute : terrain souple et parades expérimentées.'],
    prerequis: ['assis-epaules'],
    figure: {
      base: { ...debout([60, 51], 84), bras: [{ cible: [61, 9], pli: 1 }, { cible: [62, 9], pli: 1 }] },
      voltige: { bassin: [58, -18], tronc: 90, tete: 90, jambes: [{ cuisse: 270, tibia: 270, pied: 0 }, { cuisse: 271, tibia: 271, pied: 1 }], bras: [{ bras: 245, avant: 235 }, { bras: 295, avant: 305 }] },
    },
  },
];

// Transitions courantes entre deux figures (graphe orienté). « niveau » : celui de la transition.
export const TRANSITIONS = [
  { de: 'oiseau', vers: 'feuille-pliee', niveau: 1, consigne: 'La voltige se plie vers l’avant ; la base fait glisser ses pieds vers le pli de l’aine.' },
  { de: 'feuille-pliee', vers: 'oiseau', niveau: 1, consigne: 'La voltige se redresse en se gainant ; la base ramène ses pieds sur l’avant des hanches.' },
  { de: 'oiseau', vers: 'trone', niveau: 1, consigne: 'La base plie un peu les genoux ; la voltige se redresse et s’assoit, les pieds de la base glissent sous ses ischions.' },
  { de: 'trone', vers: 'oiseau', niveau: 2, consigne: 'La voltige se penche en avant ; la base replace ses pieds sur l’avant des hanches et tend les jambes.' },
  { de: 'oiseau', vers: 'arc', niveau: 2, consigne: 'La voltige plie les genoux et attrape ses chevilles.' },
  { de: 'arc', vers: 'oiseau', niveau: 2, consigne: 'La voltige lâche ses chevilles et tend les jambes.' },
  { de: 'oiseau', vers: 'oiseau-de-dos', niveau: 3, consigne: 'Rotation : la voltige se retourne d’un bloc pendant que la base tourne les pieds avec elle. À apprendre avec un enseignant.' },
  { de: 'oiseau-de-dos', vers: 'baleine', niveau: 2, consigne: 'La voltige attrape les chevilles de la base, qui fait remonter ses pieds vers les omoplates.' },
  { de: 'baleine', vers: 'oiseau-de-dos', niveau: 2, consigne: 'La base fait redescendre ses pieds vers le sacrum ; la voltige se gaine et lâche les chevilles.' },
  { de: 'feuille-pliee', vers: 'chauve-souris', niveau: 2, consigne: 'La voltige écarte les jambes autour de celles de la base et se laisse pendre.' },
  { de: 'chauve-souris', vers: 'feuille-pliee', niveau: 2, consigne: 'La voltige resserre les jambes ; la base la guide par les mains vers la Feuille pliée.' },
  { de: 'oiseau', vers: 'etoile', niveau: 3, consigne: 'La base place ses mains dans les épaules ; la voltige tient les chevilles et monte les hanches.' },
  { de: 'etoile', vers: 'oiseau', niveau: 3, consigne: 'La voltige referme les jambes et redescend les hanches ; la base replace ses pieds sur l’avant des hanches.' },
  { de: 'oiseau', vers: 'chandelle', niveau: 3, consigne: 'Mains dans les mains, la voltige plonge la tête entre les pieds de la base, qui les déplace des hanches vers les épaules.' },
  { de: 'chandelle', vers: 'oiseau', niveau: 3, consigne: 'La voltige redescend les jambes ; la base replace ses pieds sur l’avant des hanches.' },
  { de: 'chandelle', vers: 'main-a-main', niveau: 4, consigne: 'La voltige pousse dans les mains de la base et transfère son poids des épaules vers les mains.' },
  { de: 'main-a-main', vers: 'chandelle', niveau: 4, consigne: 'La voltige redescend les épaules sur les pieds de la base, bras tendus.' },
  { de: 'trone', vers: 'pied-a-main', niveau: 4, consigne: 'La voltige pose ses pieds dans les mains de la base et se redresse.' },
  { de: 'pied-a-main', vers: 'trone', niveau: 4, consigne: 'La voltige plie les genoux et se rassoit sur les pieds de la base.' },
  { de: 'assis-epaules', vers: 'debout-epaules', niveau: 4, consigne: 'Mains dans les mains, la voltige place ses pieds sur les épaules de la base et se redresse.' },
  { de: 'debout-epaules', vers: 'assis-epaules', niveau: 4, consigne: 'Mains dans les mains, la voltige plie les genoux et se rassoit.' },
];

// Enchaînements proposés (les vôtres s'ajoutent dans l'écran Enchaînements).
export const ENCHAINEMENTS = [
  { id: 'premier-vol', nom: 'Premier vol', description: 'Les trois figures de la première séance, sans inversion.', etapes: ['oiseau', 'feuille-pliee', 'oiseau', 'trone'] },
  { id: 'detente', nom: 'Détente', description: 'Un vol thérapeutique lent, pour le plaisir de la voltige.', etapes: ['oiseau', 'feuille-pliee', 'chauve-souris', 'feuille-pliee', 'oiseau'] },
  { id: 'ouverture', nom: 'Ouverture', description: 'De l’Oiseau de dos à la Baleine, et retour.', etapes: ['oiseau-de-dos', 'baleine', 'oiseau-de-dos'] },
  { id: 'inversions', nom: 'Inversions', description: 'L’Étoile et la Chandelle, en repassant par l’Oiseau.', etapes: ['oiseau', 'etoile', 'oiseau', 'chandelle', 'oiseau'] },
];

export const posture = (id) => POSTURES.find((p) => p.id === id);
export const transition = (de, vers) => TRANSITIONS.find((t) => t.de === de && t.vers === vers);
export const suivantes = (id) => TRANSITIONS.filter((t) => t.de === id);
export const precedentes = (id) => TRANSITIONS.filter((t) => t.vers === id);
