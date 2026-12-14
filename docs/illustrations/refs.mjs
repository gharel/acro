// Images de référence pour l’IA (spec 030, 038) : la pose en volume (src/lib/corps.ts), base en bleu, voltige en orange,
// chaque personne entière, contacts qui se touchent, fond blanc, 1024 px.
// node docs/illustrations/refs.mjs <dossier> id1,id2,...   (poses lues dans docs/inventaire/poses.json)
import fs from 'node:fs';
const { dessiner, versSvg } = await import(new URL('../../src/lib/corps.ts', import.meta.url).href);
const { placer } = await import(new URL('../../src/lib/pose.ts', import.meta.url).href);
const { chromium } = await import(process.env.PLAYWRIGHT ?? new URL('../../node_modules/playwright/index.mjs', import.meta.url).href);
const poses = JSON.parse(fs.readFileSync(new URL('../inventaire/poses.json', import.meta.url), 'utf8'));
const [out, liste] = process.argv.slice(2);
const nav = await chromium.launch({ args: ['--mute-audio'] });
const page = await nav.newPage({ viewport: { width: 1024, height: 1024 } });
for (const id of liste.split(',')) {
  if (!poses[id]) throw new Error(`pas de pose : ${id}`);
  // Camaïeu (spec 038) : haut, bas du corps plus foncé, cheveux foncés à l’opposé du nez.
  const pal = { base: '#3b82f6', voltige: '#f97316', parade: '#3b82f6', sol: '#9dbcf0', baseBas: '#1d4ed8', baseCheveux: '#1e3a8a', voltigeBas: '#c2410c', voltigeCheveux: '#7c2d12', peau: '#e8b48a' };
  // Deux bras confondus de profil : le second est écarté de 8° dans la référence, pour que l’IA dessine bien deux bras
  // (retours du 14 décembre 2026 : « il manque un bras »). Le schéma de l’appli ne change pas.
  const pose = structuredClone(poses[id]);
  for (const p of pose.personnes)
    if (p.bras?.length === 2 && p.bras[0].a === p.bras[1].a && p.bras[0].b === p.bras[1].b)
      p.bras[1] = { ...p.bras[1], a: p.bras[1].a + 8, b: p.bras[1].b + 8 };
  const d = dessiner(pose, { contact: true });
  const svg = versSvg(d, 'deux', `ref-${id}`, pal).replace('<svg ', '<svg width="1024" height="1024" ');
  await page.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
  await page.screenshot({ path: `${out}/${id}.png`, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
  // Masque des bras (verifier.py) : chaque bras de chaque personne dans sa couleur, rouge = 20 × (n° du bras + 1).
  const [vx, vy, c] = d.cadre;
  let n = 0, traits = '';
  for (const p of pose.personnes) {
    const q = placer(p);
    q.mains.forEach((m, k) => {
      n += 1;
      const pts = [q.epaulesMembres[k], q.coudes[k], m].map((x) => x.join(',')).join(' ');
      traits += `<polyline points="${pts}" fill="none" stroke="rgb(${20 * n},0,0)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
  }
  await page.setContent(`<body style="margin:0;background:#fff"><svg width="1024" height="1024" viewBox="${vx} ${vy} ${c} ${c}" shape-rendering="crispEdges">${traits}</svg></body>`);
  await page.screenshot({ path: `${out}/${id}.bras.png`, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
}
await nav.close();
console.log('ok');
