// Captures de la vitrine (spec 025) : bibliothèque, lecteur, mode classe, en français et en anglais, en clair et en sombre.
// Usage : npm run build && npx vite preview --host 127.0.0.1 --port 4173, puis node docs/captures/vitrine.mjs
// Écrit public/vitrine/<écran>-<langue>-<thème>.webp (540 × 1170, affichées en 360 × 780). La conversion en WebP passe par Pillow.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const URL = process.env.ACRO_URL ?? 'http://127.0.0.1:4173/acro/';
const SORTIE = resolve(import.meta.dirname, '../../public/vitrine');
const TEMP = mkdtempSync(join(tmpdir(), 'acro-vitrine-'));
mkdirSync(SORTIE, { recursive: true });

/** Données d’exemple, sans personne réelle : un enchaînement et un cours. */
async function remplir(page, langue, theme) {
  await page.goto(URL);
  await page.evaluate(
    async ({ langue, theme }) => {
      localStorage.setItem('acro:langue', langue);
      localStorage.setItem('skazy-outils:theme', JSON.stringify(theme));
      const base = await new Promise((ok, ko) => {
        const r = indexedDB.open('acro');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const tx = base.transaction(['reglages', 'enchainements', 'cours', 'progression'], 'readwrite');
      const t = (n) => tx.objectStore(n);
      for (const [cle, valeur] of [
        ['accueilFait', true],
        ['vitrineVue', true],
        ['langue', langue],
        ['derniereSauvegarde', Date.now()],
        ['modeEnseignant', true],
        ['quoiDeNeufVu', '9.9.9'],
      ])
        t('reglages').put({ cle, valeur });
      t('progression').put({ id: 'fig-front-bird:voltige', figure: 'fig-front-bird', role: 'voltige', statut: 'acquise', historique: [] });
      t('enchainements').put({
        id: 'vitrine',
        nom: langue === 'fr' ? 'Séance du jeudi' : 'Thursday session',
        etapes: [
          { cle: 'fig-front-bird', duree: 30 },
          { cle: 'fig-throne', duree: 30 },
          { cle: 'fig-star', duree: 30 },
        ],
        etiquettes: [],
        cree: Date.now(),
        modifie: Date.now(),
        joue: 0,
      });
      t('cours').put({
        id: 'vitrine',
        titre: langue === 'fr' ? 'Découverte' : 'Intro class',
        date: Date.now() + 86_400_000,
        duree: 60,
        blocs: [{ type: 'figure', titre: langue === 'fr' ? 'Figure' : 'Pose', duree: 20, etapes: [{ cle: 'fig-front-bird', duree: 0 }, { cle: 'fig-throne', duree: 0 }], consigne: langue === 'fr' ? 'Bras tendus, regard loin devant.' : 'Straight arms, eyes far ahead.' }],
      });
      await new Promise((ok) => (tx.oncomplete = ok));
      base.close();
    },
    { langue, theme },
  );
}

const navigateur = await chromium.launch();
for (const langue of ['fr', 'en'])
  for (const theme of ['light', 'dark']) {
    const contexte = await navigateur.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5, colorScheme: theme, reducedMotion: 'reduce' });
    const page = await contexte.newPage();
    await remplir(page, langue, theme);
    for (const [id, chemin] of [
      ['bibliotheque', '#/bibliotheque'],
      ['lecteur', '#/lecteur/vitrine'],
      ['classe', '#/classe/vitrine'],
    ]) {
      await page.goto(URL + chemin);
      await page.reload();
      await page.waitForTimeout(1500);
      const png = join(TEMP, `${id}-${langue}-${theme}.png`);
      await page.screenshot({ path: png });
      execFileSync('python', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], "WEBP", quality=82, method=6)', png, join(SORTIE, `${id}-${langue}-${theme}.webp`)]);
      console.log(`${id}-${langue}-${theme}.webp`);
    }
    await contexte.close();
  }
await navigateur.close();
rmSync(TEMP, { recursive: true, force: true });
