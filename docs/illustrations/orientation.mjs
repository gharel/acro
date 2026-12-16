// Têtes et sol décrits à l’IA (retours du 13 décembre 2026) : les illustrations inversaient souvent les têtes (nez pris
// pour un chignon, tête à l’envers, de profil au lieu de face) et laissaient une main ou un pied dépasser du sol.
// Pour chaque personne : tête en haut, en bas ou à l’horizontale, et côté du visage (même règle que le nez de
// src/lib/corps.ts : du côté du ventre, de l’autre si la tête est tournée).
// node docs/illustrations/orientation.mjs id1,id2,...   → JSON { id: "phrase ajoutée à l’invite" }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { placer, ang } = await import(new URL('../../src/lib/pose.ts', import.meta.url).href);

const cote = (a) => {
  const d = ((a % 360) + 360) % 360;
  return d < 45 || d >= 315 ? 'right' : d < 135 ? 'down' : d < 225 ? 'left' : 'up';
};
const NOMS = { base: 'blue base', voltige: 'orange flyer', parade: 'spotter' };

// Bras (retours du 14 décembre 2026 : bras manquants, fusionnés, en trop) : chaque bras dit à l’IA, avec sa direction,
// tendu ou plié, et ce que touche la main ; deux bras confondus de profil sont dits ensemble.
const PARTIES = { tete: 'head', epaules: 'shoulders', hanche: 'hips', genoux: 'knees', pieds: 'feet', mains: 'hands', coudes: 'elbows' };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function touche(pose, i, m) {
  let mieux = null;
  pose.personnes.forEach((o, j) => {
    if (j === i) return;
    const q = placer(o);
    const mil = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    q.cuisses = q.genoux.map((g) => mil(q.hanche, g));
    q.hautBras = q.coudes.map((c, k) => mil(q.epaulesMembres[k], c));
    q.tronc = [mil(q.hanche, q.epaules)];
    for (const [k, nom] of Object.entries({ ...PARTIES, cuisses: 'thighs', hautBras: 'upper arms', tronc: 'torso' }))
      for (const pt of Array.isArray(q[k][0]) ? q[k] : [q[k]]) {
        const d = dist(m, pt);
        if (d < 6 && (!mieux || d < mieux.d)) mieux = { d, s: `the ${NOMS[o.role] ?? o.role}'s ${nom}` };
      }
  });
  if (mieux) return mieux.s;
  if (pose.sol !== undefined && m[1] > pose.sol - 5) return 'the floor';
  return null;
}
export function bras(pose) {
  return pose.personnes.map((p, i) => {
    const q = placer(p);
    const qui = `the ${NOMS[p.role] ?? p.role}`;
    const un = (k) => {
      const m = q.mains[k], e = q.epaulesMembres[k];
      const tendu = dist(e, m) > 0.9 * (dist(e, q.coudes[k]) + dist(q.coudes[k], m));
      const t = touche(pose, i, m);
      return `${tendu ? 'straight' : 'bent at the elbow'}, the hand going ${cote(ang(e, m))} from the shoulder${t ? ` to ${t}` : ''}`;
    };
    const a = un(0), b = q.mains.length > 1 ? un(1) : a;
    const mots = Object.keys(pose.personnes).length > 1 ? `${qui[0].toUpperCase()}${qui.slice(1)}` : 'The person';
    return a === b ? `${mots} has exactly two arms, side by side and both visible: ${a}.` : `${mots} has exactly two arms, both visible: one ${a}; the other ${b}.`;
  });
}

/** Phrase sur la tête de chaque personne et le sol, en anglais, pour l’invite. */
export function orientation(pose) {
  const n = pose.personnes.length;
  const phrases = pose.personnes.map((p, i) => {
    const q = placer(p);
    const qui = n === 1 ? 'the person' : `the ${NOMS[p.role] ?? p.role}${pose.personnes.filter((x) => x.role === p.role).length > 1 ? ` number ${i + 1}` : ''}`;
    // Base couchée vue depuis sa tête : tronc raccourci, on ne voit que le sommet du crâne.
    if (p.face && p.regard === -1 && p.raccourci) return `${qui} lies on the back on the floor with the head closest to the viewer, so only the top of the head with hair is visible, no face, and the torso is foreshortened behind it`;
    if (p.face && p.regard === -1) return `${qui} is seen from behind: the back, and the back of the head with hair only, no face`;
    if (p.face) return `${qui} is seen from the front, face toward the viewer`;
    const dt = ang(q.epaules, q.tete);
    const sens = cote(dt) === 'up' ? 'upright, above the shoulders' : cote(dt) === 'down' ? 'upside down, below the shoulders' : 'horizontal, in line with the shoulders';
    const visage = cote(dt + 90 * (p.k ?? 1) * (p.regard ?? 1));
    return `${qui} has the head ${sens}, seen in profile with the face and nose pointing ${visage} and the hair on the opposite side`;
  });
  let s = `Head check: ${phrases.join('; ')}. Never draw a bun or ponytail that could look like a nose. ${bras(pose).join(' ')}`;
  if (pose.sol !== undefined) s += ' The floor is one straight line across the whole width of the image; every hand, foot, knee or head that touches the floor rests on that line, never past its ends.';
  return s;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const poses = JSON.parse(fs.readFileSync(new URL('../inventaire/poses.json', import.meta.url), 'utf8'));
  const sortie = {};
  for (const id of process.argv[2].split(',')) sortie[id] = orientation(poses[id]);
  process.stdout.write(JSON.stringify(sortie));
}
