// Pictogrammes des figures d'Acro : silhouettes d'une seule couleur, traits épais
// à bouts ronds, la voltige détourée sur la base. Cinématique directe (angles
// absolus, 0 = droite, 90 = bas) et inverse à deux segments pour les prises.
// Prototype de la spec 022, avant le code de l'appli (src/lib/schemas).
// Poses des figures (FIGURES), tracé en bâtons (dessiner). Les pictogrammes publiés
// sont écrits par publier.mjs (corps en volume, corps.mjs).

const L = { torso: 26, neck: 11, head: 6.5, thigh: 19, shin: 19, upper: 14, fore: 13 };
const W = { torso: 10, thigh: 8.5, shin: 7.5, upper: 6.5, fore: 5.5 };
const GAP = 3;
const r = (d) => (d * Math.PI) / 180;
const at = (p, a, l) => [p[0] + l * Math.cos(r(a)), p[1] + l * Math.sin(r(a))];
const deg = (a) => (a * 180) / Math.PI;

function ik(A, B, l1, l2, bend) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
  if (d >= l1 + l2 - 0.01) {
    if (d > l1 + l2 + 1.5) console.warn('  prise hors de portée :', d.toFixed(1), '>', l1 + l2);
    return [at(A, deg(th), l1), at(A, deg(th), l1 + l2)];
  }
  const al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [at(A, deg(th + bend * al), l1), B];
}

function limb(root, s, l1, l2) {
  if (s.to) return ik(root, s.to, l1, l2, s.bend ?? 1);
  const j = at(root, s.a[0], l1);
  return [j, at(j, s.a[1], l2)];
}

// Journal des personnes créées par le dernier dessin (lu par corps.mjs).
export const journal = [];

// spec : { hip | sh, torso, head?, legs: [s, s?], arms: [s, s?], noHead? }
function personne(s) {
  const hip = s.hip ?? at(s.sh, s.torso + 180, L.torso);
  const sh = s.sh ?? at(hip, s.torso, L.torso);
  const head = at(sh, s.head ?? s.torso, L.neck);
  const prims = [];
  const legs = s.legs.length === 1 ? [s.legs[0], s.legs[0]] : s.legs;
  const arms = s.arms.length === 1 ? [s.arms[0], s.arms[0]] : s.arms;
  const pts = { hip, sh, head, knees: [], feet: [], elbows: [], hands: [] };
  for (const l of legs) {
    const [k, f] = limb(hip, l, L.thigh, L.shin);
    pts.knees.push(k); pts.feet.push(f);
    prims.push({ a: hip, b: k, w: W.thigh }, { a: k, b: f, w: W.shin });
  }
  for (const a of arms) {
    if (a === null) continue;
    const [e, m] = limb(sh, a, L.upper, L.fore);
    pts.elbows.push(e); pts.hands.push(m);
    prims.push({ a: sh, b: e, w: W.upper }, { a: e, b: m, w: W.fore });
  }
  prims.push({ a: hip, b: sh, w: W.torso });
  const tete = { c: head, r: L.head };
  if (!s.noHead) prims.push(tete);
  const res = { pts, prims, tete, spec: s };
  journal.push(res);
  return res;
}

