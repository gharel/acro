// Couleur d’un groupe (spec 017) : un repère à côté de son nom, jamais seul. Six teintes dans un ordre fixe,
// contrôlées pour les daltonismes et entre elles (variables --groupe-* de index.css, clair et sombre).
export const COULEURS_GROUPE = ['bleu', 'orange', 'turquoise', 'jaune', 'rose', 'vert'] as const;
export type CouleurGroupe = (typeof COULEURS_GROUPE)[number];

export const estCouleurGroupe = (c: unknown): c is CouleurGroupe => typeof c === 'string' && (COULEURS_GROUPE as readonly string[]).includes(c);

/** Variable CSS de la couleur, ou undefined pour un groupe sans couleur (ou d’une couleur inconnue, importée d’ailleurs). */
export const varCouleurGroupe = (c?: string) => (estCouleurGroupe(c) ? `var(--groupe-${c})` : undefined);
