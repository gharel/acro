// Lecture et écriture de docs/inventaire/poses.json (spec 006) : une pose par figure, une personne par ligne,
// pour que les différences restent lisibles dans git. Utilisé par les scripts de saisie de la bibliothèque.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FICHIER_POSES = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'docs/inventaire/poses.json');

export const lirePoses = () => JSON.parse(fs.readFileSync(FICHIER_POSES, 'utf8'));

export function ecrirePoses(poses) {
  const ids = Object.keys(poses).sort((a, b) => a.localeCompare(b));
  const blocs = ids.map((id) => {
    const { personnes, ...reste } = poses[id];
    const tete = JSON.stringify(reste).slice(1, -1);
    const lignes = personnes.map((p) => '   ' + JSON.stringify(p));
    return ` ${JSON.stringify(id)}: {${tete ? tete + ', ' : ''}"personnes": [\n${lignes.join(',\n')}\n ]}`;
  });
  fs.writeFileSync(FICHIER_POSES, `{\n${blocs.join(',\n')}\n}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  // node scripts/poses.mjs : remet le fichier en forme.
  ecrirePoses(lirePoses());
  console.log('poses.json remis en forme');
}
