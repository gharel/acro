// Recherche d’une entrée à ajouter (bloc de cours, mode classe, planche, figure personnelle).
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n';
import { useGroupes, type EntreeIndexee } from '@/data';
import { plat, rang } from '@/lib/texte';
import type { Cle } from '@/i18n/fr';

/** Recherche d’une figure, d’un mouvement ou d’un exercice ; « exclure » écarte des identifiants (la figure elle-même, par exemple). */
export function ChoixEntree({ id, libelle, choisir, types, exclure }: { id: string; libelle: string; choisir: (e: EntreeIndexee) => void; types?: string[]; exclure?: string[] }) {
  const { t, nom, autreNom } = useI18n();
  const tout = useGroupes(['figures', 'mouvements', 'exercices', 'bases']);
  const [q, setQ] = useState('');
  const resultats = useMemo(() => {
    const qp = plat(q);
    if (!tout || qp.length < 2) return [];
    return (
      tout
        // Massages compris ; rôles, formes et notions seulement si on les demande.
        .filter((e) => (types ? types.includes(e.type) : !['role', 'forme', 'notion', 'pratique'].includes(e.type)) && !exclure?.includes(e.id))
        .map((e) => ({ e, r: rang(e._c, qp) }))
        .filter((x) => x.r !== null)
        .sort((a, b) => a.r! - b.r! || nom(a.e).localeCompare(nom(b.e), 'fr'))
        .slice(0, 8)
        .map((x) => x.e)
    );
  }, [q, tout, types, exclure, nom]);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <Input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherPosition')} autoComplete="off" />
      {resultats.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {resultats.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => {
                  choisir(e);
                  setQ('');
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block font-medium break-words">{nom(e)}</span>
                  {autreNom(e) && <span className="block text-xs break-words text-muted-foreground">{autreNom(e)}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t(`type_${e.type}` as Cle)}
                  {e.niveau ? ` · ${t('niveauN', { n: e.niveau.n })}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
