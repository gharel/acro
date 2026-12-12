// Installation et mises à jour (ADR 0006, spec 001) : bouton « Installer », bandeau « Nouvelle version prête ».
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n';

interface EvenementInstallation extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let invite: EvenementInstallation | null = null;
const abonnes = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invite = e as EvenementInstallation;
    abonnes.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    invite = null;
    abonnes.forEach((f) => f());
  });
}

export function BoutonInstaller() {
  const { t } = useI18n();
  const [, maj] = useState(0);
  useEffect(() => {
    const f = () => maj((n) => n + 1);
    abonnes.add(f);
    return () => {
      abonnes.delete(f);
    };
  }, []);
  if (!invite) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        await invite?.prompt();
        invite = null;
        maj((n) => n + 1);
      }}
    >
      <Download aria-hidden="true" />
      <span className="max-sm:sr-only">{t('installer')}</span>
    </Button>
  );
}

export function BandeauPwa() {
  const { t } = useI18n();
  const {
    needRefresh: [aMettreAJour, setAMettreAJour],
    offlineReady: [pret, setPret],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true });

  useEffect(() => {
    if (pret) {
      toast(t('horsLignePret'));
      setPret(false);
    }
  }, [pret, setPret, t]);

  if (!aMettreAJour) return null;
  return (
    <div role="status" className="border-b bg-primary-soft">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-2 text-sm sm:px-6">
        <span className="font-medium">{t('majPrete')}</span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setAMettreAJour(false)}>
            {t('plusTard')}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              // Rechargement voulu : pas d’écran de lancement (spec 040, public/theme.js).
              try {
                sessionStorage.setItem('acro:maj', '1');
              } catch {
                // Stockage bloqué : l’écran de lancement s’affichera, sans gravité.
              }
              void updateServiceWorker(true);
            }}
          >
            {t('mettreAJour')}
          </Button>
        </div>
      </div>
    </div>
  );
}
