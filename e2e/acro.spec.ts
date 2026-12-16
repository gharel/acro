import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import lz from 'lz-string';
import { fileURLToPath } from 'node:url';

// Figure personnelle partagée par lien (spec 003) : le contenu seul, sans identifiant ni date.
const FIGURE_PARTAGEE = lz.compressToEncodedURIComponent(
  JSON.stringify({ v: 1, f: { fr: 'Étoile du parc reçue par lien', description: 'Variante vue en jam.', consignes: { base: 'Bras verrouillés' }, vaVers: ['fig-star', 'perso-ailleurs'] } }),
);

const ECRANS = [
  '/',
  '/bibliotheque',
  '/bibliotheque?t=exercice',
  '/bibliotheque?t=figure&ab=mains,pieds&av=pieds&ax=1',
  '/fiche/fig-star',
  '/fiche/fig-front-bird',
  '/fiche/transition-front-bird-to-star',
  '/bibliotheque?mes=1',
  '/fiche/perso-e2e',
  '/mes-figures/nouvelle',
  '/mes-figures/perso-e2e',
  `/figure-partagee/${FIGURE_PARTAGEE}`,
  '/figure-partagee/illisible',
  '/pratiquer',
  '/tirage',
  '/atelier',
  '/atelier/e2e-1',
  '/carte',
  '/carte?n=fig-front-bird',
  '/contribuer',
  '/editeur',
  '/editeur?depuis=fig-throne',
  '/planche',
  '/fiche/fig-airplane',
  '/decouvrir',
  '/lecteur/m:machine-3-step-3-1',
  '/apprendre/lexique',
  '/apprendre/quiz',
  '/apprendre/cartes',
  '/apprendre/minuteur',
  '/minuteur?t=30&r=15&n=4&ex=ex-knuckle-push-ups',
  '/journal',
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
  '/partenaires',
  '/partenaires/p-e2e',
  '/duo',
  '/jam',
  '/jam/direct',
  '/medias',
  '/medias/comparer',
  '/enseigner',
  '/enseigner/cours',
  '/enseigner/groupe/g-e2e',
  '/enseigner/eleves',
  '/enseigner/eleve/el-e2e',
  '/enseigner/cours/c-e2e',
  '/enseigner/cycle/cy-e2e',
  '/classe/c-e2e',
  '/classe',
  '/projection',
  '/imprimer/figure/fig-star',
  '/imprimer/planche?ids=fig-star,fig-throne,fig-front-bird',
  '/imprimer/enchainement/e2e-1',
  '/imprimer/cours/c-e2e',
  '/imprimer/cycle/cy-e2e',
  '/imprimer/lexique',
  '/imprimer/feuille-eleve/c-e2e',
  '/imprimer/bilan/el-e2e',
  '/imprimer/attestation',
  '/imprimer/presence/g-e2e',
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
      const tables = [
        'reglages',
        'progression',
        'favoris',
        'enchainements',
        'seances',
        'douleurs',
        'cartes',
        'partenaires',
        'eleves',
        'groupes',
        'cours',
        'cycles',
        'presences',
        'evaluations',
        'figuresPerso',
      ];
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
      t('figuresPerso').put({
        id: 'perso-e2e',
        fr: 'Oiseau tournant du jeudi avec un nom assez long pour passer à la ligne',
        en: 'Thursday turning bird',
        alias: ['Oiseau du parc'],
        famille: 'Base allongée',
        niveau: 2,
        inversion: false,
        description: 'Variante travaillée en jam : la voltige tourne d’un quart.\nÀ tenir cinq secondes.',
        consignes: { base: 'Bras verrouillés\nPieds sur les hanches', voltige: 'Gainage', parade: 'Aux épaules' },
        prerequis: ['fig-front-bird'],
        vientDe: ['fig-front-bird'],
        vaVers: ['fig-star'],
        sources: ['https://example.org/oiseau-tournant'],
        cree: Date.now() - jour,
        modifie: Date.now() - jour,
      });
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
      t('seances').put({
        date: Date.now() - 8 * jour,
        nom: 'Jam du jeudi au parc avec un nom assez long',
        etapes: 0,
        duree: 5400,
        type: 'jam',
        lieu: 'Parc Brun',
        partenaires: ['Lou', 'Sam'],
        role: 'plusieurs',
        energie: 4,
        plaisir: 5,
        correction: 'Garder les bras verrouillés en base',
        figures: ['fig-front-bird', 'fig-throne'],
      });
      t('douleurs').put({ id: 'd-e2e', date: Date.now() - 2 * jour, zone: 'poignets', intensite: 3, note: 'Après la jam' });
      t('cartes').put({ id: 'lex|lex-base', facilite: 2.5, intervalle: 1, repetitions: 1, prochaine: Date.now() - jour, vues: 2, justes: 1 });
      t('reglages').put({ cle: 'minuteurs', valeur: [{ nom: 'Gainage du lundi', travail: 40, repos: 20, tours: 6, exercices: [] }] });
      t('partenaires').put({
        id: 'p-e2e',
        surnom: 'Lou',
        roles: ['voltige'],
        objectif: 'Tenir l’étoile 10 secondes',
        cree: Date.now(),
        duo: {
          date: Date.now() - jour,
          progression: [
            { figure: 'fig-front-bird', role: 'voltige', statut: 'maitrisee' },
            { figure: 'fig-throne', role: 'voltige', statut: 'acquise' },
            { figure: 'fig-star', role: 'voltige', statut: 'en-cours' },
          ],
        },
      });
      t('partenaires').put({ id: 'p-e2e-2', surnom: 'Sam avec un surnom assez long pour passer à la ligne', roles: ['base', 'parade'], cree: Date.now() });
      // Espace enseignant (specs 017 à 020) : un groupe, deux élèves, un cycle et un cours à venir.
      t('reglages').put({ cle: 'modeEnseignant', valeur: true });
      t('groupes').put({ id: 'g-e2e', nom: 'Débutants du jeudi soir au gymnase municipal', jour: 4, heure: '19:00', lieu: 'Gymnase', niveau: 2 });
      t('eleves').put({ id: 'el-e2e', nom: 'Camille Élève-Secrète', groupe: 'g-e2e', roles: ['base', 'voltige'], niveau: 2, vigilance: 'Épaule droite', cree: Date.now(), notes: 'Entorse cheville' });
      t('eleves').put({ id: 'el-e2e-2', nom: 'Dominique avec un prénom composé assez long', groupe: 'g-e2e', roles: ['voltige'], cree: Date.now() });
      t('cycles').put({ id: 'cy-e2e', nom: 'Trimestre d’automne', groupe: 'g-e2e', cree: Date.now() - 9 * jour });
      const blocs = [
        { type: 'accueil', titre: 'Accueil', duree: 5, etapes: [] },
        { type: 'echauffement', titre: 'Échauffement', duree: 15, etapes: [{ cle: 'ex-knuckle-push-ups', duree: 0 }], fait: true },
        {
          type: 'figure',
          titre: 'Figure',
          duree: 30,
          etapes: [
            { cle: 'fig-front-bird', duree: 0 },
            { cle: 'fig-star', duree: 0 },
          ],
          consigne: 'Parade aux épaules',
          materiel: 'Tapis',
        },
        { type: 'retour-calme', titre: 'Retour au calme', duree: 10, etapes: [] },
      ];
      t('cours').put({ id: 'c-e2e-0', titre: 'Premier cours', date: Date.now() - 7 * jour, duree: 60, groupe: 'g-e2e', cycle: 'cy-e2e', blocs: blocs.slice(0, 2) });
      t('cours').put({
        id: 'c-e2e',
        titre: 'Oiseau et étoile, cours du jeudi',
        date: Date.now() + jour,
        duree: 60,
        groupe: 'g-e2e',
        cycle: 'cy-e2e',
        objectif: 'Tenir l’oiseau',
        blocs,
        notes: 'Penser aux tapis',
      });
      t('presences').put({ id: 'c-e2e-0|el-e2e', cours: 'c-e2e-0', eleve: 'el-e2e', present: true });
      t('presences').put({ id: 'c-e2e-0|el-e2e-2', cours: 'c-e2e-0', eleve: 'el-e2e-2', present: false });
      t('presences').put({ id: 'c-e2e|el-e2e', cours: 'c-e2e', eleve: 'el-e2e', present: true });
      t('presences').put({ id: 'c-e2e|el-e2e-2', cours: 'c-e2e', eleve: 'el-e2e-2', present: true });
      t('evaluations').put({ id: 'el-e2e|fig-front-bird|base', eleve: 'el-e2e', figure: 'fig-front-bird', role: 'base', statut: 'acquise', date: Date.now() - 7 * jour });
      t('evaluations').put({ id: 'el-e2e|fig-star|voltige', eleve: 'el-e2e', figure: 'fig-star', role: 'voltige', statut: 'en-cours', date: Date.now() - 7 * jour });
      t('reglages').put({
        cle: 'jam',
        valeur: {
          presents: [
            { surnom: 'Lou', roles: ['voltige'] },
            { surnom: 'Sam', roles: ['base', 'parade'] },
            { surnom: 'Alex', roles: ['base', 'voltige'] },
            { surnom: 'Noa', roles: ['base', 'voltige', 'parade'] },
            { surnom: 'Mina', roles: ['voltige'] },
          ],
          minutes: 5,
          changement: 30,
          tours: 6,
          niveau: 2,
          graine: 42,
        },
      });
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
    r.violations.map(
      (v) =>
        `${v.id} : ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(' | ')}`,
    ),
    `axe sur ${chemin}`,
  ).toEqual([]);
}

