// Une entrée des bases (rôle, forme, notion, massage) affichée en entier dans une page d’apprentissage.
import { Link } from 'react-router';
import { ExternalLink } from 'lucide-react';
import { useI18n } from '@/i18n';
import { entree as entreeDe, type CleListe, type Entree } from '@/data';
import { Picto } from './Picto';
import type { Cle } from '@/i18n/fr';

const LISTES: CleListe[] = ['responsabilites', 'consignes', 'conseils', 'elements', 'seance'];

export function BlocEntree({ e, niveauTitre = 2 }: { e: Entree; niveauTitre?: 2 | 3 }) {
  const { t, b, bl, nom, autreNom } = useI18n();
  const H = niveauTitre === 2 ? 'h2' : 'h3';
  const autre = autreNom(e);
  return (
    <article id={e.id} className="scroll-mt-20 rounded-xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex gap-4">
        {e.picto && <Picto id={e.id} nom={t('pictoTexte', { nom: nom(e) })} style="deux" className="size-24 shrink-0 sm:size-28" />}
        <div className="min-w-0 flex-1">
          <H className="text-lg font-semibold">
            <Link to={`/fiche/${e.id}`} className="underline-offset-2 hover:underline">
              {nom(e)}
            </Link>
          </H>
          {autre && <p className="text-sm text-muted-foreground">{autre}</p>}
          <p className="mt-2 max-w-[70ch]">{b(e.description)}</p>
        </div>
      </div>
      {LISTES.map((k) => {
        const l = bl(e.listes?.[k]);
        return l.length ? (
          <div key={k} className="mt-4">
            <p className="mb-1 text-sm font-medium">{t(`liste_${k}` as Cle)}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
              {l.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null;
      })}
      {e.precautions && (
        <p className="mt-4 rounded-md bg-warning-soft p-3 text-sm">
          <strong className="font-medium">{t('precautions')} :</strong> {b(e.precautions)}
        </p>
      )}
      {e.figures && e.figures.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-sm font-medium">{e.type === 'pratique' ? t('exemplesFigures') : t('figuresOuOnLaRetrouve')}</p>
          <ul className="flex flex-wrap gap-1.5">
            {e.figures.map((f, i) => {
              const id = e.figuresIds?.[i];
              const fig = id ? entreeDe(id) : undefined;
              return (
                <li key={i}>
                  {id ? (
                    <Link to={`/fiche/${id}`} className="inline-flex min-h-8 items-center rounded-md border px-2.5 text-sm hover:bg-accent">
                      {fig ? nom(fig) : f}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-8 items-center rounded-md border border-dashed px-2.5 text-sm text-muted-foreground">{f}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {t('sources')} :{e.vueEnPratique && ` ${t('vueEnPratique')}`}
        {e.sources.slice(0, 3).map((u) => (
          <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
            {new URL(u).hostname.replace(/^www\./, '')}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        ))}
      </p>
    </article>
  );
}
