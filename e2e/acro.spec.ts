import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ECRANS = [
  '/',
  '/bibliotheque',
  '/bibliotheque?t=exercice',
  '/fiche/fig-star',
  '/fiche/fig-front-bird',
  '/fiche/transition-front-bird-to-star',
  '/pratiquer',
  '/tirage',
  '/atelier',
  '/progres',
  '/apprendre',
  '/apprendre/roles',
  '/apprendre/formes',
  '/apprendre/notions',
  '/apprendre/solaire',
  '/apprendre/lunaire',
  '/apprendre/massage',
  '/apprendre/securite',
  '/plus',
  '/reglages',
  '/donnees',
  '/confidentialite',
  '/a-propos',
  '/aide',
  '/lecteur/echauffement',
];

type Combinaison = { langue: 'fr' | 'en'; theme: 'light' | 'dark' };

/** Données d’exemple écrites directement dans IndexedDB : l’appli est testée remplie (AGENTS.md). */
async function remplir(page: Page, { langue, theme }: Combinaison) {
  await page.goto('./');
  await page.evaluate(
    async ({ langue, theme }) => {
      localStorage.setItem('acro:langue', langue);
      localStorage.setItem('skazy-outils:theme', JSON.stringify(theme));
      const base = await new Promise<IDBDatabase>((ok, ko) => {
        const r = indexedDB.open('acro');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const tables = ['reglages', 'progression', 'favoris', 'enchainements', 'seances'];
      const tx = base.transaction(tables, 'readwrite');
      const t = (n: string) => tx.objectStore(n);
      t('reglages').put({ cle: 'accueilFait', valeur: true });
      t('reglages').put({ cle: 'langue', valeur: langue });
      t('reglages').put({ cle: 'derniereSauvegarde', valeur: Date.now() });
      const jour = 86_400_000;
      for (const [figure, role, statut] of [
        ['fig-front-bird', 'base', 'acquise'],
        ['fig-front-bird', 'voltige', 'maitrisee'],
        ['fig-throne', 'base', 'acquise'],
        ['fig-folded-leaf', 'voltige', 'en-cours'],
        ['fig-star', 'base', 'en-cours'],
      ])
        t('progression').put({ id: `${figure}:${role}`, figure, role, statut, historique: [{ statut, date: Date.now() - 3 * jour }] });
      t('favoris').put({ id: 'fig-star', date: Date.now() });
      t('favoris').put({ id: 'fig-throne', date: Date.now() });
      t('enchainements').put({
        id: 'e2e-1',
        nom: 'Enchaînement du jeudi avec un nom assez long pour passer à la ligne',
        etapes: [
          { cle: 'fig-front-bird', duree: 20 },
          { cle: 'fig-throne', duree: 20 },
          { cle: 'fig-star', duree: 0, note: 'Parade obligatoire' },
        ],
        etiquettes: [],
        cree: Date.now() - 2 * jour,
        modifie: Date.now() - jour,
        joue: 3,
        dernierJeu: Date.now() - jour,
      });
      t('seances').put({ date: Date.now() - jour, nom: 'Séance solaire', etapes: 9, duree: 1260, ressenti: 'Bien, poignets à échauffer davantage' });
      await new Promise((ok) => (tx.oncomplete = ok));
      base.close();
    },
    { langue, theme },
  );
  await page.reload();
}

async function verifier(page: Page, chemin: string, theme: Combinaison['theme']) {
  await page.goto(`./#${chemin}`);
  await expect(page.locator('html')).toHaveAttribute('data-mode', theme);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.getByText(/Chargement…|Loading…/)).toHaveCount(0, { timeout: 15_000 });
  await page.waitForTimeout(150);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(debord, `débordement horizontal sur ${chemin}`).toBeLessThanOrEqual(0);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(
    r.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`),
    `axe sur ${chemin}`,
  ).toEqual([]);
}

test('premier lancement : bienvenue accessible, puis accueil', async ({ page }) => {
  await page.goto('./');
  const dialogue = page.getByRole('dialog');
  await expect(dialogue).toBeVisible();
  const r = await new AxeBuilder({ page }).include('[role=dialog]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
  await dialogue.getByRole('button', { name: 'Passer' }).click();
  await expect(dialogue).toBeHidden();
  await expect(page.locator('h1')).toHaveText('Acro');
});

test('recherche tolérante : une faute de frappe et l’anglais trouvent la figure', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque?q=%C3%A9toille');
  await expect(page.getByRole('link', { name: /^Étoile Star/ }).first()).toBeVisible();
  await page.goto('./#/bibliotheque?q=thron&t=figure');
  await expect(page.getByRole('link', { name: /^Trône/ }).first()).toBeVisible();
});

const COMBINAISONS: Combinaison[] = [
  { langue: 'fr', theme: 'light' },
  { langue: 'en', theme: 'dark' },
  { langue: 'fr', theme: 'dark' },
  { langue: 'en', theme: 'light' },
];

for (const c of COMBINAISONS) {
  test(`écrans remplis, ${c.langue}, ${c.theme}`, async ({ page }, info) => {
    // Les quatre combinaisons à 390 px ; deux à 320 et 1440 px pour garder une durée raisonnable.
    test.skip(info.project.name !== '390' && (c.langue === 'fr') !== (c.theme === 'light'), 'combinaison couverte à 390 px');
    await remplir(page, c);
    for (const chemin of ECRANS) await verifier(page, chemin, c.theme);
  });
}
