// Plus (spec 001) : réglages, données, confidentialité, à propos, aide.
import { Link } from 'react-router';
import { ChevronRight, Clapperboard, Database, HandHelping, Info, LifeBuoy, Presentation, Settings, ShieldCheck } from 'lucide-react';
import { useReglages } from '@/db/reglages';
import { EnTete } from '@/components/EnTete';
import { BoutonInstaller } from '@/components/Pwa';
import { useI18n } from '@/i18n';
import type { Cle } from '@/i18n/fr';

const LIENS: { vers: string; cle: Cle; texte: Cle; icone: typeof Settings }[] = [
  { vers: '/reglages', cle: 'reglagesTitre', texte: 'reglagesIntro', icone: Settings },
  { vers: '/donnees', cle: 'donneesTitre', texte: 'donneesIntro', icone: Database },
  { vers: '/medias', cle: 'mesMediasTitre', texte: 'mesMediasCourt', icone: Clapperboard },
  { vers: '/confidentialite', cle: 'confidentialiteTitre', texte: 'confNulleTexte', icone: ShieldCheck },
  { vers: '/a-propos', cle: 'aProposTitre', texte: 'aProposPhrase', icone: Info },
  { vers: '/aide', cle: 'aideTitre', texte: 'aideInstallerQ', icone: LifeBuoy },
];

export default function Plus() {
  const { t } = useI18n();
  const r = useReglages();
  const liens = [
    ...(r.modeEnseignant ? [{ vers: '/enseigner', cle: 'enseignerTitre' as Cle, texte: 'enseignerCourt' as Cle, icone: Presentation }] : []),
    ...LIENS.slice(0, 3),
    ...(r.contributeur ? [{ vers: '/contribuer', cle: 'contribuerTitre' as Cle, texte: 'contribuerCourt' as Cle, icone: HandHelping }] : []),
    ...LIENS.slice(3),
  ];
  return (
    <>
      <EnTete titre={t('plusTitre')} actions={<BoutonInstaller />} />
      <ul className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
        {liens.map((l) => (
          <li key={l.vers}>
            <Link to={l.vers} className="flex items-center gap-4 px-4 py-3.5 hover:bg-accent">
              <l.icone className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{t(l.cle)}</span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{t(l.texte)}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
