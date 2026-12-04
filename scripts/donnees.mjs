// Prépare les données de l’appli à partir de la bibliothèque validée (spec 023) :
// node scripts/donnees.mjs
//
// Lit docs/inventaire/bibliotheque.json et écrit dans src/data/gen/ :
//  - figures.json, mouvements.json, exercices.json, bases.json : entrées normalisées, par groupe
//    (chargées à la demande, spec 021) ;
//  - graphe.json : positions et passages (transitions, pops, whips, suites des washing machines), spec 007 ;
//  - pictos.json : pictogramme (silhouette pleine) et schéma (deux tons) tracés par le code, spec 022 ;
//  - illustrations.json : illustrations relues (spec 030), d’après public/illustrations/relues.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = path.join(RACINE, 'src/data/gen');
const biblio = JSON.parse(fs.readFileSync(path.join(RACINE, 'docs/inventaire/bibliotheque.json'), 'utf8'));

// Même normalisation que src/lib/texte.ts.
export const plat = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const bi = (fr, en) => (fr || en ? { fr: fr || en || '', en: en || fr || '' } : undefined);
const biListe = (fr, en) => (fr?.length || en?.length ? { fr: fr?.length ? fr : en, en: en?.length ? en : fr } : undefined);
const nomSeul = (e) => e.titreSeul || /^Nommée? (dans la source|par Acropedia)/.test(e.description ?? '');

function normaliser(e) {
  const x = {
    id: e.id,
    type: e.type,
    en: e.en,
    fr: e.fr ?? null,
    alias: [...new Set(e.alias ?? [])].filter((a) => a && a !== e.en && a !== e.fr),
    famille: e.famille ?? null,
    inversion: !!e.inversion,
    description: bi(e.description, e.descriptionEn) ?? { fr: '', en: '' },
    statut: nomSeul(e) ? 'nom' : 'decrite',
    sources: [...new Set((e.sources ?? []).map((u) => (typeof u === 'string' ? u : u.url)).filter(Boolean))],
  };
  if (e.prise) x.prise = e.prise;
  if (e.niveau) x.niveau = e.niveau;
  if (e.pratique) x.pratique = e.pratique.toLowerCase();
  if (e.video) x.video = e.video;
  if (e.suite?.length) x.suite = e.suite;
  if (e.de) x.de = e.de;
  if (e.vers) x.vers = e.vers;
  if (e.genre) x.genre = e.genre;
  if (e.type === 'exercice') {
    x.pour = e.pour ?? null;
    x.aDeux = !!e.aDeux;
    if (e.dose) x.dose = bi(e.dose, e.doseEn);
    if (e.precautions) x.precautions = bi(e.precautions, e.precautionsEn);
  }
  if (e.type === 'massage') {
    if (e.position) x.position = bi(e.position, e.positionEn);
    if (e.pour) x.pourQui = bi(e.pour, e.pourEn);
    if (e.precautions) x.precautions = bi(e.precautions, e.precautionsEn);
  }
  const listes = {};
  for (const k of ['responsabilites', 'consignes', 'conseils', 'elements', 'seance']) {
    const l = biListe(e[k], e[k + 'En']);
    if (l) listes[k] = l;
  }
  if (Object.keys(listes).length) x.listes = listes;
  if (e.figures?.length) x.figures = e.figures;
  if (e.prerequis?.length) x.prerequis = e.prerequis;
  return x;
}

const entrees = biblio.map(normaliser);

// Les figures de vol thérapeutique sont lunaires (spec 028).
for (const e of entrees) if (e.type === 'figure' && e.famille === 'Vol thérapeutique') e.pratique = 'lunaire';

// Index des noms de figures, pour relier positions, prérequis et listes de figures.
const nomVersFigure = new Map();
for (const e of entrees.filter((x) => x.type === 'figure')) {
  for (const n of [e.en, e.fr, ...e.alias]) {
    const k = plat(n);
    if (k && !nomVersFigure.has(k)) nomVersFigure.set(k, e.id);
  }
}
const figureDe = (nom) => nomVersFigure.get(plat(nom)) ?? null;
for (const e of entrees) {
  if (e.prerequis) e.prerequisIds = e.prerequis.map(figureDe).filter(Boolean);
  if (e.figures) e.figuresIds = e.figures.map(figureDe);
}

