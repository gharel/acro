// Corps en volume : les mêmes poses que les pictogrammes (pictos.mjs), habillées
// de membres galbés (capsules effilées), pieds, mains et cou. Trois rendus :
// « plein » (une couleur, voltige détourée), « deux tons » (base et voltige),
// « trait » (contour encré sur aplat clair).
import { FIGURES, journal } from './pictos.mjs';

const r = (d) => (d * Math.PI) / 180;
const at = (p, a, l) => [p[0] + l * Math.cos(r(a)), p[1] + l * Math.sin(r(a))];
const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f = (n) => +n.toFixed(2);

// Capsule effilée entre deux cercles (tangentes extérieures).
function capsule(A, ra, B, rb) {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy);
  if (d < 0.01) return cercle(A, Math.max(ra, rb));
  const phi = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const p = (C, rr, t) => [C[0] + rr * Math.cos(t), C[1] + rr * Math.sin(t)];
  const a1 = p(A, ra, phi + al), b1 = p(B, rb, phi + al), b2 = p(B, rb, phi - al), a2 = p(A, ra, phi - al);
  return `M${f(a1[0])} ${f(a1[1])}L${f(b1[0])} ${f(b1[1])}A${f(rb)} ${f(rb)} 0 0 0 ${f(b2[0])} ${f(b2[1])}L${f(a2[0])} ${f(a2[1])}A${f(ra)} ${f(ra)} 0 1 0 ${f(a1[0])} ${f(a1[1])}Z`;
}
const cercle = (C, rr) => `M${f(C[0] - rr)} ${f(C[1])}a${f(rr)} ${f(rr)} 0 1 0 ${f(2 * rr)} 0a${f(rr)} ${f(rr)} 0 1 0 ${f(-2 * rr)} 0Z`;
function ellipse(C, rx, ry, a) {
  const c = Math.cos(r(a)), s = Math.sin(r(a));
  const p1 = [C[0] - rx * c, C[1] - rx * s], p2 = [C[0] + rx * c, C[1] + rx * s];
  return `M${f(p1[0])} ${f(p1[1])}A${f(rx)} ${f(ry)} ${f(a)} 1 0 ${f(p2[0])} ${f(p2[1])}A${f(rx)} ${f(ry)} ${f(a)} 1 0 ${f(p1[0])} ${f(p1[1])}Z`;
}
const chaine = (pts) => pts.slice(1).map((q, i) => capsule(pts[i][0], pts[i][1], q[0], q[1]));

function ik(A, B, l1, l2, bend) {
  const d = Math.min(Math.hypot(B[0] - A[0], B[1] - A[1]), l1 + l2 - 0.01);
  const th = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return at(A, ((th + bend * al) * 180) / Math.PI, l1);
}

