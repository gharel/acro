// Prépare les données de l’appli à partir de la bibliothèque validée (spec 023) :
// node scripts/donnees.mjs
//
// Lit docs/inventaire/bibliotheque.json et écrit dans src/data/gen/ :
//  - figures.json, mouvements.json, exercices.json, bases.json : entrées normalisées, par groupe
//    (chargées à la demande, spec 021) ;
//  - graphe.json : positions et passages (transitions, pops, whips, suites des washing machines), spec 007 ;
//  - pictos.json : pictogramme (silhouette pleine) et schéma (deux tons) tracés par le code (src/lib/corps.ts), spec 022 ;
//  - poses.json : poses des figures (docs/inventaire/poses.json), pour l’animation et l’éditeur, spec 006 ;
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
// « Nom seul » (spec 023) : la source ne donne qu’un titre, ou une vidéo sans description écrite (figures).
const nomSeul = (e) => e.titreSeul || /^Nommée? (dans la source|par Acropedia)/.test(e.description ?? '') || (e.type === 'figure' && /vidéo seulement, sans description/.test(e.description ?? ''));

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
  if (e.numero) x.numero = e.numero;
  if (e.vueEnPratique) x.vueEnPratique = true;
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

// Suite de positions de chaque washing machine, pour la jouer telle quelle (spec 010, enchaînements prêts).
for (const e of entrees) if (e.type === 'machine' && e.suite?.length > 1) e.suiteCles = e.suite.map(noeud);

// Carte des figures (spec 007) : disposition par forces, calculée ici une fois pour toutes (graine fixe).
// Le plus grand réseau occupe le haut de la carte (0-1000 × 0-820) ; les petits groupes isolés sont rangés en bas.
{
  const liste = [...noeuds.values()];
  const index = new Map(liste.map((n, i) => [n.k, i]));
  const voisins = liste.map(() => new Set());
  for (const p of passages) {
    const a = index.get(p.de), b = index.get(p.vers);
    if (a !== b) voisins[a].add(b), voisins[b].add(a);
  }
  // Composantes connexes, de la plus grande à la plus petite.
  const comp = new Array(liste.length).fill(-1);
  const groupes = [];
  for (let i = 0; i < liste.length; i++) {
    if (comp[i] >= 0) continue;
    const g = [i];
    comp[i] = groupes.length;
    for (let j = 0; j < g.length; j++) for (const v of voisins[g[j]]) if (comp[v] < 0) (comp[v] = groupes.length), g.push(v);
    groupes.push(g);
  }
  groupes.sort((x, y) => y.length - x.length || liste[x[0]].k.localeCompare(liste[y[0]].k));

  let graine = 7;
  const hasard = () => (graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648;
  /** Fruchterman-Reingold sur un groupe ; renvoie des positions ramenées à 0-1 sur chaque axe. */
  const disposer = (g) => {
    const n = g.length;
    if (n === 1) return [[0.5, 0.5]];
    const ici = new Map(g.map((v, i) => [v, i]));
    const aretes = [];
    for (const v of g) for (const w of voisins[v]) if (v < w) aretes.push([ici.get(v), ici.get(w)]);
    const pos = g.map(() => [hasard() * 1000, hasard() * 1000]);
    const k = Math.sqrt((1000 * 1000) / n) * 0.75;
    let temperature = 100;
    for (let it = 0; it < 600; it++) {
      const d = pos.map(() => [0, 0]);
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1];
          const dist = Math.max(1, Math.hypot(dx, dy));
          const f = (k * k) / dist;
          d[i][0] += (dx / dist) * f; d[i][1] += (dy / dist) * f;
          d[j][0] -= (dx / dist) * f; d[j][1] -= (dy / dist) * f;
        }
      for (const [a, b] of aretes) {
        const dx = pos[a][0] - pos[b][0], dy = pos[a][1] - pos[b][1];
        const dist = Math.max(1, Math.hypot(dx, dy));
        const f = (dist * dist) / k;
        d[a][0] -= (dx / dist) * f; d[a][1] -= (dy / dist) * f;
        d[b][0] += (dx / dist) * f; d[b][1] += (dy / dist) * f;
      }
      for (let i = 0; i < n; i++) {
        // Légère gravité : les branches ne partent pas au loin.
        d[i][0] += (500 - pos[i][0]) * 0.01 * k / 10;
        d[i][1] += (500 - pos[i][1]) * 0.01 * k / 10;
        const l = Math.max(1, Math.hypot(d[i][0], d[i][1]));
        pos[i][0] += (d[i][0] / l) * Math.min(l, temperature);
        pos[i][1] += (d[i][1] / l) * Math.min(l, temperature);
      }
      temperature = Math.max(1, temperature * 0.99);
    }
    const xs = pos.map((q) => q[0]), ys = pos.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return pos.map(([x, y]) => [(x - x0) / (x1 - x0 || 1), (y - y0) / (y1 - y0 || 1)]);
  };

  const [grand, ...petits] = groupes;
  disposer(grand).forEach(([x, y], i) => {
    liste[grand[i]].x = Math.round(x * 1000);
    liste[grand[i]].y = Math.round(y * 820);
  });
  // Petits groupes : une case de 90 × 70 chacun, en rangées sous le grand réseau.
  const parRangee = 11;
  petits.forEach((g, r) => {
    const cx = (r % parRangee) * 92, cy = 870 + Math.floor(r / parRangee) * 80;
    const w = Math.min(70, 20 + g.length * 12);
    disposer(g).forEach(([x, y], i) => {
      liste[g[i]].x = Math.round(cx + (g.length === 1 ? 35 : x * w));
      liste[g[i]].y = Math.round(cy + (g.length === 1 ? 25 : y * Math.min(50, w)));
    });
  });
  console.log(`carte : ${liste.length} positions, réseau principal de ${grand.length}, ${petits.length} petits groupes`);
}