// Graphe : une position par nom (relié à sa figure quand on la connaît), un passage par mouvement.
const noeuds = new Map();
const noeud = (nom) => {
  const fig = figureDe(nom);
  const k = fig ?? 'p:' + plat(nom);
  if (!noeuds.has(k)) noeuds.set(k, { k, nom, ...(fig ? { fig } : {}) });
  return k;
};
const passages = [];
const vus = new Set();
const ajouter = (a, b, type, ref) => {
  if (!a || !b || plat(a) === plat(b)) return;
  const de = noeud(a);
  const vers = noeud(b);
  const cle = `${de}>${vers}>${ref}`;
  if (de === vers || vus.has(cle)) return;
  vus.add(cle);
  passages.push({ de, vers, type, ref });
};
for (const e of entrees) {
  if (['transition', 'pop', 'whip'].includes(e.type)) {
    let de = e.de;
    // « A to B » sans départ écrit : le départ est dans le nom.
    if (!de && e.vers && e.en.toLowerCase().endsWith(' to ' + e.vers.toLowerCase())) de = e.en.slice(0, -(' to '.length + e.vers.length));
    ajouter(de, e.vers, e.type === 'transition' ? 'transition' : e.type, e.id);
  }
  if (e.type === 'machine' && e.suite?.length > 1) for (let i = 1; i < e.suite.length; i++) ajouter(e.suite[i - 1], e.suite[i], 'suite', e.id);
}

// Pictogrammes et schémas tracés par le code (corps.mjs).
const { corps } = await import(pathToFileURL(path.join(RACINE, 'docs/pictos/corps.mjs')).href);
const { IDS } = await import(pathToFileURL(path.join(RACINE, 'docs/pictos/pictos.mjs')).href);
const versBiblio = { 'forme-straight': 'forme-straight-layout' };
// Couleurs du schéma passées en variables CSS (clair et sombre) : un style par élément.
const SENTINELLES = { '#010101': 'var(--schema-base)', '#020202': 'var(--schema-voltige)', '#030303': 'var(--schema-sol)' };
function enVariables(svg) {
  return svg.replace(/<([a-z]+)([^>]*?)(\/?)>/g, (tout, tag, attrs, fin) => {
    const styles = [];
    const reste = attrs.replace(/\s(fill|stroke)="(#0[123]0[123]0[123])"/g, (m, prop, c) => {
      if (!SENTINELLES[c]) return m;
      styles.push(`${prop}:${SENTINELLES[c]}`);
      return '';
    });
    return styles.length ? `<${tag}${reste} style="${styles.join(';')}"${fin}>` : tout;
  });
}
const pictos = {};
for (const id of IDS) {
  const cible = versBiblio[id] ?? id;
  if (!entrees.some((e) => e.id === cible)) throw new Error(`pictogramme sans entrée : ${id}`);
  pictos[cible] = {
    plein: corps(id, 'plein'),
    deux: enVariables(corps(id, 'deux', { base: '#010101', voltige: '#020202' }).replace(/stroke="#010101" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/, 'stroke="#030303" stroke-width="2.4" stroke-linecap="round"')),
  };
}
for (const e of entrees) if (pictos[e.id]) e.picto = true;

// Illustrations relues (spec 030).
const fichierRelues = path.join(RACINE, 'public/illustrations/relues.json');
const relues = fs.existsSync(fichierRelues) ? JSON.parse(fs.readFileSync(fichierRelues, 'utf8')) : {};
for (const e of entrees) if (relues[e.id]) e.illustration = relues[e.id].fichier;

// Écriture par groupe.
const GROUPES = {
  figures: ['figure'],
  mouvements: ['machine', 'transition', 'pop', 'whip'],
  exercices: ['exercice'],
  bases: ['role', 'forme', 'notion', 'pratique', 'massage'],
};
fs.mkdirSync(SORTIE, { recursive: true });
const ecrire = (nom, donnees) => fs.writeFileSync(path.join(SORTIE, nom), JSON.stringify(donnees));
for (const [nom, types] of Object.entries(GROUPES)) ecrire(`${nom}.json`, entrees.filter((e) => types.includes(e.type)));
ecrire('graphe.json', { noeuds: [...noeuds.values()], passages });
ecrire('pictos.json', pictos);
ecrire('illustrations.json', relues);
const ids = new Set();
for (const e of entrees) {
  if (ids.has(e.id)) throw new Error(`identifiant en double : ${e.id}`);
  ids.add(e.id);
}
console.log(`${entrees.length} entrées, ${noeuds.size} positions, ${passages.length} passages, ${Object.keys(pictos).length} pictogrammes, ${Object.keys(relues).length} illustrations`);