// o : { k: ±1 (devant = tronc + 90k), pieds: 'flex' | 'pointe' | angle | 'face', face: bool }
function habiller(P, o = {}) {
  const { pts } = P;
  const k = o.k ?? 1;
  const tronc = ang(pts.hip, pts.sh);
  const formes = [];
  let hanches = [pts.hip, pts.hip], epaules = [pts.sh, pts.sh];
  const genoux = [...pts.knees], coudes = [...pts.elbows];
  if (o.face) {
    const n = tronc + 90;
    epaules = [at(pts.sh, n, -6.2), at(pts.sh, n, 6.2)];
    hanches = [at(pts.hip, n, -3.6), at(pts.hip, n, 3.6)];
    const bras = P.spec.arms.length === 1 ? [P.spec.arms[0], P.spec.arms[0]] : P.spec.arms;
    const jambes = P.spec.legs.length === 1 ? [P.spec.legs[0], P.spec.legs[0]] : P.spec.legs;
    const decale = (q, de, a) => [q[0] + a[0] - de[0], q[1] + a[1] - de[1]];
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      if (pts.hands[i]) {
        // Bras donné par ses angles : on le déplace tel quel ; bras qui tient un point : on garde la prise.
        if (bras[i]?.a) { coudes[i] = decale(pts.elbows[i], pts.sh, epaules[i]); pts.hands[i] = decale(pts.hands[i], pts.sh, epaules[i]); }
        else coudes[i] = ik(epaules[i], pts.hands[i], 14, 13, s * (o.coudes ?? 1) * (tronc < 0 ? 1 : -1));
      }
      if (pts.feet[i]) {
        if (jambes[i]?.a) { genoux[i] = decale(pts.knees[i], pts.hip, hanches[i]); pts.feet[i] = decale(pts.feet[i], pts.hip, hanches[i]); }
        else genoux[i] = ik(hanches[i], pts.feet[i], 19, 19, -s * 0.0001);
      }
    }
  }
  // Jambes : cuisse, mollet, pied.
  for (let i = 0; i < pts.feet.length; i++) {
    const H = hanches[i], K = genoux[i], F = pts.feet[i];
    formes.push(capsule(H, 5.4, K, 3.5));
    formes.push(...chaine([[K, 3.5], [lerp(K, F, 0.3), 3.9], [F, 2.1]]));
    const tibia = ang(K, F);
    let dir;
    if (typeof o.pieds === 'number') dir = o.pieds;
    else if (o.pieds === 'flex') dir = tibia - 90 * k;
    else if (o.pieds === 'face') dir = null;
    else dir = tibia - 22 * k;
    if (dir === null) formes.push(ellipse(at(F, tibia, 1.5), 2.6, 2.2, tibia));
    else formes.push(capsule(F, 2.3, at(F, dir, 6.2), 1.5));
  }
  // Tronc : bassin, taille, poitrine, épaules.
  const H = pts.hip, S = pts.sh;
  formes.push(...chaine([[H, 6.2], [lerp(H, S, 0.42), 5.1], [lerp(H, S, 0.74), 6.4], [lerp(H, S, 0.94), 5.6]]));
  if (o.face) formes.push(capsule(epaules[0], 3.6, epaules[1], 3.6), capsule(hanches[0], 4.6, hanches[1], 4.6));
  // Bras : épaule, coude, poignet, main.
  for (let i = 0; i < pts.hands.length; i++) {
    const Sh = epaules[i], E = coudes[i], M = pts.hands[i];
    formes.push(capsule(Sh, 3.3, E, 2.5), capsule(E, 2.5, M, 1.9));
    formes.push(ellipse(at(M, ang(E, M), 2.2), 2.7, 1.9, ang(E, M)));
  }
  // Cou et tête.
  const dirTete = ang(S, pts.head);
  const tete = o.face ? cercle(pts.head, 5.9) : ellipse(pts.head, 6.3, 5.5, dirTete);
  const cou = capsule(S, 2.6, at(S, dirTete, 6.5), 2.3);
  return { formes, tete: P.spec.noHead && !o.tete ? [] : [cou, tete], cou };
}

// Réglages par figure : un objet par personne, dans l'ordre de création ;
// couches : indices des personnes du dessous vers le dessus (tete:i pour une tête seule).
const REGLAGES = {
  'fig-front-bird': { p: [{ k: 1, pieds: 'flex' }, { k: -1 }] },
  'fig-free-bird': { p: [{ k: 1, pieds: 'flex' }, { k: -1 }] },
  'fig-throne': { p: [{ k: 1, pieds: 'flex' }, { k: -1 }] },
  'fig-folded-leaf': { p: [{ k: 1, pieds: 'flex' }, { k: -1 }] },
  'fig-partner-boat': { p: [{ k: 1 }, { k: -1 }] },
  'fig-star': { p: [{ k: 1, pieds: 'flex' }, { k: 1 }], couches: ['tete:1', 0, 1] },
  'fig-foot-to-hand': { p: [{ k: 1, pieds: 0 }, { k: -1, pieds: 180 }] },
  'fig-hand-to-hand': { p: [{ k: 1, pieds: 0 }, { k: 1 }] },
  'fig-double-plank': { p: [{ k: -1, pieds: 'flex' }, { k: 1, pieds: 'flex' }] },
  'fig-thigh-stand': { p: [{ k: 1, pieds: 0 }, { k: 1, pieds: 0 }] },
  'fig-shoulder-sit': { p: [{ face: true, pieds: 'face' }, { face: true, pieds: 'face', coudes: -1 }], couches: [1, 0, 'tete:1'] },
  'forme-straight': { p: [{ k: 1, pieds: 0 }] },
  'forme-tuck': { p: [{ k: 1 }] },
  'forme-pike': { p: [{ k: 1 }] },
  'forme-straddle': { p: [{ face: true, pieds: 'face' }] },
  'forme-star': { p: [{ face: true, pieds: 'face' }] },
  'forme-hollow': { p: [{ k: 1 }] },
  'forme-arch': { p: [{ k: -1 }] },
  'forme-candlestick': { p: [{ k: 1 }] },
  'fig-two-high': { p: [{ face: true, pieds: 'face' }, { face: true, pieds: 'face' }], couches: [0, 1] },
};

