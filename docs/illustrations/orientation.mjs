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

/** Phrase sur la tête de chaque personne et le sol, en anglais, pour l’invite. */
export function orientation(pose) {
  const n = pose.personnes.length;
  const phrases = pose.personnes.map((p, i) => {
    const q = placer(p);
    const qui = n === 1 ? 'the person' : `the ${NOMS[p.role] ?? p.role}${pose.personnes.filter((x) => x.role === p.role).length > 1 ? ` number ${i + 1}` : ''}`;
    if (p.face) return `${qui} is seen from the front, face toward the viewer`;
    const dt = ang(q.epaules, q.tete);
    const sens = cote(dt) === 'up' ? 'upright, above the shoulders' : cote(dt) === 'down' ? 'upside down, below the shoulders' : 'horizontal, in line with the shoulders';
    const visage = cote(dt + 90 * (p.k ?? 1) * (p.regard ?? 1));
    return `${qui} has the head ${sens}, seen in profile with the face and nose pointing ${visage} and the hair on the opposite side`;
  });
  let s = `Head check: ${phrases.join('; ')}. Never draw a bun or ponytail that could look like a nose.`;
  if (pose.sol !== undefined) s += ' The floor is one straight line across the whole width of the image; every hand, foot, knee or head that touches the floor rests on that line, never past its ends.';
  return s;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const poses = JSON.parse(fs.readFileSync(new URL('../inventaire/poses.json', import.meta.url), 'utf8'));
  const sortie = {};
  for (const id of process.argv[2].split(',')) sortie[id] = orientation(poses[id]);
  process.stdout.write(JSON.stringify(sortie));
}
