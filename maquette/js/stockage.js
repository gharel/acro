// Données de l'utilisateur, dans le stockage local du navigateur (clés envol:*). Rien ne part ailleurs.

const PREFIXE = 'envol:';
function lire(cle, defaut) {
  try {
    const v = JSON.parse(localStorage.getItem(PREFIXE + cle));
    return v ?? defaut;
  } catch {
    return defaut;
  }
}
function ecrire(cle, valeur) {
  try {
    localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
  } catch {
    /* stockage plein ou refusé : la valeur vaut pour cette visite */
  }
}

// Statut d'une figure dans un rôle : 0 à découvrir, 1 en cours, 2 acquise.
export const STATUTS = ['À découvrir', 'En cours', 'Acquise'];
export const statut = (id, role) => lire('progres', {})[id]?.[role] ?? 0;
export function poserStatut(id, role, n) {
  const progres = lire('progres', {});
  progres[id] = { ...progres[id], [role]: n };
  if (!n) delete progres[id][role];
  if (!Object.keys(progres[id]).length) delete progres[id];
  ecrire('progres', progres);
}
export const meilleurStatut = (posture) => Math.max(0, ...posture.roles.map((r) => statut(posture.id, r)));

export const note = (id) => lire('notes', {})[id] ?? '';
export function poserNote(id, texte) {
  const notes = lire('notes', {});
  if (texte.trim()) notes[id] = texte;
  else delete notes[id];
  ecrire('notes', notes);
}

export const mesEnchainements = () => lire('enchainements', []);
export function enregistrerEnchainement(nom, etapes) {
  const liste = mesEnchainements();
  const e = { id: 'perso-' + Date.now().toString(36), nom, etapes };
  liste.push(e);
  ecrire('enchainements', liste);
  return e;
}
export function supprimerEnchainement(id) {
  ecrire('enchainements', mesEnchainements().filter((e) => e.id !== id));
}

export const composition = () => lire('composition', []);
export const poserComposition = (etapes) => ecrire('composition', etapes);

export const reglagesLecture = () => ({ duree: 0, voix: false, ...lire('lecture', {}) });
export const poserReglagesLecture = (r) => ecrire('lecture', { ...reglagesLecture(), ...r });

// Sauvegarde : un fichier JSON versionné ; un import invalide est refusé sans rien écraser.
export function exporter() {
  return { format: 1, appli: 'envol', date: new Date().toISOString(), progres: lire('progres', {}), notes: lire('notes', {}), enchainements: mesEnchainements() };
}
export function importer(donnees, idsConnus) {
  const objet = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (!objet(donnees) || donnees.appli !== 'envol' || donnees.format !== 1) throw new Error('Ce fichier ne vient pas d’Acro.');
  const { progres = {}, notes = {}, enchainements = [] } = donnees;
  if (!objet(progres) || !objet(notes) || !Array.isArray(enchainements)) throw new Error('Le fichier est incomplet.');
  for (const [id, roles] of Object.entries(progres)) {
    if (!idsConnus.has(id) || !objet(roles)) throw new Error('Le fichier cite une figure inconnue.');
    for (const n of Object.values(roles)) if (![0, 1, 2].includes(n)) throw new Error('Le fichier contient un statut inconnu.');
  }
  for (const e of enchainements) {
    if (!objet(e) || typeof e.nom !== 'string' || !Array.isArray(e.etapes) || !e.etapes.every((id) => idsConnus.has(id))) throw new Error('Un enchaînement du fichier est illisible.');
  }
  ecrire('progres', progres);
  ecrire('notes', Object.fromEntries(Object.entries(notes).filter(([id, v]) => idsConnus.has(id) && typeof v === 'string')));
  ecrire('enchainements', enchainements.map((e, i) => ({ id: typeof e.id === 'string' ? e.id : 'perso-import-' + i, nom: e.nom, etapes: e.etapes })));
}
export function effacerProgres() {
  ecrire('progres', {});
  ecrire('notes', {});
}
