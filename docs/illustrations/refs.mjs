// Images de référence pour l’IA (spec 030, 038) : la pose en volume (src/lib/corps.ts), base en bleu, voltige en orange,
// chaque personne entière, contacts qui se touchent, fond blanc, 1024 px.
// node docs/illustrations/refs.mjs <dossier> id1,id2,...   (poses lues dans docs/inventaire/poses.json)
import fs from 'node:fs';
const { dessiner, versSvg } = await import(new URL('../../src/lib/corps.ts', import.meta.url).href);
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('../../node_modules/playwright/index.mjs', import.meta.url).href);
const poses = JSON.parse(fs.readFileSync(new URL('../inventaire/poses.json', import.meta.url), 'utf8'));
const [out, liste] = process.argv.slice(2);
const nav = await chromium.launch({ args: ['--mute-audio'] });
const page = await nav.newPage({ viewport: { width: 1024, height: 1024 } });
for (const id of liste.split(',')) {
  if (!poses[id]) throw new Error(`pas de pose : ${id}`);
  // Camaïeu (spec 038) : haut, bas du corps plus foncé, cheveux foncés à l’opposé du nez.
  const pal = { base: '#3b82f6', voltige: '#f97316', parade: '#3b82f6', sol: '#9dbcf0', baseBas: '#1d4ed8', baseCheveux: '#1e3a8a', voltigeBas: '#c2410c', voltigeCheveux: '#7c2d12', peau: '#e8b48a' };
  const svg = versSvg(dessiner(poses[id], { contact: true }), 'deux', `ref-${id}`, pal).replace('<svg ', '<svg width="1024" height="1024" ');
  await page.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
  await page.screenshot({ path: `${out}/${id}.png`, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
}
await nav.close();
console.log('ok');
