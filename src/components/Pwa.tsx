// Installation et mises à jour (ADR 0006, spec 001) : bouton « Installer », bandeau « Nouvelle version prête ».
import { useEffect, useState, useSyncExternalStore } from 'react';
import { abonnerMaj, appliquerMaj, etatMaj } from '@/lib/maj';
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
  const etat = useSyncExternalStore(abonnerMaj, etatMaj);
  const [plusTard, setPlusTard] = useState(false);

  // Première visite : prévenir quand tout est gardé pour le hors-ligne.
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator) || navigator.serviceWorker.controller) return;
    let parti = false;
    void navigator.serviceWorker.getRegistration().then((deja) => {
      if (deja?.active || parti) return;
      void navigator.serviceWorker.ready.then(() => !parti && toast(t('horsLignePret')));
    });
    return () => {
      parti = true;
    };
  }, [t]);

  if (etat !== 'prete' || plusTard) return null;
  return (
    <div role="status" className="border-b bg-primary-soft">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-2 text-sm sm:px-6">
        <span className="font-medium">{t('majPrete')}</span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setPlusTard(true)}>
            {t('plusTard')}
          </Button>
          <Button size="sm" onClick={() => void appliquerMaj()}>
            {t('mettreAJour')}
          </Button>
        </div>
      </div>
    </div>
  );
}
