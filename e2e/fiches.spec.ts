import { expect, test, type Page } from '@playwright/test';

// Parcours des fiches depuis la bibliothèque : ouverture en haut de page, flèches du clavier,
// balayage du doigt, tri par numéro. Tests muets (voir playwright.config.ts : --mute-audio) ;
// l'appli ne parle ni ne joue de son quand navigator.webdriver est vrai.
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== '390', 'Un seul gabarit suffit : téléphone à 390 px.');
  // Premier lancement passé, sinon l'écran d'accueil couvre la bibliothèque.
  await page.goto('./');
  await page.evaluate(
    () =>
      new Promise<void>((ok, ko) => {
        const r = indexedDB.open('acro');
        r.onerror = () => ko();
        r.onsuccess = () => {
          const base = r.result;
          const tx = base.transaction('reglages', 'readwrite');
          tx.objectStore('reglages').put({ cle: 'accueilFait', valeur: true });
          tx.oncomplete = () => (base.close(), ok());
        };
      }),
  );
  await page.reload();
});

const idDeFiche = (page: Page) => page.evaluate(() => decodeURIComponent(location.hash).split('/fiche/')[1].split('?')[0]);

const attendreFiche = async (page: Page) => {
  await expect(page.locator('article[data-fiche] h1').first()).toBeVisible();
};

/** Simule un balayage horizontal du doigt sur l'article (TouchEvent synthétiques). */
async function balayer(page: Page, dx: number) {
  await page.evaluate((dx) => {
    const el = document.querySelector('article[data-fiche]')!;
    const cible = el.querySelector('h1') ?? el;
    const x0 = dx < 0 ? 300 : 90;
    const touche = (x: number) => new Touch({ identifier: 1, target: cible, clientX: x, clientY: 300 });
    const evt = (type: string, x: number, fin = false) =>
      cible.dispatchEvent(
        new TouchEvent(type, {
          bubbles: true,
          cancelable: true,
          touches: fin ? [] : [touche(x)],
          targetTouches: fin ? [] : [touche(x)],
          changedTouches: [touche(x)],
        }),
      );
    evt('touchstart', x0);
    evt('touchmove', x0 + dx / 2);
    evt('touchend', x0 + dx, true);
  }, dx);
}

test('ouvrir une fiche après avoir défilé loin : la fiche s’ouvre en haut', async ({ page }) => {
  await page.goto('./#/bibliotheque');
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 2500));
  await page.waitForTimeout(300);
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(1500);
  // Une carte déjà à l'écran : le clic de Playwright ne doit pas faire défiler la page.
  const lien = (await page.evaluate(() => {
    const l = [...document.querySelectorAll<HTMLAnchorElement>('a[href*="/fiche/"]')].find((a) => {
      const r = a.getBoundingClientRect();
      return r.top > 150 && r.bottom < innerHeight - 100;
    });
    return l?.getAttribute('href');
  }))!;
  expect(lien).toBeTruthy();
  const carte = page.locator(`a[href="${lien}"]`);
  await carte.click();
  await attendreFiche(page);
  await expect(page).toHaveURL(new RegExp(lien.replace(/^#/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Elle y reste quand le contenu finit de se dessiner.
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Retour : la bibliothèque retrouve sa position.
  await page.getByRole('button', { name: /Retour|Back/ }).first().click();
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  await page.waitForTimeout(500);
  const retour = await page.evaluate(() => window.scrollY);
  expect(Math.abs(retour - y)).toBeLessThan(200);
});

test('flèche droite et gauche : fiche suivante et précédente dans l’ordre de la liste', async ({ page }) => {
  await page.goto('./#/bibliotheque?t=figure');
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  const liens = await page.locator('a[href*="/fiche/"]').evaluateAll((l) => l.map((a) => decodeURIComponent(a.getAttribute('href')!).split('/fiche/')[1]));
  expect(liens.length).toBeGreaterThan(4);
  await page.locator('a[href*="/fiche/"]').nth(1).click();
  await attendreFiche(page);
  expect(await idDeFiche(page)).toBe(liens[1]);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => idDeFiche(page)).toBe(liens[2]);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => idDeFiche(page)).toBe(liens[3]);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => idDeFiche(page)).toBe(liens[2]);
});

test('balayage du doigt : fiche suivante puis précédente', async ({ page }) => {
  await page.goto('./#/bibliotheque?t=figure');
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  const liens = await page.locator('a[href*="/fiche/"]').evaluateAll((l) => l.map((a) => decodeURIComponent(a.getAttribute('href')!).split('/fiche/')[1]));
  await page.locator('a[href*="/fiche/"]').nth(1).click();
  await attendreFiche(page);
  await balayer(page, -200); // vers la gauche : fiche suivante
  await expect.poll(() => idDeFiche(page)).toBe(liens[2]);
  await attendreFiche(page);
  await balayer(page, 200); // vers la droite : fiche précédente
  await expect.poll(() => idDeFiche(page)).toBe(liens[1]);
  // Un geste surtout vertical ne change pas de fiche.
  await attendreFiche(page);
  await page.evaluate(() => {
    const cible = document.querySelector('article[data-fiche] h1')!;
    const t = (x: number, y: number) => new Touch({ identifier: 2, target: cible, clientX: x, clientY: y });
    const e = (type: string, x: number, y: number, fin = false) =>
      cible.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: fin ? [] : [t(x, y)], changedTouches: [t(x, y)] }));
    e('touchstart', 200, 200);
    e('touchend', 140, 500, true);
  });
  await page.waitForTimeout(300);
  expect(await idDeFiche(page)).toBe(liens[1]);
});

test('tri par numéro : l’ordre des cartes et des fiches suit le numéro', async ({ page }) => {
  await page.goto('./#/bibliotheque?t=figure&tri=numero');
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  const numeros = await page.locator('a[href*="/fiche/"] h3').evaluateAll((l) =>
    l.map((h) => /n°\s*(\d+)/.exec(h.textContent ?? '')?.[1]).filter((n): n is string => !!n).map(Number),
  );
  expect(numeros.length).toBeGreaterThan(10);
  expect(numeros).toEqual([...numeros].sort((a, b) => a - b));
  // Le tri choisi est gardé en ouvrant une fiche, puis en passant à la suivante.
  const liens = await page.locator('a[href*="/fiche/"]').evaluateAll((l) => l.map((a) => decodeURIComponent(a.getAttribute('href')!).split('/fiche/')[1]));
  await page.locator('a[href*="/fiche/"]').first().click();
  await attendreFiche(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => idDeFiche(page)).toBe(liens[1]);
  const liste: string[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('acro:liste') ?? '[]'));
  expect(liste.slice(0, 5)).toEqual(liens.slice(0, 5));
  // Retour à la bibliothèque : le tri est toujours là.
  await page.getByRole('button', { name: /Retour|Back/ }).first().click();
  await expect(page).toHaveURL(/tri=numero/);
});

test('la liste de balayage couvre toute la liste filtrée, pas seulement les cartes affichées', async ({ page }) => {
  await page.goto('./#/bibliotheque?t=figure&tri=numero');
  await expect(page.locator('a[href*="/fiche/"]').first()).toBeVisible();
  const affichees = await page.locator('a[href*="/fiche/"]').count();
  const liste: string[] = await page.evaluate(() => JSON.parse(sessionStorage.getItem('acro:liste') ?? '[]'));
  expect(liste.length).toBeGreaterThan(affichees);
});
