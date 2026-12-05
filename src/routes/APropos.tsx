// À propos (spec 001, spec 024) : principes, installation, couverture de la bibliothèque, crédits, dépôt.
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ExternalLink } from 'lucide-react';
import { DEPOT } from '@/lib/liens';
import { EnTete, Section } from '@/components/EnTete';
import { Chargement } from '@/components/Chargement';
import { Logo } from '@/components/Logo';
import { useI18n } from '@/i18n';
import { TOUS_GROUPES, useGroupes, type TypeEntree } from '@/data';
import type { Cle } from '@/i18n/fr';

const ORDRE: TypeEntree[] = ['figure', 'machine', 'transition', 'pop', 'whip', 'exercice', 'role', 'forme', 'notion', 'pratique', 'massage'];

export default function APropos() {
  const { t, nombre } = useI18n();
  const tout = useGroupes(TOUS_GROUPES);
  const lignes = useMemo(
    () =>
      ORDRE.map((type) => {
        const l = (tout ?? []).filter((e) => e.type === type);
        return { type, total: l.length, decrites: l.filter((e) => e.statut === 'decrite').length, completes: l.filter((e) => e.complete).length };
      }).filter((l) => l.total > 0),
    [tout],
  );
  const total = lignes.reduce((s, l) => s + l.total, 0);
  const decrites = lignes.reduce((s, l) => s + l.decrites, 0);
  const completes = lignes.reduce((s, l) => s + l.completes, 0);

  return (
    <>
      <EnTete titre={t('aProposTitre')} intro={t('aProposPhrase')} avant={<Logo className="mb-4 h-10 w-auto text-primary" />} />

      <Section titre={t('principes')}>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {(['principeHorsLigne', 'principeCompte', 'principeGratuit', 'principeSources'] as Cle[]).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
      </Section>

      <Section titre={t('installerTitre')} id="installer">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>{t('installerAndroid')}</li>
          <li>{t('installerIos')}</li>
          <li>{t('installerOrdi')}</li>
        </ul>
      </Section>

      <Section titre={t('couverture')}>
        <p className="mb-3 text-sm text-muted-foreground">{t('couvertureIntro')}</p>
        {!tout ? (
          <Chargement />
        ) : (
          <div className="overflow-x-auto rounded-xl border" tabIndex={0} role="region" aria-label={t('couverture')}>
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    {t('colonneType')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('colonneTotal')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('colonneDecrites')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('colonneNomSeul')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    {t('colonneCompletes')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l) => (
                  <tr key={l.type} className="border-t">
                    <th scope="row" className="px-3 py-2 text-left font-normal">
                      {t(`type_${l.type}` as Cle)}
                    </th>
                    <td className="chiffres px-3 py-2 text-right">{nombre(l.total)}</td>
                    <td className="chiffres px-3 py-2 text-right">{nombre(l.decrites)}</td>
                    <td className="chiffres px-3 py-2 text-right">{nombre(l.total - l.decrites)}</td>
                    <td className="chiffres px-3 py-2 text-right">{nombre(l.completes)}</td>
                  </tr>
                ))}
                <tr className="border-t font-medium">
                  <th scope="row" className="px-3 py-2 text-left">
                    {t('colonneTotal')}
                  </th>
                  <td className="chiffres px-3 py-2 text-right">{nombre(total)}</td>
                  <td className="chiffres px-3 py-2 text-right">{nombre(decrites)}</td>
                  <td className="chiffres px-3 py-2 text-right">{nombre(total - decrites)}</td>
                  <td className="chiffres px-3 py-2 text-right">{nombre(completes)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
        {tout && (
          <p className="mt-3 text-sm text-muted-foreground">
            {t('couverturePictos', { n: tout.filter((e) => e.type === 'figure' && e.picto && !e.perso).length, total: tout.filter((e) => e.type === 'figure' && e.statut === 'decrite' && !e.perso).length })}{' '}
            <Link to="/planche" className="lien">
              {t('voirPlanche')}
            </Link>
          </p>
        )}
      </Section>

      <Section titre={t('credits')}>
        <p className="max-w-[70ch]">{t('creditsTexte')}</p>
      </Section>

      <Section titre={t('depot')}>
        <p className="mb-2 max-w-[70ch]">{t('depotTexte')}</p>
        <a href={DEPOT} target="_blank" rel="noopener noreferrer" className="lien inline-flex items-center gap-1">
          {DEPOT.replace('https://', '')}
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
        <p className="mt-4 text-sm text-muted-foreground">{t('version', { v: __VERSION__ })} · MIT</p>
        <p className="mt-2">
          <Link to="/decouvrir" className="lien">
            {t('voirVitrine')}
          </Link>
        </p>
      </Section>
    </>
  );
}
