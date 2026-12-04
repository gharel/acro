// Écritures de l’espace enseignant (spec 017) : appel, évaluation, effacement complet d’un élève.
import { db as base, type AcroDB, type Role, type Statut } from './db';

export async function noterPresence(cours: string, eleve: string, present: boolean, db: AcroDB = base) {
  await db.presences.put({ id: `${cours}|${eleve}`, cours, eleve, present });
}

export async function evaluer(eleve: string, figure: string, role: Role, statut: Statut, date: number, db: AcroDB = base) {
  const id = `${eleve}|${figure}|${role}`;
  const avant = await db.evaluations.get(id);
  if (avant?.statut === statut) return;
  await db.evaluations.put({ id, eleve, figure, role, statut, date, historique: [...(avant?.historique ?? []), { statut, date }].slice(-50) });
}

/** Efface un élève et tout ce qui le concerne (présences, évaluations), en une transaction. Renvoie de quoi annuler. */
export async function effacerEleve(id: string, db: AcroDB = base) {
  return db.transaction('rw', db.eleves, db.presences, db.evaluations, async () => {
    const eleve = await db.eleves.get(id);
    const presences = await db.presences.where('eleve').equals(id).toArray();
    const evaluations = await db.evaluations.where('eleve').equals(id).toArray();
    await db.eleves.delete(id);
    await db.presences.where('eleve').equals(id).delete();
    await db.evaluations.where('eleve').equals(id).delete();
    return { eleve, presences, evaluations };
  });
}

export async function restaurerEleve(r: Awaited<ReturnType<typeof effacerEleve>>, db: AcroDB = base) {
  if (!r.eleve) return;
  await db.transaction('rw', db.eleves, db.presences, db.evaluations, async () => {
    await db.eleves.put(r.eleve!);
    await db.presences.bulkPut(r.presences);
    await db.evaluations.bulkPut(r.evaluations);
  });
}
