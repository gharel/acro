// Images de référence pour l'IA : la pose en volume, deux tons, fond blanc, 1024 px.
// node refs.mjs <dossier> id1,id2,...
import { pathToFileURL } from 'node:url';
const { corps } = await import(new URL('../pictos/corps.mjs', import.meta.url).href);
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const [out, liste] = process.argv.slice(2);
const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 1024, height: 1024 } });
for (const id of liste.split(',')) {
  const svg = corps(id, 'deux', { base: '#3b82f6', voltige: '#f97316', contact: true }).replace('<svg ', '<svg width="1024" height="1024" ');
  await page.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
  await page.screenshot({ path: `${out}/${id}.png`, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
}
await nav.close();
console.log('ok');