test('premier lancement : vitrine, puis bienvenue accessible, puis accueil', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/decouvrir$/);
  await expect(page.locator('h1')).toBeVisible();
  await page.getByRole('button', { name: 'Ouvrir Acro' }).click();
  const dialogue = page.getByRole('dialog');
  await expect(dialogue).toBeVisible();
  const r = await new AxeBuilder({ page }).include('[role=dialog]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
  await dialogue.getByRole('button', { name: 'Passer' }).click();
  await expect(dialogue).toBeHidden();
  await expect(page.locator('h1')).toHaveText('Apprendre, pratiquer et enseigner l’acroyoga');
});

test('recherche tolérante : une faute de frappe et l’anglais trouvent la figure', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque?q=%C3%A9toille');
  await expect(page.getByRole('link', { name: /^n°.\d+\s?Étoile Star/ }).first()).toBeVisible();
  await page.goto('./#/bibliotheque?q=thron&t=figure');
  await expect(page.getByRole('link', { name: /^n°.\d+\s?Trône/ }).first()).toBeVisible();
});

test('appuis : écarter les pieds de la voltige dans les mains de la base (spec 034)', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque?t=figure&q=foot%20to%20hand');
  await expect(page.getByRole('heading', { name: /^n°.\d+\s?Foot to Hand$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Filtres/ }).click();
  await page.getByRole('radio', { name: 'Écarter' }).click();
  await page.getByRole('toolbar', { name: 'La base porte avec ses…' }).getByRole('button', { name: 'Mains' }).click();
  await page.getByRole('toolbar', { name: '… sur la voltige, au niveau de…' }).getByRole('button', { name: 'Pieds' }).click();
  await expect(page).toHaveURL(/ax=1/);
  await expect(page.getByRole('button', { name: /^Retirer le filtre Sans.: La base porte avec ses… · Mains/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^n°.\d+\s?Foot to Hand$/ })).toHaveCount(0);
});