// Pictogrammes et schémas tracés par le code (src/lib/corps.ts) à partir des poses (docs/inventaire/poses.json).
const { dessiner, versSvg } = await import(pathToFileURL(path.join(RACINE, 'src/lib/corps.ts')).href);
const { poseValide, contacts } = await import(pathToFileURL(path.join(RACINE, 'src/lib/pose.ts')).href);
const poses = JSON.parse(fs.readFileSync(path.join(RACINE, 'docs/inventaire/poses.json'), 'utf8'));
const pictos = {};
for (const [id, pose] of Object.entries(poses)) {
  const e = entrees.find((x) => x.id === id);
  if (!e) throw new Error(`pose sans entrée : ${id}`);
  if (e.statut === 'nom') throw new Error(`pose d’une entrée « nom seul » (forme inconnue) : ${id}`);
  if (!poseValide(pose)) throw new Error(`pose invalide : ${id}`);
  const d = dessiner(pose);
  pictos[id] = { plein: versSvg(d, 'plein', `plein-${id}`), deux: versSvg(d, 'deux', `deux-${id}`) };
  // Contacts du schéma (spec 034) : la recherche par appuis s’en sert pour les figures de prise mixte.
  const c = contacts(pose);
  if (c.length) e.contacts = c;
}
for (const e of entrees) if (pictos[e.id]) e.picto = true;

