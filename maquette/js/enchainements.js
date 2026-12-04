// Logique pure des enchaînements : niveau, validité, tirage au sort dans le graphe des transitions.

import { posture, transition, TRANSITIONS } from './postures.js';

// Niveau d'un enchaînement : le plus haut de ses figures et de ses transitions.
export function niveauDe(etapes) {
  let n = 1;
  etapes.forEach((id, i) => {
    n = Math.max(n, posture(id)?.niveau ?? 1);
    if (i > 0) n = Math.max(n, transition(etapes[i - 1], id)?.niveau ?? 1);
  });
  return n;
}

export const estValide = (etapes) => etapes.length > 0 && etapes.every((id, i) => posture(id) && (i === 0 || transition(etapes[i - 1], id)));

// Marche au hasard dans le graphe, sans dépasser le niveau voulu ni revenir aussitôt
// sur ses pas quand une autre transition est possible. Rend la plus longue marche trouvée.
export function tirer({ niveauMax = 2, longueur = 4, permise = () => true, hasard = Math.random } = {}) {
  const ok = (t) => t.niveau <= niveauMax && posture(t.vers).niveau <= niveauMax && permise(t.vers);
  const departs = [...new Set(TRANSITIONS.filter((t) => ok(t) && posture(t.de).niveau <= niveauMax && permise(t.de)).map((t) => t.de))];
  if (!departs.length) return [];
  const choisir = (liste) => liste[Math.floor(hasard() * liste.length)];
  let meilleure = [];
  for (let essai = 0; essai < 40 && meilleure.length < longueur; essai++) {
    const etapes = [choisir(departs)];
    while (etapes.length < longueur) {
      const ici = etapes[etapes.length - 1], avant = etapes[etapes.length - 2];
      const possibles = TRANSITIONS.filter((t) => t.de === ici && ok(t));
      if (!possibles.length) break;
      const sansRetour = possibles.filter((t) => t.vers !== avant);
      etapes.push(choisir(sansRetour.length ? sansRetour : possibles).vers);
    }
    if (etapes.length > meilleure.length) meilleure = etapes;
  }
  return meilleure;
}