test('atelier : une étape se range au clavier par sa poignée', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/atelier/e2e-1');
  const etapes = page.locator('ol').first().locator(':scope > li');
  await expect(etapes).toHaveCount(3);
  await expect(etapes.first()).toContainText('Oiseau');
  await page.getByRole('button', { name: /^Déplacer l’étape Oiseau/ }).focus();
  // dnd-kit écoute le clavier au tic suivant la prise : on laisse un court temps entre les touches.
  for (const touche of ['Space', 'ArrowDown', 'Space']) {
    await page.keyboard.press(touche);
    await page.waitForTimeout(250);
  }
  await expect(etapes.first()).toContainText('Trône');
  await expect(etapes.nth(1)).toContainText('Oiseau');
  const enBase = await page.evaluate(
    () =>
      new Promise<string[]>((ok) => {
        const r = indexedDB.open('acro');
        r.onsuccess = () => {
          const g = r.result.transaction('enchainements').objectStore('enchainements').get('e2e-1');
          g.onsuccess = () => ok(g.result.etapes.map((x: { cle: string }) => x.cle));
        };
      }),
  );
  expect(enBase).toEqual(['fig-throne', 'fig-front-bird', 'fig-star']);
});

test('tirage : aucune position sans fiche ni entrée « nom seul » par défaut', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  for (let i = 0; i < 5; i++) {
    await page.goto('./#/tirage');
    await page.getByRole('button', { name: 'Encore' }).click();
    const liens = page.locator('ol').first().locator(':scope > li');
    await expect(liens.first()).toBeVisible();
    // Chaque étape tirée est un lien vers une fiche : une position sans fiche s’affiche en texte seul.
    const sansLien = await liens.evaluateAll((l) => l.filter((li) => !li.querySelector('a')).length);
    expect(sansLien).toBe(0);
  }
});

test('quiz : une série de 10 questions se joue au clavier jusqu’au score', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/apprendre/quiz');
  await page.getByRole('button', { name: 'Commencer une série' }).click();
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Question ${i} sur 10`, { exact: true })).toBeVisible();
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Valider' }).click();
    await page.getByRole('button', { name: i === 10 ? 'Voir le score' : 'Question suivante' }).click();
  }
  await expect(page.getByText(/bonnes? réponses? sur 10/)).toBeVisible();
});

test('cartes : une carte sue est enregistrée avec sa prochaine date', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/apprendre/cartes');
  await page.getByRole('button', { name: 'Réviser' }).click();
  await page.getByRole('button', { name: 'Retourner', exact: true }).click();
  await page.getByRole('button', { name: 'Sue', exact: true }).click();
  const cartes = await page.evaluate(
    () =>
      new Promise<{ id: string; prochaine: number }[]>((ok) => {
        const r = indexedDB.open('acro');
        r.onsuccess = () => {
          const g = r.result.transaction('cartes').objectStore('cartes').getAll();
          g.onsuccess = () => ok(g.result);
        };
      }),
  );
  // La carte due (lex-base) passe en premier : sue, elle revient au plus tôt dans un jour.
  const base = cartes.find((c) => c.id === 'lex|lex-base');
  expect(base?.prochaine ?? 0).toBeGreaterThan(Date.now() + 12 * 3_600_000);
});

test('duo : le lien ne contient ni douleur ni donnée d’élève, et se reçoit dans le carnet', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/duo');
  await page.getByLabel('Mon surnom').fill('Robin');
  await page.getByLabel('Mon surnom').blur();
  const lien = await page.getByLabel('Lien Duo à envoyer').inputValue();
  expect(lien).toMatch(/#\/duo\/[A-Za-z0-9+\-$]+$/);
  const code = lien.split('#/duo/')[1];
  const brut = lz.decompressFromEncodedURIComponent(code);
  expect(JSON.parse(brut).s).toBe('Robin');
  // Les douleurs, notes, séances et élèves remplis par remplir() ne doivent jamais apparaître dans le lien.
  expect(brut).not.toMatch(/poignets|Après la jam|Camille|Entorse|Séance solaire|Lou|Parc Brun/);
  await page.goto(`./#/duo/${code}`);
  await expect(page.locator('h1')).toHaveText('Duo avec Robin');
  await expect(page.getByText(/Figures à deux maintenant/)).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/#\/partenaires\/.+/);
  await expect(page.locator('h1')).toHaveText('Robin');
  await expect(page.getByText(/Dernier échange Duo/)).toBeVisible();
});

