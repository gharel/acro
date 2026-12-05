// Vue projetée (spec 019) : seconde fenêtre ou écran externe, pilotée par la vue présentateur via BroadcastChannel.
// Rouverte, elle redemande l’état au présentateur. Clavier et télécommande : flèches, espace, S.
import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chargement } from '@/components/Chargement';
import { useEcranAllume, usePleinEcran, VueProjetee } from '@/components/Classe';
import { useI18n } from '@/i18n';
import { TOUS_GROUPES, useGroupes } from '@/data';
import { CANAL_CLASSE, type EtatClasse, type MessageClasse } from '@/lib/classe';

export default function Projection() {
  const { t } = useI18n();
  const pret = useGroupes(TOUS_GROUPES);
  const [etat, setEtat] = useState<EtatClasse | null>(null);
  const plein = usePleinEcran();
  const basculerPlein = useRef(plein.basculer);
  useEffect(() => {
    basculerPlein.current = plein.basculer;
  });
  // Le pointeur et le bouton s’effacent après trois secondes sans mouvement.
  const [calme, setCalme] = useState(false);
  useEcranAllume(true);
  useEffect(() => {
    let minuterie = setTimeout(() => setCalme(true), 3000);
    const bouge = () => {
      setCalme(false);
      clearTimeout(minuterie);
      minuterie = setTimeout(() => setCalme(true), 3000);
    };
    window.addEventListener('pointermove', bouge);
    window.addEventListener('keydown', bouge);
    return () => {
      clearTimeout(minuterie);
      window.removeEventListener('pointermove', bouge);
      window.removeEventListener('keydown', bouge);
    };
  }, []);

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
    // Signe de vie pour le présentateur, qui affiche si la vue projetée est ouverte.
    const vie = setInterval(() => canal.postMessage({ type: 'present' } satisfies MessageClasse), 2500);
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
      if (e.key.toLowerCase() === 'f') {
        basculerPlein.current();
        return;
      }
      if (!commande) return;
      e.preventDefault();
      canal.postMessage({ type: 'commande', commande } satisfies MessageClasse);
    };
    window.addEventListener('keydown', touche);
    return () => {
      window.removeEventListener('keydown', touche);
      clearInterval(vie);
      canal.close();
    };
  }, []);

  if (!pret) return <Chargement />;
  return (
    <main className={`relative flex min-h-dvh flex-col bg-background text-foreground ${calme ? 'cursor-none' : ''}`} data-testid="projection" onDoubleClick={plein.basculer}>
      <VueProjetee etat={etat} />
      {plein.possible && (
        <Button variant="outline" size="sm" onClick={plein.basculer} className={`absolute right-3 bottom-3 transition-opacity focus-visible:opacity-100 ${calme ? 'opacity-0' : 'opacity-80'}`}>
          {plein.actif ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
          {plein.actif ? t('quitterPleinEcran') : t('pleinEcran')}
        </Button>
      )}
    </main>
  );
}