const typoFr = (v) =>
  String(v ?? '')
    .replace(/ :(?=\s|$)/g, '\u00a0:')
    .replace(/ ([;!?])/g, '\u202f$1')
    .replace(/« /g, '«\u202f')
    .replace(/ »/g, '\u202f»')
    .replace(/'/g, '’');

// Consignes par rôle (lot 4, spec 023) : base, voltige (ou « à deux »), parade, erreurs fréquentes, à relire.
// Une figure est « complète » quand elle a sa pose, ses consignes par rôle, ses erreurs fréquentes et, si elle
// est de niveau 3 ou plus ou à inversion, sa parade (test automatique). « Relue » reste l’affaire d’une personne qui enseigne.
const typoEn = (v) => String(v ?? '').replace(/'/g, '’');
const fichierConsignes = path.join(RACINE, 'docs/inventaire/consignes.json');
const consignes = fs.existsSync(fichierConsignes) ? JSON.parse(fs.readFileSync(fichierConsignes, 'utf8')) : {};
for (const [id, c] of Object.entries(consignes)) {
  const e = entrees.find((x) => x.id === id);
  if (!e) throw new Error(`consignes sans entrée : ${id}`);
  const liste = (l) => (l?.fr?.length && l?.en?.length ? { fr: l.fr.map((x) => typoFr(x.trim())), en: l.en.map((x) => typoEn(x.trim())) } : undefined);
  const roles = {};
  for (const r of ['base', 'voltige', 'deux', 'parade']) if (liste(c[r])) roles[r] = liste(c[r]);
  if (Object.keys(roles).length) e.roles = roles;
  if (liste(c.erreurs)) e.erreurs = liste(c.erreurs);
  const paradeRequise = (e.niveau?.n ?? 0) >= 3 || e.inversion;
  if (e.picto && ((roles.base && roles.voltige) || roles.deux) && e.erreurs && (!paradeRequise || roles.parade)) e.complete = true;
}

// Illustrations relues (spec 030).
const fichierRelues = path.join(RACINE, 'public/illustrations/relues.json');
const relues = fs.existsSync(fichierRelues) ? JSON.parse(fs.readFileSync(fichierRelues, 'utf8')) : {};
for (const e of entrees) if (relues[e.id]) e.illustration = relues[e.id].fichier;

// Liens morts relevés par le contrôle hebdomadaire (spec 024) : la fiche affiche « source à remplacer » sans masquer l’entrée.
const fichierMorts = path.join(RACINE, 'docs/inventaire/liens-morts.json');
const morts = new Set(fs.existsSync(fichierMorts) ? JSON.parse(fs.readFileSync(fichierMorts, 'utf8')) : []);
for (const e of entrees) {
  const m = e.sources.filter((u) => morts.has(u));
  if (m.length) e.sourcesMortes = m;
  if (e.video && morts.has(e.video)) e.videoMorte = true;
}

// Écriture par groupe.
const GROUPES = {
  figures: ['figure'],
  mouvements: ['machine', 'transition', 'pop', 'whip'],
  exercices: ['exercice'],
  bases: ['role', 'forme', 'notion', 'pratique', 'massage'],
};
fs.mkdirSync(SORTIE, { recursive: true });
// Lexique (spec 008) : termes relevés dans les sources (lexique.json) et couche de l’appli (lexique-appli.json).
const lexSources = JSON.parse(fs.readFileSync(path.join(RACINE, 'docs/inventaire/lexique.json'), 'utf8'));
const lexAppli = JSON.parse(fs.readFileSync(path.join(RACINE, 'docs/inventaire/lexique-appli.json'), 'utf8'));
const entreeDeNom = new Map();
for (const e of entrees) for (const n of [e.en, e.fr, ...e.alias]) if (n && !entreeDeNom.has(plat(n))) entreeDeNom.set(plat(n), e.id);
const lexique = lexSources.map((x) => {
  const a = lexAppli[x.en];
  if (!a) throw new Error(`lexique-appli.json : terme absent, ${x.en}`);
  const court = x.en.replace(/\s*\(.*\)$/, '');
  return {
    id: 'lex-' + plat(court).replace(/ /g, '-'),
    en: x.en,
    fr: typoFr(x.fr),
    variantes: (x.frAlternatives ?? []).map(typoFr),
    theme: a.theme,
    definition: { fr: typoFr(a.fr), en: a.en.replace(/'/g, '’').replace(/« /g, '«\u202f').replace(/ »/g, '\u202f»') },
    usage: { fr: typoFr(a.usageFr), en: a.usageEn.replace(/'/g, '’').replace(/« /g, '«\u202f').replace(/ »/g, '\u202f»') },
    statut: x.frStatus,
    sources: [...new Set([x.enSource, ...(x.frSource ?? [])].filter(Boolean))],
    ...((a.entree !== undefined ? a.entree : entreeDeNom.get(plat(court))) ? { entree: a.entree ?? entreeDeNom.get(plat(court)) } : {}),
  };
});

const ecrire = (nom, donnees) => fs.writeFileSync(path.join(SORTIE, nom), JSON.stringify(donnees));
for (const [nom, types] of Object.entries(GROUPES)) ecrire(`${nom}.json`, entrees.filter((e) => types.includes(e.type)));
ecrire('graphe.json', { noeuds: [...noeuds.values()], passages });
ecrire('pictos.json', pictos);
ecrire('poses.json', poses);
ecrire('illustrations.json', relues);
ecrire('lexique.json', lexique);
const ids = new Set();
for (const e of entrees) {
  if (ids.has(e.id)) throw new Error(`identifiant en double : ${e.id}`);
  ids.add(e.id);
}
// Numéros (spec 041, étendus à tous les types) : une série par type, figures et formes partageant la leur ; jamais réutilisés, une nouvelle entrée prend le plus grand + 1.
const numeros = new Map();
for (const e of entrees) {
  const serie = e.type === 'forme' ? 'figure' : e.type;
  if (!Number.isInteger(e.numero) || e.numero < 1) throw new Error(`numéro manquant : ${e.id} (prendre le plus grand + 1 dans la série ${serie})`);
  const k = serie + ':' + e.numero;
  if (numeros.has(k)) throw new Error(`numéro ${e.numero} en double (${serie}) : ${numeros.get(k)} et ${e.id}`);
  numeros.set(k, e.id);
}
console.log(`${entrees.length} entrées, ${noeuds.size} positions, ${passages.length} passages, ${Object.keys(pictos).length} pictogrammes, ${Object.keys(relues).length} illustrations`);
