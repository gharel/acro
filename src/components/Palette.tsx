// Palette de commandes (spec 004) : Ctrl+K ou la loupe. Écrans, entrées de la bibliothèque, actions.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useI18n } from '@/i18n';
import { chargerTout, type EntreeIndexee } from '@/data';
import { plat, rang } from '@/lib/texte';
import { IconeType } from './CarteEntree';
import { NAVIGATION } from './Coque';
import type { Cle } from '@/i18n/fr';

export function Palette({ ouvert, onOuvert }: { ouvert: boolean; onOuvert: (o: boolean) => void }) {
  const { t, nom, autreNom } = useI18n();
  const aller = useNavigate();
  const [q, setQ] = useState('');
  const [tout, setTout] = useState<EntreeIndexee[] | null>(null);

  useEffect(() => {
    if (ouvert && !tout) chargerTout().then(setTout);
  }, [ouvert, tout]);

  const ecrans = useMemo(
    () => NAVIGATION.flatMap((l) => [{ vers: l.vers, cle: l.cle }, ...(l.sous ?? [])]).map((e) => ({ ...e, libelle: t(e.cle as Cle) })),
    [t],
  );
  const qp = plat(q);
  const ecransFiltres = ecrans.filter((e) => !qp || plat(e.libelle).includes(qp));
  // Pas de mémo : l’écran ne se redessine qu’à la frappe, qui change la requête.
  const entrees = (() => {
    if (!tout || qp.length < 2) return [];
    const r: { e: EntreeIndexee; r: number }[] = [];
    for (const e of tout) {
      const x = rang(e._c, qp);
      if (x !== null && x < 6) r.push({ e, r: x });
    }
    if (r.length < 5) for (const e of tout) {
      const x = rang(e._c, qp);
      if (x === 6) r.push({ e, r: x });
    }
    return r.sort((a, b) => a.r - b.r || (a.e.type === 'figure' ? -1 : 0) - (b.e.type === 'figure' ? -1 : 0)).slice(0, 30).map((x) => x.e);
  })();

  const choisir = (vers: string) => {
    onOuvert(false);
    setQ('');
    aller(vers);
  };

  return (
    <CommandDialog open={ouvert} onOpenChange={onOuvert} title={t('rechercher')} description={t('rechercherRaccourci')} shouldFilter={false}>
      <CommandInput placeholder={t('rechercherRaccourci')} value={q} onValueChange={setQ} />
      <CommandList className="max-h-[60dvh]">
        <CommandEmpty>{t('paletteVide')}</CommandEmpty>
        {entrees.length > 0 && (
          <CommandGroup heading={t('paletteEntrees')}>
            {entrees.map((e) => (
              <CommandItem key={e.id} value={e.id} onSelect={() => choisir(`/fiche/${e.id}`)}>
                <IconeType type={e.type} className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">
                  {nom(e)}
                  {autreNom(e) && <span className="text-muted-foreground"> · {autreNom(e)}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{t(`type_${e.type}` as Cle)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {ecransFiltres.length > 0 && (
          <CommandGroup heading={t('paletteEcrans')}>
            {ecransFiltres.map((e) => (
              <CommandItem key={e.vers} value={e.vers} onSelect={() => choisir(e.vers)}>
                {e.libelle}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
