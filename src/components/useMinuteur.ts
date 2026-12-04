// Moteur commun des écrans minutés plein écran (minuteur d’intervalles, rotations de jam) : horloge murale,
// pause, phase suivante, bips des trois dernières secondes, clavier (Espace, flèche droite, Échap), écran allumé.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { debutPhase, etat, type Phase } from '@/lib/minuteur';
import { maintenant } from '@/lib/utils';
import { bip, taire } from '@/lib/voix';

export function useMinuteur(ph: Phase[], { son, annoncer, finir }: { son: boolean; annoncer: (p: Phase, index: number) => void; finir: () => void }) {
  const aller = useNavigate();
  // Temps écoulé = maintenant − départ ; la pause fige « ecouleFige ». On démarre en pause : un geste lance le son.
  const depart = useRef(0);
  const [ecouleFige, setEcouleFige] = useState<number | null>(0);
  const [ecoule, setEcoule] = useState(0);
  const annoncee = useRef(-1);
  const dernierBip = useRef(-1);
  const e = etat(ph, ecoule);
  const phase = ph[e.index];
  const pause = ecouleFige !== null;

  const reprendre = useCallback((depuis: number) => {
    depart.current = maintenant() - depuis;
    setEcouleFige(null);
  }, []);
  const basculer = useCallback(() => {
    if (e.fini) return;
    if (pause) reprendre(ecouleFige ?? 0);
    else {
      setEcouleFige(maintenant() - depart.current);
      taire();
    }
  }, [e.fini, pause, reprendre, ecouleFige]);
  const suivante = useCallback(() => {
    const cible = debutPhase(ph, Math.min(ph.length, e.index + 1));
    setEcoule(cible);
    annoncee.current = -1;
    if (pause) setEcouleFige(cible);
    else depart.current = maintenant() - cible;
  }, [ph, e.index, pause]);
  const rejouer = useCallback(() => {
    setEcoule(0);
    annoncee.current = -1;
    reprendre(0);
  }, [reprendre]);

  useEffect(() => {
    if (pause) return;
    const tic = setInterval(() => setEcoule(maintenant() - depart.current), 200);
    return () => clearInterval(tic);
  }, [pause]);

  useEffect(() => {
    if (pause) return;
    if (e.fini) {
      if (annoncee.current !== ph.length) {
        annoncee.current = ph.length;
        if (son) bip(880, 0.4);
        finir();
      }
      return;
    }
    if (annoncee.current !== e.index) {
      annoncee.current = e.index;
      dernierBip.current = -1;
      annoncer(phase, e.index);
    }
    const s = Math.ceil(e.restantMs / 1000);
    if (s <= 3 && s > 0 && s !== dernierBip.current) {
      dernierBip.current = s;
      if (son) bip(660);
    }
  }, [e.index, e.fini, e.restantMs, pause, phase, son, annoncer, finir, ph.length]);

  useEffect(() => {
    const touche = (ev: KeyboardEvent) => {
      if (ev.key === ' ') {
        ev.preventDefault();
        basculer();
      } else if (ev.key === 'ArrowRight') suivante();
      else if (ev.key === 'Escape') aller(-1);
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [basculer, suivante, aller]);

  useEffect(() => {
    let verrou: WakeLockSentinel | null = null;
    const demander = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') verrou = await navigator.wakeLock.request('screen');
      } catch {
        /* refusé : l’écran suit le réglage de l’appareil */
      }
    };
    demander();
    document.addEventListener('visibilitychange', demander);
    return () => {
      document.removeEventListener('visibilitychange', demander);
      verrou?.release();
      taire();
    };
  }, []);

  const secondes = Math.ceil(e.restantMs / 1000);
  const horloge = `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
  const progression = (ecoule / (debutPhase(ph, ph.length) || 1)) * 100;
  return { e, phase, ecoule, pause, basculer, suivante, rejouer, horloge, progression, quitter: () => aller(-1) };
}
