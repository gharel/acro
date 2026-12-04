// Écrit les pictogrammes publiés : node publier.mjs <dossier>
// Corps en volume, silhouette pleine (corps.mjs, spec 030), un SVG par figure et pictos.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IDS } from './pictos.mjs';
import { corps } from './corps.mjs';

const out = process.argv[2] ?? fileURLToPath(new URL('.', import.meta.url));
fs.mkdirSync(out, { recursive: true });
const tous = {};
for (const id of IDS) {
  tous[id] = corps(id, 'plein');
  fs.writeFileSync(path.join(out, id.replace(/^fig-/, '') + '.svg'), `${tous[id]}
`);
}
fs.writeFileSync(path.join(out, 'pictos.json'), `${JSON.stringify(tous, null, 1)}
`);
console.log(IDS.length, 'pictogrammes');
