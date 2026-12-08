// Reporte dans docs/inventaire/poses.json les schémas retouchés exportés depuis les Réglages (spec 035), puis
// donne la commande qui régénère leurs illustrations par l’IA locale (spec 030 ; relues une à une avant publier.py).
// node scripts/appliquer-schemas.mjs <acro-schemas-AAAA-MM-JJ.json> [id1,id2,…]
import fs from 'node:fs';
import { ecrirePoses, lirePoses } from './poses.mjs';

const { poseValide, arrondirPose } = await import(new URL('../src/lib/pose.ts', import.meta.url).href);

const [fichier, filtre] = process.argv.slice(2);
if (!fichier) {
  console.error('Usage : node scripts/appliquer-schemas.mjs <fichier exporté> [id1,id2,…]');
  process.exit(1);
}
const f = JSON.parse(fs.readFileSync(fichier, 'utf8'));
if (f.app !== 'acro' || f.type !== 'schemas-retouches' || f.version !== 1 || !Array.isArray(f.schemas)) {
  console.error('Ce fichier n’est pas un export de schémas retouchés d’Acro.');
  process.exit(1);
}
const garder = filtre ? new Set(filtre.split(',')) : null;
const poses = lirePoses();
const faits = [];
for (const s of f.schemas) {
  if (garder && !garder.has(s.id)) continue;
  if (!poseValide(s.pose)) {
    console.warn(`ignorée : pose invalide pour ${s.id}`);
    continue;
  }
  // Schéma dessiné dans la fiche d’une figure ou d’une forme qui n’en avait pas : nouvelle pose, consignes à écrire.
  if (!poses[s.id]) console.warn(`nouvelle pose : ${s.id} n’avait pas de schéma ; vérifier les sources et écrire ses consignes (consignes.json)`);
  else if (JSON.stringify(poses[s.id]) !== JSON.stringify(s.origine)) console.warn(`attention : la pose de ${s.id} a changé depuis la retouche, la retouche la remplace`);
  poses[s.id] = arrondirPose(s.pose);
  faits.push(s.id);
}
ecrirePoses(poses);
console.log(`${faits.length} pose(s) reportée(s) dans docs/inventaire/poses.json`);
if (faits.length) {
  console.log('Contrôles : npm run donnees && npm test');
  console.log(`Illustrations : python docs/illustrations/lot.py <dossier> <graine> ${faits.join(' ')}`);
}