export function corps(id, style = 'plein', pal = {}) {
  journal.length = 0;
  const [, sol] = FIGURES[id]();
  const personnes = [...journal];
  const reg = REGLAGES[id] ?? {};
  const hab = personnes.map((P, i) => habiller(P, { ...reg.p?.[i], tete: pal.contact }));
  // Pour les images de référence (contact), chaque personne entière, tête comprise, dans l’ordre de création.
  const ordre = (pal.contact ? null : reg.couches) ?? personnes.map((_, i) => i);
  // Couches : liste de { formes, role } du dessous vers le dessus.
  const couches = ordre.map((c) => {
    if (typeof c === 'string') { const i = +c.split(':')[1]; return { formes: hab[i].tete.length ? hab[i].tete : [habiller({ ...personnes[i], spec: {} }, reg.p?.[i]).tete[1]], i }; }
    const sansTete = ordre.includes(`tete:${c}`);
    return { formes: [...hab[c].formes, ...(sansTete ? [] : hab[c].tete)], i: c };
  });
  // Rôle : la première personne créée est la base, sauf réglage contraire.
  const roleDe = (i) => (id === 'fig-shoulder-sit' ? (i === 1 ? 'base' : 'voltige') : id === 'fig-partner-boat' ? (i ? 'voltige' : 'base') : i ? 'voltige' : 'base');

  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const P of personnes) for (const q of [P.pts.hip, P.pts.sh, P.pts.head, ...P.pts.knees, ...P.pts.feet, ...P.pts.elbows, ...P.pts.hands]) {
    x0 = Math.min(x0, q[0] - 9); y0 = Math.min(y0, q[1] - 9); x1 = Math.max(x1, q[0] + 9); y1 = Math.max(y1, q[1] + 9);
  }
  if (sol != null) { y1 = Math.max(y1, sol + 3); }
  const w = x1 - x0, h = y1 - y0, c = Math.max(w, h, 104);
  const vx = x0 - (c - w) / 2, vy = y0 - (c - h) / 2;
  const uid = `${style}-${id}`;
  const coul = { plein: pal.plein ?? 'currentColor', base: pal.base ?? '#5e2a4f', voltige: pal.voltige ?? '#c45a9f', encre: pal.encre ?? '#1c1917', aplatBase: pal.aplatBase ?? '#f3dcea', aplatVoltige: pal.aplatVoltige ?? '#ffffff', fond: pal.fond ?? '#ffffff' };
  const solTrait = sol != null ? `<path d="M${f(vx + 4)} ${f(sol)}H${f(vx + c - 4)}" stroke="${style === 'trait' ? coul.encre : style === 'plein' ? coul.plein : coul.base}" stroke-width="${style === 'trait' ? 1.6 : 2.4}" stroke-linecap="round" opacity="${style === 'plein' ? 1 : 0.55}"/>` : '';
  let corpsSvg = '', defs = '';
  if (style === 'trait') {
    // Contour du dessus qui cache celui du dessous : trait épais puis aplat.
    corpsSvg = couches.map(({ formes, i }) => {
      const aplat = roleDe(i) === 'base' ? coul.aplatBase : coul.aplatVoltige;
      return `<g stroke="${coul.encre}" stroke-width="3.2" stroke-linejoin="round" fill="${coul.encre}">${formes.map((d) => `<path d="${d}"/>`).join('')}</g><g fill="${aplat}">${formes.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    }).join('');
  } else {
    couches.forEach(({ formes, i }, n) => {
      const dessus = couches.slice(n + 1).flatMap((x) => x.formes);
      let attr = '';
      if (dessus.length && !pal.contact) {
        defs += `<mask id="${uid}-${n}" maskUnits="userSpaceOnUse" x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}"><rect x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}" fill="#fff"/><g fill="#000" stroke="#000" stroke-width="${style === 'plein' ? 4.4 : 2.6}" stroke-linejoin="round">${dessus.map((d) => `<path d="${d}"/>`).join('')}</g></mask>`;
        attr = ` mask="url(#${uid}-${n})"`;
      }
      const remp = style === 'plein' ? coul.plein : coul[roleDe(i)];
      corpsSvg += `<g${attr} fill="${remp}">${formes.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    });
  }
  const masqueSol = '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(c)} ${f(c)}"><defs>${defs}</defs>${solTrait}${masqueSol}${corpsSvg}</svg>`;
}
