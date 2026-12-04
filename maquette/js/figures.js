// Schémas des postures : deux silhouettes vues de profil, en traits épais arrondis.
// Chaque personne est décrite par la position de son bassin et des angles (degrés, sens
// trigonométrique, 0 = vers la droite, 90 = vers le haut) ; un membre peut aussi viser un point
// (cinématique inverse à deux segments), y compris un point de l'autre personne : « voltige.pied0 ».

const L = { tronc: 25, cou: 7.5, tete: 5.5, cuisse: 19, tibia: 19, pied: 5, bras: 12.5, avantBras: 12 };
const SOL = 92;

const rad = (d) => (d * Math.PI) / 180;
const vers = ([x, y], angle, long) => [x + long * Math.cos(rad(angle)), y - long * Math.sin(rad(angle))];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const angleDe = (a, b) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;

// Deux segments de longueurs l1 et l2 partant de « depart » et visant « cible ».
// pli = 1 ou -1 : de quel côté se plie l'articulation du milieu.
function deuxSegments(depart, cible, l1, l2, pli) {
  const d = Math.min(dist(depart, cible), l1 + l2 - 0.001);
  const base = angleDe(depart, cible);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const a = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
  const milieu = vers(depart, base + pli * a, l1);
  const fin = vers(milieu, angleDe(milieu, cible), l2);
  return [milieu, fin];
}

function resoudre(ref, points) {
  if (Array.isArray(ref)) return ref;
  const [qui, nom] = ref.split('.');
  const p = points[qui]?.[nom];
  if (!p) throw new Error(`Point inconnu : ${ref}`);
  return p;
}

// Calcule les articulations d'une personne. « points » contient celles déjà calculées,
// y compris celles de cette personne au fur et à mesure (une main peut viser son propre pied).
function articulations(spec, points, qui) {
  const bassin = spec.bassin;
  const cou = vers(bassin, spec.tronc, L.tronc);
  const tete = vers(cou, spec.tete ?? spec.tronc, L.cou);
  const p = { bassin, cou, tete };
  points[qui] = p;
  (spec.jambes || []).forEach((j, i) => {
    let genou, cheville;
    if (j.cible) [genou, cheville] = deuxSegments(bassin, resoudre(j.cible, points), L.cuisse, L.tibia, j.pli ?? 1);
    else {
      genou = vers(bassin, j.cuisse, L.cuisse);
      cheville = vers(genou, j.tibia ?? j.cuisse, L.tibia);
    }
    p['genou' + i] = genou;
    p['pied' + i] = cheville;
    if (j.pied !== undefined) p['orteil' + i] = vers(cheville, j.pied, L.pied);
  });
  (spec.bras || []).forEach((b, i) => {
    let coude, main;
    if (b.cible) [coude, main] = deuxSegments(cou, resoudre(b.cible, points), L.bras, L.avantBras, b.pli ?? 1);
    else {
      coude = vers(cou, b.bras, L.bras);
      main = vers(coude, b.avant ?? b.bras, L.avantBras);
    }
    p['coude' + i] = coude;
    p['main' + i] = main;
  });
  return p;
}

const f = (n) => Math.round(n * 10) / 10;
const ligne = (pts) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');

// Membres du côté lointain (indice 1) d'abord, un peu effacés, puis le tronc et le côté proche.
function dessinPersonne(p, classe) {
  const membre = (i, loin) => {
    let d = '';
    if (p['genou' + i]) d += ligne([p.bassin, p['genou' + i], p['pied' + i], ...(p['orteil' + i] ? [p['orteil' + i]] : [])]);
    if (p['coude' + i]) d += ligne([p.cou, p['coude' + i], p['main' + i]]);
    return d ? `<path class="membre${loin ? ' loin' : ''}" d="${d}"/>` : '';
  };
  return `<g class="${classe}">${membre(1, true)}<path d="${ligne([p.bassin, p.cou])}"/>${membre(0, false)}<circle cx="${f(p.tete[0])}" cy="${f(p.tete[1])}" r="${L.tete}"/></g>`;
}

function boite(personnes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = SOL;
  for (const p of personnes) for (const [x, y] of Object.values(p)) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const marge = 10;
  return [x0 - marge, y0 - marge, x1 - x0 + 2 * marge, y1 - y0 + marge + 2];
}

// Rend le schéma d'une posture en SVG (chaîne). Les couleurs viennent des classes CSS.
export function schema(figure, { titre = '', serre = false } = {}) {
  const points = {};
  const ordre = figure.ordre || ['voltige', 'base'];
  for (const qui of ordre) if (figure[qui]) articulations(figure[qui], points, qui);
  const personnes = ['base', 'voltige'].filter((q) => points[q]).map((q) => points[q]);
  const [x, y, w, h] = boite(personnes);
  // Cadre de proportion 5:4 et d'une taille minimale : la plupart des figures gardent la même
  // échelle à l'écran, seules les plus hautes sont réduites. Le sol reste en bas du cadre.
  // « serre » : cadre ajusté à la figure, pour les vignettes.
  const larg = Math.max(w, h * 1.25, serre ? 0 : 130), haut = larg / 1.25;
  const cx = x - (larg - w) / 2, cy = y + h - haut;
  const vb = `${f(cx)} ${f(cy)} ${f(larg)} ${f(haut)}`;
  const sol = `<path class="sol" d="M${f(cx + 4)} ${SOL + 1}H${f(cx + larg - 4)}"/>`;
  const label = titre ? `role="img" aria-label="${titre}"` : 'aria-hidden="true"';
  return `<svg class="schema" viewBox="${vb}" ${label} focusable="false">${sol}${points.base ? dessinPersonne(points.base, 'fig-base') : ''}${points.voltige ? dessinPersonne(points.voltige, 'fig-voltige') : ''}</svg>`;
}

// Base allongée sur le dos, tête à gauche : point de départ de la plupart des figures au sol.
export function baseAllongee({ jambes, bras }) {
  return { bassin: [58, 88.5], tronc: 180, tete: 172, jambes, bras };
}
export const BASE_JAMBES_VERTICALES = [
  { cuisse: 90, tibia: 90, pied: 180 },
  { cuisse: 91, tibia: 91, pied: 181 },
];
export const BASE_BRAS_AU_SOL = [
  { bras: 350, avant: 0 },
  { bras: 352, avant: 2 },
];