const f = (n) => +n.toFixed(1);
function svg(id, couches, sol) {
  const all = couches.flat();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of all) {
    const pts = p.c ? [[p.c[0], p.c[1], p.r]] : [[...p.a, p.w / 2], [...p.b, p.w / 2]];
    for (const [x, y, e] of pts) { x0 = Math.min(x0, x - e); y0 = Math.min(y0, y - e); x1 = Math.max(x1, x + e); y1 = Math.max(y1, y + e); }
  }
  let layers = couches;
  if (sol != null) {
    const g = { a: [x0 - 2, sol], b: [x1 + 2, sol], w: 3.5 };
    layers = [[g], ...couches];
    y1 = Math.max(y1, sol + 1.75); x0 -= 3.75; x1 += 3.75;
  }
  const m = 2, w = x1 - x0, h = y1 - y0, c = Math.max(w, h, 104) + 2 * m;
  const vx = x0 - (c - w) / 2, vy = y0 - (c - h) / 2;
  const trait = (p, plus = 0, coul = 'currentColor') => p.c
    ? `<circle cx="${f(p.c[0])}" cy="${f(p.c[1])}" r="${f(p.r + plus)}" fill="${coul}"/>`
    : `<path d="M${f(p.a[0])} ${f(p.a[1])}L${f(p.b[0])} ${f(p.b[1])}" stroke-width="${f(p.w + 2 * plus)}" stroke="${coul}"/>`;
  let defs = '', corps = '';
  layers.forEach((cou, i) => {
    const dessus = layers.slice(i + 1).flat();
    let attr = '';
    if (dessus.length) {
      defs += `<mask id="${id}-${i}" maskUnits="userSpaceOnUse" x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}"><rect x="${f(vx)}" y="${f(vy)}" width="${f(c)}" height="${f(c)}" fill="#fff"/>${dessus.map((p) => trait(p, GAP, '#000')).join('')}</mask>`;
      attr = ` mask="url(#${id}-${i})"`;
    }
    corps += `<g${attr}>${cou.map((p) => trait(p)).join('')}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(vx)} ${f(vy)} ${f(c)} ${f(c)}" fill="none" stroke-linecap="round"><defs>${defs}</defs>${corps}</svg>`;
}

// Base allongée sur le dos, tête à gauche, hanche en (60, 94), sol à 104.
const SOL = 104;
const allongee = (legs, arms) => personne({ hip: [60, 94], torso: 180, legs, arms });
const VERT = { a: [-90, -90] };

export const FIGURES = {
  'fig-front-bird': () => {
    const b = allongee([VERT], [{ to: [25, 70], bend: 1 }]);
    const v = personne({ hip: [60, 47.5], torso: 180, head: 186, legs: [{ a: [-4, -4] }], arms: [{ to: [25, 70], bend: -1 }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-free-bird': () => {
    const b = allongee([VERT], [{ a: [0, 0] }]);
    const v = personne({ hip: [60, 47.5], torso: 188, head: 196, legs: [{ a: [-10, -10] }], arms: [{ a: [196, 196] }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-throne': () => {
    const v0 = { hip: [60, 47] };
    const kv = at(v0.hip, 165, L.thigh), fv = at(kv, 95, L.shin);
    const b = allongee([VERT], [{ to: [fv[0] + 1, fv[1] - 2], bend: 1 }]);
    const v = personne({ hip: v0.hip, torso: -90, legs: [{ a: [165, 95] }], arms: [{ to: [at(v0.hip, 165, 10)[0], at(v0.hip, 165, 10)[1] - 6], bend: -1 }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-folded-leaf': () => {
    const b = allongee([VERT], [{ a: [-30, -30] }]);
    const v = personne({ hip: [60, 49], torso: 132, head: 128, legs: [{ a: [50, 78] }], arms: [{ a: [112, 104] }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-partner-boat': () => {
    const g = personne({ hip: [41, 96], torso: -100, head: -106, legs: [{ a: [-60, -60] }], arms: [{ to: [60, 79], bend: 1 }] });
    const d = personne({ hip: [79, 96], torso: -80, head: -74, legs: [{ a: [-120, -120] }], arms: [{ to: [60, 79], bend: -1 }] });
    return [[g.prims, d.prims], 96 + 9];
  },
  'fig-star': () => {
    const b = allongee([VERT], [{ to: [42, 70], bend: 1 }]);
    const v = personne({ sh: [60, 50.5], torso: 90, head: 90, noHead: true, legs: [{ a: [-116, -116] }, { a: [-64, -64] }], arms: [{ to: [42, 70], bend: -1 }] });
    return [[[v.tete], b.prims, v.prims], SOL];
  },
  'fig-foot-to-hand': () => {
    const b = allongee([{ a: [-48, 52] }], [VERT]);
    const v = personne({ hip: [34, 67 - 4 - 38], torso: -90, legs: [{ a: [90, 90] }], arms: [{ a: [-120, -120] }, { a: [-60, -60] }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-hand-to-hand': () => {
    const b = allongee([{ a: [-48, 52] }], [VERT]);
    const v = personne({ sh: [38, 37], torso: 88, head: 62, legs: [{ a: [-98, -98] }, { a: [-82, -82] }], arms: [{ to: [34, 63.5], bend: 1 }] });
    return [[b.prims, v.prims], SOL];
  },
  'fig-double-plank': () => {
    const b = personne({ sh: [24, 72], torso: 201, legs: [{ a: [21, 21] }], arms: [{ a: [90, 90] }] });
    const cheville = [b.pts.feet[0][0] - 2, b.pts.feet[0][1] - 7];
    const v = personne({ hip: [63.5, 64.5], torso: 0, legs: [{ a: [179, 179] }], arms: [{ to: cheville, bend: 1 }] });
    return [[b.prims, v.prims], 99 + 4.5];
  },
  'fig-thigh-stand': () => {
    const b = personne({ hip: [27.3, 79.1], torso: -100, legs: [{ to: [48, 98], bend: -1 }], arms: [{ to: [48.5, 51], bend: 1 }] });
    const v = personne({ hip: [53, 38.3], torso: -62, head: -58, legs: [{ a: [110, 110] }], arms: [{ a: [-22, -22] }] });
    return [[b.prims, v.prims], 98 + 5];
  },
  'fig-shoulder-sit': () => {
    const v = personne({ hip: [50, 29], torso: -90, legs: [{ a: [162, 96] }, { a: [18, 84] }], arms: [{ a: [-150, -150] }, { a: [-30, -30] }] });
    const mi = (i) => [(v.pts.knees[i][0] + v.pts.feet[i][0]) / 2, (v.pts.knees[i][1] + v.pts.feet[i][1]) / 2];
    const b = personne({ hip: [50, 61], torso: -90, legs: [{ a: [97, 97] }, { a: [83, 83] }], arms: [{ to: mi(0), bend: -1 }, { to: mi(1), bend: 1 }] });
    return [[b.prims.filter((p) => !p.c), v.prims, [b.tete]], 99 + 5];
  },
  'fig-two-high': () => {
    const b = personne({ hip: [50, 61], torso: -90, legs: [{ a: [97, 97] }, { a: [83, 83] }], arms: [{ to: [42, 19], bend: 1 }, { to: [58, 19], bend: -1 }] });
    const v = personne({ hip: [50, -6.5], torso: -90, legs: [{ to: [41, 30.5], bend: 1 }, { to: [59, 30.5], bend: -1 }], arms: [{ a: [180, 180] }, { a: [0, 0] }] });
    return [[b.prims, v.prims], 99 + 5];
  },
};

// Formes du corps (une personne) : sol à 100 pour les formes au sol.
const SOL1 = 100.5;
export const FORMES = {
  'forme-straight': () => [[personne({ hip: [50, 62], torso: -90, legs: [{ a: [90, 90] }], arms: [{ a: [-90, -90] }] }).prims], 100 + 4],
  'forme-tuck': () => {
    const p = personne({ hip: [50, 92], torso: -78, head: -72, legs: [{ a: [-48, 98] }], arms: [{ to: [64, 80], bend: 1 }] });
    return [[p.prims], 98 + 6];
  },
  'forme-pike': () => [[personne({ hip: [36, 93], torso: -32, head: -22, legs: [{ a: [0, 0] }], arms: [{ to: [70, 89], bend: -1 }] }).prims], 98 + 6],
  'forme-straddle': () => [[personne({ hip: [50, 93], torso: -90, legs: [{ a: [174, 174] }, { a: [6, 6] }], arms: [{ a: [160, 160] }, { a: [20, 20] }] }).prims], 98 + 6],
  'forme-star': () => [[personne({ hip: [50, 62], torso: -90, legs: [{ a: [114, 114] }, { a: [66, 66] }], arms: [{ a: [-145, -145] }, { a: [-35, -35] }] }).prims], 98 + 6],
  'forme-hollow': () => [[personne({ hip: [56, 93], torso: 191, head: 194, legs: [{ a: [-13, -13] }], arms: [{ a: [192, 192] }] }).prims], SOL1],
  'forme-arch': () => [[personne({ hip: [56, 92], torso: 193, head: 203, legs: [{ a: [-9, -11] }], arms: [{ a: [202, 202] }] }).prims], SOL1],
  'forme-candlestick': () => [[personne({ sh: [44, 95], torso: 90, head: 178, legs: [{ a: [-90, -90] }], arms: [{ a: [180, 180] }] }).prims], SOL1],
};
Object.assign(FIGURES, FORMES);

export function dessiner(id) {
  const [couches, sol, devant] = FIGURES[id]();
  if (devant) couches.push([devant]);
  return svg(id.replace(/^fig-/, 'p-'), couches, sol);
}
export const IDS = Object.keys(FIGURES);

// Les pictogrammes publiés (pictos.json et *.svg) sont écrits par publier.mjs.
