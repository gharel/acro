// Contrôle des liens des sources et des vidéos (spec 024), lancé chaque semaine par la CI (.github/workflows/liens.yml).
// Usage : node scripts/liens.ts [rapport.md] [liens-morts.json]. Écrit un rapport Markdown et la liste des liens morts,
// que scripts/donnees.mjs lit pour afficher « source à remplacer » dans les fiches ; « morts=N » dans GITHUB_OUTPUT.
// Un site qui refuse les robots (401, 403, 429) n’est pas compté mort : il est listé « à vérifier à la main ».
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

export interface EntreeLiens {
  id: string;
  /** Une source est une adresse, ou un objet { url } dans l’inventaire. */
  sources?: (string | { url?: string })[];
  video?: string | null;
}
export interface Resultat {
  url: string;
  statut: number | null; // null : erreur réseau (nom introuvable, connexion refusée, délai dépassé)
  erreur?: string;
  entrees: string[];
}
export type Verdict = 'ok' | 'mort' | 'a-verifier';

/** Adresses uniques et les entrées qui les citent. */
export function collecter(entrees: EntreeLiens[]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const e of entrees)
    for (const u of [...(e.sources ?? []).map((s) => (typeof s === 'string' ? s : s?.url)), ...(e.video ? [e.video] : [])]) {
      if (!u) continue;
      if (!m.has(u)) m.set(u, []);
      if (!m.get(u)!.includes(e.id)) m.get(u)!.push(e.id);
    }
  return m;
}

export function verdict(r: Pick<Resultat, 'statut' | 'erreur'>): Verdict {
  if (r.statut === null) return /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|certificate/i.test(r.erreur ?? '') ? 'mort' : 'a-verifier';
  if (r.statut === 404 || r.statut === 410) return 'mort';
  if (r.statut >= 200 && r.statut < 400) return 'ok';
  return 'a-verifier';
}

/** Liste triée des liens morts, sans doublon : ce que l’appli affiche comme « source à remplacer ». */
export const liensMorts = (resultats: Resultat[]): string[] => [...new Set(resultats.filter((r) => verdict(r) === 'mort').map((r) => r.url))].sort();

export function rapport(resultats: Resultat[], date: string): string {
  const morts = resultats.filter((r) => verdict(r) === 'mort');
  const douteux = resultats.filter((r) => verdict(r) === 'a-verifier');
  const ligne = (r: Resultat) => `| ${r.url} | ${r.statut ?? r.erreur ?? '?'} | ${r.entrees.slice(0, 5).join(', ')}${r.entrees.length > 5 ? ` (+${r.entrees.length - 5})` : ''} |`;
  const tableau = (l: Resultat[]) => (l.length ? ['| Lien | Réponse | Entrées |', '|---|---|---|', ...l.map(ligne)].join('\n') : 'Aucun.');
  return [
    `# Contrôle des liens du ${date}`,
    '',
    `${resultats.length} liens vérifiés : ${resultats.length - morts.length - douteux.length} répondent, ${morts.length} morts, ${douteux.length} à vérifier à la main.`,
    '',
    '## Liens morts',
    '',
    'Page introuvable (404, 410) ou site disparu : remplacer la source dans `docs/inventaire/bibliotheque.json`, sans masquer l’entrée.',
    '',
    tableau(morts),
    '',
    '## À vérifier à la main',
    '',
    'Accès refusé aux robots, erreur du serveur ou délai dépassé : souvent passager.',
    '',
    tableau(douteux),
    '',
  ].join('\n');
}

async function verifier(url: string): Promise<Pick<Resultat, 'statut' | 'erreur'>> {
  const essai = async (methode: 'HEAD' | 'GET') => {
    const r = await fetch(url, { method: methode, redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Acro link check (+https://github.com/gharel/acro)' } });
    await r.body?.cancel();
    return r.status;
  };
  try {
    const s = await essai('HEAD');
    // Beaucoup de serveurs refusent HEAD : on retente en GET avant de conclure.
    return { statut: s >= 400 ? await essai('GET') : s };
  } catch (e) {
    const err = e as Error & { cause?: { code?: string; message?: string } };
    return { statut: null, erreur: err.cause?.code ?? err.cause?.message ?? err.name };
  }
}

/** Vérifie toutes les adresses, au plus deux à la fois par site et huit en tout, pour rester poli. */
export async function verifierTout(liens: Map<string, string[]>, verif = verifier): Promise<Resultat[]> {
  const file = [...liens.entries()];
  const parSite = new Map<string, number>();
  const resultats: Resultat[] = [];
  const site = (u: string) => {
    try {
      return new URL(u).host;
    } catch {
      return u;
    }
  };
  const ouvrier = async () => {
    while (file.length) {
      const i = file.findIndex(([u]) => (parSite.get(site(u)) ?? 0) < 2);
      if (i < 0) {
        await new Promise((ok) => setTimeout(ok, 50));
        continue;
      }
      const [url, entrees] = file.splice(i, 1)[0];
      const h = site(url);
      parSite.set(h, (parSite.get(h) ?? 0) + 1);
      resultats.push({ url, entrees, ...(await verif(url)) });
      parSite.set(h, parSite.get(h)! - 1);
    }
  };
  await Promise.all(Array.from({ length: 8 }, ouvrier));
  return resultats.sort((a, b) => a.url.localeCompare(b.url));
}

if (process.argv[1]?.endsWith('liens.ts')) {
  const sortie = process.argv[2] ?? 'rapport-liens.md';
  const sortieMorts = process.argv[3] ?? new URL('../docs/inventaire/liens-morts.json', import.meta.url);
  const entrees = JSON.parse(readFileSync(new URL('../docs/inventaire/bibliotheque.json', import.meta.url), 'utf8')) as EntreeLiens[];
  const resultats = await verifierTout(collecter(entrees));
  writeFileSync(sortie, rapport(resultats, new Date().toISOString().slice(0, 10)));
  writeFileSync(sortieMorts, JSON.stringify(liensMorts(resultats), null, 2) + '\n');
  const morts = resultats.filter((r) => verdict(r) === 'mort').length;
  console.log(`${resultats.length} liens, ${morts} morts. Rapport : ${sortie}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `morts=${morts}\n`);
}
