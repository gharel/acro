// Lexique (spec 008) : les mots de la pratique en anglais et en français, définition, usage, sources, prononciation.
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ExternalLink, Search, Volume2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { useI18n } from '@/i18n';
import { useLexique, type Terme } from '@/data';
import { useReglages } from '@/db/reglages';
import { plat } from '@/lib/texte';
import { dire, voixDisponible } from '@/lib/voix';
import type { Cle } from '@/i18n/fr';

export const THEMES: Terme['theme'][] = ['roles', 'styles', 'principes', 'mouvements', 'prises', 'pratique', 'figures'];

/** Libellé court du statut du terme français relevé par la recherche. */
export function cleStatutTerme(statut: string): Cle {
  if (statut.startsWith('attested-french')) return 'termeAtteste';
  if (statut.startsWith('english-kept')) return 'termeAnglaisGarde';
  if (statut === 'acrosport-only') return 'termeAcrosport';
  return 'termeAConfirmer';
}

export default function Lexique() {
  const { t, langue } = useI18n();
  const r = useReglages();
  const termes = useLexique();
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('');

  const liste = useMemo(() => {
    const qp = plat(q);
    return (termes ?? []).filter((x) => (!theme || x.theme === theme) && (!qp || [x.en, x.fr, ...x.variantes, x.definition.fr, x.definition.en].some((v) => plat(v).includes(qp))));
  }, [termes, q, theme]);

  if (!termes) return <Chargement />;
  const voix = voixDisponible() && r.voix;

  return (
    <>
      <EnTete titre={t('lexiqueTitre')} intro={t('lexiqueIntro')} />
      <p className="mb-4 rounded-md bg-warning-soft px-3 py-2 text-sm">{t('lexiqueARelire')}</p>

      <div className="mb-3 flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chercherTerme')} aria-label={t('chercherTerme')} className="pl-9" />
        </div>
        <ToggleGroup type="single" variant="outline" size="sm" spacing={1.5} value={theme} onValueChange={setTheme} aria-label={t('themeLexique')} className="w-full flex-wrap justify-start">
          {THEMES.map((th) => (
            <ToggleGroupItem key={th} value={th} className="px-3">
              {t(`theme_${th}` as Cle)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        {t('nTermes', { n: liste.length })}
      </p>

      <ul className="flex flex-col gap-3">
        {liste.map((x) => (
          <li key={x.id} id={x.id} className="scroll-mt-20 rounded-xl border bg-card p-4 shadow-sm">
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg font-semibold" lang="en">
                {x.en}
              </h2>
              {plat(x.fr) !== plat(x.en) && (
                <span className="text-lg text-muted-foreground" lang="fr">
                  {x.fr}
                </span>
              )}
              <Badge variant="secondary" className="ml-auto">
                {t(cleStatutTerme(x.statut))}
              </Badge>
            </div>
            <p className="mb-2">{x.definition[langue]}</p>
            <p className="mb-3 text-sm text-muted-foreground">{x.usage[langue]}</p>
            {x.variantes.length > 0 && (
              <p className="mb-3 text-sm">
                <span className="text-muted-foreground">{t('variantes')} </span>
                <span lang="fr">{x.variantes.join(', ')}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {voix && (
                <>
                  <Button variant="outline" size="sm" onClick={() => dire(x.en, 'en')} aria-label={`EN · ${t('prononcerEn', { nom: x.en })}`}>
                    <Volume2 aria-hidden="true" />
                    EN
                  </Button>
                  {plat(x.fr) !== plat(x.en) && (
                    <Button variant="outline" size="sm" onClick={() => dire(x.fr, 'fr')} aria-label={`FR · ${t('prononcerFr', { nom: x.fr })}`}>
                      <Volume2 aria-hidden="true" />
                      FR
                    </Button>
                  )}
                </>
              )}
              {x.entree && (
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/fiche/${x.entree}`}>{t('voirFiche')}</Link>
                </Button>
              )}
              <details className="text-sm">
                <summary className="flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center px-2 text-muted-foreground">{t('sourcesN', { n: x.sources.length })}</summary>
                <ul className="mt-1 flex flex-col gap-1 pl-2">
                  {x.sources.map((s) => (
                    <li key={s}>
                      <a href={s} target="_blank" rel="noopener noreferrer" className="lien inline-flex items-center gap-1 break-all">
                        {s.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                        <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
