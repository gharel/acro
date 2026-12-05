// Planche des pictogrammes (specs 006 et 022) : toutes les figures d’une famille côte à côte, pour vérifier
// l’homogénéité des poses ; une figure sans pose relue montre un emplacement neutre plutôt qu’un dessin faux.
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PenLine } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Chargement } from '@/components/Chargement';
import { EnTete, Section } from '@/components/EnTete';
import { Picto } from '@/components/Picto';
import { useI18n } from '@/i18n';
import { useGroupes, type EntreeIndexee } from '@/data';
import { useReglages } from '@/db/reglages';

export default function Planche() {
  const { t, nom } = useI18n();
  const r = useReglages();
  const figures = useGroupes(['figures']);
  const [style, setStyle] = useState<'plein' | 'deux'>('plein');
  const familles = useMemo(() => {
    const m = new Map<string, EntreeIndexee[]>();
    for (const e of figures ?? []) {
      if (e.perso || e.statut === 'nom') continue;
      const f = e.famille ?? '—';
      if (!m.has(f)) m.set(f, []);
      m.get(f)!.push(e);
    }
    for (const l of m.values()) l.sort((a, b) => Number(!a.picto) - Number(!b.picto) || nom(a).localeCompare(nom(b), 'fr'));
    return [...m.entries()];
  }, [figures, nom]);
  if (!figures) return <Chargement />;
  const decrites = familles.reduce((s, [, l]) => s + l.length, 0);
  const posees = familles.reduce((s, [, l]) => s + l.filter((e) => e.picto).length, 0);

  return (
    <>
      <EnTete
        titre={t('plancheTitre')}
        intro={t('plancheIntro', { n: posees, total: decrites })}
        actions={
          <ToggleGroup type="single" variant="outline" size="sm" value={style} onValueChange={(v) => v && setStyle(v as 'plein' | 'deux')} aria-label={t('affichage')}>
            <ToggleGroupItem value="plein" className="px-3">
              {t('pictogramme')}
            </ToggleGroupItem>
            <ToggleGroupItem value="deux" className="px-3">
              {t('schema')}
            </ToggleGroupItem>
          </ToggleGroup>
        }
      />
      {familles.map(([famille, liste]) => (
        <Section key={famille} titre={`${famille} · ${liste.filter((e) => e.picto).length}/${liste.length}`}>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
            {liste.map((e) => (
              <li key={e.id} className="relative flex flex-col items-center gap-1.5 rounded-xl border bg-card p-2 text-center">
                <Link to={`/fiche/${e.id}`} className="flex w-full flex-col items-center gap-1.5 text-xs leading-tight font-medium hyphens-auto">
                  {e.picto ? (
                    <Picto id={e.id} nom="" style={style} className="size-16" />
                  ) : (
                    <span className="grid size-16 place-items-center rounded-lg border border-dashed text-[11px] font-normal text-muted-foreground">{t('poseAVenir')}</span>
                  )}
                  <span className="line-clamp-2 break-words">{nom(e)}</span>
                </Link>
                {r.contributeur && (
                  <Link to={`/editeur?depuis=${encodeURIComponent(e.id)}`} className="lien cible inline-flex items-center gap-1 text-xs" aria-label={t('modifierPoseDe', { nom: nom(e) })}>
                    <PenLine className="size-3.5" aria-hidden="true" />
                    {t('pose')}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
