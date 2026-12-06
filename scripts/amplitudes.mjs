// Poses de la bibliothèque dont une articulation dépasse son amplitude (spec 035), à revoir dans la fiche.
// node scripts/amplitudes.mjs
import { lirePoses } from './poses.mjs';

const { horsLimites } = await import(new URL('../src/lib/limites.ts', import.meta.url).href);
let n = 0;
for (const [id, pose] of Object.entries(lirePoses()))
  pose.personnes.forEach((p) => {
    const h = horsLimites(p);
    if (!h.length) return;
    n++;
    console.log(`${id} (${p.role}) : ${h.map((x) => `${x.j} ${x.angle}°`).join(', ')}`);
  });
console.log(`${n} personne(s) au-delà de l’amplitude`);