test('figures personnelles : création reliée, fiche, bibliothèque, lien sans donnée personnelle, suppression', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque');
  await page.getByRole('link', { name: 'Créer une figure' }).click();
  await expect(page.locator('h1')).toHaveText('Nouvelle figure');
  // Sans nom, l’enregistrement est refusé avec un message lisible.
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('alert')).toContainText('au moins un nom');
  await page.getByLabel('Nom en français').fill('Étoile du parc');
  await page.getByLabel('Description').fill('Variante vue en jam.');
  await page.getByLabel('En base').fill('Bras verrouillés\nRegard sur la voltige');
  await page.getByLabel('Prérequis', { exact: true }).fill('oiseau');
  await page
    .getByRole('button', { name: /^Oiseau/ })
    .first()
    .click();
  await page.getByLabel('Où aller ensuite ?').fill('star');
  await page.getByRole('button', { name: /^Star/ }).first().click();
  await expect(page.getByRole('button', { name: 'Retirer Star' })).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/#\/fiche\/perso-[a-z0-9-]+$/);
  const id = page.url().split('#/fiche/')[1];
  await expect(page.locator('h1')).toHaveText('Étoile du parc');
  await expect(page.getByText('Figure personnelle').first()).toBeVisible();
  await expect(page.getByText('Regard sur la voltige')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Star' }).first()).toBeVisible();
  await expect(page.getByText('Proposer une correction')).toHaveCount(0);

  // Le lien de partage ne porte que la figure : ni identifiant, ni date, ni donnée d’élève, de douleur ou de séance.
  await page.evaluate(() => {
    (window as unknown as { lien: string }).lien = '';
    navigator.share = async (d?: ShareData) => void ((window as unknown as { lien: string }).lien = d?.url ?? '');
  });
  await page.getByRole('button', { name: 'Partager' }).click();
  const lien = await page.evaluate(() => (window as unknown as { lien: string }).lien);
  expect(lien).toMatch(/#\/figure-partagee\/[A-Za-z0-9+\-$]+$/);
  const brut = lz.decompressFromEncodedURIComponent(lien.split('#/figure-partagee/')[1]);
  expect(JSON.parse(brut).f.fr).toBe('Étoile du parc');
  expect(brut).not.toMatch(/perso-|"cree"|"modifie"|"id"|poignets|Après la jam|Camille|Entorse|Séance solaire|Lou|Parc Brun/);

  // Reçue par lien, la figure s’ajoute sous un nouvel identifiant.
  await page.goto(`./#/figure-partagee/${lien.split('#/figure-partagee/')[1]}`);
  await expect(page.locator('h1')).toHaveText('Étoile du parc');
  await page.getByRole('button', { name: 'Ajouter à mes figures' }).click();
  await expect(page).toHaveURL(/#\/fiche\/perso-[a-z0-9-]+$/);
  expect(page.url().split('#/fiche/')[1]).not.toBe(id);

  // La bibliothèque les retrouve avec le filtre « Mes figures » (la figure de remplir() comprise).
  await page.goto('./#/bibliotheque?mes=1');
  // Les filtres sont repliés derrière « Filtres », qui affiche leur nombre ; chaque filtre actif reste visible en pastille.
  const filtres = page.getByRole('button', { name: /^Filtres/ });
  await expect(page.getByRole('button', { name: 'Retirer le filtre Mes figures (3)' })).toBeVisible();
  await expect(filtres).toContainText('1');
  await filtres.click();
  await expect(page.getByRole('button', { name: 'Mes figures (3)', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Étoile du parc' })).toHaveCount(2);

  // Suppression avec retour possible.
  await page.goto(`./#/fiche/${id}`);
  await page.getByRole('button', { name: 'Supprimer' }).click();
  await expect(page).toHaveURL(/#\/bibliotheque\?mes=1$/);
  await expect(page.getByText('Figure supprimée')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Étoile du parc' })).toHaveCount(1);
});

test('éditeur de pose : une articulation se déplace au clavier, Ctrl+Z annule (spec 006)', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/editeur?depuis=fig-throne');
  const texte = page.getByLabel('Pose à coller');
  await expect(texte).toHaveValue(/"fig-throne"/);
  const avant = await texte.inputValue();
  const zone = page.getByRole('application');
  await zone.focus();
  await page.keyboard.press('Shift+ArrowUp');
  await expect(texte).not.toHaveValue(avant);
  await page.keyboard.press('Control+z');
  await expect(texte).toHaveValue(avant);
});

test('retouche du schéma : pivoter, calques, enregistrer, exporter depuis les Réglages (spec 035)', async ({ page }, info) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/fiche/fig-star');
  if (info.project.name !== '1440') await page.getByRole('radio', { name: 'Schéma' }).click();
  await page.getByRole('button', { name: 'Retoucher le schéma' }).click();
  const retouche = page.locator('#retouche');
  // À l’ouverture, le dessin a le focus : R tourne la personne choisie.
  await expect(retouche.getByRole('application')).toBeFocused();
  await page.keyboard.press('r');
  await retouche.getByRole('tab', { name: 'Calques' }).click();
  await retouche.getByRole('button', { name: 'Descendre Voltige · Bras 1' }).click();
  await retouche.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Schéma retouché', { exact: true })).toBeVisible();
  // À la fermeture, le focus revient au bouton qui a ouvert l’éditeur.
  await expect(page.getByRole('button', { name: 'Retoucher le schéma' })).toBeFocused();
  // Le message de confirmation finit d’apparaître avant le contrôle des contrastes.
  await expect(page.getByText('Schéma retouché enregistré')).toBeVisible();
  await page.waitForTimeout(600);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  if (info.project.name === '320') await page.screenshot({ path: fileURLToPath(new URL('../docs/captures/retouche-320.png', import.meta.url)), fullPage: true });
  await page.goto('./#/reglages');
  await expect(page.getByText(/1 schéma\(s\) retouché\(s\)/)).toBeVisible();
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter', exact: true }).click();
  const f = JSON.parse(await (await (await telechargement).createReadStream()).toArray().then((b) => Buffer.concat(b).toString('utf8')));
  expect(f).toMatchObject({ app: 'acro', type: 'schemas-retouches', version: 1 });
  expect(f.schemas[0].id).toBe('fig-star');
});

test('figure sans schéma : schéma de départ à dessiner, enregistré', async ({ page }) => {
  // Toutes les formes ont un schéma depuis la spec 039 : seule une figure « nom seul » reste à dessiner.
  await remplir(page, { langue: 'fr', theme: 'dark' });
  await page.goto('./#/fiche/fig-hanging-bird');
  await expect(page.getByText(/Pas encore de schéma pour cette entrée/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vue miroir' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Dessiner le schéma' }).click();
  const retouche = page.locator('#retouche');
  await retouche.getByRole('application').focus();
  await page.keyboard.press('r');
  await retouche.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('img', { name: /Schéma de Hanging Bird/ })).toBeVisible();
  await expect(page.getByText('Schéma retouché', { exact: true })).toBeVisible();
  await expect(page.getByText('Schéma retouché enregistré')).toBeVisible();
  await page.waitForTimeout(600);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('éditeur : vue de face, tapis ajouté, déplacé au clavier, retiré (spec 036)', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/editeur?depuis=fig-throne');
  const texte = page.getByLabel('Pose à coller');
  await page.getByRole('radio', { name: 'Face' }).click();
  await expect(texte).toHaveValue(/"vue":"face"/);
  await expect(page.getByTestId('etat')).toContainText('Amplitudes non mesurées dans cette vue');
  await page.getByRole('tab', { name: 'Équipements' }).click();
  await page.getByRole('button', { name: 'Tapis', exact: true }).first().click();
  await expect(texte).toHaveValue(/"type":"tapis"/);
  // L’équipement ajouté est choisi : la ligne d’état et les boutons de rotation le disent.
  await expect(page.getByTestId('etat')).toHaveText('Équipement · Tapis');
  await expect(page.getByRole('button', { name: 'Tourner l’équipement de 15° à droite' })).toBeVisible();
  const avant = await texte.inputValue();
  await page.getByRole('application').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(texte).not.toHaveValue(avant);
  await page.getByRole('button', { name: 'Tapis : devant les personnes' }).click();
  await expect(texte).toHaveValue(/"devant":true/);
  // En haut de page : la barre fixe ne recouvre aucune ligne (sinon axe y voit des cibles trop proches).
  await page.evaluate(() => window.scrollTo(0, 0));
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Retirer Tapis' }).click();
  await expect(texte).not.toHaveValue(/tapis/);
  await page.getByRole('radio', { name: 'Profil' }).click();
  await expect(texte).not.toHaveValue(/"vue"/);
});

test('éditeur : barre du haut, ligne d’état, amplitudes, onglets, sortie confirmée (analyse UX des éditeurs)', async ({ page }, info) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  // Un schéma retouché dont les coudes de la voltige dépassent l’amplitude : aucune pose publiée n’en a plus.
  await page.evaluate(async () => {
    const bras = { a: 122.48, b: 143.73 };
    const pose = {
      sol: 104,
      personnes: [
        { role: 'base', hanche: [60, 97.8], tronc: 180, tete: 180, jambes: [{ a: -90, b: -90 }, { a: -90, b: -90 }], bras: [{ a: -51.89, b: -92.82 }, { a: -51.89, b: -92.82 }], k: 1, pieds: 'flex' },
        { role: 'voltige', hanche: [60, 28.3], tronc: 90, tete: 112, jambes: [{ a: -116, b: -116 }, { a: -64, b: -64 }], bras: [bras, bras], k: 1 },
      ],
    };
    const base = await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open('acro');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    const tx = base.transaction('schemasRetouches', 'readwrite');
    tx.objectStore('schemasRetouches').put({ id: 'fig-star', pose, origine: pose, date: Date.now() });
    await new Promise((ok) => (tx.oncomplete = ok));
    base.close();
  });
  await page.goto('./#/fiche/fig-star');
  await page.reload();
  if (info.project.name !== '1440') await page.getByRole('radio', { name: 'Schéma' }).click();
  await page.getByRole('button', { name: 'Retoucher le schéma' }).click();
  const retouche = page.locator('#retouche');
  const zone = retouche.getByRole('application');
  const etat = retouche.getByTestId('etat');
  await expect(zone).toBeFocused();
  await expect(etat).toHaveText('Voltige · Bassin');
  const defaire = retouche.getByRole('button', { name: 'Défaire' });
  await expect(defaire).toBeDisabled();
  await expect(retouche.getByRole('button', { name: 'Refaire' })).toBeDisabled();
  await expect(retouche.getByRole('button', { name: 'Enregistrer' })).toBeDisabled();

  // Onglets : un seul panneau ouvert à la fois.
  for (const nom of ['Calques', 'Équipements', 'Options', 'Personne']) {
    await retouche.getByRole('tab', { name: nom }).click();
    await expect(retouche.getByRole('tabpanel')).toHaveCount(1);
    await expect(retouche.getByRole('tabpanel', { name: nom })).toBeVisible();
  }

  // Au-delà de l’amplitude : l’alerte choisit l’articulation, « Ramener dans l’amplitude » corrige.
  await retouche.getByRole('button', { name: /^Voltige · Coude 1 \(/ }).click();
  await expect(etat).toHaveText(/^Voltige · Main 1 · coude 1 à -?\d+°$/);
  await retouche.getByRole('button', { name: 'Ramener dans l’amplitude' }).click();
  await expect(retouche.getByRole('heading', { name: 'Au-delà de l’amplitude' })).toHaveCount(0);
  await expect(etat).toHaveText('Voltige · Main 1 · coude 1 à -10°');
  await expect(defaire).toBeEnabled();
  await expect(retouche.getByRole('button', { name: 'Enregistrer' })).toBeEnabled();

  // Butée : le pied de la base vers l’avant, le genou s’arrête à sa borne et le dit.
  await retouche.getByRole('button', { name: 'Défaut' }).click();
  await retouche.getByRole('radio', { name: 'Base' }).click();
  await retouche.getByRole('combobox', { name: 'Articulation' }).click();
  await page.getByRole('option', { name: 'Pied 1', exact: true }).click();
  await expect(etat).toHaveText('Base · Pied 1 · genou 1 à 0°');
  await zone.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(etat).toHaveText(/^Amplitude atteinte\s:\sgenou 1 \(-5°\)$/);
  await expect(zone.locator('circle.halo-butee')).toHaveCount(1);
  await expect(retouche.locator('[aria-live=polite]')).toHaveText(/^Amplitude atteinte\s:\sBase · genou 1 \(-5°\)$/);
  await expect(etat).toHaveText('Base · Pied 1 · genou 1 à -5°', { timeout: 4000 });
  // [ et ] : articulation précédente et suivante.
  await page.keyboard.press(']');
  await expect(etat).toHaveText(/^Base · Pointe du pied 1/);
  await page.keyboard.press('[');
  await expect(etat).toHaveText(/^Base · Pied 1/);

  // Quitter avec des changements demande confirmation ; le focus revient ensuite au bouton « Retoucher le schéma ».
  await retouche.getByRole('button', { name: 'Annuler', exact: true }).click();
  const dialogue = page.getByRole('dialog', { name: /Quitter sans enregistrer/ });
  await expect(dialogue).toBeVisible();
  await dialogue.getByRole('button', { name: 'Continuer la retouche' }).click();
  await expect(dialogue).toBeHidden();
  await expect(zone).toBeVisible();
  await retouche.getByRole('button', { name: 'Annuler', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Quitter sans enregistrer' }).click();
  await expect(page.locator('#retouche')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retoucher le schéma' })).toBeFocused();
  // Rien n’a été enregistré : la pose déposée au début est intacte.
  const coude = await page.evaluate(async () => {
    const base = await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open('acro');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    const ligne = await new Promise<{ pose: { personnes: { bras: { b: number }[] }[] } }>((ok) => {
      const r = base.transaction('schemasRetouches').objectStore('schemasRetouches').get('fig-star');
      r.onsuccess = () => ok(r.result);
    });
    base.close();
    return ligne.pose.personnes[1].bras[0].b;
  });
  expect(coude).toBe(143.73);
});

test('médias : ajout, boucle A-B à l’image près, image par image, marqueur, suppression', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/fiche/fig-star');
  await page.getByTestId('ajout-media').setInputFiles([fileURLToPath(new URL('./fichiers/essai.webm', import.meta.url)), fileURLToPath(new URL('./fichiers/essai.png', import.meta.url))]);
  await expect(page.getByRole('link', { name: 'Ouvrir essai.webm' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ouvrir essai.png' })).toBeVisible();
  await page.getByRole('link', { name: 'Ouvrir essai.webm' }).click();
  await expect(page.locator('h1')).toHaveText('essai.webm');
  const video = page.locator('video');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(2);
  const aller = (t: number) => video.evaluate((v: HTMLVideoElement, t) => new Promise((ok) => ((v.onseeked = ok), (v.currentTime = t))), t);
  // Image par image : une image de 1/30 s.
  await aller(1);
  await page.getByRole('button', { name: 'Image suivante' }).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeCloseTo(1 + 1 / 30, 2);
  // Boucle A-B de 0,5 s à 1 s : la lecture ne dépasse jamais B de plus d’une image.
  await aller(0.5);
  await page.getByRole('button', { name: 'Début de boucle (A)' }).click();
  await aller(1);
  await page.getByRole('button', { name: 'Fin de boucle (B)' }).click();
  await aller(0.5);
  await video.evaluate((v: HTMLVideoElement) => ((v.muted = true), v.play()));
  let max = 0;
  for (let i = 0; i < 30; i++) {
    max = Math.max(max, await video.evaluate((v: HTMLVideoElement) => v.currentTime));
    await page.waitForTimeout(50);
  }
  expect(max).toBeLessThan(1 + 2 / 30);
  const t = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
  expect(t).toBeGreaterThanOrEqual(0.5 - 1 / 30);
  await video.evaluate((v: HTMLVideoElement) => v.pause());
  // Marqueur, puis suppression : retour à la fiche, la photo reste.
  await page.getByLabel(/Note à/).fill('Bassin trop bas ici');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByText('Bassin trop bas ici')).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer essai.webm' }).click();
  await expect(page).toHaveURL(/#\/fiche\/fig-star$/);
  await expect(page.getByRole('link', { name: 'Ouvrir essai.webm' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ouvrir essai.png' })).toBeVisible();
});

test('enseigner : effacer un élève ne laisse aucune trace, ni présence ni évaluation', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/enseigner/eleve/el-e2e');
  await page.getByRole('button', { name: /Effacer Camille/ }).click();
  await expect(page).toHaveURL(/#\/enseigner\/groupe\/g-e2e$/);
  const restes = await page.evaluate(async () => {
    const base = await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open('acro');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    const tout = (n: string) => new Promise<unknown[]>((ok) => (base.transaction(n).objectStore(n).getAll().onsuccess = (e) => ok((e.target as IDBRequest).result)));
    const l = [...(await tout('eleves')), ...(await tout('presences')), ...(await tout('evaluations'))];
    base.close();
    return JSON.stringify(l);
  });
  expect(restes).not.toMatch(/el-e2e"|Camille|Entorse|Épaule/);
  expect(restes).toMatch(/el-e2e-2/);
});

test('mode classe : la vue projetée suit le présentateur et reprend son état quand on la rouvre', async ({ page, context }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/classe/c-e2e');
  await expect(page.getByRole('heading', { name: 'Accueil', level: 2 })).toBeVisible();
  const projection = await context.newPage();
  await projection.goto('./#/projection');
  await expect(projection.getByRole('heading', { level: 1, name: 'Accueil' })).toBeVisible();
  // Accueil, puis l’exercice d’échauffement, puis la première figure.
  await page.getByRole('button', { name: 'Suivant', exact: true }).click();
  await page.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(projection.getByRole('heading', { level: 1 })).toHaveText('Oiseau');
  await page.getByRole('button', { name: 'Rappel sécurité' }).click();
  await expect(projection.getByRole('alert')).toContainText('Avant de voler');
  await page.getByRole('button', { name: 'Rappel sécurité' }).click();
  await projection.close();
  const rouverte = await context.newPage();
  await rouverte.goto('./#/projection');
  await expect(rouverte.getByRole('heading', { level: 1 })).toHaveText('Oiseau');
  // La télécommande (flèche droite) pilote depuis la vue projetée.
  await rouverte.keyboard.press('ArrowRight');
  await expect(rouverte.getByRole('heading', { level: 1 })).toHaveText(/Star|Étoile/);
  // Aucune donnée d’élève sur l’écran projeté.
  await expect(rouverte.locator('body')).not.toContainText(/Camille|Épaule/);
});

test('cours : un modèle complet, réorganiser les cours à venir, supprimer avec annulation', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/enseigner/cours');
  await page.getByRole('button', { name: 'Nouveau cours' }).first().click();
  await page.getByLabel('Titre').fill('Essai débutant');
  await expect(page.getByLabel('Durée (min)')).toHaveValue('120');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page.getByRole('heading', { name: 'Essai débutant', level: 1 })).toBeVisible();
  await expect(page.locator('body')).toContainText('la valeur du mois');
  // Les massages du modèle sont nommés, jamais montrés par leur identifiant.
  await expect(page.locator('body')).not.toContainText('massage-folded-leaf');
  // Deux autres cours à venir, pour avoir de quoi réorganiser.
  await page.evaluate(async () => {
    const base = await new Promise<IDBDatabase>((ok) => {
      const r = indexedDB.open('acro');
      r.onsuccess = () => ok(r.result);
    });
    const tx = base.transaction('cours', 'readwrite');
    for (const [id, j] of [
      ['c-a', 20],
      ['c-b', 27],
    ] as const)
      tx.objectStore('cours').put({ id, titre: `Cours ${id}`, date: Date.now() + j * 86_400_000, blocs: [] });
    await new Promise((ok) => (tx.oncomplete = ok));
    base.close();
  });
  await page.goto('./#/enseigner/cours');
  await page.reload();
  const lignes = page.locator('main ol > li');
  // Le titre seul : la date change, puisque le cours prend le créneau où on le pose.
  const titre = (i: number) => lignes.nth(i).locator('a span').first();
  // Les deux derniers cours (dates distinctes), au clavier par la poignée (les flèches n’apparaissent qu’à partir de 640 px).
  const n = await lignes.count();
  const premier = (await titre(n - 2).textContent()) ?? '';
  await page
    .getByRole('button', { name: /^Déplacer / })
    .nth(n - 2)
    .focus();
  await expect(lignes).toHaveCount(4);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await expect(titre(n - 1)).toHaveText(premier);
  const avant = await lignes.count();
  await page
    .getByRole('button', { name: /^Supprimer / })
    .first()
    .click();
  const annuler = page.getByRole('region', { name: /Notifications/ }).getByRole('button', { name: 'Annuler' });
  await expect(annuler).toBeVisible();
  await expect(lignes).toHaveCount(avant - 1);
  await annuler.click();
  await expect(lignes).toHaveCount(avant);
});

test('séance improvisée : chercher en anglais, retirer, réordonner, terminer la séance', async ({ page, context }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.evaluate(() => sessionStorage.removeItem('acro:improvise'));
  await page.goto('./#/classe');
  const projection = await context.newPage();
  await projection.goto('./#/projection');
  const champ = page.getByLabel(/Ajouter une figure/);
  // « bird » trouve Oiseau en tête ; « throne » trouve Trône ; « star » trouve Étoile.
  for (const [q, nom] of [
    ['bird', 'Oiseau'],
    ['throne', 'Trône'],
    ['star', /Étoile|Star/],
  ] as const) {
    await champ.fill(q);
    await page.locator('#projeter-figure ~ ul button').first().click();
    await expect(projection.getByRole('heading', { level: 1 })).toHaveText(nom);
  }
  const deroule = page.getByRole('region', { name: /Figures à projeter/ }).locator('ol > li');
  await expect(deroule).toHaveCount(3);
  await page.getByRole('button', { name: 'Retirer Trône' }).click();
  await expect(deroule).toHaveCount(2);
  // Reprojeter une figure de la liste d’un geste.
  await page.getByRole('button', { name: 'Projeter Oiseau' }).click();
  await expect(projection.getByRole('heading', { level: 1 })).toHaveText('Oiseau');
  // Réordonner au clavier par la poignée.
  const poignee = page.getByRole('button', { name: 'Déplacer Oiseau' });
  // Toute la liste visible : le capteur clavier vise la ligne suivante à l’écran.
  await poignee.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await poignee.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await expect(deroule.first()).not.toContainText('Oiseau');
  await page.getByRole('button', { name: 'Terminer la séance' }).first().click();
  await expect(projection.getByRole('heading', { level: 1 })).toHaveText('Séance terminée');
  await expect(page).toHaveURL(/#\/enseigner$/);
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
    test.setTimeout(300_000);
    await remplir(page, c);
    for (const chemin of ECRANS) await verifier(page, chemin, c.theme);
  });
}

test('retour d’une fiche : la bibliothèque garde ses filtres et son défilement', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque?t=figure&niv=3');
  const cartes = page.locator('a[href*="fiche/"]');
  await expect(cartes.first()).toBeVisible();
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 2500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(3000);
  const y = await page.evaluate(() => scrollY);
  const n = await page.evaluate(() => [...document.querySelectorAll('a[href*="fiche/"]')].findIndex((a) => a.getBoundingClientRect().top > 100));
  await cartes.nth(n).click();
  await page.getByRole('button', { name: 'Suivante' }).click();
  await page.getByRole('button', { name: 'Retour', exact: true }).click();
  await expect(page).toHaveURL(/bibliotheque\?t=figure&niv=3$/);
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(200);
  await cartes.nth(n).click();
  await page.getByRole('navigation', { name: 'Navigation principale' }).last().getByRole('link', { name: /^Biblioth/ }).click();
  await expect(page).toHaveURL(/bibliotheque\?t=figure&niv=3$/);
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(200);
});

test('les bases : un intertitre par type, chacun sa série de numéros', async ({ page }) => {
  await remplir(page, { langue: 'fr', theme: 'light' });
  await page.goto('./#/bibliotheque?t=bases');
  for (const n of [/^Rôles/, /^Formes du corps/, /^Notions partagées/]) await expect(page.getByRole('heading', { level: 2, name: n })).toBeVisible();
  // Chaque type des bases se choisit aussi seul dans le sélecteur de type.
  await page.getByRole('combobox', { name: /type/i }).click();
  await page.getByRole('option', { name: /^Formes du corps/ }).click();
  await expect(page).toHaveURL(/t=forme/);
  await expect(page.getByRole('link', { name: /Creux/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: /^Rôles/ })).toHaveCount(0);
});
