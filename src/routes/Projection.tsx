// Vue projetée (spec 019) : seconde fenêtre ou écran externe, pilotée par la vue présentateur via BroadcastChannel.
// Rouverte, elle redemande l’état au présentateur. Clavier et télécommande : flèches, espace, S.
import { useEffect, useState } from 'react';
import { Chargement } from '@/components/Chargement';
import { VueProjetee } from '@/components/Classe';
import { useI18n } from '@/i18n';
import { useGroupes } from '@/data';
import { CANAL_CLASSE, type EtatClasse, type MessageClasse } from '@/lib/classe';

export default function Projection() {
  const { t } = useI18n();
  const pret = useGroupes(['figures', 'mouvements', 'exercices']);
  const [etat, setEtat] = useState<EtatClasse | null>(null);

  useEffect(() => {
    document.title = `${t('vueProjetee')} · ${t('appNom')}`;
  }, [t]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const canal = new BroadcastChannel(CANAL_CLASSE);
    canal.onmessage = (ev: MessageEvent<MessageClasse>) => {
      if (ev.data?.type === 'etat') setEtat(ev.data.etat);
    };
    canal.postMessage({ type: 'demande' } satisfies MessageClasse);
    const touche = (e: KeyboardEvent) => {
      const commande =
        e.key === 'ArrowRight' || e.key === 'PageDown'
          ? 'suivant'
          : e.key === 'ArrowLeft' || e.key === 'PageUp'
            ? 'precedent'
            : e.key === ' '
              ? 'pause'
              : e.key.toLowerCase() === 's'
                ? 'securite'
                : null;
      if (!commande) return;
      e.preventDefault();
      canal.postMessage({ type: 'commande', commande } satisfies MessageClasse);
    };
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('keydown', touche);
      canal.close();
    };
  }, []);

  if (!pret) return <Chargement />;
  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground" data-testid="projection">
      <VueProjetee etat={etat} />
    </main>
  );
}
