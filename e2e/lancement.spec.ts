import { expect, test } from '@playwright/test';

// Écran de lancement (spec 040) : barre qui avance seule, même avec « Réduire les animations », puis retiré
// quand le premier écran est prêt ; absent au rechargement qui suit une mise à jour.
test('la barre avance, même avec « Réduire les animations », puis l’écran disparaît', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Code de l’appli retenu : l’écran reste et sa barre doit avancer sans JavaScript.
  await page.route('**/assets/index-*.js', async (r) => {
    await new Promise((f) => setTimeout(f, 2000));
    await r.continue();
  });
  await page.goto('./', { waitUntil: 'commit' });
  await page.locator('#lancement').waitFor();
  const barre = () =>
    page.evaluate(() => {
      const a = document.querySelector('#lancement .lancement-avance');
      const c = document.querySelector('#lancement .lancement-barre');
      return a && c ? (a.getBoundingClientRect().width / c.getBoundingClientRect().width) * 100 : 0;
    });
  const debut = await barre();
  await page.waitForTimeout(600);
  expect(await barre()).toBeGreaterThan(debut + 10);
  await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('#racine')).not.toBeEmpty();
});

test('pas d’écran de lancement au rechargement qui suit une mise à jour', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#lancement')).toHaveCount(0, { timeout: 15_000 });
  await page.evaluate(() => sessionStorage.setItem('acro:maj', '1'));
  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('#lancement')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('acro:maj'))).toBeNull();
});
