// Les bases (spec 027) : rôles, formes du corps, notions partagées, chacune sourcée.
import { useMemo } from 'react';
import { Chargement } from '@/components/Chargement';
import { EnTete } from '@/components/EnTete';
import { BandeauIllustration } from '@/components/Bandeau';
import { BlocEntree } from '@/components/BlocEntree';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';
import type { Cle } from '@/i18n/fr';

const PAGES = {
  role: { titre: 'lesRoles', intro: 'rolesIntro', illustration: 'page-bases' },
  forme: { titre: 'lesFormes', intro: 'formesIntro', illustration: '' },
  notion: { titre: 'lesNotions', intro: 'notionsIntro', illustration: '' },
} as const satisfies Record<string, { titre: Cle; intro: Cle; illustration: string }>;
// Ordre de lecture : les trois rôles de l’acroyoga d’abord.
const ORDRE_ROLES = ['role-base', 'role-flyer', 'role-spotter', 'role-giver-lunar-base', 'role-receiver-lunar-flyer'];

export default function PageBases({ type }: { type: keyof typeof PAGES }) {
  const { t } = useI18n();
  const tout = useGroupes(['bases', 'figures']);
  const p = PAGES[type];
  const liste = useMemo(() => {
    const l = (tout ?? []).filter((e) => e.type === type);
    if (type === 'role') return l.sort((a, b) => (ORDRE_ROLES.indexOf(a.id) + 1 || 99) - (ORDRE_ROLES.indexOf(b.id) + 1 || 99));
    return l;
  }, [tout, type]);

  return (
    <>
      <EnTete titre={t(p.titre)} intro={t(p.intro)} />
      {p.illustration && <BandeauIllustration cle={p.illustration} />}
      {!tout ? (
        <Chargement />
      ) : (
        <div className="flex flex-col gap-4">
          {liste.map((e) => (
            <BlocEntree key={e.id} e={e} />
          ))}
        </div>
      )}
    </>
  );
}
